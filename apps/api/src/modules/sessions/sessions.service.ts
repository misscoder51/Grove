import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@grove/database";
import {
  type AppendSessionEventInput,
  computeDailySplits,
  type FocusSessionDto,
  type ListSessionsQuery,
  reconstructSessionTimeline,
  type StartSessionInput,
} from "@grove/shared";
import { PrismaService } from "../database/prisma.service.js";

type SessionWithRelations = Prisma.FocusSessionGetPayload<{
  include: {
    events: true;
    dailySplits: true;
  };
}>;

@Injectable()
export class SessionsService {
  constructor(private readonly prismaService: PrismaService) {}

  async startSession(
    userId: string,
    input: StartSessionInput,
  ): Promise<FocusSessionDto> {
    const activity = await this.prismaService.client.activityType.findUnique({
      where: { id: input.activityTypeId },
    });

    if (!activity || activity.isArchived) {
      throw new NotFoundException({
        code: "ACTIVITY_NOT_FOUND",
        message: "Activity type not found",
      });
    }
    if (activity.userId !== null && activity.userId !== userId) {
      throw new ForbiddenException({
        code: "ACTIVITY_FORBIDDEN",
        message: "Cannot start a session with another user's activity type",
      });
    }

    const existingById = await this.prismaService.client.focusSession.findUnique({
      where: { id: input.id },
      include: { events: { orderBy: { sequenceNumber: "asc" } }, dailySplits: true },
    });

    if (existingById) {
      if (existingById.userId !== userId) {
        throw new ForbiddenException({
          code: "SESSION_FORBIDDEN",
          message: "Session belongs to another user",
        });
      }
      const firstEvent = existingById.events[0];
      if (firstEvent && firstEvent.id === input.initialEvent.id) {
        return this.toDto(existingById);
      }
      throw new ConflictException({
        code: "SESSION_ID_CONFLICT",
        message: "Session ID already exists",
      });
    }

    const initialClientTs = new Date(input.initialEvent.clientTimestamp);
    const serverNow = new Date();
    if (initialClientTs.getTime() - serverNow.getTime() > 5 * 60 * 1000) {
      throw new BadRequestException({
        code: "INVALID_CLIENT_TIMESTAMP",
        message: "Session start timestamp exceeds allowed clock skew tolerance",
      });
    }

    const created = await this.prismaService.client.$transaction(async (tx) => {
      const existingDevice = await tx.device.findUnique({
        where: { id: input.device.id },
      });

      if (existingDevice) {
        if (existingDevice.userId !== userId) {
          throw new ForbiddenException({
            code: "DEVICE_FORBIDDEN",
            message: "Device belongs to another user",
          });
        }
        await tx.device.update({
          where: { id: input.device.id },
          data: {
            lastActiveAt: serverNow,
            revokedAt: null,
            ...(input.device.deviceName ? { deviceName: input.device.deviceName } : {}),
          },
        });
      } else {
        await tx.device.create({
          data: {
            id: input.device.id,
            userId,
            platform: input.device.platform,
            deviceName: input.device.deviceName ?? "Web Browser",
            lastActiveAt: serverNow,
          },
        });
      }

      const activeOnUser = await tx.focusSession.findMany({
        where: {
          userId,
          status: { in: ["ACTIVE", "PAUSED"] },
        },
        include: { events: { orderBy: { sequenceNumber: "asc" } }, dailySplits: true },
      });

      for (const prior of activeOnUser) {
        if (prior.deviceId === input.device.id) {
          throw new ConflictException({
            code: "ACTIVE_SESSION_EXISTS",
            message: "An active or paused session already exists on this device",
          });
        }
        // Another device took control: supersede prior session at server time
        await tx.focusSession.update({
          where: { id: prior.id },
          data: {
            status: "SUPERSEDED",
            supersededAt: serverNow,
          },
        });
      }

      await tx.profile.update({
        where: { userId },
        data: { timezone: input.clientTimezone },
      }).catch(() => undefined);

      return tx.focusSession.create({
        data: {
          id: input.id,
          userId,
          activityTypeId: activity.id,
          activityName: activity.name,
          timerMode: input.timerMode,
          targetDurationSeconds: input.targetDurationSeconds ?? null,
          status: "ACTIVE",
          deviceId: input.device.id,
          startedAt: initialClientTs,
          clientTimezone: input.clientTimezone,
          totalFocusedSeconds: 0,
          events: {
            create: {
              id: input.initialEvent.id,
              eventType: "STARTED",
              sequenceNumber: 1,
              clientTimestamp: initialClientTs,
            },
          },
        },
        include: {
          events: { orderBy: { sequenceNumber: "asc" } },
          dailySplits: true,
        },
      });
    });

    return this.toDto(created);
  }

  async appendEvent(
    userId: string,
    sessionId: string,
    input: AppendSessionEventInput,
  ): Promise<FocusSessionDto> {
    const session = await this.prismaService.client.focusSession.findUnique({
      where: { id: sessionId },
      include: {
        events: { orderBy: { sequenceNumber: "asc" } },
        dailySplits: { orderBy: { date: "asc" } },
      },
    });

    if (!session) {
      throw new NotFoundException({
        code: "SESSION_NOT_FOUND",
        message: "Focus session not found",
      });
    }

    if (session.userId !== userId) {
      throw new ForbiddenException({
        code: "SESSION_FORBIDDEN",
        message: "You do not have access to this focus session",
      });
    }

    // Idempotent retry handling (same event UUID or sequence number)
    const duplicateById = session.events.find((e) => e.id === input.id);
    if (duplicateById) {
      if (
        duplicateById.sequenceNumber === input.sequenceNumber &&
        duplicateById.eventType === input.eventType
      ) {
        return this.toDto(session);
      }
      throw new ConflictException({
        code: "EVENT_ID_CONFLICT",
        message: "Event ID already used with different payload",
      });
    }

    const duplicateBySeq = session.events.find(
      (e) => e.sequenceNumber === input.sequenceNumber,
    );
    if (duplicateBySeq) {
      throw new ConflictException({
        code: "SEQUENCE_CONFLICT",
        message: `Sequence number ${input.sequenceNumber} already exists for this session`,
      });
    }

    if (
      session.status === "COMPLETED" ||
      session.status === "CANCELLED" ||
      session.status === "ABANDONED" ||
      session.status === "QUARANTINED"
    ) {
      throw new ConflictException({
        code: "SESSION_ALREADY_FINALIZED",
        message: `Cannot append events to a ${session.status} session`,
      });
    }

    const maxSeq = session.events.reduce(
      (max, e) => Math.max(max, e.sequenceNumber),
      0,
    );
    if (input.sequenceNumber !== maxSeq + 1) {
      throw new ConflictException({
        code: "NON_CONTIGUOUS_SEQUENCE",
        message: `Expected sequenceNumber ${maxSeq + 1}, received ${input.sequenceNumber}`,
      });
    }

    const clientTs = new Date(input.clientTimestamp);
    const receiptNow = new Date();
    const candidateTimeline = [
      ...session.events.map((e) => ({
        id: e.id,
        eventType: e.eventType,
        sequenceNumber: e.sequenceNumber,
        clientTimestamp: e.clientTimestamp,
        createdAt: e.createdAt,
      })),
      {
        id: input.id,
        eventType: input.eventType,
        sequenceNumber: input.sequenceNumber,
        clientTimestamp: clientTs,
        createdAt: receiptNow,
      },
    ];

    const reconstruction = reconstructSessionTimeline(candidateTimeline, {
      supersededAt: session.supersededAt,
      nowMs: receiptNow.getTime(),
      enforceForwardSkewCheck: true,
    });

    if (
      reconstruction.quarantined &&
      reconstruction.quarantineReason === "INVALID_STATE_TRANSITION"
    ) {
      throw new ConflictException({
        code: "INVALID_STATE_TRANSITION",
        message: `Event ${input.eventType} is invalid in the current session state`,
      });
    }

    const updated = await this.prismaService.client.$transaction(async (tx) => {
      // Lock the user's Profile row on completion/quarantine/split changes (V4 Section 4)
      if (reconstruction.quarantined || input.eventType === "COMPLETED") {
        await tx.$queryRaw`SELECT "id" FROM "Profile" WHERE "userId" = ${userId} FOR UPDATE`;
      }

      // Preserve raw event verbatim without altering timestamps
      await tx.sessionEvent.create({
        data: {
          id: input.id,
          sessionId,
          eventType: input.eventType,
          sequenceNumber: input.sequenceNumber,
          clientTimestamp: clientTs,
          createdAt: receiptNow,
        },
      });

      if (reconstruction.quarantined) {
        await tx.focusSession.update({
          where: { id: sessionId },
          data: {
            status: "QUARANTINED",
            completedAt: clientTs,
            totalFocusedSeconds: 0,
          },
        });
        await this.reconcileSessionSplits(tx, {
          sessionId,
          userId,
          newSplits: [],
        });
      } else if (input.eventType === "COMPLETED") {
        const effectiveCompletedAt =
          session.supersededAt && clientTs > session.supersededAt
            ? session.supersededAt
            : clientTs;

        await tx.focusSession.update({
          where: { id: sessionId },
          data: {
            status: session.status === "SUPERSEDED" ? "SUPERSEDED" : "COMPLETED",
            completedAt: effectiveCompletedAt,
            totalFocusedSeconds: reconstruction.totalFocusedSeconds,
          },
        });

        const splits = computeDailySplits(
          reconstruction.completedIntervals,
          session.clientTimezone,
        );
        await this.reconcileSessionSplits(tx, {
          sessionId,
          userId,
          newSplits: splits,
        });
      } else {
        const nextStatus =
          session.status === "SUPERSEDED"
            ? "SUPERSEDED"
            : input.eventType === "CANCELLED"
              ? "CANCELLED"
              : input.eventType === "PAUSED" || input.eventType === "BREAK_STARTED"
                ? "PAUSED"
                : "ACTIVE";

        await tx.focusSession.update({
          where: { id: sessionId },
          data: {
            status: nextStatus,
            ...(input.eventType === "CANCELLED" ? { completedAt: clientTs } : {}),
            totalFocusedSeconds:
              input.eventType === "CANCELLED"
                ? 0
                : reconstruction.accumulatedSecondsBeforeCurrentRun,
          },
        });
      }

      return tx.focusSession.findUniqueOrThrow({
        where: { id: sessionId },
        include: {
          events: { orderBy: { sequenceNumber: "asc" } },
          dailySplits: { orderBy: { date: "asc" } },
        },
      });
    });

    return this.toDto(updated);
  }

  async getActiveSession(userId: string): Promise<FocusSessionDto | null> {
    const active = await this.prismaService.client.focusSession.findFirst({
      where: {
        userId,
        status: { in: ["ACTIVE", "PAUSED"] },
      },
      orderBy: { startedAt: "desc" },
      include: {
        events: { orderBy: { sequenceNumber: "asc" } },
        dailySplits: { orderBy: { date: "asc" } },
      },
    });

    return active ? this.toDto(active) : null;
  }

  async getSessionById(userId: string, sessionId: string): Promise<FocusSessionDto> {
    const session = await this.prismaService.client.focusSession.findUnique({
      where: { id: sessionId },
      include: {
        events: { orderBy: { sequenceNumber: "asc" } },
        dailySplits: { orderBy: { date: "asc" } },
      },
    });

    if (!session) {
      throw new NotFoundException({
        code: "SESSION_NOT_FOUND",
        message: "Focus session not found",
      });
    }
    if (session.userId !== userId) {
      throw new ForbiddenException({
        code: "SESSION_FORBIDDEN",
        message: "You do not have access to this focus session",
      });
    }

    return this.toDto(session);
  }

  async listSessions(
    userId: string,
    query: ListSessionsQuery,
  ): Promise<FocusSessionDto[]> {
    const rows = await this.prismaService.client.focusSession.findMany({
      where: {
        userId,
        ...(query.activityTypeId ? { activityTypeId: query.activityTypeId } : {}),
      },
      orderBy: [{ startedAt: "desc" }, { createdAt: "desc" }],
      take: query.limit,
      include: {
        events: { orderBy: { sequenceNumber: "asc" } },
        dailySplits: { orderBy: { date: "asc" } },
      },
    });

    return rows.map((row) => this.toDto(row));
  }

  private async reconcileSessionSplits(
    tx: Prisma.TransactionClient,
    params: {
      sessionId: string;
      userId: string;
      newSplits: Array<{ date: string; activeSeconds: number }>;
    },
  ): Promise<void> {
    const { sessionId, userId, newSplits } = params;

    const existingSplits = await tx.sessionDailySplit.findMany({
      where: { sessionId },
      select: { date: true },
    });

    const affectedDateKeys = new Set<string>(
      existingSplits.map((s) => s.date.toISOString().slice(0, 10)),
    );
    for (const s of newSplits) {
      affectedDateKeys.add(s.date);
    }

    await tx.sessionDailySplit.deleteMany({ where: { sessionId } });

    if (newSplits.length > 0) {
      await tx.sessionDailySplit.createMany({
        data: newSplits.map((s) => ({
          sessionId,
          userId,
          date: new Date(`${s.date}T00:00:00.000Z`),
          activeSeconds: s.activeSeconds,
        })),
      });
    }

    for (const dateKey of affectedDateKeys) {
      const dateObj = new Date(`${dateKey}T00:00:00.000Z`);
      const agg = await tx.sessionDailySplit.aggregate({
        where: {
          userId,
          date: dateObj,
          activeSeconds: { gt: 0 },
        },
        _sum: { activeSeconds: true },
        _count: { _all: true },
      });

      const totalFocusedSeconds = agg._sum.activeSeconds ?? 0;
      const sessionsCount = agg._count._all;

      await tx.dailyContribution.upsert({
        where: { userId_date: { userId, date: dateObj } },
        create: {
          userId,
          date: dateObj,
          totalFocusedSeconds,
          sessionsCount,
          goalCompleted: false,
        },
        update: {
          totalFocusedSeconds,
          sessionsCount,
        },
      });
    }
  }

  private toDto(row: SessionWithRelations): FocusSessionDto {
    const timeline = reconstructSessionTimeline(
      row.events.map((e) => ({
        id: e.id,
        eventType: e.eventType,
        sequenceNumber: e.sequenceNumber,
        clientTimestamp: e.clientTimestamp,
        createdAt: e.createdAt,
      })),
      { supersededAt: row.supersededAt },
    );

    return {
      id: row.id,
      userId: row.userId,
      activityTypeId: row.activityTypeId,
      activityName: row.activityName,
      timerMode: row.timerMode,
      targetDurationSeconds: row.targetDurationSeconds,
      status: row.status,
      deviceId: row.deviceId,
      startedAt: row.startedAt.toISOString(),
      completedAt: row.completedAt ? row.completedAt.toISOString() : null,
      supersededAt: row.supersededAt ? row.supersededAt.toISOString() : null,
      totalFocusedSeconds:
        row.status === "ACTIVE" || row.status === "PAUSED"
          ? timeline.totalFocusedSeconds
          : row.totalFocusedSeconds,
      clientTimezone: row.clientTimezone,
      events: row.events.map((e) => ({
        id: e.id,
        sessionId: e.sessionId,
        eventType: e.eventType,
        sequenceNumber: e.sequenceNumber,
        clientTimestamp: e.clientTimestamp.toISOString(),
        createdAt: e.createdAt.toISOString(),
      })),
      dailySplits: row.dailySplits.map((s) => ({
        date: s.date.toISOString().slice(0, 10),
        activeSeconds: s.activeSeconds,
      })),
    };
  }
}

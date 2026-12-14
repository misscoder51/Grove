import { Injectable } from "@nestjs/common";
import { formatLocalDateKey, type DailyContributionDto } from "@grove/shared";
import { PrismaService } from "../database/prisma.service.js";

@Injectable()
export class ContributionsService {
  constructor(private readonly prismaService: PrismaService) {}

  async getToday(userId: string): Promise<DailyContributionDto> {
    const profile = await this.prismaService.client.profile.findUnique({
      where: { userId },
      select: { timezone: true },
    });
    const timeZone = profile?.timezone ?? "UTC";
    const todayKey = formatLocalDateKey(Date.now(), timeZone);
    const todayDate = new Date(`${todayKey}T00:00:00.000Z`);

    const row = await this.prismaService.client.dailyContribution.findUnique({
      where: { userId_date: { userId, date: todayDate } },
    });

    return {
      date: todayKey,
      totalFocusedSeconds: row?.totalFocusedSeconds ?? 0,
      goalCompleted: row?.goalCompleted ?? false,
      sessionsCount: row?.sessionsCount ?? 0,
    };
  }

  async getCalendar(userId: string, days = 90): Promise<DailyContributionDto[]> {
    const profile = await this.prismaService.client.profile.findUnique({
      where: { userId },
      select: { timezone: true },
    });
    const timeZone = profile?.timezone ?? "UTC";
    const endKey = formatLocalDateKey(Date.now(), timeZone);
    const startMs = Date.now() - Math.max(1, days - 1) * 24 * 60 * 60 * 1000;
    const startKey = formatLocalDateKey(startMs, timeZone);

    const rows = await this.prismaService.client.dailyContribution.findMany({
      where: {
        userId,
        date: {
          gte: new Date(`${startKey}T00:00:00.000Z`),
          lte: new Date(`${endKey}T00:00:00.000Z`),
        },
      },
      orderBy: { date: "asc" },
    });

    return rows.map((row) => ({
      date: row.date.toISOString().slice(0, 10),
      totalFocusedSeconds: row.totalFocusedSeconds,
      goalCompleted: row.goalCompleted,
      sessionsCount: row.sessionsCount,
    }));
  }
}

import { Injectable, NotFoundException } from "@nestjs/common";
import type { UpdateProfileInput, UserProfileDto } from "@grove/shared";
import type { AuthenticatedUser } from "../../common/decorators/current-user.decorator.js";
import { PrismaService } from "../database/prisma.service.js";

@Injectable()
export class UsersService {
  constructor(private readonly prismaService: PrismaService) {}

  async getMe(user: AuthenticatedUser): Promise<UserProfileDto> {
    let profile = await this.prismaService.client.profile.findUnique({
      where: { userId: user.id },
    });

    if (!profile) {
      profile = await this.prismaService.client.profile.create({
        data: {
          userId: user.id,
          displayName: user.name,
          timezone: "UTC",
        },
      });
    }

    return {
      userId: user.id,
      email: user.email,
      displayName: profile.displayName,
      timezone: profile.timezone,
      pomodoroDuration: profile.pomodoroDuration,
      pomodoroBreak: profile.pomodoroBreak,
      pomodoroLongBreak: profile.pomodoroLongBreak,
      currentStreak: profile.currentStreak,
      longestStreak: profile.longestStreak,
    };
  }

  async updateMe(
    user: AuthenticatedUser,
    input: UpdateProfileInput,
  ): Promise<UserProfileDto> {
    const existing = await this.prismaService.client.profile.findUnique({
      where: { userId: user.id },
    });
    if (!existing) {
      throw new NotFoundException({
        code: "PROFILE_NOT_FOUND",
        message: "Profile not found",
      });
    }

    const updated = await this.prismaService.client.profile.update({
      where: { userId: user.id },
      data: {
        ...(input.displayName !== undefined ? { displayName: input.displayName } : {}),
        ...(input.timezone !== undefined ? { timezone: input.timezone } : {}),
      },
    });

    return {
      userId: user.id,
      email: user.email,
      displayName: updated.displayName,
      timezone: updated.timezone,
      pomodoroDuration: updated.pomodoroDuration,
      pomodoroBreak: updated.pomodoroBreak,
      pomodoroLongBreak: updated.pomodoroLongBreak,
      currentStreak: updated.currentStreak,
      longestStreak: updated.longestStreak,
    };
  }
}

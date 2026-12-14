import { Injectable } from "@nestjs/common";
import type { ActivityTypeDto } from "@grove/shared";
import { PrismaService } from "../database/prisma.service.js";

@Injectable()
export class ActivitiesService {
  constructor(private readonly prismaService: PrismaService) {}

  async listForUser(userId: string): Promise<ActivityTypeDto[]> {
    const rows = await this.prismaService.client.activityType.findMany({
      where: {
        isArchived: false,
        OR: [{ userId: null }, { userId }],
      },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });

    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      icon: row.icon,
      isBuiltIn: row.userId === null,
      sortOrder: row.sortOrder,
    }));
  }
}

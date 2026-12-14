import {
  Inject,
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createPrismaClient, type PrismaClient } from "@grove/database";
import { BUILTIN_ACTIVITY_DEFINITIONS } from "@grove/shared";
import type pg from "pg";
import type { AppEnv } from "../../config/env.schema.js";

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  public readonly client: PrismaClient;
  private readonly pool: pg.Pool;

  constructor(
    @Inject(ConfigService)
    private readonly configService: ConfigService<AppEnv, true>,
  ) {
    if (!this.configService) {
      throw new Error("ConfigService was not injected into PrismaService");
    }
    const databaseUrl = this.configService.get("DATABASE_URL", { infer: true });
    if (!databaseUrl) {
      throw new Error("DATABASE_URL is missing from validated configuration");
    }
    const created = createPrismaClient(databaseUrl);
    this.client = created.prisma;
    this.pool = created.pool;
  }

  async onModuleInit(): Promise<void> {
    await this.client.$connect();
    await this.seedBuiltInActivities();
    this.logger.log("Connected to PostgreSQL via @prisma/adapter-pg");
  }

  async onModuleDestroy(): Promise<void> {
    await this.client.$disconnect();
    await this.pool.end();
  }

  async seedBuiltInActivities(): Promise<void> {
    for (const def of BUILTIN_ACTIVITY_DEFINITIONS) {
      const existing = await this.client.activityType.findFirst({
        where: { userId: null, name: def.name },
      });
      if (!existing) {
        try {
          await this.client.activityType.create({
            data: {
              userId: null,
              name: def.name,
              icon: def.icon,
              sortOrder: def.sortOrder,
              isArchived: false,
            },
          });
        } catch (err: unknown) {
          // Ignore concurrent seed race on ActivityType_builtin_name_key
          if (
            typeof err === "object" &&
            err !== null &&
            "code" in err &&
            (err as { code?: string }).code === "P2002"
          ) {
            continue;
          }
          throw err;
        }
      }
    }
  }
}

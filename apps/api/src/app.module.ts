import { type MiddlewareConsumer, Module, type NestModule } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { APP_FILTER, APP_GUARD } from "@nestjs/core";
import { LoggerModule } from "nestjs-pino";
import { GlobalExceptionFilter } from "./common/filters/global-exception.filter.js";
import { BetterAuthGuard } from "./common/guards/better-auth.guard.js";
import { CorrelationIdMiddleware } from "./common/middleware/correlation-id.middleware.js";
import { type AppEnv, validateEnv } from "./config/env.schema.js";
import { ActivitiesModule } from "./modules/activities/activities.module.js";
import { AuthModule } from "./modules/auth/auth.module.js";
import { ContributionsModule } from "./modules/contributions/contributions.module.js";
import { DatabaseModule } from "./modules/database/database.module.js";
import { HealthModule } from "./modules/health/health.module.js";
import { SessionsModule } from "./modules/sessions/sessions.module.js";
import { UsersModule } from "./modules/users/users.module.js";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
      envFilePath: ["../../.env", ".env"],
    }),
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService<AppEnv, true>) => {
        const nodeEnv = configService.get("NODE_ENV", { infer: true });
        return {
          pinoHttp: {
            level: nodeEnv === "test" ? "silent" : nodeEnv === "production" ? "info" : "debug",
            customProps: (req) => ({
              correlationId: (req as unknown as { correlationId?: string }).correlationId,
            }),
            redact: {
              paths: ["req.headers.authorization", "req.headers.cookie"],
              censor: "[REDACTED]",
            },
          },
        };
      },
    }),
    DatabaseModule,
    AuthModule,
    HealthModule,
    UsersModule,
    ActivitiesModule,
    SessionsModule,
    ContributionsModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: BetterAuthGuard,
    },
    {
      provide: APP_FILTER,
      useClass: GlobalExceptionFilter,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(CorrelationIdMiddleware).forRoutes("*");
  }
}

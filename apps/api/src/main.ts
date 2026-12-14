import "reflect-metadata";
import { VersioningType } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { toNodeHandler } from "better-auth/node";
import express, { type Express, type NextFunction, type Request, type Response } from "express";
import helmet from "helmet";
import { Logger } from "nestjs-pino";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { AppModule } from "./app.module.js";
import type { AppEnv } from "./config/env.schema.js";
import { AuthService } from "./modules/auth/auth.service.js";

export async function configureApiApp(app: Awaited<ReturnType<typeof NestFactory.create>>) {
  const configService = app.get(ConfigService<AppEnv, true>);
  const authService = app.get(AuthService);
  const webOrigin = configService.get("WEB_ORIGIN", { infer: true });
  const betterAuthUrl = configService.get("BETTER_AUTH_URL", { infer: true });

  app.useLogger(app.get(Logger));
  app.use(helmet());
  app.enableCors({
    origin: Array.from(new Set([webOrigin, betterAuthUrl])),
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Correlation-Id"],
  });

  const expressApp = app.getHttpAdapter().getInstance() as Express;
  const authHandler = toNodeHandler(authService.auth);
  expressApp.all(/^\/api\/auth(\/.*)?$/, (req: Request, res: Response) => {
    void authHandler(req, res);
  });

  const jsonParser = express.json({ limit: "1mb" });
  const urlParser = express.urlencoded({ extended: true });
  expressApp.use((req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith("/api/auth")) {
      return next();
    }
    return jsonParser(req, res, (err) => {
      if (err) return next(err);
      return urlParser(req, res, next);
    });
  });

  app.setGlobalPrefix("api");
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: "1",
  });

  return app;
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bodyParser: false,
    bufferLogs: true,
  });

  await configureApiApp(app);

  const configService = app.get(ConfigService<AppEnv, true>);
  const port = configService.get("PORT", { infer: true });
  await app.listen(port);
}

const entryArg = process.argv[1];
const isEntrypoint =
  entryArg !== undefined &&
  import.meta.url === pathToFileURL(path.resolve(entryArg)).href;

if (isEntrypoint) {
  void bootstrap();
}

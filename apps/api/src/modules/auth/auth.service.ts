import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { prismaAdapter } from "@better-auth/prisma-adapter";
import { betterAuth } from "better-auth";
import { fromNodeHeaders } from "better-auth/node";
import { bearer } from "better-auth/plugins/bearer";
import type { IncomingHttpHeaders } from "node:http";
import type { AppEnv } from "../../config/env.schema.js";
import { PrismaService } from "../database/prisma.service.js";

@Injectable()
export class AuthService {
  public readonly auth: ReturnType<typeof createBetterAuth>;

  constructor(
    private readonly prismaService: PrismaService,
    private readonly configService: ConfigService<AppEnv, true>,
  ) {
    const secret = this.configService.get("BETTER_AUTH_SECRET", { infer: true });
    const baseURL = this.configService.get("BETTER_AUTH_URL", { infer: true });
    const webOrigin = this.configService.get("WEB_ORIGIN", { infer: true });
    const nodeEnv = this.configService.get("NODE_ENV", { infer: true });

    this.auth = createBetterAuth({
      prismaService: this.prismaService,
      secret,
      baseURL,
      webOrigin,
      isProduction: nodeEnv === "production",
    });
  }

  async getSessionFromHeaders(headers: IncomingHttpHeaders) {
    return this.auth.api.getSession({
      headers: fromNodeHeaders(headers),
    });
  }
}

function createBetterAuth(params: {
  prismaService: PrismaService;
  secret: string;
  baseURL: string;
  webOrigin: string;
  isProduction: boolean;
}) {
  const { prismaService, secret, baseURL, webOrigin, isProduction } = params;
  return betterAuth({
    secret,
    baseURL,
    basePath: "/api/auth",
    trustedOrigins: [webOrigin, baseURL],
    database: prismaAdapter(prismaService.client, {
      provider: "postgresql",
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      autoSignIn: true,
    },
    user: {
      additionalFields: {
        deletedAt: {
          type: "date",
          required: false,
          input: false,
        },
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7, // 7 days
      updateAge: 60 * 60 * 24,
    },
    advanced: {
      useSecureCookies: isProduction,
    },
    plugins: [bearer()],
    databaseHooks: {
      user: {
        create: {
          after: async (user) => {
            const existing = await prismaService.client.profile.findUnique({
              where: { userId: user.id },
            });
            if (!existing) {
              await prismaService.client.profile.create({
                data: {
                  userId: user.id,
                  displayName: user.name,
                  timezone: "UTC",
                },
              });
            }
          },
        },
      },
    },
  });
}

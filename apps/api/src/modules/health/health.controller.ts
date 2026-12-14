import { Controller, Get } from "@nestjs/common";
import { AllowAnonymous } from "../../common/decorators/allow-anonymous.decorator.js";
import { PrismaService } from "../database/prisma.service.js";

@Controller({ path: "health", version: "1" })
export class HealthController {
  constructor(private readonly prismaService: PrismaService) {}

  @Get()
  @AllowAnonymous()
  async check() {
    await this.prismaService.client.$queryRaw`SELECT 1`;
    return {
      status: "ok",
      database: "connected",
      timestamp: new Date().toISOString(),
    };
  }
}

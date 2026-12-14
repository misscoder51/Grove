import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Prisma 7 removed datasource url/directUrl from schema.prisma.
    // CLI migrations connect via this single direct connection URL; runtime PrismaClient uses
    // the pooled DATABASE_URL via @prisma/adapter-pg.
    // Fallback allows schema formatting and validation without a live database URL.
    url: process.env.DIRECT_DATABASE_URL ?? process.env.DATABASE_URL ?? "",
  },
});

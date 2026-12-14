import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import { PrismaClient } from "./generated/prisma/client.js";

export * from "./generated/prisma/client.js";

export interface CreatePrismaClientResult {
  prisma: PrismaClient;
  pool: pg.Pool;
}

/**
 * Instantiates a Prisma 7 PrismaClient backed by @prisma/adapter-pg and pg.Pool.
 * Runtime queries connect using the pooled DATABASE_URL.
 */
export function createPrismaClient(connectionString: string): CreatePrismaClientResult {
  const pool = new pg.Pool({ connectionString });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });
  return { prisma, pool };
}

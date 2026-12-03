import { PrismaClient } from "@prisma/client";

export const hasDb = () => Boolean(process.env.DATABASE_URL);

const g = globalThis as unknown as { prisma?: PrismaClient };
/** Only call when hasDb() is true. */
export function db(): PrismaClient {
  if (!hasDb()) throw new Error("DATABASE_URL is not set");
  if (!g.prisma) g.prisma = new PrismaClient();
  return g.prisma;
}

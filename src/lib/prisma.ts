import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "@/generated/prisma/client";

// Reuse one client across hot reloads in development.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set");
  }

  const adapter = new PrismaPg({
    connectionString,
    // A sleeping serverless database (Neon free) can take a few seconds to wake up.
    connectionTimeoutMillis: 10_000,
    // Serverless functions each open their own pool, so keep it small.
    max: 5,
  });
  return new PrismaClient({ adapter });
}

/** Created on first use, so importing this module does not require a database. */
export function getPrisma(): PrismaClient {
  globalForPrisma.prisma ??= createClient();
  return globalForPrisma.prisma;
}

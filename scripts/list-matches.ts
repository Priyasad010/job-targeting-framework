/**
 * Lists your saved matches so you can pick one for the public demo:
 *   npm run demo:list
 * Then: npm run demo:export -- <id>
 */
import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set");

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  try {
    const logs = await prisma.jobMatchLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 15,
      select: {
        id: true,
        jobTitle: true,
        company: true,
        matchScore: true,
        createdAt: true,
      },
    });
    if (logs.length === 0) {
      console.log("No saved matches yet. Run one at http://localhost:3000/match first.");
      return;
    }
    console.log("Newest first:\n");
    for (const log of logs) {
      const when = log.createdAt.toISOString().slice(0, 16).replace("T", " ");
      console.log(
        `${log.id}   ${String(log.matchScore).padStart(3)}%   ${when}   ${log.jobTitle}, ${log.company}`,
      );
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});

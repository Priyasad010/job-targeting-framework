import "server-only";

import { getPrisma } from "./prisma";

export type Health = {
  status: "ok" | "error";
  database: "up" | "down";
  pgvector: boolean;
  latencyMs: number;
  uptimeSeconds: number;
  timestamp: string;
};

/** Asks the database one cheap question: is it up, and is the vector extension installed? */
export async function checkHealth(): Promise<Health> {
  const startedAt = performance.now();
  let database: Health["database"] = "down";
  let pgvector = false;

  try {
    const rows = await getPrisma().$queryRaw<{ installed: boolean }[]>`
      SELECT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'vector') AS installed
    `;
    database = "up";
    pgvector = rows[0]?.installed === true;
  } catch (error) {
    // Details go to the server log only, never to the response.
    console.error("Health check failed", error);
  }

  return {
    status: database === "up" && pgvector ? "ok" : "error",
    database,
    pgvector,
    latencyMs: Math.round(performance.now() - startedAt),
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  };
}

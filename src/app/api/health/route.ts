import { connection } from "next/server";

import { getPrisma } from "@/lib/prisma";

export async function GET() {
  // Run on every request, never at build time. Keep this outside the try block.
  await connection();

  const startedAt = performance.now();
  let database: "up" | "down" = "down";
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

  const healthy = database === "up" && pgvector;

  return Response.json(
    {
      status: healthy ? "ok" : "error",
      database,
      pgvector,
      latencyMs: Math.round(performance.now() - startedAt),
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
    { status: healthy ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}

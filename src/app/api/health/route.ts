import { connection } from "next/server";

import { checkHealth } from "@/lib/health";

export async function GET() {
  // Run on every request, never at build time.
  await connection();

  const health = await checkHealth();

  return Response.json(health, {
    status: health.status === "ok" ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}

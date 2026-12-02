import { z } from "zod";

// No "server-only": the status widget runs in the browser and uses this to read /api/health.

const HealthSchema = z.object({
  status: z.enum(["ok", "error"]),
  database: z.enum(["up", "down"]),
  pgvector: z.boolean(),
  latencyMs: z.number(),
  uptimeSeconds: z.number(),
});

export type StatusView = {
  /** Words, not just a colour, so the state is clear to everyone. */
  label: "Operational" | "Degraded" | "Unreachable";
  detail: string;
};

export function formatUptime(totalSeconds: number): string {
  const seconds = Math.max(0, Math.round(totalSeconds));
  if (seconds < 60) return `${seconds} s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return `${hours} h ${minutes % 60} min`;
  return `${Math.floor(hours / 24)} days`;
}

/** Turns whatever /api/health returned (or failed to return) into text for the widget. */
export function describeHealth(body: unknown): StatusView {
  const parsed = HealthSchema.safeParse(body);
  if (!parsed.success) {
    return { label: "Unreachable", detail: "The server answered in an unexpected way." };
  }

  const health = parsed.data;
  if (health.status === "ok") {
    return {
      label: "Operational",
      detail: `Database answered in ${health.latencyMs} ms. This server instance has been up for ${formatUptime(health.uptimeSeconds)}.`,
    };
  }

  const problem =
    health.database === "down"
      ? "The database is not answering."
      : "The vector search extension is missing.";
  return { label: "Degraded", detail: problem };
}

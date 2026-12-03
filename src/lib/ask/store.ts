import "server-only";

import { getPrisma } from "../prisma";
import { dayKey, type AskLimits } from "./limits";
import type { Reservation } from "./run";
import { AskResultSchema, type AskResult } from "./schema";

const CACHE_HOURS = 24;
const KEEP_USAGE_DAYS = 2;

export async function cacheGet(key: string): Promise<AskResult | null> {
  const row = await getPrisma().askCache.findUnique({ where: { questionHash: key } });
  if (!row) return null;
  if (Date.now() - row.createdAt.getTime() > CACHE_HOURS * 3_600_000) return null;
  const parsed = AskResultSchema.safeParse(row.answer);
  return parsed.success ? parsed.data : null;
}

export async function cacheSet(key: string, result: AskResult): Promise<void> {
  await getPrisma().askCache.upsert({
    where: { questionHash: key },
    create: { questionHash: key, answer: result },
    update: { answer: result, createdAt: new Date() },
  });
}

/** Adds one to a counter in a single statement, so two requests cannot both squeeze in. */
async function increment(day: string, keyHash: string): Promise<number> {
  const rows = await getPrisma().$queryRaw<{ count: number }[]>`
    INSERT INTO "AskUsage" (id, day, "keyHash", count)
    VALUES (gen_random_uuid()::text, ${day}, ${keyHash}, 1)
    ON CONFLICT (day, "keyHash") DO UPDATE SET count = "AskUsage".count + 1
    RETURNING count`;
  return rows[0]?.count ?? Number.MAX_SAFE_INTEGER;
}

/** Counts one question for this visitor and for the whole site, and says if it may go on. */
export async function reserve(visitor: string, limits: AskLimits): Promise<Reservation> {
  const day = dayKey();
  const oldest = dayKey(new Date(Date.now() - KEEP_USAGE_DAYS * 86_400_000));
  await getPrisma().askUsage.deleteMany({ where: { day: { lt: oldest } } });

  if ((await increment(day, visitor)) > limits.perVisitor) {
    return { allowed: false, reason: "visitor" };
  }
  if ((await increment(day, "global")) > limits.total) {
    return { allowed: false, reason: "total" };
  }
  return { allowed: true };
}

import "server-only";

import { cookies } from "next/headers";
import { connection } from "next/server";

import { getPrisma } from "./prisma";
import { createToken, safeEqual, verifyToken } from "./session-token";

const COOKIE_NAME = "matcher_session";
const SESSION_HOURS = 12;
const REQUESTS_PER_HOUR = 20;

function config(): { code: string; secret: string } | null {
  const code = process.env.MATCHER_ACCESS_CODE;
  const secret = process.env.AUTH_SECRET;
  if (!code || !secret || secret.length < 16) return null;
  return { code, secret };
}

/** The matcher spends money on paid APIs, so it stays off until both values are set. */
export function matcherConfigured(): boolean {
  return config() !== null;
}

export function checkAccessCode(input: string): boolean {
  const settings = config();
  return settings !== null && safeEqual(input, settings.code);
}

export async function hasSession(): Promise<boolean> {
  // Settings and cookies must be read per request. Without this, a build with no settings
  // would bake "no session" (and the redirects that follow from it) into the page.
  await connection();
  const settings = config();
  if (!settings) return false;
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  return verifyToken(settings.secret, token, Date.now());
}

export async function startSession(): Promise<void> {
  const settings = config();
  if (!settings) return;

  const expiresAt = Date.now() + SESSION_HOURS * 60 * 60 * 1000;
  (await cookies()).set(COOKIE_NAME, createToken(settings.secret, expiresAt), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_HOURS * 60 * 60,
  });
}

/** Limits spending: counts matches saved in the last hour. */
export async function underRateLimit(): Promise<boolean> {
  const since = new Date(Date.now() - 60 * 60 * 1000);
  const recent = await getPrisma().jobMatchLog.count({
    where: { createdAt: { gte: since } },
  });
  return recent < REQUESTS_PER_HOUR;
}

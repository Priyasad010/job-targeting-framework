// Pure helpers for the "Ask my portfolio" limits. No "server-only": tests import this file.
import { createHash } from "node:crypto";

import { embeddingProvider, generationProvider } from "../ai-config";
import { MAX_QUESTION_LENGTH, MIN_QUESTION_LENGTH } from "./schema";

type Env = Record<string, string | undefined>;

/** Trims and collapses spaces, so the same question always looks the same. */
export function normaliseQuestion(question: string): string {
  return question.normalize("NFKC").replace(/\s+/g, " ").trim();
}

export function questionIsValid(normalised: string): boolean {
  return (
    normalised.length >= MIN_QUESTION_LENGTH && normalised.length <= MAX_QUESTION_LENGTH
  );
}

/** What the cache is looked up by. The question itself is never stored. */
export function questionKey(normalised: string): string {
  return createHash("sha256").update(normalised.toLowerCase()).digest("hex");
}

/** The UTC date, like 2026-12-03. */
export function dayKey(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/** A salted hash of the visitor's address. The address itself is never stored. */
export function visitorKey(ip: string, secret: string): string {
  return createHash("sha256").update(`${secret}:${ip}`).digest("hex");
}

/** The visitor's address as the hosting platform reports it. */
export function clientIp(headers: { get(name: string): string | null }): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip")?.trim() || "unknown";
}

export type AskLimits = { perVisitor: number; total: number };

function positiveInteger(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export function askLimits(env: Env = process.env): AskLimits {
  return {
    perVisitor: positiveInteger(env.ASK_LIMIT_PER_VISITOR, 8),
    total: positiveInteger(env.ASK_LIMIT_TOTAL, 120),
  };
}

/** On when the chosen AI services have their keys, unless ASK_ENABLED is "false". */
export function askEnabled(env: Env = process.env): boolean {
  if (env.ASK_ENABLED === "false") return false;
  const writing =
    generationProvider(env) === "gemini" ? env.GEMINI_API_KEY : env.ANTHROPIC_API_KEY;
  const searching =
    embeddingProvider(env) === "gemini" ? env.GEMINI_API_KEY : env.OPENAI_API_KEY;
  return Boolean(writing && searching);
}

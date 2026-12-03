import "server-only";

import { generationProvider } from "../ai-config";
import type { z } from "zod";

import { generateJsonWithClaude, generateWithClaude } from "./claude";
import { generateJsonWithGemini, generateWithGemini } from "./gemini";
import type { Generated } from "./run";

/** Sends the prompt to whichever provider is configured (see ai-config.ts). */
export function generateMatch(prompt: {
  system: string;
  user: string;
}): Promise<Generated> {
  return generationProvider() === "gemini"
    ? generateWithGemini(prompt)
    : generateWithClaude(prompt);
}

/** Like generateMatch, for any output schema (used by "Ask my portfolio"). */
export function generateJson<T>(
  prompt: { system: string; user: string },
  schema: z.ZodType<T>,
  maxTokens: number,
): Promise<{ output: T; model: string }> {
  return generationProvider() === "gemini"
    ? generateJsonWithGemini(prompt, schema, maxTokens)
    : generateJsonWithClaude(prompt, schema, { maxTokens, effort: "low" });
}

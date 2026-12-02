import "server-only";

import { generationProvider } from "../ai-config";
import { generateWithClaude } from "./claude";
import { generateWithGemini } from "./gemini";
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

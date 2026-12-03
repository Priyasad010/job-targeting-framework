import "server-only";

import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { z } from "zod";

import { matcherModel } from "../ai-config";
import { UserFacingError } from "./errors";
import type { Generated } from "./run";
import { MatchOutputSchema } from "./schema";

let client: Anthropic | undefined;

/** Asks Claude for JSON that must match `schema`. */
export async function generateJsonWithClaude<T>(
  prompt: { system: string; user: string },
  schema: z.ZodType<T>,
  options: { maxTokens: number; effort: "low" | "medium" } = {
    maxTokens: 16000,
    effort: "medium",
  },
): Promise<{ output: T; model: string }> {
  if (!process.env.ANTHROPIC_API_KEY)
    throw new UserFacingError("ANTHROPIC_API_KEY is not set");
  client ??= new Anthropic({ timeout: 180_000, maxRetries: 2 });

  try {
    const response = await client.beta.messages.parse({
      model: matcherModel("anthropic"),
      max_tokens: options.maxTokens,
      thinking: { type: "adaptive" },
      output_config: { effort: options.effort, format: zodOutputFormat(schema) },
      // If a safety classifier declines the request, retry on the server-chosen fallback model.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: prompt.system,
      messages: [{ role: "user", content: prompt.user }],
    });

    if (response.stop_reason === "refusal") {
      throw new UserFacingError("The model declined this request. Try rephrasing it.");
    }
    if (response.stop_reason === "max_tokens") {
      throw new UserFacingError("The answer was cut off. Try a shorter request.");
    }
    if (!response.parsed_output) {
      throw new UserFacingError("The model did not return the expected format.");
    }
    return { output: response.parsed_output, model: matcherModel("anthropic") };
  } catch (error) {
    if (error instanceof UserFacingError) throw error;
    if (error instanceof Anthropic.RateLimitError) {
      throw new UserFacingError("The AI service is busy. Wait a minute and try again.");
    }
    if (error instanceof Anthropic.AuthenticationError) {
      throw new UserFacingError(
        "The Anthropic API key was rejected. Check ANTHROPIC_API_KEY.",
      );
    }
    if (error instanceof Anthropic.APIError) {
      console.error("Anthropic request failed", error.status, error.message);
      throw new UserFacingError("The AI service returned an error. Try again later.");
    }
    throw error;
  }
}

/** The job matcher's call: the tailored content, as MatchOutputSchema. */
export function generateWithClaude(prompt: {
  system: string;
  user: string;
}): Promise<Generated> {
  return generateJsonWithClaude(prompt, MatchOutputSchema);
}

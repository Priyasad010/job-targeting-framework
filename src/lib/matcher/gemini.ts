import "server-only";

import { ApiError, FinishReason, GoogleGenAI } from "@google/genai";
import { z } from "zod";

import { matcherModels } from "../ai-config";
import { UserFacingError } from "./errors";
import { MatchOutputSchema, type MatchOutput } from "./schema";

/** A schema as plain JSON Schema, which is what Gemini's structured output takes. */
export function jsonSchemaOf(schema: z.ZodType): Record<string, unknown> {
  const plain: Record<string, unknown> = { ...z.toJSONSchema(schema) };
  delete plain.$schema;
  return plain;
}

/** The matcher's output schema as plain JSON Schema. */
export function matchJsonSchema(): Record<string, unknown> {
  return jsonSchemaOf(MatchOutputSchema);
}

/** Reads the model's JSON text. Returns null unless it matches the schema exactly. */
export function parseJson<T>(schema: z.ZodType<T>, text: string | undefined): T | null {
  if (!text) return null;
  try {
    const parsed = schema.safeParse(JSON.parse(text));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function parseModelJson(text: string | undefined): MatchOutput | null {
  return parseJson(MatchOutputSchema, text);
}

/**
 * A model that cannot answer right now, so the next one should be tried:
 *   busy    overloaded or timed out (503, 504, ...) , common on free models
 *   quota   this model's free quota is used up (429)
 *   missing the model does not exist for this key (404)
 */
export class ModelSkippedError extends Error {
  constructor(
    readonly reason: "busy" | "quota" | "missing",
    message: string,
  ) {
    super(message);
    this.name = "ModelSkippedError";
  }
}

/** Tries each model in order until one answers. Other errors stop the search. */
export async function tryModels<T>(
  models: string[],
  call: (model: string) => Promise<T>,
): Promise<{ result: T; model: string }> {
  const reasons = new Set<string>();

  for (const model of models) {
    try {
      return { result: await call(model), model };
    } catch (error) {
      if (!(error instanceof ModelSkippedError)) throw error;
      reasons.add(error.reason);
      console.warn(`Gemini model ${model} skipped (${error.reason}): ${error.message}`);
    }
  }

  if (reasons.size === 1 && reasons.has("missing")) {
    throw new UserFacingError(
      "None of the models were found for your key. Run `npm run ai:models` and set MATCHER_MODEL.",
    );
  }
  if (reasons.has("quota") && !reasons.has("busy")) {
    throw new UserFacingError(
      "The free Gemini quota is used up for now. Wait a while and try again (daily quota resets at midnight Pacific time).",
    );
  }
  throw new UserFacingError(
    "Gemini is overloaded right now: every free model is busy. Try again in a few minutes.",
  );
}

function explain(error: unknown): Error {
  if (error instanceof ApiError) {
    if (error.status === 429) return new ModelSkippedError("quota", "HTTP 429");
    if (error.status === 404) return new ModelSkippedError("missing", "HTTP 404");
    if ([408, 500, 502, 503, 504].includes(error.status)) {
      return new ModelSkippedError("busy", `HTTP ${error.status}`);
    }
    if (error.status === 400 || error.status === 401 || error.status === 403) {
      console.error("Gemini rejected the request", error.status, error.message);
      return new UserFacingError(
        "Gemini rejected the request. Check GEMINI_API_KEY and MATCHER_MODEL.",
      );
    }
    console.error("Gemini request failed", error.status, error.message);
    return new UserFacingError("The AI service returned an error. Try again later.");
  }
  return error instanceof Error ? error : new Error("Gemini request failed");
}

let client: GoogleGenAI | undefined;

async function generateWith<T>(
  model: string,
  prompt: { system: string; user: string },
  schema: z.ZodType<T>,
  maxOutputTokens: number,
): Promise<T> {
  // One retry: free-tier models sometimes return JSON that does not match the schema.
  for (let attempt = 1; attempt <= 2; attempt++) {
    let response;
    try {
      response = await client!.models.generateContent({
        model,
        contents: prompt.user,
        config: {
          systemInstruction: prompt.system,
          responseMimeType: "application/json",
          responseJsonSchema: jsonSchemaOf(schema),
          maxOutputTokens,
          temperature: 0.2,
        },
      });
    } catch (error) {
      throw explain(error);
    }

    if (response.promptFeedback?.blockReason) {
      throw new UserFacingError("The model declined this request. Try rephrasing it.");
    }
    const finish = response.candidates?.[0]?.finishReason;
    if (finish === FinishReason.SAFETY || finish === FinishReason.PROHIBITED_CONTENT) {
      throw new UserFacingError("The model declined this request. Try rephrasing it.");
    }
    if (finish === FinishReason.MAX_TOKENS) {
      throw new UserFacingError("The answer was cut off. Try a shorter request.");
    }

    const parsed = parseJson(schema, response.text);
    if (parsed) return parsed;
  }

  throw new UserFacingError("The model did not return the expected format. Try again.");
}

/**
 * Asks Gemini for JSON that must match `schema`. Free models are often overloaded, so when
 * one cannot answer the next one is tried, and the model that really answered is returned.
 */
export async function generateJsonWithGemini<T>(
  prompt: { system: string; user: string },
  schema: z.ZodType<T>,
  maxOutputTokens = 8192,
): Promise<{ output: T; model: string }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new UserFacingError("GEMINI_API_KEY is not set");
  // A short timeout per model, so a stuck model hands over to the next one quickly.
  client ??= new GoogleGenAI({ apiKey, httpOptions: { timeout: 60_000 } });

  const { result, model } = await tryModels(matcherModels("gemini"), (name) =>
    generateWith(name, prompt, schema, maxOutputTokens),
  );
  return { output: result, model };
}

/** The job matcher's call: the tailored content, as MatchOutputSchema. */
export function generateWithGemini(prompt: {
  system: string;
  user: string;
}): Promise<{ output: MatchOutput; model: string }> {
  return generateJsonWithGemini(prompt, MatchOutputSchema, 8192);
}

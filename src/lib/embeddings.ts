import { ApiError, GoogleGenAI } from "@google/genai";
import { z } from "zod";

import { embeddingModel, embeddingProvider } from "./ai-config";
import { UserFacingError } from "./matcher/errors";

// No "server-only" here: the embedding script runs outside Next.js and imports this file.
// Keys are read from the environment and are only sent to the provider that owns them.

export const EMBEDDING_DIMENSIONS = 1536; // must match vector(1536) in the schema

const OpenAiResponse = z.object({
  data: z.array(z.object({ index: z.number(), embedding: z.array(z.number()) })),
});

async function embedWithOpenAi(inputs: string[]): Promise<number[][]> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new UserFacingError("OPENAI_API_KEY is not set");

  const response = await fetch("https://api.openai.com/v1/embeddings", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: embeddingModel("openai"),
      input: inputs,
      dimensions: EMBEDDING_DIMENSIONS,
    }),
    signal: AbortSignal.timeout(30_000),
  });

  if (!response.ok) {
    // The response body can echo request details, so only the status is reported.
    throw new UserFacingError(`The embeddings service returned HTTP ${response.status}`);
  }

  const parsed = OpenAiResponse.parse(await response.json());
  return parsed.data.sort((a, b) => a.index - b.index).map((item) => item.embedding);
}

function geminiProblem(error: unknown): Error {
  if (error instanceof ApiError) {
    if (error.status === 429) {
      return new UserFacingError(
        "The free Gemini quota is used up for now. Wait a while and try again (daily quota resets at midnight Pacific time).",
      );
    }
    if (error.status === 404) {
      return new UserFacingError(
        "The embedding model was not found for your key. Run `npm run ai:models` and set EMBEDDING_MODEL.",
      );
    }
    if (error.status === 400 || error.status === 401 || error.status === 403) {
      return new UserFacingError("Gemini rejected the request. Check GEMINI_API_KEY.");
    }
    return new UserFacingError(`The embeddings service returned HTTP ${error.status}`);
  }
  return error instanceof Error ? error : new Error("Embedding request failed");
}

async function embedWithGemini(inputs: string[]): Promise<number[][]> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new UserFacingError("GEMINI_API_KEY is not set");
  const ai = new GoogleGenAI({ apiKey, httpOptions: { timeout: 60_000 } });

  // One request per text. gemini-embedding-2 treats a list of texts as ONE piece of
  // content and returns a single vector for all of them, which breaks the one-to-one match.
  const vectors: number[][] = [];
  for (const input of inputs) {
    try {
      const result = await ai.models.embedContent({
        model: embeddingModel("gemini"),
        contents: input,
        config: { outputDimensionality: EMBEDDING_DIMENSIONS },
      });
      vectors.push(result.embeddings?.[0]?.values ?? []);
    } catch (error) {
      throw geminiProblem(error);
    }
  }
  return vectors;
}

/**
 * One vector per input. Vectors from different providers cannot be compared, so after
 * changing provider or model, run `npm run db:embed` again.
 */
export async function embedTexts(inputs: string[]): Promise<number[][]> {
  if (inputs.length === 0) return [];

  const vectors =
    embeddingProvider() === "gemini"
      ? await embedWithGemini(inputs)
      : await embedWithOpenAi(inputs);

  if (
    vectors.length !== inputs.length ||
    vectors.some((v) => v.length !== EMBEDDING_DIMENSIONS)
  ) {
    throw new Error("The embeddings service returned an unexpected shape");
  }
  return vectors;
}

/** pgvector's text format: "[0.1,0.2,...]". */
export function toVectorLiteral(vector: number[]): string {
  return `[${vector.join(",")}]`;
}

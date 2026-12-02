// Which AI services the matcher uses. No "server-only": the embedding script imports this too.
// A provider is chosen with an environment variable, or else by which API key is present.

export type GenerationProvider = "gemini" | "anthropic";
export type EmbeddingProvider = "gemini" | "openai";

// The first model is tried first. For Gemini, the later ones are used when it is overloaded.
// Free-tier availability changes; `npm run ai:models` shows what your key can use.
const DEFAULT_MODELS = {
  gemini: ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3.8-flash"],
  anthropic: ["claude-opus-5-5"],
} as const;

const DEFAULT_EMBEDDING_MODELS = {
  gemini: "gemini-embedding-2",
  openai: "text-embedding-3-small",
} as const;

type Env = Record<string, string | undefined>;

export function generationProvider(env: Env = process.env): GenerationProvider {
  if (env.MATCHER_PROVIDER === "gemini" || env.MATCHER_PROVIDER === "anthropic") {
    return env.MATCHER_PROVIDER;
  }
  return env.GEMINI_API_KEY || !env.ANTHROPIC_API_KEY ? "gemini" : "anthropic";
}

export function embeddingProvider(env: Env = process.env): EmbeddingProvider {
  if (env.EMBEDDING_PROVIDER === "gemini" || env.EMBEDDING_PROVIDER === "openai") {
    return env.EMBEDDING_PROVIDER;
  }
  return env.GEMINI_API_KEY || !env.OPENAI_API_KEY ? "gemini" : "openai";
}

/** Models to try in order. MATCHER_MODEL, if set, goes first. */
export function matcherModels(
  provider: GenerationProvider = generationProvider(),
  env: Env = process.env,
): string[] {
  const chosen = env.MATCHER_MODEL ? [env.MATCHER_MODEL] : [];
  return [...new Set([...chosen, ...DEFAULT_MODELS[provider]])];
}

export function matcherModel(
  provider: GenerationProvider = generationProvider(),
  env: Env = process.env,
): string {
  return matcherModels(provider, env)[0]!;
}

export function embeddingModel(
  provider: EmbeddingProvider = embeddingProvider(),
  env: Env = process.env,
): string {
  return env.EMBEDDING_MODEL || DEFAULT_EMBEDDING_MODELS[provider];
}

import { describe, expect, it } from "vitest";

import {
  matcherModels,
  embeddingModel,
  embeddingProvider,
  generationProvider,
  matcherModel,
} from "./ai-config";

describe("generationProvider", () => {
  it("uses Gemini when its key is set, even if an Anthropic key is too", () => {
    expect(generationProvider({ GEMINI_API_KEY: "g", ANTHROPIC_API_KEY: "a" })).toBe(
      "gemini",
    );
  });

  it("uses Anthropic only when that is the only key", () => {
    expect(generationProvider({ ANTHROPIC_API_KEY: "a" })).toBe("anthropic");
  });

  it("defaults to Gemini when no key is set, so the free route is the first choice", () => {
    expect(generationProvider({})).toBe("gemini");
  });

  it("lets MATCHER_PROVIDER decide", () => {
    expect(
      generationProvider({ MATCHER_PROVIDER: "anthropic", GEMINI_API_KEY: "g" }),
    ).toBe("anthropic");
    expect(
      generationProvider({ MATCHER_PROVIDER: "nonsense", ANTHROPIC_API_KEY: "a" }),
    ).toBe("anthropic");
  });
});

describe("embeddingProvider", () => {
  it("prefers Gemini, falls back to OpenAI when only that key exists", () => {
    expect(embeddingProvider({ GEMINI_API_KEY: "g", OPENAI_API_KEY: "o" })).toBe(
      "gemini",
    );
    expect(embeddingProvider({ OPENAI_API_KEY: "o" })).toBe("openai");
    expect(embeddingProvider({})).toBe("gemini");
  });

  it("lets EMBEDDING_PROVIDER decide", () => {
    expect(embeddingProvider({ EMBEDDING_PROVIDER: "openai", GEMINI_API_KEY: "g" })).toBe(
      "openai",
    );
  });
});

describe("matcherModels", () => {
  it("lists fallbacks for Gemini and a single model for Claude", () => {
    expect(matcherModels("gemini", {}).length).toBeGreaterThan(1);
    expect(matcherModels("anthropic", {})).toEqual(["claude-opus-5-5"]);
  });

  it("puts MATCHER_MODEL first without repeating it", () => {
    const [first, ...rest] = matcherModels("gemini", {});
    expect(matcherModels("gemini", { MATCHER_MODEL: "mine" })[0]).toBe("mine");
    expect(matcherModels("gemini", { MATCHER_MODEL: first })).toEqual([first, ...rest]);
  });
});

describe("model names", () => {
  it("uses the override, else a default for the provider", () => {
    expect(matcherModel("anthropic", {})).toBe("claude-opus-5-5");
    expect(matcherModel("gemini", {})).toMatch(/^gemini-/);
    expect(matcherModel("gemini", { MATCHER_MODEL: "my-model" })).toBe("my-model");
    expect(embeddingModel("openai", {})).toBe("text-embedding-3-small");
    expect(embeddingModel("gemini", { EMBEDDING_MODEL: "x" })).toBe("x");
  });
});

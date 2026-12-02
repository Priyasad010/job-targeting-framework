import { beforeEach, describe, expect, it, vi } from "vitest";

const embedContent = vi.fn();

vi.mock("@google/genai", () => ({
  ApiError: class ApiError extends Error {
    status = 0;
  },
  GoogleGenAI: class {
    models = { embedContent };
  },
}));

import { EMBEDDING_DIMENSIONS, embedTexts } from "./embeddings";

const vector = () => Array.from({ length: EMBEDDING_DIMENSIONS }, () => 0.1);

describe("embedTexts with Gemini", () => {
  beforeEach(() => {
    embedContent.mockReset();
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubEnv("EMBEDDING_PROVIDER", "gemini");
  });

  it("makes one request per text, so every text gets its own vector", async () => {
    // gemini-embedding-2 answers a list of texts with a single vector, so a list is never sent.
    embedContent.mockImplementation(async () => ({ embeddings: [{ values: vector() }] }));

    const result = await embedTexts(["a", "b", "c"]);

    expect(result).toHaveLength(3);
    expect(embedContent).toHaveBeenCalledTimes(3);
    for (const call of embedContent.mock.calls) {
      expect(typeof call[0].contents).toBe("string");
      expect(call[0].config.outputDimensionality).toBe(EMBEDDING_DIMENSIONS);
    }
  });

  it("rejects a vector of the wrong size", async () => {
    embedContent.mockResolvedValue({ embeddings: [{ values: [1, 2, 3] }] });
    await expect(embedTexts(["a"])).rejects.toThrow("unexpected shape");
  });

  it("returns nothing for no input without calling the service", async () => {
    expect(await embedTexts([])).toEqual([]);
    expect(embedContent).not.toHaveBeenCalled();
  });
});

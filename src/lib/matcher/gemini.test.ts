import { describe, expect, it, vi } from "vitest";

// gemini.ts imports "server-only", which only works inside Next.js.
vi.mock("server-only", () => ({}));

import { output } from "./fixtures";
import { UserFacingError } from "./errors";
import { matchJsonSchema, ModelSkippedError, parseModelJson, tryModels } from "./gemini";

describe("matchJsonSchema", () => {
  it("is plain JSON Schema that asks for the four parts of the answer", () => {
    const schema = matchJsonSchema();
    expect(schema.$schema).toBeUndefined();
    expect(schema.type).toBe("object");
    expect(schema.required).toEqual(
      expect.arrayContaining(["requirements", "summary", "bullets", "coverLetter"]),
    );
  });

  it("uses none of the keywords that structured outputs do not support", () => {
    const text = JSON.stringify(matchJsonSchema());
    for (const keyword of ["minLength", "maxLength", "uniqueItems", "minProperties"]) {
      expect(text).not.toContain(`"${keyword}"`);
    }
  });
});

describe("parseModelJson", () => {
  it("accepts JSON that matches the schema", () => {
    expect(parseModelJson(JSON.stringify(output()))).toEqual(output());
  });

  it("rejects text that is not JSON, empty text and the wrong shape", () => {
    expect(parseModelJson("Sure! Here is your CV")).toBeNull();
    expect(parseModelJson("")).toBeNull();
    expect(parseModelJson(undefined)).toBeNull();
    expect(parseModelJson(JSON.stringify({ bullets: "none" }))).toBeNull();
  });
});

describe("tryModels", () => {
  const busy = () => new ModelSkippedError("busy", "HTTP 503");

  it("uses the first model that answers and says which one it was", async () => {
    const call = vi.fn(async (model: string) => `answer from ${model}`);
    expect(await tryModels(["a", "b"], call)).toEqual({
      result: "answer from a",
      model: "a",
    });
    expect(call).toHaveBeenCalledTimes(1);
  });

  it("moves to the next model when one is busy, out of quota or missing", async () => {
    for (const reason of ["busy", "quota", "missing"] as const) {
      const call = vi.fn(async (model: string) => {
        if (model === "a") throw new ModelSkippedError(reason, "skip");
        return "ok";
      });
      expect((await tryModels(["a", "b"], call)).model).toBe("b");
    }
  });

  it("does not hide other errors by trying more models", async () => {
    const call = vi.fn(async () => {
      throw new UserFacingError("declined");
    });
    await expect(tryModels(["a", "b"], call)).rejects.toThrow("declined");
    expect(call).toHaveBeenCalledTimes(1);
  });

  it("explains why when every model failed", async () => {
    await expect(
      tryModels(["a", "b"], async () => {
        throw busy();
      }),
    ).rejects.toThrow(/overloaded/);

    await expect(
      tryModels(["a"], async () => {
        throw new ModelSkippedError("missing", "HTTP 404");
      }),
    ).rejects.toThrow(/ai:models/);

    await expect(
      tryModels(["a", "b"], async () => {
        throw new ModelSkippedError("quota", "HTTP 429");
      }),
    ).rejects.toThrow(/quota/);
  });
});

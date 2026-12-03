import { describe, expect, it } from "vitest";

import {
  askEnabled,
  askLimits,
  clientIp,
  dayKey,
  normaliseQuestion,
  questionIsValid,
  questionKey,
  visitorKey,
} from "./limits";

const headers = (values: Record<string, string>) => ({
  get: (name: string) => values[name.toLowerCase()] ?? null,
});

describe("questions", () => {
  it("collapses spaces so the same question looks the same", () => {
    expect(normaliseQuestion("  Which \n project   used Docker? ")).toBe(
      "Which project used Docker?",
    );
  });

  it("accepts 3 to 300 characters", () => {
    expect(questionIsValid("hi")).toBe(false);
    expect(questionIsValid("why")).toBe(true);
    expect(questionIsValid("x".repeat(300))).toBe(true);
    expect(questionIsValid("x".repeat(301))).toBe(false);
  });

  it("gives one key per question, ignoring capital letters", () => {
    expect(questionKey("Docker?")).toBe(questionKey("docker?"));
    expect(questionKey("Docker?")).not.toBe(questionKey("Node.js?"));
    expect(questionKey("Docker?")).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe("visitors", () => {
  it("hashes the address with the secret, so the address is never kept", () => {
    const key = visitorKey("203.0.113.9", "secret");
    expect(key).toMatch(/^[0-9a-f]{64}$/);
    expect(key).not.toContain("203");
    expect(visitorKey("203.0.113.9", "secret")).toBe(key);
    expect(visitorKey("203.0.113.10", "secret")).not.toBe(key);
    expect(visitorKey("203.0.113.9", "other")).not.toBe(key);
  });

  it("reads the first forwarded address, then falls back", () => {
    expect(clientIp(headers({ "x-forwarded-for": "198.51.100.7, 10.0.0.1" }))).toBe(
      "198.51.100.7",
    );
    expect(clientIp(headers({ "x-real-ip": "198.51.100.8" }))).toBe("198.51.100.8");
    expect(clientIp(headers({}))).toBe("unknown");
  });

  it("names the day in UTC", () => {
    expect(dayKey(new Date("2026-12-03T23:59:59Z"))).toBe("2026-12-03");
    expect(dayKey(new Date("2026-12-04T00:00:01Z"))).toBe("2026-12-04");
  });
});

describe("settings", () => {
  it("defaults to 8 a visitor and 120 in total, and accepts whole numbers", () => {
    expect(askLimits({})).toEqual({ perVisitor: 8, total: 120 });
    expect(askLimits({ ASK_LIMIT_PER_VISITOR: "3", ASK_LIMIT_TOTAL: "50" })).toEqual({
      perVisitor: 3,
      total: 50,
    });
    expect(askLimits({ ASK_LIMIT_PER_VISITOR: "abc", ASK_LIMIT_TOTAL: "-5" })).toEqual({
      perVisitor: 8,
      total: 120,
    });
  });

  it("is on only when the chosen AI services have keys", () => {
    expect(askEnabled({})).toBe(false);
    expect(askEnabled({ GEMINI_API_KEY: "k" })).toBe(true);
    expect(askEnabled({ GEMINI_API_KEY: "k", ASK_ENABLED: "false" })).toBe(false);
    // Claude writes, but the search still needs an embedding key.
    expect(askEnabled({ ANTHROPIC_API_KEY: "k", MATCHER_PROVIDER: "anthropic" })).toBe(
      false,
    );
    expect(
      askEnabled({
        ANTHROPIC_API_KEY: "k",
        OPENAI_API_KEY: "o",
        MATCHER_PROVIDER: "anthropic",
        EMBEDDING_PROVIDER: "openai",
      }),
    ).toBe(true);
  });
});

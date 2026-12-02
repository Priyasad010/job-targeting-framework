import { describe, expect, it } from "vitest";

import { createToken, safeEqual, verifyToken } from "./session-token";

const secret = "a-long-test-secret-value";

describe("session token", () => {
  it("accepts a fresh token", () => {
    const token = createToken(secret, 2_000);
    expect(verifyToken(secret, token, 1_000)).toBe(true);
  });

  it("rejects an expired token", () => {
    expect(verifyToken(secret, createToken(secret, 1_000), 1_001)).toBe(false);
  });

  it("rejects a token signed with another secret or edited expiry", () => {
    const token = createToken(secret, 2_000);
    expect(verifyToken("another-secret-value-here", token, 1_000)).toBe(false);
    const [, signature] = token.split(".");
    expect(verifyToken(secret, `9999999.${signature}`, 1_000)).toBe(false);
  });

  it("rejects missing or malformed tokens", () => {
    expect(verifyToken(secret, undefined, 0)).toBe(false);
    expect(verifyToken(secret, "", 0)).toBe(false);
    expect(verifyToken(secret, "1.2.3", 0)).toBe(false);
    expect(verifyToken(secret, "abc", 0)).toBe(false);
  });
});

describe("safeEqual", () => {
  it("compares strings of any length", () => {
    expect(safeEqual("code", "code")).toBe(true);
    expect(safeEqual("code", "codes")).toBe(false);
    expect(safeEqual("", "x")).toBe(false);
  });
});

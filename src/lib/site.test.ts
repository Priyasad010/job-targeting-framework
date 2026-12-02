import { describe, expect, it } from "vitest";

import { siteUrl } from "./site";

describe("siteUrl", () => {
  it("prefers SITE_URL and drops a trailing slash", () => {
    expect(
      siteUrl({
        SITE_URL: "https://me.example/",
        VERCEL_PROJECT_PRODUCTION_URL: "x.vercel.app",
      }),
    ).toBe("https://me.example");
  });

  it("uses the address Vercel provides", () => {
    expect(siteUrl({ VERCEL_PROJECT_PRODUCTION_URL: "me.vercel.app" })).toBe(
      "https://me.vercel.app",
    );
  });

  it("falls back to localhost", () => {
    expect(siteUrl({})).toBe("http://localhost:3000");
  });
});

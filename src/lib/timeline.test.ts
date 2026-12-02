import { describe, expect, it } from "vitest";

import { buildTimeline, startYear } from "./timeline";

describe("startYear", () => {
  it("reads the first year in a period", () => {
    expect(startYear("2025 - 2026")).toBe(2025);
    expect(startYear("2022 - 2027 (Expected)")).toBe(2022);
    expect(startYear("Spring")).toBeNull();
  });
});

describe("buildTimeline", () => {
  const timeline = buildTimeline({
    experiences: [
      {
        role: "Intern",
        organization: "Acme",
        period: "2025 - 2026",
        highlights: ["Did X."],
        roleTags: ["backend"],
      },
    ],
    education: [
      {
        degree: "BSc",
        institution: "Uni",
        period: "2022 - 2027 (Expected)",
        details: [],
        roleTags: [],
      },
      {
        degree: "A/L",
        institution: "School",
        period: "2019 - 2020",
        details: [],
        roleTags: [],
      },
    ],
    credentials: [
      {
        title: "Azure",
        issuer: "MS",
        issueDate: new Date("2026-10-22"),
        roleTags: ["devops"],
      },
      { title: "Excel", issuer: "MS", issueDate: new Date("2026-01-08"), roleTags: [] },
      { title: "Python", issuer: "UoM", issueDate: new Date("2025-03-01"), roleTags: [] },
    ],
  });

  it("lists years newest first", () => {
    expect(timeline.map((t) => t.year)).toEqual([2026, 2025, 2022, 2019]);
  });

  it("bundles a year's certificates into one entry, newest first", () => {
    const entry = timeline[0]!.entries[0]!;
    expect(entry.kind).toBe("certificates");
    expect(entry.title).toBe("2 certificates");
    expect(entry.items.map((i) => i.title)).toEqual(["Azure", "Excel"]);
    expect(entry.items[0]?.date).toBe("Oct 2026");
    expect(entry.items[0]?.roleTags).toEqual(["devops"]);
  });

  it("puts work and study before certificates within the same year", () => {
    expect(timeline[1]!.entries.map((e) => e.kind)).toEqual([
      "experience",
      "certificates",
    ]);
  });

  it("puts entries with no readable year last", () => {
    const withUnknown = buildTimeline({
      experiences: [
        { role: "R", organization: "O", period: "ongoing", highlights: [], roleTags: [] },
      ],
      education: [],
      credentials: [
        { title: "C", issuer: "I", issueDate: new Date("2024-05-05"), roleTags: [] },
      ],
    });
    expect(withUnknown.map((t) => t.year)).toEqual([2024, null]);
  });
});

import { describe, expect, it } from "vitest";

import { computeScore } from "../matcher/validate";
import { demoMatch } from "./example";

// The demo is a file that is shown to the public, so it must satisfy the same rules as a
// live result: it cites only records it lists, and its score is the computed one.

describe("demo match", () => {
  const { payload } = demoMatch;
  const listed = new Set(payload.records.map((record) => record.id));
  const claims = [
    ...(payload.summary ? [payload.summary] : []),
    ...payload.bullets,
    ...payload.coverLetter,
  ];

  it("has a score that matches its requirements", () => {
    expect(demoMatch.matchScore).toBe(computeScore(payload.requirements));
  });

  it("cites only records that are listed, never a placeholder", () => {
    expect(claims.length).toBeGreaterThan(0);
    for (const claim of claims) {
      expect(claim.sourceIds.length).toBeGreaterThan(0);
      for (const id of claim.sourceIds) {
        expect(listed.has(id)).toBe(true);
        expect(id.startsWith("placeholder-")).toBe(false);
      }
    }
  });

  it("gives evidence for every requirement it marks as met or partly met", () => {
    for (const requirement of payload.requirements) {
      if (requirement.status !== "missing") {
        expect(requirement.evidenceIds.length).toBeGreaterThan(0);
        expect(requirement.evidenceIds.every((id) => listed.has(id))).toBe(true);
      }
    }
  });

  it("does not contain a full job description or an unlabelled real company", () => {
    expect(demoMatch.jobSummary.length).toBeLessThan(1200);
    if (demoMatch.source === "sample") expect(demoMatch.model).toBeNull();
  });
});

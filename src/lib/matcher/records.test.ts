import { describe, expect, it } from "vitest";

import { projectToEvidence } from "./records";

const base = {
  id: "project-x",
  title: "X",
  slug: "x",
  summary: "Summary. My part: the admin hub.",
  architectureNotes: null,
  techStack: ["React", "FastAPI"],
};

describe("projectToEvidence", () => {
  it("marks the technologies of a group project as the team's, not the candidate's", () => {
    const facts = projectToEvidence({ ...base, metrics: { teamSize: 4 } }).facts;
    expect(facts).toContain("Team technologies");
    expect(facts).toContain("My part");
    expect(facts).toContain("React, FastAPI");
  });

  it("lists a personal project's technologies plainly", () => {
    const facts = projectToEvidence({ ...base, metrics: {} }).facts;
    expect(facts).toContain("Technologies: React, FastAPI");
    expect(facts).not.toContain("Team technologies");
  });
});

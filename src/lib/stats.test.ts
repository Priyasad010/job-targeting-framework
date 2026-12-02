import { describe, expect, it } from "vitest";

import { buildStats } from "./stats";

describe("buildStats", () => {
  it("counts projects, distinct technologies, certificates and unit tests", () => {
    const stats = buildStats({
      certificates: 9,
      projects: [
        { techStack: ["Node.js", "React"], metrics: { unitTests: 169 } },
        { techStack: ["node.js", "Docker", " "], metrics: { teamSize: 4 } },
      ],
    });
    expect(stats).toEqual({
      projects: 2,
      technologies: 3,
      certificates: 9,
      unitTests: 169,
    });
  });

  it("is all zeros for no records and ignores metrics that are not numbers", () => {
    expect(buildStats({ certificates: 0, projects: [] })).toEqual({
      projects: 0,
      technologies: 0,
      certificates: 0,
      unitTests: 0,
    });
    expect(
      buildStats({
        certificates: 0,
        projects: [{ techStack: [], metrics: { unitTests: "many" } }],
      }).unitTests,
    ).toBe(0);
  });
});

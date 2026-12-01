import { describe, expect, it } from "vitest";

import { diagramPaths, externalUrl } from "./links";
import { parseMetrics } from "./metrics";
import { ROLES } from "./roles";
import { buildSkillMatrix, type SkillSource } from "./skills";

function project(slug: string, extra: Partial<SkillSource> = {}): SkillSource {
  return {
    slug,
    title: slug,
    techStack: [],
    roleTags: [],
    repoUrl: null,
    liveUrl: null,
    diagramUrls: [],
    metrics: {},
    ...extra,
  };
}

const projects = [
  project("api", { techStack: ["Node.js", "PostgreSQL"], metrics: { teamSize: 4 } }),
  project("ops", { techStack: ["Docker", "node.js"], roleTags: ["devops"] }),
];

describe("buildSkillMatrix", () => {
  it("lists only skills found in a project, each with evidence", () => {
    const rows = buildSkillMatrix(projects, null);
    expect(rows.map((r) => r.skill).sort()).toEqual(["Docker", "Node.js", "PostgreSQL"]);
    expect(rows.every((r) => r.evidence.length > 0)).toBe(true);
  });

  it("merges spellings that differ only by case", () => {
    const node = buildSkillMatrix(projects, null).find((r) => r.skill === "Node.js");
    expect(node?.evidence.map((e) => e.slug)).toEqual(["api", "ops"]);
  });

  it("puts skills and evidence for the role first", () => {
    const rows = buildSkillMatrix(projects, ROLES[0]);
    expect(rows.map((r) => [r.skill, r.matchesRole])).toEqual([
      ["Node.js", true],
      ["Docker", true],
      ["PostgreSQL", false],
    ]);
    expect(rows[0]?.evidence[0]?.slug).toBe("ops");
  });

  it("marks evidence that comes from a group project", () => {
    const rows = buildSkillMatrix(projects, null);
    const postgres = rows.find((r) => r.skill === "PostgreSQL");
    expect(postgres?.evidence[0]?.isGroup).toBe(true);
  });
});

describe("validation of database values", () => {
  it("keeps only numeric metrics", () => {
    expect(parseMetrics({ unitTests: 5, note: "many", bad: Number.NaN })).toEqual([
      { key: "unitTests", label: "Unit tests", value: 5 },
    ]);
    expect(parseMetrics([1, 2])).toEqual([]);
    expect(parseMetrics(null)).toEqual([]);
  });

  it("rejects unsafe links and diagram paths", () => {
    expect(externalUrl("javascript:alert(1)")).toBeNull();
    expect(externalUrl("not a url")).toBeNull();
    expect(externalUrl("https://example.com")).toBe("https://example.com");
    expect(
      diagramPaths(["/diagrams/a-b.svg", "/diagrams/../x.svg", "https://x.test/a.svg"]),
    ).toEqual(["/diagrams/a-b.svg"]);
  });
});

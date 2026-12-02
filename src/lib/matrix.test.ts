import { describe, expect, it } from "vitest";

import { buildEvidenceMatrix } from "./matrix";
import { ROLES } from "./roles";

const devops = ROLES[0];

const input = {
  projects: [
    {
      id: "p-api",
      slug: "api",
      title: "API",
      techStack: ["Node.js", "PostgreSQL"],
      roleTags: ["backend"],
    },
    {
      id: "p-ops",
      slug: "ops",
      title: "Ops",
      techStack: ["Docker", "node.js"],
      roleTags: ["devops"],
    },
  ],
  experiences: [
    {
      id: "e-1",
      role: "Intern",
      organization: "Acme",
      highlights: ["Wrote Node.js services."],
      roleTags: ["backend"],
    },
    {
      id: "e-2",
      role: "Designer",
      organization: "Club",
      highlights: ["Made posters."],
      roleTags: [],
    },
  ],
  credentials: [
    { id: "c-1", title: "Node.js Basics", issuer: "School", roleTags: [] },
    { id: "c-2", title: "Excel", issuer: "School", roleTags: [] },
  ],
  role: null,
};

describe("buildEvidenceMatrix", () => {
  it("lists each technology once and merges spellings that differ only by case", () => {
    const { rows } = buildEvidenceMatrix(input);
    expect(rows.map((r) => r.skill).sort()).toEqual(["Docker", "Node.js", "PostgreSQL"]);
  });

  it("shows an internship or certificate only when its own text names the skill", () => {
    const { sources } = buildEvidenceMatrix(input);
    expect(sources.map((s) => s.id)).toEqual(["p-api", "p-ops", "e-1", "c-1"]);
    // The designer and the Excel course name no skill, so they are not columns.
  });

  it("marks which sources prove which skill", () => {
    const { sources, rows } = buildEvidenceMatrix(input);
    const node = rows.find((r) => r.skill === "Node.js")!;
    expect(sources.filter((_, i) => node.proven[i]).map((s) => s.id)).toEqual([
      "p-api",
      "p-ops",
      "e-1",
      "c-1",
    ]);
    expect(node.evidenceCount).toBe(4);
  });

  it("gives projects a page and the rest none", () => {
    const { sources } = buildEvidenceMatrix(input);
    expect(sources.find((s) => s.id === "p-api")?.href).toBe("/projects/api");
    expect(sources.find((s) => s.id === "e-1")?.href).toBeNull();
  });

  it("puts skills proven by role-matching work first and flags them", () => {
    const { rows, sources } = buildEvidenceMatrix({ ...input, role: devops });
    expect(rows[0]?.matchesRole).toBe(true);
    expect(rows.at(-1)?.matchesRole).toBe(false);
    expect(sources.find((s) => s.id === "p-ops")?.matchesRole).toBe(true);
    // Within projects, the role-matching one comes first.
    expect(sources.filter((s) => s.kind === "project")[0]?.id).toBe("p-ops");
  });

  it("is empty when there are no projects", () => {
    expect(buildEvidenceMatrix({ ...input, projects: [] }).rows).toEqual([]);
  });
});

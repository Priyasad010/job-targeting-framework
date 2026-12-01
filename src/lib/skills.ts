import { diagramPaths, externalUrl } from "./links";
import { isGroupProject } from "./metrics";
import { matchesRole, type Role } from "./roles";

export type SkillSource = {
  slug: string;
  title: string;
  techStack: string[];
  roleTags: string[];
  repoUrl: string | null;
  liveUrl: string | null;
  diagramUrls: string[];
  metrics: unknown;
};

export type Evidence = {
  slug: string;
  title: string;
  repoUrl: string | null;
  liveUrl: string | null;
  hasDiagram: boolean;
  isGroup: boolean;
  matchesRole: boolean;
};

export type SkillRow = { skill: string; matchesRole: boolean; evidence: Evidence[] };

/**
 * Builds one row per technology, taken only from project tech stacks, so every skill
 * has at least one project as evidence. Skills used in role-matching work come first.
 */
export function buildSkillMatrix(projects: SkillSource[], role: Role | null): SkillRow[] {
  const rows = new Map<string, SkillRow>();

  for (const project of projects) {
    const evidence: Evidence = {
      slug: project.slug,
      title: project.title,
      repoUrl: externalUrl(project.repoUrl),
      liveUrl: externalUrl(project.liveUrl),
      hasDiagram: diagramPaths(project.diagramUrls).length > 0,
      isGroup: isGroupProject(project.metrics),
      matchesRole: role ? matchesRole(project, role) : false,
    };

    for (const skill of project.techStack) {
      const key = skill.trim().toLowerCase();
      if (!key) continue;

      const row = rows.get(key) ?? {
        skill: skill.trim(),
        matchesRole: false,
        evidence: [],
      };
      if (!row.evidence.some((item) => item.slug === project.slug)) {
        row.evidence.push(evidence);
        row.matchesRole ||= evidence.matchesRole;
      }
      rows.set(key, row);
    }
  }

  const result = [...rows.values()];
  for (const row of result) {
    row.evidence.sort((a, b) => Number(b.matchesRole) - Number(a.matchesRole));
  }

  return result.sort(
    (a, b) =>
      Number(b.matchesRole) - Number(a.matchesRole) ||
      b.evidence.length - a.evidence.length ||
      a.skill.localeCompare(b.skill),
  );
}

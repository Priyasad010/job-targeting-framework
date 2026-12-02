import { mentions } from "./matcher/validate";
import { matchesRole, type Role } from "./roles";

export type MatrixSource = {
  id: string;
  kind: "project" | "experience" | "credential";
  title: string;
  /** Where the source can be opened. Only projects have a page. */
  href: string | null;
  matchesRole: boolean;
};

export type MatrixRow = {
  skill: string;
  matchesRole: boolean;
  /** One entry per source, in the same order as `sources`. */
  proven: boolean[];
  evidenceCount: number;
};

export type EvidenceMatrix = { sources: MatrixSource[]; rows: MatrixRow[] };

type ProjectInput = {
  id: string;
  slug: string;
  title: string;
  techStack: string[];
  roleTags: string[];
};
type ExperienceInput = {
  id: string;
  role: string;
  organization: string;
  highlights: string[];
  roleTags: string[];
};
type CredentialInput = { id: string; title: string; issuer: string; roleTags: string[] };

/**
 * Which technology is shown by which record. A project proves a skill when it lists it.
 * An internship or a certificate counts only when its own text names the skill (exact
 * spelling and case), so nothing is guessed. Records that show no skill are left out.
 */
export function buildEvidenceMatrix(input: {
  projects: ProjectInput[];
  experiences: ExperienceInput[];
  credentials: CredentialInput[];
  role: Role | null;
}): EvidenceMatrix {
  const { role } = input;

  const skills = new Map<string, string>();
  for (const project of input.projects) {
    for (const tech of project.techStack) {
      const key = tech.trim().toLowerCase();
      if (key && !skills.has(key)) skills.set(key, tech.trim());
    }
  }

  const candidates: (MatrixSource & { has: (skill: string) => boolean })[] = [
    ...input.projects.map((project) => {
      const own = new Set(project.techStack.map((tech) => tech.trim().toLowerCase()));
      return {
        id: project.id,
        kind: "project" as const,
        title: project.title,
        href: `/projects/${project.slug}${role ? `?role=${role.id}` : ""}`,
        matchesRole: role ? matchesRole(project, role) : false,
        has: (skill: string) => own.has(skill.toLowerCase()),
      };
    }),
    ...input.experiences.map((experience) => {
      const text = `${experience.role}. ${experience.highlights.join(" ")}`;
      return {
        id: experience.id,
        kind: "experience" as const,
        title: `${experience.role}, ${experience.organization}`,
        href: null,
        matchesRole: role ? matchesRole(experience, role) : false,
        has: (skill: string) => mentions(text, skill, true),
      };
    }),
    ...input.credentials.map((credential) => ({
      id: credential.id,
      kind: "credential" as const,
      title: credential.title,
      href: null,
      matchesRole: role ? matchesRole(credential, role) : false,
      has: (skill: string) => mentions(credential.title, skill, true),
    })),
  ];

  const used = candidates.filter(
    (source) =>
      source.kind === "project" ||
      [...skills.values()].some((skill) => source.has(skill)),
  );

  const kindOrder = { project: 0, experience: 1, credential: 2 } as const;
  const sources = [...used].sort(
    (a, b) =>
      kindOrder[a.kind] - kindOrder[b.kind] ||
      Number(b.matchesRole) - Number(a.matchesRole),
  );

  const rows = [...skills.values()]
    .map((skill) => {
      const proven = sources.map((source) => source.has(skill));
      return {
        skill,
        proven,
        evidenceCount: proven.filter(Boolean).length,
        matchesRole: sources.some((source, index) => proven[index] && source.matchesRole),
      };
    })
    .filter((row) => row.evidenceCount > 0)
    .sort(
      (a, b) =>
        Number(b.matchesRole) - Number(a.matchesRole) ||
        b.evidenceCount - a.evidenceCount ||
        a.skill.localeCompare(b.skill),
    );

  return {
    sources: sources.map(({ id, kind, title, href, matchesRole: matched }) => ({
      id,
      kind,
      title,
      href,
      matchesRole: matched,
    })),
    rows,
  };
}

// No "server-only" here: the embedding script runs outside Next.js and imports this file.
import { isGroupProject, parseMetrics } from "../metrics";

export type EvidenceKind = "project" | "credential" | "experience";

/** A verified database record, in the shape the matcher and the PDF builders use. */
export type EvidenceRecord = {
  id: string;
  kind: EvidenceKind;
  title: string;
  /** Organization for experience, issuer for credentials. */
  subtitle: string | null;
  /** Period for experience, ISO date for credentials. */
  period: string | null;
  slug: string | null;
  techStack: string[];
  /** What the model sees and what is embedded. Contains no id. */
  facts: string;
};

export const PLACEHOLDER_PREFIX = "placeholder-";

export function isPlaceholderId(id: string): boolean {
  return id.startsWith(PLACEHOLDER_PREFIX);
}

type ProjectRow = {
  id: string;
  title: string;
  slug: string;
  summary: string;
  architectureNotes: string | null;
  techStack: string[];
  metrics: unknown;
};

type CredentialRow = {
  id: string;
  title: string;
  issuer: string;
  issueDate: Date;
};

type ExperienceRow = {
  id: string;
  role: string;
  organization: string;
  period: string;
  highlights: string[];
};

export function projectToEvidence(row: ProjectRow): EvidenceRecord {
  const metrics = parseMetrics(row.metrics)
    .map((metric) => `${metric.label}: ${metric.value}`)
    .join("; ");

  const lines = [
    `Project: ${row.title}`,
    `Summary: ${row.summary}`,
    row.architectureNotes ? `Architecture: ${row.architectureNotes}` : null,
    row.techStack.length > 0
      ? isGroupProject(row.metrics)
        ? `Team technologies (the whole team's stack; the candidate did not necessarily use each one, so claim only what "My part" in the summary says): ${row.techStack.join(", ")}`
        : `Technologies: ${row.techStack.join(", ")}`
      : null,
    metrics ? `Metrics: ${metrics}` : null,
  ];

  return {
    id: row.id,
    kind: "project",
    title: row.title,
    subtitle: null,
    period: null,
    slug: row.slug,
    techStack: row.techStack,
    facts: lines.filter((line) => line !== null).join("\n"),
  };
}

export function credentialToEvidence(row: CredentialRow): EvidenceRecord {
  const date = row.issueDate.toISOString().slice(0, 10);

  return {
    id: row.id,
    kind: "credential",
    title: row.title,
    subtitle: row.issuer,
    period: date,
    slug: null,
    techStack: [],
    facts: [`Certificate: ${row.title}`, `Issuer: ${row.issuer}`, `Issued: ${date}`].join(
      "\n",
    ),
  };
}

export function experienceToEvidence(row: ExperienceRow): EvidenceRecord {
  return {
    id: row.id,
    kind: "experience",
    title: row.role,
    subtitle: row.organization,
    period: row.period,
    slug: null,
    techStack: [],
    facts: [
      `Experience: ${row.role} at ${row.organization}`,
      `Period: ${row.period}`,
      ...row.highlights.map((highlight) => `Highlight: ${highlight}`),
    ].join("\n"),
  };
}

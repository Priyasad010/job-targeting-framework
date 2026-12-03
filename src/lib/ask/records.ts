// No "server-only": tests import this file.
import type { EvidenceKind, EvidenceRecord } from "../matcher/records";

/** Like an EvidenceRecord, but "Ask" can also answer from study and the profile. */
export type AskRecord = Omit<EvidenceRecord, "kind"> & {
  kind: EvidenceKind | "education" | "profile";
};

type EducationRow = {
  id: string;
  degree: string;
  institution: string;
  period: string;
  details: string[];
};

type ProfileRow = {
  id: string;
  name: string;
  headline: string;
  bio: string;
  location: string | null;
};

export function educationToAskRecord(row: EducationRow): AskRecord {
  return {
    id: row.id,
    kind: "education",
    title: row.degree,
    subtitle: row.institution,
    period: row.period,
    slug: null,
    techStack: [],
    facts: [
      `Education: ${row.degree} at ${row.institution}`,
      `Period: ${row.period}`,
      ...row.details.map((detail) => `Detail: ${detail}`),
    ].join("\n"),
  };
}

export function profileToAskRecord(row: ProfileRow): AskRecord {
  return {
    id: row.id,
    kind: "profile",
    title: row.name,
    subtitle: row.headline,
    period: null,
    slug: null,
    techStack: [],
    facts: [
      `Profile: ${row.name}, ${row.headline}`,
      row.location ? `Location: ${row.location}` : null,
      `About: ${row.bio}`,
    ]
      .filter((line) => line !== null)
      .join("\n"),
  };
}

/**
 * A group project lists the whole team's stack and architecture. The owner did not
 * necessarily build or use all of it, and the checker cannot tell which part was theirs,
 * so Ask drops those lines and answers only from the summary, where the record says what
 * the owner did ("My part").
 */
export function withoutTeamStack(record: AskRecord): AskRecord {
  const lines = record.facts.split("\n");
  if (!lines.some((line) => line.startsWith("Team technologies"))) return record;
  return {
    ...record,
    facts: lines
      .filter(
        (line) =>
          !line.startsWith("Team technologies") && !line.startsWith("Architecture:"),
      )
      .join("\n"),
    techStack: [],
  };
}

/** Where a source chip should lead, or null when the record has no page of its own. */
export function sourceHref(record: Pick<AskRecord, "kind" | "slug">): string | null {
  if (record.kind === "project" && record.slug) return `/projects/${record.slug}`;
  if (record.kind === "profile") return "/";
  return null;
}

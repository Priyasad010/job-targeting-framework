import { claimProblem, mentions } from "../matcher/validate";
import type { EvidenceRecord } from "../matcher/records";
import type { Claim, TailoredPayload } from "../matcher/schema";

// Pure builders. They check every claim again against the records as they are now, so a
// PDF never contains text the database no longer supports.

export type PdfSource = {
  payload: TailoredPayload;
  /** The records as they are in the database now. */
  records: EvidenceRecord[];
  knownSkills: string[];
  /** The job description, used to pick the skills that matter for this role. */
  jobDescription?: string;
  /** Education comes straight from the records. The model never writes it. */
  education?: EducationLine[];
};

function groundedClaims(source: PdfSource, claims: Claim[]): Claim[] {
  const byId = new Map(source.records.map((record) => [record.id, record]));
  return claims.filter((claim) => claimProblem(claim, byId, source.knownSkills) === null);
}

export type CvEntry = {
  heading: string;
  subheading: string | null;
  period: string | null;
  bullets: string[];
};

export type EducationLine = {
  degree: string;
  institution: string;
  period: string;
  details: string[];
};

export type CvModel = {
  education: EducationLine[];
  summary: string | null;
  entries: CvEntry[];
  skills: string[];
  certificates: { title: string; issuer: string; date: string }[];
};

function monthYear(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  return date.toLocaleDateString("en-GB", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function buildCvModel(source: PdfSource): CvModel {
  const byId = new Map(source.records.map((record) => [record.id, record]));
  const summaryClaim = source.payload.summary
    ? groundedClaims(source, [source.payload.summary])[0]
    : undefined;
  const bullets = groundedClaims(source, source.payload.bullets);
  const everyClaim = [...(summaryClaim ? [summaryClaim] : []), ...bullets];

  // Group each point under the first work record it cites.
  const groups = new Map<string, string[]>();
  for (const bullet of bullets) {
    const cited = bullet.sourceIds.map((id) => byId.get(id)!);
    const home = cited.find((record) => record.kind !== "credential") ?? cited[0]!;
    groups.set(home.id, [...(groups.get(home.id) ?? []), bullet.text]);
  }

  const order = { experience: 0, project: 1, credential: 2 } as const;
  const entries = [...groups.entries()]
    .map(([id, texts]) => ({ record: byId.get(id)!, texts }))
    // A certificate is listed under Certificates, so it is not repeated as work.
    .filter(({ record }) => record.kind !== "credential")
    .sort((a, b) => order[a.record.kind] - order[b.record.kind])
    .map(({ record, texts }) => ({
      heading: record.title,
      subheading: record.subtitle,
      period:
        record.kind === "credential" && record.period
          ? monthYear(record.period)
          : record.period,
      bullets: texts,
    }));

  // Skills come from the cited projects, never from the model's own wording.
  const counts = new Map<string, number>();
  for (const claim of everyClaim) {
    for (const id of new Set(claim.sourceIds)) {
      for (const tech of byId.get(id)?.techStack ?? []) {
        counts.set(tech, (counts.get(tech) ?? 0) + 1);
      }
    }
  }
  // Only technologies the CV text claims, or the job description names. Everything still
  // comes from the cited records; if nothing qualifies, all of their technologies are listed.
  const claimed = new Set(
    everyClaim.flatMap((claim) => claim.skills.map((skill) => skill.toLowerCase())),
  );
  const relevant = [...counts.keys()].filter(
    (tech) =>
      claimed.has(tech.toLowerCase()) ||
      (source.jobDescription ? mentions(source.jobDescription, tech) : false),
  );
  const pool = new Set(relevant.length > 0 ? relevant : counts.keys());
  const skills = [...counts.entries()]
    .filter(([tech]) => pool.has(tech))
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([tech]) => tech);

  const citedCredentialIds = new Set(
    [...everyClaim, ...groundedClaims(source, source.payload.coverLetter)]
      .flatMap((claim) => claim.sourceIds)
      .filter((id) => byId.get(id)?.kind === "credential"),
  );
  const certificates = source.records
    .filter((record) => citedCredentialIds.has(record.id))
    .map((record) => ({
      title: record.title,
      issuer: record.subtitle ?? "",
      date: record.period ? monthYear(record.period) : "",
    }));

  return {
    summary: summaryClaim?.text ?? null,
    entries,
    skills,
    certificates,
    education: source.education ?? [],
  };
}

export type CoverLetterModel = { paragraphs: string[] };

export function buildCoverLetterModel(source: PdfSource): CoverLetterModel {
  return {
    paragraphs: groundedClaims(source, source.payload.coverLetter).map(
      (claim) => claim.text,
    ),
  };
}

/**
 * The contact line at the top of a PDF. Email and phone come from the environment and are
 * left out of the public demo, which anyone can download.
 */
export function contactLines(input: {
  location: string | null | undefined;
  github: string | null;
  linkedin: string | null;
  email: string | undefined;
  phone: string | undefined;
  includePrivate: boolean;
}): string[] {
  return [
    input.location,
    input.includePrivate ? input.email : undefined,
    input.includePrivate ? input.phone : undefined,
    input.github,
    input.linkedin,
  ].filter((item): item is string => Boolean(item));
}

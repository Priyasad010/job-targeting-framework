import { UserFacingError } from "./errors";
import type { EvidenceRecord } from "./records";
import type { Claim, MatchOutput, TailoredPayload } from "./schema";

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * True when `term` appears in `text` as a whole word ("Java" does not match "JavaScript").
 * Case-insensitive unless `exactCase` is set.
 */
export function mentions(text: string, term: string, exactCase = false): boolean {
  const cleaned = term.trim();
  if (!cleaned) return false;
  const flags = exactCase ? "" : "i";
  return new RegExp(
    `(^|[^A-Za-z0-9])${escapeRegExp(cleaned)}($|[^A-Za-z0-9])`,
    flags,
  ).test(text);
}

function numbersIn(text: string): string[] {
  return text.match(/\d+(?:[.,]\d+)*/g) ?? [];
}

/**
 * Returns why a claim is not backed by the records it cites, or null if it is.
 * `knownSkills` is every technology in the database; naming one that the cited
 * records do not show is rejected even if it was left out of `claim.skills`.
 */
export function claimProblem(
  claim: Claim,
  byId: Map<string, Pick<EvidenceRecord, "facts">>,
  knownSkills: string[],
): string | null {
  if (claim.text.trim() === "") return "empty text";
  if (claim.sourceIds.length === 0) return "cites no record";

  const cited: Pick<EvidenceRecord, "facts">[] = [];
  for (const id of claim.sourceIds) {
    const record = byId.get(id);
    if (!record) return `cites unknown record "${id}"`;
    cited.push(record);
  }

  const haystack = cited.map((record) => record.facts).join("\n");

  for (const skill of claim.skills) {
    if (!mentions(haystack, skill)) return `skill "${skill}" is not in the cited records`;
  }

  // Exact case, so ordinary words such as "render" or "room" are not mistaken for
  // the technologies Render and Room.
  for (const skill of knownSkills) {
    if (mentions(claim.text, skill, true) && !mentions(haystack, skill)) {
      return `mentions "${skill}", which the cited records do not show`;
    }
  }

  const haystackNumbers = new Set(numbersIn(haystack));
  for (const number of numbersIn(claim.text)) {
    if (!haystackNumbers.has(number))
      return `number ${number} is not in the cited records`;
  }

  return null;
}

const WEIGHT = { must: 2, nice: 1 } as const;
const CREDIT = { met: 1, partial: 0.5, missing: 0 } as const;

/** Requirements about language, teamwork or working style cannot be proved by records. */
export function isScored(requirement: { kind?: string }): boolean {
  return requirement.kind !== "soft";
}

export function computeScore(requirements: TailoredPayload["requirements"]): number {
  const scored = requirements.filter(isScored);
  const total = scored.reduce((sum, item) => sum + WEIGHT[item.importance], 0);
  if (total === 0) return 0;

  const earned = scored.reduce(
    (sum, item) => sum + WEIGHT[item.importance] * CREDIT[item.status],
    0,
  );
  return Math.round((earned / total) * 100);
}

export type ValidatedMatch = {
  payload: TailoredPayload;
  score: number;
  missingSkills: string[];
};

/**
 * Checks everything Claude returned against the records it was given, drops what is not
 * backed by them, and computes the score. The score is never taken from the model.
 */
export function validateMatch(input: {
  output: MatchOutput;
  records: EvidenceRecord[];
  knownSkills: string[];
  model: string;
}): ValidatedMatch {
  const { output, records, knownSkills, model } = input;
  const byId = new Map(records.map((record) => [record.id, record]));
  const rejected: TailoredPayload["rejected"] = [];

  const keep = (
    section: TailoredPayload["rejected"][number]["section"],
    claims: Claim[],
  ) =>
    claims.filter((claim) => {
      const problem = claimProblem(claim, byId, knownSkills);
      if (problem) rejected.push({ section, text: claim.text, reason: problem });
      return problem === null;
    });

  const bullets = keep("bullet", output.bullets);
  const coverLetter = keep("coverLetter", output.coverLetter);
  const [summary = null] = keep("summary", [output.summary]);

  const requirements = output.requirements.map((requirement) => {
    const evidenceIds = [...new Set(requirement.evidenceIds)].filter((id) =>
      byId.has(id),
    );
    const unsupported = requirement.status !== "missing" && evidenceIds.length === 0;

    // A certificate shows learning, not use. Unless the job asks for a certificate or
    // course, evidence that is only certificates counts as partial at most.
    const certificateOnly =
      evidenceIds.length > 0 &&
      evidenceIds.every((id) => byId.get(id)?.kind === "credential");
    const wantsCertificate = /certif|diploma|degree|licen[cs]e|course|training/i.test(
      requirement.text,
    );
    const capped = requirement.status === "met" && certificateOnly && !wantsCertificate;

    const status = unsupported ? "missing" : capped ? "partial" : requirement.status;
    return { ...requirement, evidenceIds, status, downgraded: unsupported || capped };
  });

  if (requirements.length === 0) {
    throw new UserFacingError("No requirements could be read from the job description.");
  }
  if (bullets.length === 0) {
    throw new UserFacingError(
      "None of the generated CV points could be backed by your records.",
    );
  }

  return {
    score: computeScore(requirements),
    missingSkills: requirements
      .filter((item) => isScored(item) && item.status === "missing")
      .map((item) => item.text),
    payload: {
      version: 1,
      model,
      recordIds: records.map((record) => record.id),
      records: records.map(({ id, kind, title, slug }) => ({ id, kind, title, slug })),
      requirements,
      summary,
      bullets,
      coverLetter,
      rejected,
    },
  };
}

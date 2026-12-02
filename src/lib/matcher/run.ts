import { UserFacingError } from "./errors";
import { buildUserPrompt, MAX_JD_LENGTH, SYSTEM_PROMPT } from "./prompt";
import type { EvidenceRecord } from "./records";
import type { MatchOutput, TailoredPayload } from "./schema";
import { validateMatch } from "./validate";

/** Everything that talks to the outside world, so the flow can be tested without it. */
export type Generated = { output: MatchOutput; model: string };

export type MatcherDeps = {
  retrieve: (jobDescription: string) => Promise<EvidenceRecord[]>;
  listKnownSkills: () => Promise<string[]>;
  generate: (prompt: { system: string; user: string }) => Promise<Generated>;
  save: (entry: {
    jobTitle: string;
    company: string;
    rawJd: string;
    matchScore: number;
    missingSkills: string[];
    tailoredPayload: TailoredPayload;
  }) => Promise<{ id: string }>;
};

export type MatchRequest = { jobTitle: string; company: string; jobDescription: string };

export function checkRequest(request: MatchRequest): MatchRequest {
  const jobTitle = request.jobTitle.trim().slice(0, 200);
  const company = request.company.trim().slice(0, 200);
  const jobDescription = request.jobDescription.trim();

  if (jobDescription.length < 80) {
    throw new UserFacingError("Paste the full job description (at least 80 characters).");
  }
  if (jobDescription.length > MAX_JD_LENGTH) {
    throw new UserFacingError(
      `The job description is longer than ${MAX_JD_LENGTH} characters. Remove the parts that are not about the role.`,
    );
  }
  return { jobTitle, company, jobDescription };
}

export async function runMatch(
  request: MatchRequest,
  deps: MatcherDeps,
): Promise<{ id: string }> {
  const { jobTitle, company, jobDescription } = checkRequest(request);

  const records = await deps.retrieve(jobDescription);
  if (records.length === 0) {
    throw new UserFacingError(
      "There are no records to match against. Seed the database first.",
    );
  }

  const [{ output, model }, knownSkills] = await Promise.all([
    deps.generate({
      system: SYSTEM_PROMPT,
      user: buildUserPrompt({ jobTitle, company, jobDescription, records }),
    }),
    deps.listKnownSkills(),
  ]);

  const { payload, score, missingSkills } = validateMatch({
    output,
    records,
    knownSkills,
    model,
  });

  return deps.save({
    jobTitle: jobTitle || "Untitled role",
    company: company || "Unknown company",
    rawJd: jobDescription,
    matchScore: score,
    missingSkills,
    tailoredPayload: payload,
  });
}

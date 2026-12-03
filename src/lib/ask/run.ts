// No "server-only": the real dependencies are injected, so tests can run this with mocks.
import { UserFacingError } from "../matcher/errors";
import { claimProblem } from "../matcher/validate";
import { normaliseQuestion, questionIsValid, questionKey } from "./limits";
import { buildAskPrompt, ASK_SYSTEM_PROMPT } from "./prompt";
import { sourceHref, type AskRecord } from "./records";
import {
  MAX_QUESTION_LENGTH,
  MAX_SENTENCES,
  MIN_QUESTION_LENGTH,
  type AnswerOutput,
  type AskResult,
} from "./schema";

/** An error with the HTTP status the route should answer with. */
export class AskError extends UserFacingError {
  constructor(
    message: string,
    readonly status: 400 | 429 | 503,
  ) {
    super(message);
    this.name = "AskError";
  }
}

export type Reservation =
  { allowed: true } | { allowed: false; reason: "visitor" | "total" };

export type AskDeps = {
  cacheGet(key: string): Promise<AskResult | null>;
  cacheSet(key: string, result: AskResult): Promise<void>;
  /** Counts one question against today's limits. */
  reserve(visitor: string): Promise<Reservation>;
  retrieve(question: string): Promise<AskRecord[]>;
  listKnownSkills(): Promise<string[]>;
  generate(prompt: {
    system: string;
    user: string;
  }): Promise<{ output: AnswerOutput; model: string }>;
};

export const NOT_IN_RECORDS: AskResult = { answered: false, sentences: [] };

/**
 * Answers a question about the portfolio owner from the database records only.
 * Every sentence the model writes goes through the same check as the job matcher:
 * it must cite real records, and the skills and numbers in it must be in those records.
 */
export async function runAsk(
  input: { question: string; visitor: string },
  deps: AskDeps,
): Promise<AskResult> {
  const question = normaliseQuestion(input.question);
  if (!questionIsValid(question)) {
    throw new AskError(
      `Write a question of ${MIN_QUESTION_LENGTH} to ${MAX_QUESTION_LENGTH} characters.`,
      400,
    );
  }

  // A question that was already answered costs nothing and uses no AI quota.
  const key = questionKey(question);
  const cached = await deps.cacheGet(key);
  if (cached) return cached;

  const reservation = await deps.reserve(input.visitor);
  if (!reservation.allowed) {
    throw new AskError(
      reservation.reason === "visitor"
        ? "You have used today's questions. Come back tomorrow, or look at the Skills page."
        : "Today's questions for this site are used up. Come back tomorrow, or look at the Skills page.",
      429,
    );
  }

  const [records, knownSkills] = await Promise.all([
    deps.retrieve(question),
    deps.listKnownSkills(),
  ]);
  const { output } = await deps.generate({
    system: ASK_SYSTEM_PROMPT,
    user: buildAskPrompt({ question, records }),
  });

  const result = check(output, records, knownSkills);
  await deps.cacheSet(key, result);
  return result;
}

function check(
  output: AnswerOutput,
  records: AskRecord[],
  knownSkills: string[],
): AskResult {
  if (!output.canAnswer) return NOT_IN_RECORDS;

  const byId = new Map(records.map((record) => [record.id, record]));
  const sentences = output.sentences
    .slice(0, MAX_SENTENCES)
    .filter((claim) => claimProblem(claim, byId, knownSkills) === null)
    .map((claim) => ({
      text: claim.text.trim(),
      sources: [...new Set(claim.sourceIds)].flatMap((id) => {
        const record = byId.get(id);
        return record ? [{ id, title: record.title, href: sourceHref(record) }] : [];
      }),
    }));

  return sentences.length > 0 ? { answered: true, sentences } : NOT_IN_RECORDS;
}

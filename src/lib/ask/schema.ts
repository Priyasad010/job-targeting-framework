import { z } from "zod";

import { ClaimSchema } from "../matcher/schema";

export const MIN_QUESTION_LENGTH = 3;
export const MAX_QUESTION_LENGTH = 300;
export const MAX_SENTENCES = 6;

/** What the model returns. Nothing in it is trusted until runAsk has checked it. */
export const AnswerOutputSchema = z.object({
  /** False when the records do not answer the question. */
  canAnswer: z.boolean(),
  sentences: z.array(ClaimSchema),
});

export type AnswerOutput = z.infer<typeof AnswerOutputSchema>;

/** One checked sentence with the records that back it. */
export const AskedSentenceSchema = z.object({
  text: z.string(),
  sources: z.array(
    z.object({ id: z.string(), title: z.string(), href: z.string().nullable() }),
  ),
});

/** What the visitor sees, and what is cached. */
export const AskResultSchema = z.object({
  answered: z.boolean(),
  sentences: z.array(AskedSentenceSchema),
});

export type AskedSentence = z.infer<typeof AskedSentenceSchema>;
export type AskResult = z.infer<typeof AskResultSchema>;

export const AskRequestSchema = z.object({ question: z.string() });

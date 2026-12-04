import { z } from "zod";

import { AskedSentenceSchema } from "../ask/schema";
import raw from "./report.json";

// No "server-only": the /quality page is static and reads no database or API.

export const QuestionResultSchema = z.object({
  id: z.string(),
  group: z.string(),
  question: z.string(),
  passed: z.boolean(),
  /** Null when the model could not be reached. */
  answered: z.boolean().nullable(),
  sentences: z.array(AskedSentenceSchema),
  failures: z.array(z.string()),
});

/**
 * The saved result of one real run: `npm run eval`. Never edit report.json by hand.
 * An empty `results` list means no run has been recorded yet.
 */
export const EvalReportSchema = z.object({
  generatedOn: z.string().nullable(),
  model: z.string().nullable(),
  embeddingModel: z.string().nullable(),
  results: z.array(QuestionResultSchema),
});

export type QuestionResult = z.infer<typeof QuestionResultSchema>;
export type EvalReport = z.infer<typeof EvalReportSchema>;

export const evalReport: EvalReport = EvalReportSchema.parse(raw);

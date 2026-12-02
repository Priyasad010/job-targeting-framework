import { z } from "zod";

import { TailoredPayloadSchema } from "../matcher/schema";
import raw from "./example-match.json";

// No "server-only": the demo page is static and reads no database or API.

/**
 * The match shown on the public /demo page. It is a file, so the page costs nothing to
 * serve and cannot spend any API quota.
 *   source "sample":   written to show the format (the records are real, the job is made up)
 *   source "recorded": exported from a real run with `npm run demo:export -- <match id>`
 */
export const DemoMatchSchema = z.object({
  source: z.enum(["sample", "recorded"]),
  recordedOn: z.string().nullable(),
  model: z.string().nullable(),
  jobTitle: z.string(),
  company: z.string(),
  /** Used to choose the skills printed on the demo CV. Never a full job description. */
  jobSummary: z.string(),
  matchScore: z.number(),
  payload: TailoredPayloadSchema,
});

export type DemoMatch = z.infer<typeof DemoMatchSchema>;

export const demoMatch: DemoMatch = DemoMatchSchema.parse(raw);

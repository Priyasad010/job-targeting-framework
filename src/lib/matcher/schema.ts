import { z } from "zod";

// Structured outputs support neither length nor numeric constraints, so those limits
// are enforced in validate.ts instead.

/** Text that makes claims about the candidate. Every claim must cite records. */
export const ClaimSchema = z.object({
  text: z.string(),
  sourceIds: z.array(z.string()),
  /** Every technology or tool the text mentions. */
  skills: z.array(z.string()),
});

export const RequirementSchema = z.object({
  text: z.string(),
  /** "soft" = language, communication, teamwork, working style, location, availability. */
  kind: z.enum(["technical", "soft"]),
  importance: z.enum(["must", "nice"]),
  status: z.enum(["met", "partial", "missing"]),
  evidenceIds: z.array(z.string()),
});

/** What Claude returns. Nothing in it is trusted until validateMatch has run. */
export const MatchOutputSchema = z.object({
  requirements: z.array(RequirementSchema),
  summary: ClaimSchema,
  bullets: z.array(ClaimSchema),
  coverLetter: z.array(ClaimSchema),
});

export type Claim = z.infer<typeof ClaimSchema>;
export type Requirement = z.infer<typeof RequirementSchema>;
export type MatchOutput = z.infer<typeof MatchOutputSchema>;

/** What is stored in JobMatchLog.tailoredPayload. */
export const TailoredPayloadSchema = z.object({
  version: z.literal(1),
  model: z.string(),
  recordIds: z.array(z.string()),
  records: z.array(
    z.object({
      id: z.string(),
      kind: z.enum(["project", "credential", "experience"]),
      title: z.string(),
      slug: z.string().nullable(),
    }),
  ),
  // kind is optional because results saved before it existed do not have it.
  requirements: z.array(
    RequirementSchema.extend({
      kind: z.enum(["technical", "soft"]).optional(),
      downgraded: z.boolean(),
    }),
  ),
  summary: ClaimSchema.nullable(),
  bullets: z.array(ClaimSchema),
  coverLetter: z.array(ClaimSchema),
  rejected: z.array(
    z.object({
      section: z.enum(["summary", "bullet", "coverLetter"]),
      text: z.string(),
      reason: z.string(),
    }),
  ),
});

export type TailoredPayload = z.infer<typeof TailoredPayloadSchema>;

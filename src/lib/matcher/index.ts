import "server-only";

import { getPrisma } from "../prisma";
import { listKnownSkills, retrieveEvidence } from "../retrieval";
import { generateMatch } from "./generate";
import { runMatch, type MatchRequest } from "./run";

/** The real matcher: OpenAI embeddings + pgvector, Claude, and the database. */
export function matchJobDescription(request: MatchRequest) {
  return runMatch(request, {
    retrieve: retrieveEvidence,
    listKnownSkills,
    generate: generateMatch,
    save: (entry) =>
      getPrisma().jobMatchLog.create({
        data: { ...entry, tailoredPayload: entry.tailoredPayload },
        select: { id: true },
      }),
  });
}

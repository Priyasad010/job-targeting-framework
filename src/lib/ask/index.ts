import "server-only";

import { generateJson } from "../matcher/generate";
import { getPrisma } from "../prisma";
import { listKnownSkills, retrieveEvidence } from "../retrieval";
import { askLimits } from "./limits";
import {
  educationToAskRecord,
  profileToAskRecord,
  withoutTeamStack,
  type AskRecord,
} from "./records";
import { runAsk } from "./run";
import { AnswerOutputSchema } from "./schema";
import { cacheGet, cacheSet, reserve } from "./store";

/** The records nearest to the question, plus study and the profile, which are never embedded. */
export async function retrieveForAsk(question: string): Promise<AskRecord[]> {
  const prisma = getPrisma();
  const [nearest, education, profile] = await Promise.all([
    retrieveEvidence(question),
    prisma.education.findMany({
      where: { NOT: { id: { startsWith: "placeholder-" } } },
    }),
    prisma.profile.findFirst({
      where: { NOT: { id: { startsWith: "placeholder-" } } },
    }),
  ]);

  return [
    ...nearest.map(withoutTeamStack),
    ...education.map(educationToAskRecord),
    ...(profile ? [profileToAskRecord(profile)] : []),
  ];
}

/** Answers a question for one visitor (a salted hash, see visitorKey). */
export function askPortfolio(question: string, visitor: string) {
  return runAsk(
    { question, visitor },
    {
      cacheGet,
      cacheSet,
      reserve: (key) => reserve(key, askLimits()),
      retrieve: retrieveForAsk,
      listKnownSkills,
      generate: (prompt) => generateJson(prompt, AnswerOutputSchema, 1500),
    },
  );
}

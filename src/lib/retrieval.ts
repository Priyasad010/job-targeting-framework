import "server-only";

import { UserFacingError } from "./matcher/errors";
import { embedTexts, toVectorLiteral } from "./embeddings";
import { getPrisma } from "./prisma";
import {
  credentialToEvidence,
  experienceToEvidence,
  projectToEvidence,
  type EvidenceRecord,
} from "./matcher/records";

const LIMITS = { project: 5, credential: 5, experience: 3 } as const;

/** Ids ordered by cosine distance (<=>) to the vector. Placeholder rows are skipped. */
async function nearest(
  table: "Project" | "Credential" | "Experience",
  vector: string,
  limit: number,
) {
  const prisma = getPrisma();
  // Table names cannot be parameters, so each is a fixed literal here.
  const rows =
    table === "Project"
      ? await prisma.$queryRaw<{ id: string }[]>`
          SELECT id FROM "Project"
          WHERE embedding IS NOT NULL AND id NOT LIKE 'placeholder-%'
          ORDER BY embedding <=> ${vector}::vector LIMIT ${limit}`
      : table === "Credential"
        ? await prisma.$queryRaw<{ id: string }[]>`
          SELECT id FROM "Credential"
          WHERE embedding IS NOT NULL AND id NOT LIKE 'placeholder-%'
          ORDER BY embedding <=> ${vector}::vector LIMIT ${limit}`
        : await prisma.$queryRaw<{ id: string }[]>`
          SELECT id FROM "Experience"
          WHERE embedding IS NOT NULL AND id NOT LIKE 'placeholder-%'
          ORDER BY embedding <=> ${vector}::vector LIMIT ${limit}`;
  return rows.map((row) => row.id);
}

function inOrder<T extends { id: string }>(rows: T[], ids: string[]): T[] {
  const byId = new Map(rows.map((row) => [row.id, row]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}

/** The records most similar to the job description, nearest first within each kind. */
export async function retrieveEvidence(
  jobDescription: string,
): Promise<EvidenceRecord[]> {
  const [embedding] = await embedTexts([jobDescription.slice(0, 6000)]);
  if (!embedding) throw new Error("No embedding was returned");
  const vector = toVectorLiteral(embedding);
  const prisma = getPrisma();

  const [projectIds, credentialIds, experienceIds] = await Promise.all([
    nearest("Project", vector, LIMITS.project),
    nearest("Credential", vector, LIMITS.credential),
    nearest("Experience", vector, LIMITS.experience),
  ]);

  if (projectIds.length + credentialIds.length + experienceIds.length === 0) {
    throw new UserFacingError("No record has an embedding yet. Run: npm run db:embed");
  }

  const [projects, credentials, experiences] = await Promise.all([
    prisma.project.findMany({ where: { id: { in: projectIds } } }),
    prisma.credential.findMany({ where: { id: { in: credentialIds } } }),
    prisma.experience.findMany({ where: { id: { in: experienceIds } } }),
  ]);

  return [
    ...inOrder(projects, projectIds).map(projectToEvidence),
    ...inOrder(experiences, experienceIds).map(experienceToEvidence),
    ...inOrder(credentials, credentialIds).map(credentialToEvidence),
  ];
}

/** Every technology named in any real project, used to catch misattributed skills. */
export async function listKnownSkills(): Promise<string[]> {
  const projects = await getPrisma().project.findMany({
    where: { NOT: { id: { startsWith: "placeholder-" } } },
    select: { techStack: true },
  });
  return [...new Set(projects.flatMap((project) => project.techStack))];
}

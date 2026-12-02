/**
 * Writes an embedding for every real record. Run after seeding or after editing the seed:
 *   npm run db:embed
 * Re-embeds all records each time (a few cents at most), so nothing goes stale.
 */
import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import { embeddingModel, embeddingProvider } from "../src/lib/ai-config";
import { embedTexts, toVectorLiteral } from "../src/lib/embeddings";
import {
  credentialToEvidence,
  experienceToEvidence,
  projectToEvidence,
  type EvidenceRecord,
} from "../src/lib/matcher/records";
import { PrismaClient } from "../src/generated/prisma/client";

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set");

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  const real = { NOT: { id: { startsWith: "placeholder-" } } };

  try {
    const records: EvidenceRecord[] = [
      ...(await prisma.project.findMany({ where: real })).map(projectToEvidence),
      ...(await prisma.credential.findMany({ where: real })).map(credentialToEvidence),
      ...(await prisma.experience.findMany({ where: real })).map(experienceToEvidence),
    ];

    const vectors = await embedTexts(records.map((record) => record.facts));

    for (const [index, record] of records.entries()) {
      const vector = toVectorLiteral(vectors[index]!);
      // Table names cannot be parameters, so each branch is a fixed literal.
      if (record.kind === "project") {
        await prisma.$executeRaw`UPDATE "Project" SET embedding = ${vector}::vector WHERE id = ${record.id}`;
      } else if (record.kind === "credential") {
        await prisma.$executeRaw`UPDATE "Credential" SET embedding = ${vector}::vector WHERE id = ${record.id}`;
      } else {
        await prisma.$executeRaw`UPDATE "Experience" SET embedding = ${vector}::vector WHERE id = ${record.id}`;
      }
    }

    console.log(
      `Embedded ${records.length} records with ${embeddingProvider()} (${embeddingModel()}).`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});

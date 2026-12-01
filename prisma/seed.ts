/**
 * Seed template. Replace the placeholder records with your real, verifiable data.
 *
 * - Each record needs a stable `id`. Re-running the seed updates records by `id`.
 * - Give real records an `id` that does NOT start with "placeholder-".
 * - Placeholder rows that are no longer listed here are deleted on the next run.
 * - Removing a real record from this file does not delete it from the database.
 * - Only enter facts you can prove. Generated resumes are built from these rows.
 */
import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient, type Prisma } from "../src/generated/prisma/client";

type Seeded<T> = T & { id: string };

const PLACEHOLDER_PREFIX = "placeholder-";

const profiles: Seeded<Prisma.ProfileCreateInput>[] = [
  {
    id: "placeholder-profile",
    name: "PLACEHOLDER Name",
    headline: "PLACEHOLDER Headline",
    bio: "PLACEHOLDER Bio",
    githubUrl: null,
    linkedinUrl: null,
    location: null,
  },
];

const projects: Seeded<Prisma.ProjectCreateInput>[] = [
  {
    id: "placeholder-project",
    title: "PLACEHOLDER Project",
    slug: "placeholder-project",
    summary: "PLACEHOLDER What the project does and your part in it",
    architectureNotes: null,
    techStack: ["PLACEHOLDER"],
    roleTags: ["devops"],
    repoUrl: null,
    liveUrl: null,
    metrics: {},
  },
];

const credentials: Seeded<Prisma.CredentialCreateInput>[] = [
  {
    id: "placeholder-credential",
    title: "PLACEHOLDER Certification or course",
    issuer: "PLACEHOLDER Issuer",
    issueDate: new Date("2000-01-01"),
    verificationUrl: null,
    roleTags: ["backend"],
  },
];

const experiences: Seeded<Prisma.ExperienceCreateInput>[] = [
  {
    id: "placeholder-experience",
    role: "PLACEHOLDER Role",
    organization: "PLACEHOLDER Organization",
    period: "PLACEHOLDER Period",
    highlights: ["PLACEHOLDER Highlight"],
    roleTags: ["full-stack"],
  },
];

/** Matches placeholder rows that were removed from the lists above. */
function stalePlaceholders(records: { id: string }[]) {
  return {
    id: { startsWith: PLACEHOLDER_PREFIX, notIn: records.map((record) => record.id) },
  };
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set");
  }

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

  try {
    await prisma.$transaction([
      prisma.profile.deleteMany({ where: stalePlaceholders(profiles) }),
      prisma.project.deleteMany({ where: stalePlaceholders(projects) }),
      prisma.credential.deleteMany({ where: stalePlaceholders(credentials) }),
      prisma.experience.deleteMany({ where: stalePlaceholders(experiences) }),
      ...profiles.map((data) =>
        prisma.profile.upsert({ where: { id: data.id }, create: data, update: data }),
      ),
      ...projects.map((data) =>
        prisma.project.upsert({ where: { id: data.id }, create: data, update: data }),
      ),
      ...credentials.map((data) =>
        prisma.credential.upsert({ where: { id: data.id }, create: data, update: data }),
      ),
      ...experiences.map((data) =>
        prisma.experience.upsert({ where: { id: data.id }, create: data, update: data }),
      ),
    ]);

    // Verification query.
    console.log("Seed complete:", {
      profiles: await prisma.profile.count(),
      projects: await prisma.project.count(),
      credentials: await prisma.credential.count(),
      experiences: await prisma.experience.count(),
    });
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});

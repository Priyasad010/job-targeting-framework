/**
 * Saves one real match as the public demo:
 *   npm run demo:export -- <match id> [--title "Backend Developer"] [--company "Example Company"]
 * Find ids with: npm run demo:list
 * The job description is NOT saved, only the requirements, the checked CV points and the
 * score. The company name is replaced unless you pass --company.
 */
import "dotenv/config";

import { writeFileSync } from "node:fs";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";
import { DemoMatchSchema } from "../src/lib/demo/example";
import { TailoredPayloadSchema } from "../src/lib/matcher/schema";

function option(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index > -1 ? process.argv[index + 1] : undefined;
}

async function main() {
  const id = process.argv[2];
  if (!id || id.startsWith("--")) {
    throw new Error(
      "Usage: npm run demo:export -- <match id>   (list ids: npm run demo:list)",
    );
  }
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set");

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  try {
    const log = await prisma.jobMatchLog.findUnique({ where: { id } });
    if (!log) throw new Error(`No match with id ${id}`);
    const payload = TailoredPayloadSchema.parse(log.tailoredPayload);

    const demo = DemoMatchSchema.parse({
      source: "recorded",
      recordedOn: log.createdAt.toISOString().slice(0, 10),
      model: payload.model,
      jobTitle: option("title") ?? log.jobTitle,
      company: option("company") ?? "Example Company",
      jobSummary: payload.requirements.map((requirement) => requirement.text).join("; "),
      matchScore: log.matchScore,
      payload,
    });

    writeFileSync(
      "src/lib/demo/example-match.json",
      `${JSON.stringify(demo, null, 2)}\n`,
    );
    console.log(
      `Saved the demo: ${demo.jobTitle} at ${demo.company}, score ${demo.matchScore}%.`,
    );

    console.log("\nRead this before you commit it. It becomes public.\n");
    if (demo.payload.summary) console.log(`SUMMARY\n  ${demo.payload.summary.text}\n`);
    console.log("CV POINTS");
    for (const bullet of demo.payload.bullets) console.log(`  - ${bullet.text}`);
    console.log("\nCOVER LETTER");
    for (const paragraph of demo.payload.coverLetter)
      console.log(`  ${paragraph.text}\n`);
    console.log(
      "Is every sentence true about YOU, and only your own part of any group work?",
    );
    console.log(
      "If not, run another match and export that one. Do not edit the file by hand.",
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});

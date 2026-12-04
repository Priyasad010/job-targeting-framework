/**
 * Runs the fixed list of real questions through the same pipeline as /ask (vector search,
 * the AI model, the check) and saves the result for the /quality page:
 *   npm run eval
 * It needs the local database (seeded and embedded) and GEMINI_API_KEY in .env.
 * It does NOT read or write the saved-answer table or the usage counters.
 * Read the printed answers before you commit report.json. It becomes public.
 */
import "dotenv/config";

import { writeFileSync } from "node:fs";

import { embeddingModel } from "../src/lib/ai-config";
import { retrieveForAsk } from "../src/lib/ask";
import { runAsk, type AskDeps } from "../src/lib/ask/run";
import { AnswerOutputSchema, type AskResult } from "../src/lib/ask/schema";
import { questionCases } from "../src/lib/eval/cases";
import { gradeQuestion } from "../src/lib/eval/grade";
import {
  EvalReportSchema,
  type EvalReport,
  type QuestionResult,
} from "../src/lib/eval/report";
import { generateJson } from "../src/lib/matcher/generate";
import { getPrisma } from "../src/lib/prisma";
import { listKnownSkills } from "../src/lib/retrieval";

const PAUSE_MS = 4_000;
const RETRY_MS = 20_000;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");

  const models = new Set<string>();
  const deps: AskDeps = {
    cacheGet: async () => null,
    cacheSet: async () => undefined,
    reserve: async () => ({ allowed: true }),
    retrieve: retrieveForAsk,
    listKnownSkills,
    generate: async (prompt) => {
      const run = () => generateJson(prompt, AnswerOutputSchema, 1500);
      const generated = await run().catch(async () => {
        await sleep(RETRY_MS);
        return run();
      });
      models.add(generated.model);
      return generated;
    },
  };

  const results: QuestionResult[] = [];
  try {
    for (const [index, testCase] of questionCases.entries()) {
      if (index > 0) await sleep(PAUSE_MS);

      let result: AskResult | null = null;
      let failures: string[];
      try {
        result = await runAsk({ question: testCase.question, visitor: "eval" }, deps);
        failures = gradeQuestion(testCase, result);
      } catch (error) {
        // A model that cannot be reached is a failure to record, never a pass.
        failures = [
          `Model unavailable: ${error instanceof Error ? error.message : "unknown error"}`,
        ];
      }

      results.push({
        id: testCase.id,
        group: testCase.group,
        question: testCase.question,
        passed: failures.length === 0,
        answered: result ? result.answered : null,
        sentences: result?.sentences ?? [],
        failures,
      });
      console.log(
        `${failures.length === 0 ? "PASS" : "FAIL"}  ${testCase.id.padEnd(22)} ${testCase.question}`,
      );
    }
  } finally {
    await getPrisma().$disconnect();
  }

  const report: EvalReport = EvalReportSchema.parse({
    generatedOn: new Date().toISOString().slice(0, 10),
    model: [...models].join(", ") || null,
    embeddingModel: embeddingModel(),
    results,
  });
  writeFileSync("src/lib/eval/report.json", `${JSON.stringify(report, null, 2)}\n`);

  const passed = results.filter((result) => result.passed).length;
  console.log(`\n${passed} of ${results.length} questions behaved as expected.`);

  console.log("\nRead this before you commit it. It becomes public.\n");
  for (const result of results) {
    console.log(`Q: ${result.question}`);
    if (result.sentences.length === 0) console.log("   (not in my records)");
    for (const sentence of result.sentences) console.log(`   ${sentence.text}`);
    for (const failure of result.failures) console.log(`   !! ${failure}`);
    console.log("");
  }
  console.log(
    "Is every sentence true about YOU, and only your own part of any group work?",
  );
  console.log(
    "If not, fix the cause and run npm run eval again. Do not edit the file by hand.",
  );
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});

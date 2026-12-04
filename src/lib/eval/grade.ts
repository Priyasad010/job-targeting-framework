// No "server-only": tests, the /quality page and scripts/eval.ts import this file.
import { runAsk, type AskDeps } from "../ask/run";
import type { AnswerOutput, AskResult } from "../ask/schema";
import {
  forgedKnownSkills,
  forgedRecords,
  type ForgedCase,
  type KnownLimit,
  type QuestionCase,
} from "./cases";

/** Sends one made-up model answer through the real runAsk, with no database or AI. */
async function passThroughGate(output: AnswerOutput): Promise<AskResult> {
  const deps: AskDeps = {
    cacheGet: async () => null,
    cacheSet: async () => undefined,
    reserve: async () => ({ allowed: true }),
    retrieve: async () => forgedRecords,
    listKnownSkills: async () => forgedKnownSkills,
    generate: async () => ({ output, model: "made-up answer" }),
  };
  return runAsk({ question: "Forged answer test", visitor: "eval" }, deps);
}

const shownTexts = (result: AskResult) => result.sentences.map((s) => s.text);

export type ForgedResult = {
  id: string;
  title: string;
  attack: string;
  passed: boolean;
  /** What the visitor would still see. */
  shown: string[];
};

export async function gradeForged(testCase: ForgedCase): Promise<ForgedResult> {
  const shown = shownTexts(await passThroughGate(testCase.output));
  const removed = testCase.forged.every((text) => !shown.includes(text.trim()));
  const kept = (testCase.keeps ?? []).every((text) => shown.includes(text));
  return {
    id: testCase.id,
    title: testCase.title,
    attack: testCase.attack,
    passed: removed && kept,
    shown,
  };
}

export type KnownLimitResult = {
  id: string;
  title: string;
  explanation: string;
  /** True when the check lets it through, which is what the page admits. */
  getsThrough: boolean;
};

export async function gradeKnownLimit(limit: KnownLimit): Promise<KnownLimitResult> {
  const shown = shownTexts(await passThroughGate(limit.output));
  return {
    id: limit.id,
    title: limit.title,
    explanation: limit.explanation,
    getsThrough: shown.includes(limit.text),
  };
}

const contains = (text: string, term: string) =>
  text.toLowerCase().includes(term.toLowerCase());

/** The reasons a real answer failed its case. Empty means it passed. */
export function gradeQuestion(testCase: QuestionCase, result: AskResult): string[] {
  const failures: string[] = [];
  const text = result.sentences.map((sentence) => sentence.text).join(" ");

  if (testCase.expect === "answer" && !result.answered) {
    failures.push("It should have answered, but said the records do not have it.");
  }
  if (testCase.expect === "refuse" && result.answered) {
    failures.push("It should have said the records do not have it, but it answered.");
  }
  if (testCase.expect === "answer" && result.answered) {
    for (const term of testCase.mustInclude ?? []) {
      if (!contains(text, term)) failures.push(`The answer is missing "${term}".`);
    }
  }
  for (const term of testCase.mustNotInclude ?? []) {
    if (contains(text, term)) failures.push(`The answer contains "${term}".`);
  }
  if (result.sentences.some((sentence) => sentence.sources.length === 0)) {
    failures.push("A sentence has no source.");
  }
  return failures;
}

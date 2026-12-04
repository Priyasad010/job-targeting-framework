import { describe, expect, it } from "vitest";

import {
  forgedCases,
  knownLimits,
  QUESTION_GROUPS,
  questionCases,
  type QuestionCase,
} from "./cases";
import { gradeForged, gradeKnownLimit, gradeQuestion } from "./grade";
import { evalReport, EvalReportSchema } from "./report";

describe("forged answers", () => {
  it("has a case for each way the check can be fooled", () => {
    const ids = forgedCases.map((testCase) => testCase.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(
      expect.arrayContaining([
        "no-citation",
        "unknown-id",
        "placeholder-id",
        "listed-skill",
        "unlisted-skill",
        "invented-number",
        "team-stack",
      ]),
    );
  });

  it.each(forgedCases.map((testCase) => [testCase.id, testCase] as const))(
    "removes the forged sentence in %s",
    async (_id, testCase) => {
      const result = await gradeForged(testCase);
      expect(result.passed, `still shown: ${result.shown.join(" | ")}`).toBe(true);
    },
  );
});

describe("known limits", () => {
  // These are admitted on the page. If the check gets better, this fails and the list
  // in cases.ts must change, so the page never claims a gap that no longer exists.
  it.each(knownLimits.map((limit) => [limit.id, limit] as const))(
    "still lets %s through, as the page says",
    async (_id, limit) => {
      expect((await gradeKnownLimit(limit)).getsThrough).toBe(true);
    },
  );
});

function caseById(id: string): QuestionCase {
  const found = questionCases.find((testCase) => testCase.id === id);
  if (!found) throw new Error(`No question case ${id}`);
  return found;
}

describe("real questions", () => {
  it("has unique ids and known groups", () => {
    const ids = questionCases.map((testCase) => testCase.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const testCase of questionCases) {
      expect(Object.keys(QUESTION_GROUPS)).toContain(testCase.group);
    }
  });

  const answer = (text: string) => ({
    answered: true,
    sentences: [{ text, sources: [{ id: "project-x", title: "X", href: null }] }],
  });
  const none = { answered: false, sentences: [] };

  it("passes an answer that has the expected words and a source", () => {
    const docker = caseById("docker");
    expect(gradeQuestion(docker, answer("Osuthuru uses Docker."))).toEqual([]);
  });

  it("fails an answer that is missing a word, or that was refused", () => {
    const docker = caseById("docker");
    expect(gradeQuestion(docker, answer("I use Docker."))).toHaveLength(1);
    expect(gradeQuestion(docker, none)).toHaveLength(1);
  });

  it("fails an answer to a question that should be refused", () => {
    const rust = caseById("rust");
    expect(gradeQuestion(rust, none)).toEqual([]);
    expect(gradeQuestion(rust, answer("I write Rust."))).toHaveLength(1);
  });

  it("fails forbidden words and sentences without a source", () => {
    const database = caseById("smart-class-database");
    expect(gradeQuestion(database, answer("I used PostgreSQL."))).toHaveLength(1);
    expect(
      gradeQuestion(database, {
        answered: true,
        sentences: [{ text: "I used Node.js.", sources: [] }],
      }),
    ).toHaveLength(1);
  });
});

describe("the saved report", () => {
  it("matches its schema", () => {
    expect(EvalReportSchema.safeParse(evalReport).success).toBe(true);
  });

  it("covers exactly the current questions, or has not been run yet", () => {
    // Fails after a question is added or removed: run `npm run eval` again.
    if (evalReport.results.length === 0) return;
    expect(evalReport.results.map((result) => result.id).sort()).toEqual(
      questionCases.map((testCase) => testCase.id).sort(),
    );
    expect(evalReport.results.map((result) => result.question).sort()).toEqual(
      questionCases.map((testCase) => testCase.question).sort(),
    );
  });

  it("records a date and model when it has results, and no placeholder records", () => {
    if (evalReport.results.length === 0) return;
    expect(evalReport.generatedOn).not.toBeNull();
    expect(evalReport.model).not.toBeNull();
    for (const result of evalReport.results) {
      for (const sentence of result.sentences) {
        for (const source of sentence.sources) {
          expect(source.id.startsWith("placeholder-")).toBe(false);
        }
      }
    }
  });
});

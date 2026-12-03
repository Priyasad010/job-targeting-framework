import { describe, expect, it, vi } from "vitest";

import { api, course, knownSkills, ops } from "../matcher/fixtures";
import { educationToAskRecord, type AskRecord } from "./records";
import { AskError, NOT_IN_RECORDS, runAsk, type AskDeps } from "./run";
import type { AnswerOutput, AskResult } from "./schema";

const study = educationToAskRecord({
  id: "education-degree",
  degree: "BSc in Computing",
  institution: "Example University",
  period: "2022 - 2026",
  details: ["Faculty of Science"],
});

const records: AskRecord[] = [api, ops, course, study];

function answer(overrides: Partial<AnswerOutput> = {}): AnswerOutput {
  return {
    canAnswer: true,
    sentences: [
      {
        text: "I built an Orders API with Node.js and PostgreSQL.",
        sourceIds: ["project-api"],
        skills: ["Node.js", "PostgreSQL"],
      },
    ],
    ...overrides,
  };
}

function deps(overrides: Partial<AskDeps> = {}): AskDeps {
  return {
    cacheGet: vi.fn(async () => null),
    cacheSet: vi.fn(async () => undefined),
    reserve: vi.fn(async () => ({ allowed: true as const })),
    retrieve: vi.fn(async () => records),
    listKnownSkills: vi.fn(async () => knownSkills),
    generate: vi.fn(async () => ({ output: answer(), model: "test-model" })),
    ...overrides,
  };
}

const ask = (question: string, d: AskDeps) =>
  runAsk({ question, visitor: "visitor-1" }, d);

describe("runAsk", () => {
  it("returns a checked answer with a link to the project that backs it", async () => {
    const d = deps();
    const result = await ask("What did you build with Node.js?", d);

    expect(result).toEqual({
      answered: true,
      sentences: [
        {
          text: "I built an Orders API with Node.js and PostgreSQL.",
          sources: [
            { id: "project-api", title: "Orders API", href: "/projects/orders-api" },
          ],
        },
      ],
    });
    expect(d.cacheSet).toHaveBeenCalledTimes(1);
  });

  it("answers from study records, which have no page of their own", async () => {
    const d = deps({
      generate: vi.fn(async () => ({
        output: answer({
          sentences: [
            {
              text: "I studied BSc in Computing at Example University.",
              sourceIds: ["education-degree"],
              skills: [],
            },
          ],
        }),
        model: "test-model",
      })),
    });
    const result = await ask("Where did you study?", d);

    expect(result.answered).toBe(true);
    expect(result.sentences[0]?.sources).toEqual([
      { id: "education-degree", title: "BSc in Computing", href: null },
    ]);
  });

  it("drops a sentence that cites no record, or a record that does not exist", async () => {
    const d = deps({
      generate: vi.fn(async () => ({
        output: answer({
          sentences: [
            { text: "I am an expert.", sourceIds: [], skills: [] },
            { text: "I built a thing.", sourceIds: ["project-nope"], skills: [] },
            ...answer().sentences,
          ],
        }),
        model: "test-model",
      })),
    });
    const result = await ask("Tell me about your work", d);

    expect(result.sentences.map((sentence) => sentence.text)).toEqual([
      "I built an Orders API with Node.js and PostgreSQL.",
    ]);
  });

  it("drops a skill that the cited record does not show", async () => {
    const d = deps({
      generate: vi.fn(async () => ({
        output: answer({
          sentences: [
            {
              text: "I ran Kubernetes clusters.",
              sourceIds: ["project-ops"],
              skills: ["Kubernetes"],
            },
            {
              // No skills listed, but a known technology is named that the record lacks.
              text: "My deploy tooling used Kubernetes.",
              sourceIds: ["project-ops"],
              skills: [],
            },
          ],
        }),
        model: "test-model",
      })),
    });

    expect(await ask("Do you know Kubernetes?", d)).toEqual(NOT_IN_RECORDS);
  });

  it("drops a number the record does not show", async () => {
    const d = deps({
      generate: vi.fn(async () => ({
        output: answer({
          sentences: [
            { text: "I wrote 400 unit tests.", sourceIds: ["project-api"], skills: [] },
          ],
        }),
        model: "test-model",
      })),
    });

    expect(await ask("How many tests?", d)).toEqual(NOT_IN_RECORDS);
  });

  it("says it is not in the records when the model cannot answer", async () => {
    const d = deps({
      generate: vi.fn(async () => ({
        output: { canAnswer: false, sentences: [] },
        model: "test-model",
      })),
    });

    expect(await ask("What is the weather?", d)).toEqual(NOT_IN_RECORDS);
  });

  it("uses a saved answer without spending quota or calling the model", async () => {
    const saved: AskResult = { answered: false, sentences: [] };
    const d = deps({ cacheGet: vi.fn(async () => saved) });

    expect(await ask("Anything", d)).toBe(saved);
    expect(d.reserve).not.toHaveBeenCalled();
    expect(d.generate).not.toHaveBeenCalled();
  });

  it("finds the saved answer however the question is spaced or capitalised", async () => {
    const d = deps();
    await ask("  Which   project used DOCKER? ", d);
    await ask("which project used docker?", d);

    const [first, second] = vi.mocked(d.cacheGet).mock.calls;
    expect(first?.[0]).toBe(second?.[0]);
  });

  it("refuses when the visitor or the site has used today's questions", async () => {
    for (const reason of ["visitor", "total"] as const) {
      const d = deps({
        reserve: vi.fn(async () => ({ allowed: false as const, reason })),
      });
      const error = await ask("A real question", d).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(AskError);
      expect((error as AskError).status).toBe(429);
      expect(d.generate).not.toHaveBeenCalled();
    }
  });

  it("refuses questions that are too short or too long before doing anything", async () => {
    for (const question of ["", "  hi ", "x".repeat(301)]) {
      const d = deps();
      const error = await ask(question, d).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(AskError);
      expect((error as AskError).status).toBe(400);
      expect(d.cacheGet).not.toHaveBeenCalled();
      expect(d.reserve).not.toHaveBeenCalled();
    }
  });

  it("does not save anything when the model call fails", async () => {
    const d = deps({
      generate: vi.fn(async () => {
        throw new Error("model down");
      }),
    });

    await expect(ask("A real question", d)).rejects.toThrow("model down");
    expect(d.cacheSet).not.toHaveBeenCalled();
  });

  it("keeps at most six sentences", async () => {
    const sentence = answer().sentences[0]!;
    const d = deps({
      generate: vi.fn(async () => ({
        output: answer({ sentences: Array.from({ length: 9 }, () => sentence) }),
        model: "test-model",
      })),
    });

    expect((await ask("Tell me everything", d)).sentences).toHaveLength(6);
  });
});

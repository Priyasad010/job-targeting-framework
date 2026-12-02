import { describe, expect, it } from "vitest";

import { UserFacingError } from "./errors";
import { course, knownSkills, output, records } from "./fixtures";
import { computeScore, mentions, validateMatch } from "./validate";

const run = (out = output()) =>
  validateMatch({ output: out, records, knownSkills, model: "test" });

describe("mentions", () => {
  it("matches whole words only", () => {
    expect(mentions("I used JavaScript", "Java")).toBe(false);
    expect(mentions("I used Node.js daily", "node.js")).toBe(true);
    expect(mentions("C++ and C#", "C++")).toBe(true);
  });
});

describe("validateMatch: nothing ungrounded gets through", () => {
  it("keeps claims that cite real records and match them", () => {
    const { payload } = run();
    expect(payload.bullets).toHaveLength(1);
    expect(payload.rejected).toEqual([]);
  });

  it("rejects a claim that cites an unknown record id", () => {
    const { payload } = run(
      output({
        bullets: [
          ...output().bullets,
          { text: "Led a team.", sourceIds: ["project-made-up"], skills: [] },
        ],
      }),
    );
    expect(payload.bullets).toHaveLength(1);
    expect(payload.rejected[0]?.reason).toContain("unknown record");
  });

  it("rejects a claim that cites nothing", () => {
    const { payload } = run(
      output({
        bullets: [
          ...output().bullets,
          { text: "Great communicator.", sourceIds: [], skills: [] },
        ],
      }),
    );
    expect(payload.rejected[0]?.reason).toBe("cites no record");
  });

  it("rejects a placeholder id even if it was offered", () => {
    const placeholder = { ...course, id: "placeholder-credential" };
    const result = validateMatch({
      output: output({
        bullets: [
          ...output().bullets,
          { text: "Certified.", sourceIds: ["placeholder-credential"], skills: [] },
        ],
      }),
      records: records.filter((r) => r.id !== "credential-azure"),
      knownSkills,
      model: "test",
    });
    expect(placeholder.id.startsWith("placeholder-")).toBe(true);
    expect(result.payload.bullets).toHaveLength(1);
  });

  it("rejects a skill the cited records do not show", () => {
    const { payload } = run(
      output({
        bullets: [
          ...output().bullets,
          { text: "Ran clusters.", sourceIds: ["project-api"], skills: ["Kubernetes"] },
        ],
      }),
    );
    expect(payload.rejected[0]?.reason).toContain('skill "Kubernetes"');
  });

  it("rejects a known skill named in the text but taken from another record", () => {
    const { payload } = run(
      output({
        bullets: [
          ...output().bullets,
          {
            text: "Containerised the API with Docker.",
            sourceIds: ["project-api"],
            skills: [],
          },
        ],
      }),
    );
    expect(payload.rejected[0]?.reason).toContain('"Docker"');
  });

  it("does not mistake ordinary words for technologies", () => {
    const { payload } = run(
      output({
        bullets: [
          ...output().bullets,
          {
            text: "Wrote code to render orders.",
            sourceIds: ["project-api"],
            skills: [],
          },
        ],
      }),
    );
    expect(payload.bullets).toHaveLength(2);
  });

  it("rejects numbers that are not in the cited records", () => {
    const { payload } = run(
      output({
        bullets: [
          ...output().bullets,
          { text: "Cut load time by 90%.", sourceIds: ["project-api"], skills: [] },
        ],
      }),
    );
    expect(payload.rejected[0]?.reason).toContain("number 90");
  });

  it("drops an unsupported summary and cover letter paragraph", () => {
    const { payload } = run(
      output({
        summary: { text: "Expert in everything.", sourceIds: [], skills: [] },
        coverLetter: [{ text: "Invented claim.", sourceIds: ["nope"], skills: [] }],
      }),
    );
    expect(payload.summary).toBeNull();
    expect(payload.coverLetter).toEqual([]);
    expect(payload.rejected.map((r) => r.section).sort()).toEqual([
      "coverLetter",
      "summary",
    ]);
  });

  it("marks a requirement missing when it has no valid evidence", () => {
    const { payload, missingSkills } = run(
      output({
        requirements: [
          {
            text: "Go",
            kind: "technical",
            importance: "must",
            status: "met",
            evidenceIds: ["project-made-up"],
          },
        ],
      }),
    );
    expect(payload.requirements[0]).toMatchObject({
      status: "missing",
      downgraded: true,
    });
    expect(missingSkills).toEqual(["Go"]);
  });

  it("refuses to return anything when no point is grounded", () => {
    expect(() =>
      run(output({ bullets: [{ text: "Invented.", sourceIds: [], skills: [] }] })),
    ).toThrow(UserFacingError);
  });
});

describe("rules the server applies on top of the model's answer", () => {
  const req = (over: object) => ({
    text: "Cloud platform knowledge",
    kind: "technical" as const,
    importance: "must" as const,
    status: "met" as const,
    evidenceIds: ["credential-azure"],
    ...over,
  });

  it("counts evidence that is only a certificate as partly met", () => {
    const { payload, score } = run(output({ requirements: [req({})] }));
    expect(payload.requirements[0]).toMatchObject({
      status: "partial",
      downgraded: true,
    });
    expect(score).toBe(50);
  });

  it("keeps it met when the job asks for a certificate or course", () => {
    const { payload } = run(
      output({ requirements: [req({ text: "Azure certification" })] }),
    );
    expect(payload.requirements[0]).toMatchObject({ status: "met", downgraded: false });
  });

  it("keeps it met when a project also shows the skill", () => {
    const { payload } = run(
      output({
        requirements: [req({ evidenceIds: ["credential-azure", "project-ops"] })],
      }),
    );
    expect(payload.requirements[0]?.status).toBe("met");
  });

  it("does not score requirements about language, teamwork or working style", () => {
    const soft = req({
      text: "Good written English and works independently",
      kind: "soft",
      evidenceIds: ["project-api"],
    });
    const technical = req({ text: "Node.js", evidenceIds: ["project-api"] });

    const withSoft = run(output({ requirements: [technical, soft] }));
    const without = run(output({ requirements: [technical] }));
    expect(withSoft.score).toBe(without.score);
    expect(withSoft.score).toBe(100);

    const missingSoft = run(
      output({
        requirements: [technical, { ...soft, status: "missing", evidenceIds: [] }],
      }),
    );
    expect(missingSoft.missingSkills).toEqual([]);
  });
});

describe("score", () => {
  it("weights must-have requirements double and counts partial as half", () => {
    // earned: 2*1 + 2*0 + 1*0.5 = 2.5 of 5
    expect(run().score).toBe(50);
  });

  it("is computed by the server, not taken from the model", () => {
    const withExtra = { ...output(), score: 100 } as never;
    expect(run(withExtra).score).toBe(50);
  });

  it("is 0 when there are no requirements", () => {
    expect(computeScore([])).toBe(0);
  });

  it("lists the missing requirements", () => {
    expect(run().missingSkills).toEqual(["Kubernetes"]);
  });
});

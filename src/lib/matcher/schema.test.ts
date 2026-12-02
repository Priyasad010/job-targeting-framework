import { describe, expect, it } from "vitest";

import { TailoredPayloadSchema } from "./schema";

const saved = (requirement: object) => ({
  version: 1,
  model: "m",
  recordIds: ["project-api"],
  records: [
    { id: "project-api", kind: "project", title: "Orders API", slug: "orders-api" },
  ],
  requirements: [requirement],
  summary: null,
  bullets: [],
  coverLetter: [],
  rejected: [],
});

describe("TailoredPayloadSchema", () => {
  it("still opens results saved before requirements were labelled", () => {
    const old = {
      text: "Node.js",
      importance: "must",
      status: "met",
      evidenceIds: ["project-api"],
      downgraded: false,
    };
    expect(TailoredPayloadSchema.safeParse(saved(old)).success).toBe(true);
  });

  it("accepts the label on newer results and rejects an unknown one", () => {
    const labelled = {
      text: "English",
      kind: "soft",
      importance: "nice",
      status: "met",
      evidenceIds: [],
      downgraded: false,
    };
    expect(TailoredPayloadSchema.safeParse(saved(labelled)).success).toBe(true);
    expect(
      TailoredPayloadSchema.safeParse(saved({ ...labelled, kind: "other" })).success,
    ).toBe(false);
  });
});

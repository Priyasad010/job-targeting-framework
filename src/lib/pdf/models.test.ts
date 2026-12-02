import { describe, expect, it } from "vitest";

import { api, course, knownSkills, ops, output, records } from "../matcher/fixtures";
import { validateMatch } from "../matcher/validate";
import {
  buildCoverLetterModel,
  buildCvModel,
  contactLines,
  type PdfSource,
} from "./models";

function source(records_ = records, out = output()): PdfSource {
  const { payload } = validateMatch({ output: out, records, knownSkills, model: "test" });
  return { payload, records: records_, knownSkills };
}

describe("buildCvModel", () => {
  it("builds the skills section only from the cited records", () => {
    const cv = buildCvModel(source());
    // Only the Orders API is cited, so Docker and Render must not appear.
    expect(cv.skills).toEqual(["Node.js", "PostgreSQL"]);
    expect(cv.skills).not.toContain("Docker");
    expect(cv.skills).not.toContain("Kubernetes");
  });

  it("never lists a skill that is absent from every cited record", () => {
    const cv = buildCvModel(source());
    const allowed = new Set([...api.techStack, ...ops.techStack]);
    expect(cv.skills.every((skill) => allowed.has(skill))).toBe(true);
  });

  it("lists only the skills the text claims or the job description names", () => {
    const both = output({
      bullets: [
        ...output().bullets,
        { text: "Containerised deploys.", sourceIds: ["project-ops"], skills: [] },
      ],
    });
    const base = source(records, both);

    // Docker and Render are both in the cited Deploy tooling record.
    expect(buildCvModel(base).skills).toEqual(["Node.js", "PostgreSQL"]);
    expect(
      buildCvModel({ ...base, jobDescription: "We use Docker in production." }).skills,
    ).toEqual(["Node.js", "PostgreSQL", "Docker"]);
  });

  it("takes headings from the records, not from the model", () => {
    const cv = buildCvModel(source());
    expect(cv.entries.map((entry) => entry.heading)).toEqual(["Orders API"]);
    expect(cv.summary).toBe("Developer who builds APIs.");
  });

  it("lists a certificate only when a claim cites it", () => {
    expect(buildCvModel(source()).certificates).toEqual([]);

    const cited = output({
      bullets: [
        ...output().bullets,
        { text: "Completed Azure Basics.", sourceIds: ["credential-azure"], skills: [] },
      ],
    });
    const cv = buildCvModel(source(records, cited));
    expect(cv.entries.map((entry) => entry.heading)).toEqual(["Orders API"]);
    expect(cv.certificates).toEqual([
      { title: course.title, issuer: "Example Academy", date: "Oct 2026" },
    ]);
  });

  it("drops claims whose records changed or were removed since the match", () => {
    // The Orders API record no longer lists PostgreSQL, so the bullet is no longer true.
    const changed = {
      ...api,
      techStack: ["Node.js"],
      facts: "Project: Orders API\nSummary: REST API for orders.\nTechnologies: Node.js",
    };
    const cv = buildCvModel(source([changed, ops, course]));
    expect(cv.entries).toEqual([]);

    const gone = buildCvModel(source([ops, course]));
    expect(gone.entries).toEqual([]);
    expect(gone.summary).toBeNull();
  });
});

describe("buildCoverLetterModel", () => {
  it("keeps only grounded paragraphs", () => {
    expect(buildCoverLetterModel(source()).paragraphs).toEqual([
      "I built an orders API.",
    ]);
    expect(buildCoverLetterModel(source([ops, course])).paragraphs).toEqual([]);
  });
});

describe("contactLines", () => {
  const input = {
    location: "Colombo",
    github: "https://github.com/x",
    linkedin: "https://linkedin.com/in/x",
    email: "me@example.test",
    phone: "0700000000",
  };

  it("includes email and phone on a private CV", () => {
    expect(contactLines({ ...input, includePrivate: true })).toEqual([
      "Colombo",
      "me@example.test",
      "0700000000",
      "https://github.com/x",
      "https://linkedin.com/in/x",
    ]);
  });

  it("leaves email and phone off the public demo", () => {
    const lines = contactLines({ ...input, includePrivate: false });
    expect(lines).toEqual([
      "Colombo",
      "https://github.com/x",
      "https://linkedin.com/in/x",
    ]);
    expect(lines.join(" ")).not.toContain("example.test");
    expect(lines.join(" ")).not.toContain("0700000000");
  });

  it("skips anything that is not set", () => {
    expect(
      contactLines({
        ...input,
        email: undefined,
        phone: undefined,
        includePrivate: true,
      }),
    ).not.toContain(undefined);
  });
});

describe("education on the CV", () => {
  it("comes from the records and is not touched by the model's claims", () => {
    const education = [
      {
        degree: "BSc",
        institution: "Uni",
        period: "2022 - 2027",
        details: ["Faculty of X."],
      },
    ];
    expect(buildCvModel({ ...source(), education }).education).toEqual(education);
    expect(buildCvModel(source()).education).toEqual([]);
  });
});

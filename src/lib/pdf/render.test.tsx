import { renderToBuffer } from "@react-pdf/renderer";
import { describe, expect, it } from "vitest";

import { CoverLetterDocument, CvDocument } from "@/components/pdf/documents";

import { knownSkills, output, records } from "../matcher/fixtures";
import { validateMatch } from "../matcher/validate";
import { buildCoverLetterModel, buildCvModel } from "./models";

const { payload } = validateMatch({
  output: output(),
  records,
  knownSkills,
  model: "test",
});
const source = { payload, records, knownSkills };
const header = {
  name: "Test Person",
  headline: "Developer",
  contact: ["Colombo", "a@b.test"],
};

describe("PDF rendering", () => {
  it("renders the CV as a PDF", async () => {
    const buffer = await renderToBuffer(
      <CvDocument header={header} cv={buildCvModel(source)} />,
    );
    expect(buffer.subarray(0, 5).toString()).toBe("%PDF-");
    expect(buffer.length).toBeGreaterThan(1000);
  });

  it("renders the cover letter as a PDF", async () => {
    const buffer = await renderToBuffer(
      <CoverLetterDocument
        header={header}
        letter={buildCoverLetterModel(source)}
        date="1 December 2026"
        company="Acme"
        jobTitle="Engineer"
        links={[]}
      />,
    );
    expect(buffer.subarray(0, 5).toString()).toBe("%PDF-");
  });
});

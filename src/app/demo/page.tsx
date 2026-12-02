import type { Metadata } from "next";

import { MatchResult } from "@/components/match-result";
import { demoMatch } from "@/lib/demo/example";

export const metadata: Metadata = {
  title: "Job matcher demo",
  description:
    "How the job matcher turns a job description into a score, a CV and a cover letter that only use verified records.",
};

function Notice() {
  const recorded = demoMatch.source === "recorded";

  return (
    <aside
      aria-label="About this demo"
      className="border-rule bg-surface mt-6 rounded-md border p-5"
    >
      <p className="font-semibold">
        {recorded
          ? `Recorded from a real run on ${demoMatch.recordedOn}${demoMatch.model ? ` with ${demoMatch.model}` : ""}.`
          : "Sample output. The records are real; the job is made up."}
      </p>
      <p className="mt-2 max-w-[68ch]">
        {recorded
          ? "The company name is replaced and the job description is not shown."
          : "It shows the format of a result. A real run is recorded here once the matcher has been used on a real job."}{" "}
        The live matcher is private because every run uses a limited AI quota.
      </p>
      <ol className="mt-3 max-w-[68ch] list-decimal pl-5">
        <li>
          A vector search (pgvector) finds the records closest to the job description.
        </li>
        <li>
          An AI model drafts the CV points and cover letter. Every sentence must cite
          records.
        </li>
        <li>
          The server removes any sentence whose cited records do not show its skills or
          numbers, and works out the score itself.
        </li>
      </ol>
    </aside>
  );
}

export default function DemoPage() {
  return (
    <MatchResult
      jobTitle={demoMatch.jobTitle}
      company={demoMatch.company}
      score={demoMatch.matchScore}
      payload={demoMatch.payload}
      cvHref="/demo/cv.pdf"
      letterHref="/demo/cover-letter.pdf"
      backHref="/"
      backLabel="Back to portfolio"
      notice={<Notice />}
    />
  );
}

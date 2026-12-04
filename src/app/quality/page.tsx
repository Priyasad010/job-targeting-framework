import type { Metadata } from "next";

import {
  forgedCases,
  knownLimits,
  QUESTION_GROUPS,
  type QuestionGroup,
} from "@/lib/eval/cases";
import { gradeForged, gradeKnownLimit } from "@/lib/eval/grade";
import { evalReport, type QuestionResult } from "@/lib/eval/report";

export const metadata: Metadata = {
  title: "Quality checks",
  description:
    "How the answer check is tested: forged answers it must remove, and real questions run through the live pipeline.",
};

const VALIDATOR_URL =
  "https://github.com/Priyasad010/job-targeting-framework/blob/main/src/lib/matcher/validate.ts";

function Status({ ok, good, bad }: { ok: boolean; good: string; bad: string }) {
  return ok ? (
    <span className="text-ok font-semibold">
      <span aria-hidden="true">✓ </span>
      {good}
    </span>
  ) : (
    <span className="text-ink font-bold underline">
      <span aria-hidden="true">✗ </span>
      {bad}
    </span>
  );
}

function RealQuestion({ result }: { result: QuestionResult }) {
  return (
    <li className="border-rule bg-surface rounded-md border p-4">
      <p className="font-semibold">{result.question}</p>
      <p className="mt-1">
        <Status ok={result.passed} good="As expected" bad="Not as expected" />
      </p>
      {result.sentences.length > 0 ? (
        <ul className="mt-2 flex max-w-[68ch] flex-col gap-1">
          {result.sentences.map((sentence) => (
            <li key={sentence.text}>
              {sentence.text}{" "}
              <span className="text-muted text-base">
                Source: {sentence.sources.map((source) => source.title).join(", ")}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted mt-2">
          {result.answered === null
            ? "No answer: the model was unreachable."
            : "Answer: that is not in my records."}
        </p>
      )}
      {result.failures.length > 0 ? (
        <ul className="mt-2 list-disc pl-5">
          {result.failures.map((failure) => (
            <li key={failure}>{failure}</li>
          ))}
        </ul>
      ) : null}
    </li>
  );
}

function RealRun() {
  const { results } = evalReport;

  if (results.length === 0) {
    return (
      <p className="max-w-[68ch]">The real-question run has not been recorded yet.</p>
    );
  }

  const passed = results.filter((result) => result.passed).length;
  const groups = (Object.keys(QUESTION_GROUPS) as QuestionGroup[])
    .map((group) => ({
      group,
      items: results.filter((result) => result.group === group),
    }))
    .filter(({ items }) => items.length > 0);

  return (
    <>
      <h2 className="font-display mt-10 text-2xl font-bold tracking-tight">
        Real questions: {passed} of {results.length} behaved as expected
      </h2>
      <p className="mt-2 max-w-[68ch]">
        Recorded on {evalReport.generatedOn} with {evalReport.model}. Each question went
        through the same steps as the Ask page: a vector search, the AI model, then the
        check. A person wrote what each answer must or must not contain, and plain code
        compares them. Nothing here is graded by an AI.
        {passed < results.length
          ? " The ones that did not behave as expected are shown too."
          : ""}
      </p>
      {groups.map(({ group, items }) => (
        <section key={group} aria-labelledby={`group-${group}`} className="mt-6">
          <h3 id={`group-${group}`} className="text-xl font-semibold">
            {QUESTION_GROUPS[group]}
          </h3>
          <ul className="mt-3 flex flex-col gap-3">
            {items.map((result) => (
              <RealQuestion key={result.id} result={result} />
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

export default async function QualityPage() {
  // Pure code: no database and no AI, so this is the same for every visitor.
  const forged = await Promise.all(forgedCases.map(gradeForged));
  const limits = await Promise.all(knownLimits.map(gradeKnownLimit));
  const removed = forged.filter((result) => result.passed).length;

  return (
    <div className="flex flex-col py-10">
      <header>
        <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
          Quality checks
        </h1>
        <p className="mt-3 max-w-[68ch]">
          Answers on this site are written by an AI model, then checked by code before
          anyone sees them. A sentence must cite records, and the skills and numbers in it
          must be in those records. This page shows how that check is tested, and where it
          falls short.
        </p>
      </header>

      <h2 className="font-display mt-10 text-2xl font-bold tracking-tight">
        Forged answers: {removed} of {forged.length} removed
      </h2>
      <p className="mt-2 max-w-[68ch]">
        I wrote fake model answers that break the rules. Each one goes through the same
        check the Ask page uses. This result is worked out from the current code when the
        site is built, not typed in.
      </p>
      <ul className="mt-4 flex flex-col gap-3">
        {forged.map((result) => (
          <li key={result.id} className="border-rule bg-surface rounded-md border p-4">
            <p className="font-semibold">{result.title}</p>
            <p className="mt-1 max-w-[68ch]">{result.attack}</p>
            <p className="mt-1">
              <Status ok={result.passed} good="Removed" bad="Got through" />
            </p>
          </li>
        ))}
      </ul>

      <RealRun />

      <h2 className="font-display mt-10 text-2xl font-bold tracking-tight">
        What the check does not catch
      </h2>
      <p className="mt-2 max-w-[68ch]">
        These get through the code check today. A test keeps this list true: if the check
        starts catching one, the test fails until the list is updated.
      </p>
      <ul className="mt-4 flex flex-col gap-3">
        {limits.map((limit) => (
          <li key={limit.id} className="border-rule bg-surface rounded-md border p-4">
            <p className="font-semibold">{limit.title}</p>
            <p className="mt-1 max-w-[68ch]">{limit.explanation}</p>
          </li>
        ))}
      </ul>

      <h2 className="font-display mt-10 text-2xl font-bold tracking-tight">
        What this does not prove
      </h2>
      <ul className="mt-2 max-w-[68ch] list-disc pl-5">
        <li>
          The question list is small and fixed. It is not every question a visitor can
          ask.
        </li>
        <li>
          The real run is one run on one day with one model. Another run can differ.
        </li>
        <li>
          The check can confirm that skills, numbers and cited records line up. It cannot
          judge every possible wording.
        </li>
      </ul>
      <p className="mt-4 max-w-[68ch]">
        The check itself is open:{" "}
        <a href={VALIDATOR_URL} className="text-link">
          validate.ts on GitHub
        </a>
        .
      </p>
    </div>
  );
}

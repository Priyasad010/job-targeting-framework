import Link from "next/link";

import type { TailoredPayload } from "@/lib/matcher/schema";

const STATUS = {
  met: "Met",
  partial: "Partly met",
  missing: "Not shown in my records",
} as const;

export type MatchResultProps = {
  jobTitle: string;
  company: string;
  score: number;
  payload: TailoredPayload;
  cvHref: string;
  letterHref: string;
  backHref: string;
  backLabel: string;
  /** Shown above the title, e.g. to say that a result is a sample. */
  notice?: React.ReactNode;
};

/** The result of one match. Used by the private matcher and by the public demo. */
export function MatchResult({
  jobTitle,
  company,
  score,
  payload,
  cvHref,
  letterHref,
  backHref,
  backLabel,
  notice,
}: MatchResultProps) {
  return (
    <div className="py-10">
      <Link href={backHref} className="text-link">
        {backLabel}
      </Link>
      {notice}
      <h1 className="font-display mt-5 text-4xl font-bold tracking-tight sm:text-5xl">
        {jobTitle}, {company}
      </h1>

      <div className="mt-6 flex flex-wrap items-end gap-x-10 gap-y-4">
        <p className="flex flex-col-reverse">
          <span className="text-muted">Match score</span>
          <span className="font-display text-6xl leading-none font-bold">
            <span className="highlight">{score}%</span>
          </span>
        </p>
        <p className="flex gap-5">
          <a href={cvHref} className="text-link font-semibold">
            Download CV (PDF)
          </a>
          <a href={letterHref} className="text-link font-semibold">
            Download cover letter (PDF)
          </a>
        </p>
      </div>
      <p className="text-muted mt-3 max-w-[68ch]">
        The score is worked out from the evidence behind each requirement, not by the AI.
        Must-have requirements count double.
      </p>

      <Requirements payload={payload} />

      <section aria-labelledby="cv-heading" className="mt-12">
        <h2 id="cv-heading" className="font-display text-3xl font-bold">
          CV points
        </h2>
        {payload.summary && <Claim claim={payload.summary} payload={payload} />}
        <ul className="divide-rule mt-2 divide-y">
          {payload.bullets.map((bullet) => (
            <li key={bullet.text}>
              <Claim claim={bullet} payload={payload} />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="letter-heading" className="mt-12">
        <h2 id="letter-heading" className="font-display text-3xl font-bold">
          Cover letter
        </h2>
        {payload.coverLetter.map((paragraph) => (
          <Claim key={paragraph.text} claim={paragraph} payload={payload} />
        ))}
      </section>

      {payload.rejected.length > 0 && (
        <details className="border-rule mt-12 rounded-md border p-4">
          <summary className="cursor-pointer font-semibold">
            Removed because the records do not support them ({payload.rejected.length})
          </summary>
          <ul className="mt-3 flex flex-col gap-3">
            {payload.rejected.map((item) => (
              <li key={item.text}>
                <p>{item.text}</p>
                <p className="text-muted">Reason: {item.reason}</p>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function sourceLabel(payload: TailoredPayload, id: string) {
  const record = payload.records.find((item) => item.id === id);
  if (!record) return null;
  return record.slug ? (
    <Link key={id} href={`/projects/${record.slug}`} className="text-link">
      {record.title}
    </Link>
  ) : (
    <span key={id}>{record.title}</span>
  );
}

function Claim({
  claim,
  payload,
}: {
  claim: TailoredPayload["bullets"][number];
  payload: TailoredPayload;
}) {
  return (
    <div className="py-3">
      <p className="max-w-[68ch]">{claim.text}</p>
      <p className="text-muted mt-1 flex flex-wrap gap-x-2">
        <span>Based on:</span>
        {claim.sourceIds.map((id) => sourceLabel(payload, id))}
      </p>
    </div>
  );
}

function Requirements({ payload }: { payload: TailoredPayload }) {
  return (
    <section aria-labelledby="requirements-heading" className="mt-12">
      <h2 id="requirements-heading" className="font-display text-3xl font-bold">
        What the job asks for
      </h2>
      <div className="panel mt-4 overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-ink border-b-2">
              <th scope="col" className="py-2 pr-4">
                Requirement
              </th>
              <th scope="col" className="py-2 pr-4">
                Status
              </th>
              <th scope="col" className="py-2">
                Evidence
              </th>
            </tr>
          </thead>
          <tbody>
            {payload.requirements.map((requirement) => (
              <tr key={requirement.text} className="border-rule border-b align-top">
                <td className="py-3 pr-4">
                  {requirement.text}
                  {requirement.importance === "must" && requirement.kind !== "soft" && (
                    <span className="text-muted"> (must have)</span>
                  )}
                </td>
                <td className="py-3 pr-4 font-semibold">
                  {requirement.kind === "soft" ? (
                    <span className="text-muted font-normal">Not scored</span>
                  ) : (
                    <span
                      className={requirement.status === "met" ? "highlight" : undefined}
                    >
                      {STATUS[requirement.status]}
                    </span>
                  )}
                </td>
                <td className="py-3">
                  <span className="flex flex-wrap gap-x-3">
                    {requirement.evidenceIds.map((id) => sourceLabel(payload, id))}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-muted mt-3 max-w-[68ch]">
        Requirements about language, teamwork or working style cannot be checked against
        records, so they are not scored. A certificate on its own counts as partly met.
      </p>
    </section>
  );
}

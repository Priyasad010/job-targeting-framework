import Link from "next/link";

import type { EvidenceMatrix, MatrixSource } from "@/lib/matrix";

const GLYPH = {
  project: "h-3 w-3 rounded-[2px] bg-current",
  experience: "h-3 w-3 rotate-45 bg-current",
  credential: "h-3 w-3 rounded-full border-2 border-current",
} as const;

const MEANING = {
  project: "built in a project",
  experience: "used at work",
  credential: "studied in a course",
} as const;

function Glyph({ source }: { source: MatrixSource }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block ${GLYPH[source.kind]} ${source.matchesRole ? "text-mark-fg" : "text-ink"}`}
    />
  );
}

/**
 * Skills against the records that show them. A filled square is a project that lists the
 * skill, a diamond is work whose own text names it, a ring is a course. It is a real table
 * so a screen reader can read it row by row.
 */
export function EvidenceMatrixTable({
  matrix,
  limit,
}: {
  matrix: EvidenceMatrix;
  limit?: number;
}) {
  const rows = limit ? matrix.rows.slice(0, limit) : matrix.rows;

  if (rows.length === 0) {
    return <p className="panel p-5">No skills are recorded yet.</p>;
  }

  return (
    <div>
      <div
        role="region"
        aria-labelledby="matrix-heading"
        tabIndex={0}
        className="panel relative overflow-x-auto"
      >
        <table className="w-full border-collapse text-left text-base">
          <caption className="sr-only">
            Which project, job or course shows each skill. A symbol means it does.
          </caption>
          <thead>
            <tr className="border-line border-b">
              <th
                scope="col"
                className="bg-panel sticky left-0 min-w-36 px-4 py-3 text-left font-semibold"
              >
                Skill
              </th>
              {matrix.sources.map((source) => (
                <th
                  key={source.id}
                  scope="col"
                  className="min-w-28 px-3 py-3 align-bottom font-semibold"
                >
                  <span className="flex flex-col items-start gap-2">
                    <Glyph source={source} />
                    <span className={source.matchesRole ? "highlight" : undefined}>
                      {source.href ? (
                        <Link href={source.href} className="hover:underline">
                          {source.title}
                        </Link>
                      ) : (
                        source.title
                      )}
                    </span>
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.skill} className="border-line border-b last:border-b-0">
                <th
                  scope="row"
                  className={`bg-panel sticky left-0 border-l-4 px-4 py-2.5 font-medium ${
                    row.matchesRole ? "border-mark-fg" : "border-transparent"
                  }`}
                >
                  {row.skill}
                </th>
                {matrix.sources.map((source, index) => (
                  <td key={source.id} className="px-3 py-2.5 text-center">
                    {row.proven[index] ? (
                      <span
                        className={`inline-flex ${source.matchesRole ? "text-mark-fg" : "text-ink"}`}
                      >
                        <Glyph source={source} />
                        <span className="sr-only">
                          {row.skill}: {MEANING[source.kind]}, {source.title}
                        </span>
                      </span>
                    ) : null}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="text-muted mt-3 flex flex-wrap gap-x-6 gap-y-2 text-base">
        {(["project", "experience", "credential"] as const).map((kind) => (
          <li key={kind} className="flex items-center gap-2">
            <span aria-hidden="true" className={`inline-block text-ink ${GLYPH[kind]}`} />
            {MEANING[kind]}
          </li>
        ))}
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="highlight">
            Highlight
          </span>
          marks work that fits the chosen role, and a bar beside a skill that it shows
        </li>
      </ul>
    </div>
  );
}

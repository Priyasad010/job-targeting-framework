import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { SiteNav } from "@/components/site-nav";
import { getProjects } from "@/lib/data";
import { parseRole, withRole } from "@/lib/roles";
import { buildSkillMatrix } from "@/lib/skills";

export const metadata: Metadata = { title: "Skills and evidence" };

export default function SkillsPage({ searchParams }: PageProps<"/skills">) {
  return (
    <Suspense fallback={<p role="status">Loading skills</p>}>
      <SkillMatrix searchParams={searchParams} />
    </Suspense>
  );
}

async function SkillMatrix({ searchParams }: Pick<PageProps<"/skills">, "searchParams">) {
  const role = parseRole((await searchParams).role);
  const rows = buildSkillMatrix(await getProjects(), role);

  return (
    <>
      <SiteNav path="/skills" role={role} />
      <main className="py-10">
        <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
          Skills and evidence
        </h1>
        <p className="mt-3 max-w-[68ch]">
          Each technology is listed with the projects that use it. In a group project, the
          stack belongs to the whole team; the project page says which part was mine.
        </p>
        {role && (
          <p className="mt-2">
            <span className="highlight">Highlighted</span> technologies appear in{" "}
            {role.label} projects.
          </p>
        )}

        {rows.length === 0 ? (
          <p className="mt-8">No projects yet, so there is no skill evidence to show.</p>
        ) : (
          <table className="mt-8 w-full border-collapse text-left">
            <thead>
              <tr className="border-ink border-b-2">
                <th scope="col" className="w-1/3 py-2 pr-4">
                  Technology
                </th>
                <th scope="col" className="py-2">
                  Evidence
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.skill}
                  data-match={row.matchesRole}
                  className="border-rule border-b align-top"
                >
                  <th scope="row" className="py-3 pr-4 font-semibold">
                    <span className={row.matchesRole ? "highlight" : undefined}>
                      {row.skill}
                    </span>
                  </th>
                  <td className="py-3">
                    <ul className="flex flex-col gap-2">
                      {row.evidence.map((item) => {
                        const href = withRole(`/projects/${item.slug}`, role);
                        return (
                          <li key={item.slug} className="flex flex-wrap gap-x-4">
                            <span>
                              <Link href={href} className="text-link font-semibold">
                                {item.title}
                              </Link>
                              {item.isGroup && (
                                <span className="text-muted"> (group project)</span>
                              )}
                            </span>
                            {item.repoUrl && (
                              <a
                                href={item.repoUrl}
                                aria-label={`Source code of ${item.title}`}
                                className="text-link"
                              >
                                Code
                              </a>
                            )}
                            {item.liveUrl && (
                              <a
                                href={item.liveUrl}
                                aria-label={`Live site of ${item.title}`}
                                className="text-link"
                              >
                                Live
                              </a>
                            )}
                            {item.hasDiagram && (
                              <Link
                                href={`${href}#architecture`}
                                aria-label={`Architecture diagram of ${item.title}`}
                                className="text-link"
                              >
                                Diagram
                              </Link>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </main>
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { getProject } from "@/lib/data";
import { diagramPaths, externalUrl } from "@/lib/links";
import { isGroupProject, parseMetrics } from "@/lib/metrics";
import { splitMyPart } from "@/lib/project-text";
import { matchesRole, parseRole, withRole } from "@/lib/roles";

export const metadata: Metadata = { title: "Project" };

type Props = PageProps<"/projects/[slug]">;

export default function ProjectPage(props: Props) {
  return (
    <Suspense
      fallback={
        <p role="status" className="text-muted py-16">
          Loading project
        </p>
      }
    >
      <Project {...props} />
    </Suspense>
  );
}

async function Project({ params, searchParams }: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const role = parseRole(query.role);
  const project = await getProject(slug);
  if (!project) notFound();

  const repo = externalUrl(project.repoUrl);
  const live = externalUrl(project.liveUrl);
  const diagrams = diagramPaths(project.diagramUrls);
  const metrics = parseMetrics(project.metrics);
  const { overview, myPart } = splitMyPart(project.summary);
  const fits = role ? matchesRole(project, role) : false;

  return (
    <div className="flex flex-col gap-10 py-10">
      <header>
        <Link href={withRole("/", role)} className="text-link">
          Back to all work
        </Link>
        <h1 className="font-display mt-5 text-4xl font-bold tracking-tight sm:text-6xl">
          {project.title}
        </h1>
        <p className="mt-4 flex flex-wrap items-center gap-3">
          {fits && role ? (
            <span className="tag-match font-semibold">Fits {role.label}</span>
          ) : null}
          {isGroupProject(project.metrics) ? (
            <span className="chip text-muted">Group project</span>
          ) : null}
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
        <div className="flex flex-col gap-8">
          <section aria-labelledby="overview-heading" className="panel p-5 sm:p-6">
            <h2 id="overview-heading" className="font-display text-2xl font-bold">
              What it is
            </h2>
            <p className="mt-3 max-w-[68ch] text-lg">{overview}</p>
          </section>

          {myPart ? (
            <section
              aria-labelledby="mypart-heading"
              className="panel border-mark-fg p-5 sm:p-6"
            >
              <h2 id="mypart-heading" className="font-display text-2xl font-bold">
                My part
              </h2>
              <p className="mt-3 max-w-[68ch] text-lg">{myPart}</p>
            </section>
          ) : null}

          {project.architectureNotes || diagrams.length > 0 ? (
            <section id="architecture" aria-labelledby="architecture-heading">
              <h2 id="architecture-heading" className="font-display text-2xl font-bold">
                Architecture
              </h2>
              {project.architectureNotes ? (
                <p className="mt-3 max-w-[68ch]">{project.architectureNotes}</p>
              ) : null}
              {diagrams.map((src, index) => (
                <a
                  key={src}
                  href={src}
                  className="border-line mt-5 block overflow-hidden rounded-[10px] border bg-white"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- static SVG */}
                  <img
                    src={src}
                    alt={`${project.title} architecture diagram ${index + 1}`}
                    width={640}
                    height={450}
                    className="mx-auto h-auto w-full max-w-3xl"
                  />
                </a>
              ))}
            </section>
          ) : null}
        </div>

        <aside aria-label="Project facts" className="flex flex-col gap-6">
          {(repo || live) && (
            <section className="panel p-5">
              <h2 className="font-display text-xl font-bold">Links</h2>
              <p className="mt-3 flex flex-col gap-2 font-semibold">
                {repo ? (
                  <a href={repo} className="text-link">
                    Source code
                  </a>
                ) : null}
                {live ? (
                  <a href={live} className="text-link">
                    Live site
                  </a>
                ) : null}
              </p>
            </section>
          )}

          {metrics.length > 0 ? (
            <section className="panel p-5">
              <h2 className="font-display text-xl font-bold">In numbers</h2>
              <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4">
                {metrics.map((metric) => (
                  <div key={metric.key} className="flex flex-col-reverse">
                    <dt className="text-muted text-base">{metric.label}</dt>
                    <dd className="font-mono text-3xl leading-none font-medium tabular-nums">
                      {metric.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}

          <section aria-labelledby="stack-heading" className="panel p-5">
            <h2 id="stack-heading" className="font-display text-xl font-bold">
              Technologies
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {project.techStack.map((tech) => (
                <li key={tech} className="chip">
                  {tech}
                </li>
              ))}
            </ul>
            <p className="mt-4">
              <Link href={withRole("/skills", role)} className="text-link font-semibold">
                See where else each one is used
              </Link>
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}

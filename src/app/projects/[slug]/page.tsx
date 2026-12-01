import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { SiteNav } from "@/components/site-nav";
import { getProject } from "@/lib/data";
import { diagramPaths, externalUrl } from "@/lib/links";
import { isGroupProject, parseMetrics } from "@/lib/metrics";
import { parseRole, withRole } from "@/lib/roles";

export const metadata: Metadata = { title: "Project" };

type Props = PageProps<"/projects/[slug]">;

export default function ProjectPage(props: Props) {
  return (
    <Suspense fallback={<p role="status">Loading project</p>}>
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

  return (
    <>
      <SiteNav path={`/projects/${project.slug}`} role={role} />
      <main className="py-10">
        <Link href={withRole("/", role)} className="text-link">
          Back to all work
        </Link>
        <h1 className="font-display mt-5 text-4xl font-bold tracking-tight sm:text-5xl">
          {project.title}
        </h1>
        {isGroupProject(project.metrics) && (
          <p className="text-muted mt-1 font-semibold">Group project</p>
        )}
        <p className="mt-4 max-w-[68ch] text-xl">{project.summary}</p>
        {(repo || live) && (
          <p className="mt-4 flex gap-5">
            {repo && (
              <a href={repo} className="text-link">
                Source code
              </a>
            )}
            {live && (
              <a href={live} className="text-link">
                Live site
              </a>
            )}
          </p>
        )}

        {metrics.length > 0 && (
          <dl className="border-rule mt-8 flex flex-wrap gap-x-10 gap-y-3 border-y py-4">
            {metrics.map((metric) => (
              <div key={metric.key} className="flex flex-col-reverse">
                <dt className="text-muted">{metric.label}</dt>
                <dd className="font-display text-3xl font-bold">{metric.value}</dd>
              </div>
            ))}
          </dl>
        )}

        {(project.architectureNotes || diagrams.length > 0) && (
          <section
            id="architecture"
            aria-labelledby="architecture-heading"
            className="mt-10"
          >
            <h2 id="architecture-heading" className="font-display text-3xl font-bold">
              Architecture
            </h2>
            {project.architectureNotes && (
              <p className="mt-3 max-w-[68ch]">{project.architectureNotes}</p>
            )}
            {diagrams.map((src, index) => (
              <a
                key={src}
                href={src}
                className="border-rule mt-5 block rounded-md border"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- static SVG */}
                <img
                  src={src}
                  alt={`${project.title} architecture diagram ${index + 1}`}
                  width={640}
                  height={450}
                  className="mx-auto h-auto w-full max-w-3xl rounded-md"
                />
              </a>
            ))}
          </section>
        )}

        <section aria-labelledby="stack-heading" className="mt-10">
          <h2 id="stack-heading" className="font-display text-3xl font-bold">
            Technologies
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {project.techStack.map((tech) => (
              <li key={tech} className="tag">
                {tech}
              </li>
            ))}
          </ul>
        </section>
      </main>
    </>
  );
}

import Link from "next/link";
import { ViewTransition } from "react";

import { diagramPaths, externalUrl } from "@/lib/links";
import { isGroupProject, parseMetrics } from "@/lib/metrics";
import { matchesRole, withRole, type Role } from "@/lib/roles";

type Project = {
  id: string;
  title: string;
  slug: string;
  summary: string;
  techStack: string[];
  roleTags: string[];
  repoUrl: string | null;
  liveUrl: string | null;
  diagramUrls: string[];
  metrics: unknown;
};

/** A summary without the "My part:" text, which has its own place on the project page. */
function overview(summary: string): string {
  const cut = summary.search(/\s*My part:/i);
  return (cut === -1 ? summary : summary.slice(0, cut)).trim();
}

export function ProjectCard({ project, role }: { project: Project; role: Role | null }) {
  const href = withRole(`/projects/${project.slug}`, role);
  const diagram = diagramPaths(project.diagramUrls)[0];
  const repo = externalUrl(project.repoUrl);
  const live = externalUrl(project.liveUrl);
  const matched = role ? matchesRole(project, role) : false;
  const metrics = parseMetrics(project.metrics);

  return (
    <ViewTransition name={`project-${project.id}`} default="none" share="morph">
      <article className="panel grid gap-6 p-5 sm:p-6 md:grid-cols-[1fr_17rem]">
        <div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h3 className="font-display text-2xl font-semibold tracking-tight">
              <Link href={href} className="hover:text-signal">
                {project.title}
              </Link>
            </h3>
            {matched && role ? (
              <span className="tag-match text-sm font-semibold">Fits {role.label}</span>
            ) : null}
            {isGroupProject(project.metrics) ? (
              <span className="chip text-muted">Group project</span>
            ) : null}
          </div>

          <p className="mt-3 max-w-[68ch]">{overview(project.summary)}</p>

          {metrics.length > 0 ? (
            <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2">
              {metrics.map((metric) => (
                <div key={metric.key} className="flex items-baseline gap-2">
                  <dd className="font-mono text-xl font-medium tabular-nums">
                    {metric.value}
                  </dd>
                  <dt className="text-muted text-base">{metric.label.toLowerCase()}</dt>
                </div>
              ))}
            </dl>
          ) : null}

          <ul aria-label="Technologies" className="mt-4 flex flex-wrap gap-2">
            {project.techStack.map((tech) => (
              <li key={tech} className="chip">
                {tech}
              </li>
            ))}
          </ul>

          <p className="mt-5 flex flex-wrap gap-x-6 gap-y-1 font-semibold">
            <Link href={href} className="text-link">
              Read the case study
            </Link>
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
        </div>

        {diagram ? (
          <Link
            href={href}
            tabIndex={-1}
            aria-hidden="true"
            className="border-line hidden self-start overflow-hidden rounded-md border bg-white md:block"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- static SVG */}
            <img src={diagram} alt="" width={640} height={450} className="h-auto" />
          </Link>
        ) : null}
      </article>
    </ViewTransition>
  );
}

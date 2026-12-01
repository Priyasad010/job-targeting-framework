import Link from "next/link";

import type { getProjects } from "@/lib/data";
import { diagramPaths, externalUrl } from "@/lib/links";
import { isGroupProject } from "@/lib/metrics";
import { withRole, type Role } from "@/lib/roles";

type Project = Awaited<ReturnType<typeof getProjects>>[number];

export function ProjectList({
  projects,
  role,
  highlighted = false,
}: {
  projects: Project[];
  role: Role | null;
  highlighted?: boolean;
}) {
  return (
    <ul className="divide-rule divide-y">
      {projects.map((project) => {
        const href = withRole(`/projects/${project.slug}`, role);
        const diagram = diagramPaths(project.diagramUrls)[0];
        const repo = externalUrl(project.repoUrl);
        const live = externalUrl(project.liveUrl);

        return (
          <li key={project.id}>
            <article className="grid gap-5 py-7 md:grid-cols-[1fr_15rem]">
              <div>
                <h3 className="font-display text-2xl font-semibold">
                  <Link href={href} className="hover:text-link">
                    <span className={highlighted ? "highlight" : undefined}>
                      {project.title}
                    </span>
                  </Link>
                </h3>
                {isGroupProject(project.metrics) && (
                  <p className="text-muted font-semibold">Group project</p>
                )}
                <p className="mt-2 max-w-[68ch]">{project.summary}</p>
                <ul aria-label="Technologies" className="mt-3 flex flex-wrap gap-2">
                  {project.techStack.map((tech) => (
                    <li key={tech} className="tag">
                      {tech}
                    </li>
                  ))}
                </ul>
                <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1">
                  <Link href={href} className="text-link">
                    Project details
                  </Link>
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
              </div>
              {diagram && (
                <Link
                  href={href}
                  tabIndex={-1}
                  aria-hidden="true"
                  className="border-rule hidden self-start overflow-hidden rounded-md border md:block"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- static SVG */}
                  <img src={diagram} alt="" width={640} height={450} className="h-auto" />
                </Link>
              )}
            </article>
          </li>
        );
      })}
    </ul>
  );
}

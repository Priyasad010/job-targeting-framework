import Link from "next/link";
import { Suspense } from "react";

import { EvidenceMatrixTable } from "@/components/evidence-matrix";
import { ProjectCard } from "@/components/project-card";
import { ProofPanel } from "@/components/proof-panel";
import { RoleConsole } from "@/components/role-console";
import { Timeline } from "@/components/timeline";
import {
  getCredentials,
  getEducation,
  getExperiences,
  getProfile,
  getProjects,
} from "@/lib/data";
import { externalUrl } from "@/lib/links";
import { buildEvidenceMatrix } from "@/lib/matrix";
import { parseRole, splitByRole, withRole } from "@/lib/roles";
import { buildStats } from "@/lib/stats";
import { buildTimeline } from "@/lib/timeline";

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <Suspense
      fallback={
        <p role="status" className="text-muted py-16">
          Loading portfolio
        </p>
      }
    >
      <Portfolio searchParams={searchParams} />
    </Suspense>
  );
}

async function Portfolio({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  // Awaiting the query first keeps database reads at request time, not build time.
  const role = parseRole((await searchParams).role);
  const [profile, projects, experiences, credentials, education] = await Promise.all([
    getProfile(),
    getProjects(),
    getExperiences(),
    getCredentials(),
    getEducation(),
  ]);

  const work = splitByRole(projects, role);
  const matrix = buildEvidenceMatrix({ projects, experiences, credentials, role });
  const stats = buildStats({ projects, certificates: credentials.length });
  const years = buildTimeline({ experiences, education, credentials });
  const github = externalUrl(profile?.githubUrl ?? null);
  const linkedin = externalUrl(profile?.linkedinUrl ?? null);

  return (
    <div className="flex flex-col gap-16 py-10">
      {profile ? (
        <section
          aria-labelledby="intro-heading"
          className="grid gap-8 lg:grid-cols-[1fr_21rem]"
        >
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
            {profile.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- already a small WebP
              <img
                src={profile.photoUrl}
                alt={`Portrait of ${profile.name}`}
                width={144}
                height={144}
                fetchPriority="high"
                className="border-line h-28 w-28 shrink-0 rounded-[10px] border object-cover sm:h-36 sm:w-36"
              />
            ) : null}
            <div>
              <h1
                id="intro-heading"
                className="font-display text-5xl leading-none font-bold tracking-tight sm:text-7xl"
              >
                {profile.name}
              </h1>
              <p className="font-display mt-3 text-2xl">{profile.headline}</p>
              <p className="mt-4 max-w-[62ch]">{profile.bio}</p>
              <p className="mt-4 flex flex-wrap gap-x-6 gap-y-1 font-semibold">
                {profile.location ? (
                  <span className="text-muted font-normal">{profile.location}</span>
                ) : null}
                {github ? (
                  <a href={github} className="text-link">
                    GitHub
                  </a>
                ) : null}
                {linkedin ? (
                  <a href={linkedin} className="text-link">
                    LinkedIn
                  </a>
                ) : null}
                <Link href={withRole("/cv", role)} className="text-link">
                  View the CV
                </Link>
              </p>
            </div>
          </div>
          <ProofPanel stats={stats} />
        </section>
      ) : (
        <p>No profile yet. Add your records to prisma/seed.ts and run the seed.</p>
      )}

      <RoleConsole path="/" role={role} />

      <section aria-labelledby="matrix-heading">
        <h2
          id="matrix-heading"
          className="font-display text-3xl font-bold tracking-tight"
        >
          What proves what
        </h2>
        <p className="text-muted mt-2 mb-5 max-w-[68ch]">
          Each skill sits next to the projects, work and courses that show it. Nothing is
          listed without a record behind it.
        </p>
        <EvidenceMatrixTable matrix={matrix} limit={12} />
        {matrix.rows.length > 12 ? (
          <p className="mt-4">
            <Link href={withRole("/skills", role)} className="text-link font-semibold">
              See all {matrix.rows.length} skills
            </Link>
          </p>
        ) : null}
      </section>

      {role && work.matched.length > 0 ? (
        <section aria-labelledby="matched-heading">
          <h2
            id="matched-heading"
            className="font-display text-3xl font-bold tracking-tight"
          >
            {role.label} projects
          </h2>
          <div className="mt-5 flex flex-col gap-5">
            {work.matched.map((project) => (
              <ProjectCard key={project.id} project={project} role={role} />
            ))}
          </div>
        </section>
      ) : null}

      {role && work.matched.length === 0 ? (
        <section aria-labelledby="matched-heading">
          <h2
            id="matched-heading"
            className="font-display text-3xl font-bold tracking-tight"
          >
            {role.label} projects
          </h2>
          <p className="mt-3">No project is tagged for this role yet.</p>
        </section>
      ) : null}

      {work.others.length > 0 ? (
        <section aria-labelledby="projects-heading">
          <h2
            id="projects-heading"
            className="font-display text-3xl font-bold tracking-tight"
          >
            {role ? "Other work" : "Projects"}
          </h2>
          <div className="mt-5 flex flex-col gap-5">
            {work.others.map((project) => (
              <ProjectCard key={project.id} project={project} role={role} />
            ))}
          </div>
        </section>
      ) : null}

      <section aria-labelledby="timeline-heading">
        <h2
          id="timeline-heading"
          className="font-display text-3xl font-bold tracking-tight"
        >
          Timeline
        </h2>
        <p className="text-muted mt-2 mb-6 max-w-[68ch]">
          Work, study and courses, newest first.
        </p>
        <Timeline years={years} role={role} />
      </section>

      <section aria-labelledby="next-heading" className="panel p-6 sm:p-8">
        <h2 id="next-heading" className="font-display text-2xl font-bold tracking-tight">
          Ask a question, or see how a job description becomes a CV
        </h2>
        <p className="mt-2 max-w-[68ch]">
          Ask about my work and every answer cites the records behind it. The matcher
          reads a job description, finds the records that fit, and writes a CV and cover
          letter that only use them. The demo shows a real run.
        </p>
        <p className="mt-4 flex flex-wrap gap-x-6 gap-y-1 font-semibold">
          <Link href="/ask" className="text-link">
            Ask a question
          </Link>
          <Link href="/demo" className="text-link">
            Open the matcher demo
          </Link>
          <Link href={withRole("/cv", role)} className="text-link">
            Read the CV
          </Link>
        </p>
      </section>
    </div>
  );
}

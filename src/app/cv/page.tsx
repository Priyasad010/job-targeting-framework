import type { Metadata } from "next";
import { Suspense } from "react";

import { PrintButton } from "@/components/print-button";
import { RoleConsole } from "@/components/role-console";
import {
  getCredentials,
  getEducation,
  getExperiences,
  getProfile,
  getProjects,
} from "@/lib/data";
import { externalUrl } from "@/lib/links";
import { buildEvidenceMatrix } from "@/lib/matrix";
import { splitMyPart } from "@/lib/project-text";
import { matchesRole, parseRole, splitByRole } from "@/lib/roles";

export const metadata: Metadata = {
  title: "CV",
  description: "A one-page CV built from the same records as the rest of the site.",
};

export default function CvPage({ searchParams }: PageProps<"/cv">) {
  return (
    <Suspense
      fallback={
        <p role="status" className="text-muted py-16">
          Loading CV
        </p>
      }
    >
      <Cv searchParams={searchParams} />
    </Suspense>
  );
}

function Heading({ children }: { children: string }) {
  return (
    <h2 className="font-display border-line mt-8 mb-3 border-b pb-1 text-2xl font-bold print:mt-5 print:text-lg">
      {children}
    </h2>
  );
}

async function Cv({ searchParams }: Pick<PageProps<"/cv">, "searchParams">) {
  const role = parseRole((await searchParams).role);
  const [profile, projects, experiences, credentials, education] = await Promise.all([
    getProfile(),
    getProjects(),
    getExperiences(),
    getCredentials(),
    getEducation(),
  ]);

  const ordered = {
    projects: splitByRole(projects, role),
    experiences: splitByRole(experiences, role),
  };
  const skills = buildEvidenceMatrix({ projects, experiences, credentials, role }).rows;
  const github = externalUrl(profile?.githubUrl ?? null);
  const linkedin = externalUrl(profile?.linkedinUrl ?? null);

  return (
    <div className="py-10 print:py-0">
      <div className="mb-8 flex flex-col gap-6 print:hidden">
        <header>
          <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
            CV
          </h1>
          <p className="mt-3 max-w-[68ch]">
            Built from the same records as the rest of the site, so it always matches.
            Choose a role to put the matching work first.
          </p>
        </header>
        <RoleConsole path="/cv" role={role} />
        <p>
          <PrintButton />
        </p>
      </div>

      <article
        aria-label="Curriculum vitae"
        className="panel mx-auto max-w-3xl p-6 sm:p-10 print:max-w-none print:border-0 print:p-0"
      >
        {profile ? (
          <header>
            <p className="font-display text-4xl font-bold tracking-tight print:text-3xl">
              {profile.name}
            </p>
            <p className="font-display mt-1 text-xl">{profile.headline}</p>
            <p className="text-muted mt-2 flex flex-wrap gap-x-5 gap-y-1">
              {profile.location ? <span>{profile.location}</span> : null}
              {github ? <a href={github}>{github.replace("https://", "")}</a> : null}
              {linkedin ? (
                <a href={linkedin}>{linkedin.replace("https://www.", "")}</a>
              ) : null}
            </p>
          </header>
        ) : null}

        {profile ? (
          <section>
            <Heading>Summary</Heading>
            <p className="max-w-[68ch]">{profile.bio}</p>
          </section>
        ) : null}

        {ordered.experiences.matched.length + ordered.experiences.others.length > 0 ? (
          <section>
            <Heading>Experience</Heading>
            {[...ordered.experiences.matched, ...ordered.experiences.others].map(
              (job) => (
                <div key={job.id} className="mb-4 break-inside-avoid">
                  <h3 className="font-semibold">
                    <span
                      className={role && matchesRole(job, role) ? "highlight" : undefined}
                    >
                      {job.role}, {job.organization}
                    </span>
                  </h3>
                  <p className="text-muted">{job.period}</p>
                  <ul className="mt-1 max-w-[68ch] list-disc pl-5">
                    {job.highlights.map((highlight) => (
                      <li key={highlight}>{highlight}</li>
                    ))}
                  </ul>
                </div>
              ),
            )}
          </section>
        ) : null}

        {projects.length > 0 ? (
          <section>
            <Heading>Projects</Heading>
            {[...ordered.projects.matched, ...ordered.projects.others].map((project) => {
              const { overview, myPart } = splitMyPart(project.summary);
              const repo = externalUrl(project.repoUrl);
              return (
                <div key={project.id} className="mb-4 break-inside-avoid">
                  <h3 className="font-semibold">
                    <span
                      className={
                        role && matchesRole(project, role) ? "highlight" : undefined
                      }
                    >
                      {project.title}
                    </span>
                    {repo ? (
                      <span className="text-muted font-normal">
                        , {repo.replace("https://", "")}
                      </span>
                    ) : null}
                  </h3>
                  <p className="max-w-[68ch]">{overview}</p>
                  {myPart ? (
                    <p className="max-w-[68ch]">
                      <span className="font-semibold">My part: </span>
                      {myPart}
                    </p>
                  ) : null}
                  <p className="text-muted mt-1">{project.techStack.join(", ")}</p>
                </div>
              );
            })}
          </section>
        ) : null}

        {skills.length > 0 ? (
          <section>
            <Heading>Skills</Heading>
            <p className="max-w-[68ch]">{skills.map((row) => row.skill).join(", ")}</p>
          </section>
        ) : null}

        {education.length > 0 ? (
          <section>
            <Heading>Education</Heading>
            {education.map((item) => (
              <div key={item.id} className="mb-3 break-inside-avoid">
                <h3 className="font-semibold">
                  {item.degree}, {item.institution}
                </h3>
                <p className="text-muted">{item.period}</p>
                {item.details.map((detail) => (
                  <p key={detail}>{detail}</p>
                ))}
              </div>
            ))}
          </section>
        ) : null}

        {credentials.length > 0 ? (
          <section>
            <Heading>Certificates</Heading>
            <ul className="max-w-[68ch] list-disc pl-5">
              {credentials.map((credential) => (
                <li key={credential.id}>
                  {credential.title}, {credential.issuer} (
                  {credential.issueDate.toLocaleDateString("en-GB", {
                    month: "short",
                    year: "numeric",
                    timeZone: "UTC",
                  })}
                  )
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </article>
    </div>
  );
}

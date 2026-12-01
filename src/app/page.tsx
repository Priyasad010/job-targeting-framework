import { Suspense } from "react";

import { ProjectList } from "@/components/project-list";
import { SiteNav } from "@/components/site-nav";
import { getCredentials, getExperiences, getProfile, getProjects } from "@/lib/data";
import { externalUrl } from "@/lib/links";
import { matchesRole, parseRole, splitByRole, type Role } from "@/lib/roles";

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<p role="status">Loading portfolio</p>}>
      <Portfolio searchParams={searchParams} />
    </Suspense>
  );
}

async function Portfolio({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  // Awaiting the query first keeps database reads at request time, not build time.
  const role = parseRole((await searchParams).role);
  const [profile, projects, experiences, credentials] = await Promise.all([
    getProfile(),
    getProjects(),
    getExperiences(),
    getCredentials(),
  ]);

  const work = splitByRole(projects, role);
  const jobs = splitByRole(experiences, role);
  const certificates = splitByRole(credentials, role);
  const github = externalUrl(profile?.githubUrl ?? null);
  const linkedin = externalUrl(profile?.linkedinUrl ?? null);

  return (
    <>
      <SiteNav path="/" role={role} />
      <main>
        {profile ? (
          <section className="py-12">
            <h1 className="font-display text-5xl leading-none font-bold tracking-tight sm:text-7xl">
              {profile.name}
            </h1>
            <p className="font-display mt-3 text-2xl">{profile.headline}</p>
            {role && (
              <p className="mt-1 text-xl">
                Focus: <span className="highlight font-semibold">{role.label}</span>
              </p>
            )}
            <p className="mt-5 max-w-[68ch]">{profile.bio}</p>
            <p className="mt-4 flex flex-wrap gap-x-5">
              {profile.location && <span>{profile.location}</span>}
              {github && (
                <a href={github} className="text-link">
                  GitHub
                </a>
              )}
              {linkedin && (
                <a href={linkedin} className="text-link">
                  LinkedIn
                </a>
              )}
            </p>
          </section>
        ) : (
          <p className="py-12">
            No profile yet. Add your records to prisma/seed.ts and run the seed.
          </p>
        )}

        {role && (
          <section aria-labelledby="matched-heading">
            <h2 id="matched-heading" className="font-display text-3xl font-bold">
              {role.label} projects
            </h2>
            {work.matched.length > 0 ? (
              <ProjectList projects={work.matched} role={role} highlighted />
            ) : (
              <p className="py-4">No project is tagged for this role yet.</p>
            )}
          </section>
        )}

        {work.others.length > 0 && (
          <section aria-labelledby="projects-heading" className="mt-8">
            <h2 id="projects-heading" className="font-display text-3xl font-bold">
              {role ? "Other work" : "Projects"}
            </h2>
            <ProjectList projects={work.others} role={role} />
          </section>
        )}

        <section aria-labelledby="experience-heading" className="mt-12">
          <h2 id="experience-heading" className="font-display text-3xl font-bold">
            Experience
          </h2>
          <ul className="divide-rule divide-y">
            {[...jobs.matched, ...jobs.others].map((job) => (
              <li key={job.id} className="py-5">
                <h3 className="font-display text-xl font-semibold">
                  <Marked role={role} record={job}>
                    {job.role}, {job.organization}
                  </Marked>
                </h3>
                <p className="text-muted">{job.period}</p>
                <ul className="mt-2 max-w-[68ch] list-disc pl-5">
                  {job.highlights.map((highlight) => (
                    <li key={highlight}>{highlight}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="certificates-heading" className="mt-12">
          <h2 id="certificates-heading" className="font-display text-3xl font-bold">
            Certificates
          </h2>
          <ul className="divide-rule divide-y">
            {[...certificates.matched, ...certificates.others].map((certificate) => {
              const verify = externalUrl(certificate.verificationUrl);
              return (
                <li
                  key={certificate.id}
                  className="grid gap-x-6 py-3 sm:grid-cols-[1fr_8rem]"
                >
                  <div>
                    <h3 className="font-semibold">
                      <Marked role={role} record={certificate}>
                        {certificate.title}
                      </Marked>
                    </h3>
                    <p className="text-muted">{certificate.issuer}</p>
                    {verify && (
                      <a href={verify} className="text-link">
                        Verify certificate
                      </a>
                    )}
                  </div>
                  <time
                    dateTime={certificate.issueDate.toISOString().slice(0, 10)}
                    className="text-muted tabular-nums sm:text-right"
                  >
                    {certificate.issueDate.toLocaleDateString("en-GB", {
                      month: "short",
                      year: "numeric",
                      timeZone: "UTC",
                    })}
                  </time>
                </li>
              );
            })}
          </ul>
        </section>
      </main>
    </>
  );
}

function Marked({
  role,
  record,
  children,
}: {
  role: Role | null;
  record: { roleTags: string[] };
  children: React.ReactNode;
}) {
  const matched = role !== null && matchesRole(record, role);
  return <span className={matched ? "highlight" : undefined}>{children}</span>;
}

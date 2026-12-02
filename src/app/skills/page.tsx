import type { Metadata } from "next";
import { Suspense } from "react";

import { EvidenceMatrixTable } from "@/components/evidence-matrix";
import { RoleConsole } from "@/components/role-console";
import { getCredentials, getExperiences, getProjects } from "@/lib/data";
import { buildEvidenceMatrix } from "@/lib/matrix";
import { parseRole } from "@/lib/roles";

export const metadata: Metadata = {
  title: "Skills and evidence",
  description: "Every skill next to the projects, work and courses that show it.",
};

export default function SkillsPage({ searchParams }: PageProps<"/skills">) {
  return (
    <Suspense
      fallback={
        <p role="status" className="text-muted py-16">
          Loading skills
        </p>
      }
    >
      <Skills searchParams={searchParams} />
    </Suspense>
  );
}

async function Skills({ searchParams }: Pick<PageProps<"/skills">, "searchParams">) {
  const role = parseRole((await searchParams).role);
  const [projects, experiences, credentials] = await Promise.all([
    getProjects(),
    getExperiences(),
    getCredentials(),
  ]);
  const matrix = buildEvidenceMatrix({ projects, experiences, credentials, role });

  return (
    <div className="flex flex-col gap-10 py-10">
      <header>
        <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
          Skills and evidence
        </h1>
        <p className="mt-3 max-w-[68ch]">
          Each technology sits next to the projects, work and courses that show it. In a
          group project the stack belongs to the whole team; the project page says which
          part was mine.
        </p>
      </header>

      <RoleConsole path="/skills" role={role} />

      <section aria-labelledby="matrix-heading">
        <h2
          id="matrix-heading"
          className="font-display text-2xl font-bold tracking-tight"
        >
          {matrix.rows.length} skills
        </h2>
        <div className="mt-4">
          <EvidenceMatrixTable matrix={matrix} />
        </div>
      </section>
    </div>
  );
}

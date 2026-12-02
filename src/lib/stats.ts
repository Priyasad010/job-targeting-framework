import { parseMetrics } from "./metrics";

export type ProofStats = {
  projects: number;
  technologies: number;
  certificates: number;
  unitTests: number;
};

/** The numbers shown in the "Proof" panel. All of them are counted from the records. */
export function buildStats(input: {
  projects: { techStack: string[]; metrics: unknown }[];
  certificates: number;
}): ProofStats {
  const technologies = new Set(
    input.projects.flatMap((project) =>
      project.techStack.map((tech) => tech.trim().toLowerCase()).filter(Boolean),
    ),
  );

  const unitTests = input.projects.reduce(
    (sum, project) =>
      sum +
      parseMetrics(project.metrics)
        .filter((metric) => metric.key === "unitTests")
        .reduce((inner, metric) => inner + metric.value, 0),
    0,
  );

  return {
    projects: input.projects.length,
    technologies: technologies.size,
    certificates: input.certificates,
    unitTests,
  };
}

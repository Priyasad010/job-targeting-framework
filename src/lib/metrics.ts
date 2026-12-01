const LABELS: Record<string, string> = {
  teamSize: "Team members",
  featureModules: "Feature modules",
  scrumSprints: "Scrum sprints",
  unitTests: "Unit tests",
  languages: "Languages",
  paymentMethods: "Payment methods",
};

export type Metric = { key: string; label: string; value: number };

function humanize(key: string): string {
  const words = key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Validates the `metrics` Json column. Anything that is not a finite number is skipped. */
export function parseMetrics(input: unknown): Metric[] {
  if (typeof input !== "object" || input === null || Array.isArray(input)) return [];

  return Object.entries(input).flatMap(([key, value]) =>
    typeof value === "number" && Number.isFinite(value)
      ? [{ key, label: LABELS[key] ?? humanize(key), value }]
      : [],
  );
}

export function isGroupProject(metrics: unknown): boolean {
  return parseMetrics(metrics).some((m) => m.key === "teamSize" && m.value > 1);
}

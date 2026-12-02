export type TimelineEntry = {
  kind: "experience" | "education" | "certificates";
  title: string;
  subtitle: string | null;
  period: string | null;
  lines: string[];
  /** Used to mark entries that match the chosen role. */
  roleTags: string[];
  items: { title: string; issuer: string; date: string; roleTags: string[] }[];
};

export type TimelineYear = { year: number | null; entries: TimelineEntry[] };

/** The first four-digit year in a period such as "2025 - 2026" or "2022 - 2027 (Expected)". */
export function startYear(period: string): number | null {
  const match = period.match(/\b(19|20)\d{2}\b/);
  return match ? Number(match[0]) : null;
}

const KIND_ORDER = { education: 0, experience: 1, certificates: 2 } as const;

/**
 * Groups the career into years, newest first. Certificates are bundled per year so a year
 * with many courses stays readable.
 */
export function buildTimeline(input: {
  experiences: {
    role: string;
    organization: string;
    period: string;
    highlights: string[];
    roleTags: string[];
  }[];
  education: {
    degree: string;
    institution: string;
    period: string;
    details: string[];
    roleTags: string[];
  }[];
  credentials: { title: string; issuer: string; issueDate: Date; roleTags: string[] }[];
}): TimelineYear[] {
  const byYear = new Map<number | null, TimelineEntry[]>();
  const add = (year: number | null, entry: TimelineEntry) =>
    byYear.set(year, [...(byYear.get(year) ?? []), entry]);

  for (const item of input.experiences) {
    add(startYear(item.period), {
      kind: "experience",
      title: item.role,
      subtitle: item.organization,
      period: item.period,
      lines: item.highlights,
      roleTags: item.roleTags,
      items: [],
    });
  }

  for (const item of input.education) {
    add(startYear(item.period), {
      kind: "education",
      title: item.degree,
      subtitle: item.institution,
      period: item.period,
      lines: item.details,
      roleTags: item.roleTags,
      items: [],
    });
  }

  const certificatesByYear = new Map<number, typeof input.credentials>();
  for (const credential of input.credentials) {
    const year = credential.issueDate.getUTCFullYear();
    certificatesByYear.set(year, [...(certificatesByYear.get(year) ?? []), credential]);
  }
  for (const [year, credentials] of certificatesByYear) {
    add(year, {
      kind: "certificates",
      title:
        credentials.length === 1 ? "Certificate" : `${credentials.length} certificates`,
      subtitle: null,
      period: null,
      lines: [],
      roleTags: [],
      items: [...credentials]
        .sort((a, b) => b.issueDate.getTime() - a.issueDate.getTime())
        .map((credential) => ({
          title: credential.title,
          issuer: credential.issuer,
          date: credential.issueDate.toLocaleDateString("en-GB", {
            month: "short",
            year: "numeric",
            timeZone: "UTC",
          }),
          roleTags: credential.roleTags,
        })),
    });
  }

  return [...byYear.entries()]
    .sort(([a], [b]) => (a === null ? 1 : b === null ? -1 : b - a))
    .map(([year, entries]) => ({
      year,
      entries: [...entries].sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind]),
    }));
}

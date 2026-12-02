import { matchesRole, type Role } from "@/lib/roles";
import type { TimelineEntry, TimelineYear } from "@/lib/timeline";

const KIND_LABEL = {
  experience: "Work",
  education: "Study",
  certificates: "Courses and certificates",
} as const;

function Entry({ entry, role }: { entry: TimelineEntry; role: Role | null }) {
  const matched = role ? matchesRole(entry, role) : false;

  if (entry.kind === "certificates") {
    return (
      <details className="panel group p-4" open={entry.items.length <= 2}>
        <summary className="cursor-pointer font-semibold">
          {KIND_LABEL.certificates}: {entry.title}
        </summary>
        <ul className="divide-line mt-3 divide-y">
          {entry.items.map((item) => (
            <li
              key={`${item.title}-${item.date}`}
              className="flex flex-wrap justify-between gap-x-4 py-2"
            >
              <span>
                <span
                  className={
                    role && item.roleTags.includes(role.id) ? "highlight" : undefined
                  }
                >
                  {item.title}
                </span>
                <span className="text-muted">, {item.issuer}</span>
              </span>
              <span className="text-muted font-mono text-base">{item.date}</span>
            </li>
          ))}
        </ul>
      </details>
    );
  }

  return (
    <div className="panel p-4">
      <p className="text-muted text-base">{KIND_LABEL[entry.kind]}</p>
      <h4 className="font-display text-xl font-semibold">
        <span className={matched ? "highlight" : undefined}>{entry.title}</span>
      </h4>
      <p className="text-muted">
        {[entry.subtitle, entry.period].filter(Boolean).join(", ")}
      </p>
      {entry.lines.length > 0 ? (
        <ul className="mt-2 max-w-[68ch] list-disc pl-5">
          {entry.lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/** Career as years, newest first. Work and study sit before the year's certificates. */
export function Timeline({ years, role }: { years: TimelineYear[]; role: Role | null }) {
  return (
    <ol className="flex flex-col gap-6">
      {years.map((year) => (
        <li
          key={year.year ?? "undated"}
          className="grid gap-x-8 gap-y-3 md:grid-cols-[6rem_1fr]"
        >
          <h3 className="font-mono text-2xl font-medium tabular-nums">
            {year.year ?? "Earlier"}
          </h3>
          <div className="border-line flex flex-col gap-3 md:border-l md:pl-8">
            {year.entries.map((entry) => (
              <Entry key={`${entry.kind}-${entry.title}`} entry={entry} role={role} />
            ))}
          </div>
        </li>
      ))}
    </ol>
  );
}

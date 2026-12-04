import type { ProofStats } from "@/lib/stats";

/** The headline numbers. Each one is counted from the records, never typed in by hand. */
export function ProofPanel({ stats }: { stats: ProofStats }) {
  const items = [
    { value: stats.projects, label: "projects" },
    { value: stats.technologies, label: "technologies used" },
    { value: stats.certificates, label: "certificates" },
    ...(stats.unitTests > 0
      ? [{ value: stats.unitTests, label: "unit tests written" }]
      : []),
  ];

  return (
    <section aria-labelledby="proof-heading" className="panel p-5 sm:p-6">
      <h2 id="proof-heading" className="text-muted text-base font-semibold">
        Proof, counted from the records
      </h2>
      <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]">
        {items.map((item) => (
          <div key={item.label} className="flex flex-col-reverse">
            <dt className="text-muted text-base">{item.label}</dt>
            <dd className="font-display text-5xl leading-none font-bold tabular-nums">
              {item.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { AccessForm, MatchForm } from "@/components/match-forms";
import { hasSession, matcherConfigured } from "@/lib/access";
import { getPrisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Job matcher",
  robots: { index: false, follow: false },
};

export default function MatchPage() {
  return (
    <Suspense fallback={<p role="status">Loading</p>}>
      <Matcher />
    </Suspense>
  );
}

async function Matcher() {
  // The settings and the session cookie are read per request, never at build time.
  await connection();
  const configured = matcherConfigured();
  const allowed = configured && (await hasSession());

  return (
    <main className="py-10">
      <Link href="/" className="text-link">
        Back to portfolio
      </Link>
      <h1 className="font-display mt-5 text-4xl font-bold tracking-tight sm:text-5xl">
        Job matcher
      </h1>
      <p className="mt-3 max-w-[68ch]">
        Paste a job description. The matcher finds the records that fit, writes a CV and
        cover letter from them, and lists what the job asks for that your records do not
        show.
      </p>

      {!configured ? (
        <p className="mt-6 max-w-[68ch]">
          The matcher is switched off. Set <code>MATCHER_ACCESS_CODE</code> and{" "}
          <code>AUTH_SECRET</code> in <code>.env</code> to turn it on.
        </p>
      ) : allowed ? (
        <>
          <MatchForm />
          <History />
        </>
      ) : (
        <AccessForm />
      )}
    </main>
  );
}

async function History() {
  const logs = await getPrisma().jobMatchLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 10,
    select: {
      id: true,
      jobTitle: true,
      company: true,
      matchScore: true,
      createdAt: true,
    },
  });
  if (logs.length === 0) return null;

  return (
    <section aria-labelledby="history-heading" className="mt-12 max-w-3xl">
      <h2 id="history-heading" className="font-display text-3xl font-bold">
        Earlier matches
      </h2>
      <ul className="divide-rule divide-y">
        {logs.map((log) => (
          <li key={log.id} className="flex items-baseline justify-between gap-4 py-3">
            <Link href={`/match/${log.id}`} className="text-link">
              {log.jobTitle}, {log.company}
            </Link>
            <span className="text-muted tabular-nums">
              {log.matchScore}% on{" "}
              {log.createdAt.toLocaleDateString("en-GB", { timeZone: "UTC" })}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

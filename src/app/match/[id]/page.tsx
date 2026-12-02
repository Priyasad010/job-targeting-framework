import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { MatchResult } from "@/components/match-result";
import { hasSession } from "@/lib/access";
import { TailoredPayloadSchema } from "@/lib/matcher/schema";
import { getPrisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Match result",
  robots: { index: false, follow: false },
};

export default function MatchResultPage(props: PageProps<"/match/[id]">) {
  return (
    <Suspense fallback={<p role="status">Loading result</p>}>
      <Result {...props} />
    </Suspense>
  );
}

async function Result({ params }: PageProps<"/match/[id]">) {
  if (!(await hasSession())) redirect("/match");

  const { id } = await params;
  const log = await getPrisma().jobMatchLog.findUnique({ where: { id } });
  const parsed = TailoredPayloadSchema.safeParse(log?.tailoredPayload);
  if (!log || !parsed.success) notFound();

  return (
    <MatchResult
      jobTitle={log.jobTitle}
      company={log.company}
      score={log.matchScore}
      payload={parsed.data}
      cvHref={`/match/${id}/cv.pdf`}
      letterHref={`/match/${id}/cover-letter.pdf`}
      backHref="/match"
      backLabel="Back to job matcher"
    />
  );
}

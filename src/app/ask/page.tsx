import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { AskForm } from "@/components/ask-form";
import { askEnabled } from "@/lib/ask/limits";

export const metadata: Metadata = {
  title: "Ask a question",
  description:
    "Ask about the projects, skills, study and work. Every answer cites the records behind it.",
};

export default function AskPage() {
  return (
    <div className="flex flex-col gap-8 py-10">
      <header>
        <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
          Ask a question
        </h1>
        <p className="mt-3 max-w-[68ch]">
          Ask about my projects, skills, study or work. The answer is written only from
          the records on this site, and each sentence names the records behind it.
          Anything the records do not support is removed, so the answer may be short, or
          say it is not in my records.
        </p>
      </header>

      <Suspense
        fallback={
          <p role="status" className="text-muted">
            Loading
          </p>
        }
      >
        <Form />
      </Suspense>

      <p className="text-muted max-w-[68ch] text-base">
        Each visitor can ask a few questions a day. Questions are not saved; only a count
        is kept.{" "}
        <Link href="/quality" className="text-link">
          See how the answers are checked.
        </Link>
      </p>
    </div>
  );
}

// Reads the server's settings on every request, so a build without them is not frozen in.
async function Form() {
  await connection();
  return <AskForm enabled={askEnabled()} />;
}

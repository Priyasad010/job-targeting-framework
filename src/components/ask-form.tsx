"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";

type Source = { id: string; title: string; href: string | null };
type Sentence = { text: string; sources: Source[] };
type Result = { answered: boolean; sentences: Sentence[] };

const EXAMPLES = [
  "Which project used Docker?",
  "What have I built with PostgreSQL?",
  "Where did I study?",
  "What did I do at my internship?",
] as const;

const MAX_LENGTH = 300;

function isResult(value: unknown): value is Result {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as { answered?: unknown; sentences?: unknown };
  return typeof candidate.answered === "boolean" && Array.isArray(candidate.sentences);
}

/**
 * The question box. The answer comes from /api/ask, which only writes from the database
 * records and drops every sentence the records do not support.
 */
export function AskForm({ enabled }: { enabled: boolean }) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function ask(text: string) {
    const trimmed = text.trim();
    if (trimmed.length < 3 || busy) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmed }),
      });
      const body: unknown = await response.json().catch(() => null);
      if (response.ok && isResult(body)) {
        setResult(body);
      } else {
        const message =
          typeof body === "object" && body !== null && "error" in body
            ? String((body as { error: unknown }).error)
            : null;
        setError(message ?? "Something went wrong. Try again later.");
      }
    } catch {
      setError("Could not reach the site. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!enabled) {
    return (
      <p className="panel p-5">
        Ask is unavailable right now. The{" "}
        <Link href="/skills" className="text-link">
          Skills page
        </Link>{" "}
        lists every skill next to the project that shows it.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <form
        className="panel flex flex-col gap-4 p-5 sm:p-6"
        onSubmit={(event) => {
          event.preventDefault();
          void ask(question);
        }}
      >
        <label htmlFor={inputId} className="font-semibold">
          Your question
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            ref={inputRef}
            id={inputId}
            type="text"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            maxLength={MAX_LENGTH}
            minLength={3}
            required
            autoComplete="off"
            className="bg-canvas border-line text-ink min-w-0 flex-1 rounded-md border px-3 py-2 text-lg"
          />
          <button
            type="submit"
            disabled={busy}
            className="bg-signal text-canvas cursor-pointer rounded-md px-6 py-2 text-lg font-semibold disabled:cursor-wait disabled:opacity-60"
          >
            {busy ? "Looking" : "Ask"}
          </button>
        </div>

        <div>
          <p className="text-muted text-base">Or try one of these:</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {EXAMPLES.map((example) => (
              <li key={example}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setQuestion(example);
                    void ask(example);
                  }}
                  className="border-line hover:border-signal cursor-pointer rounded-md border px-3 py-1.5 text-base disabled:cursor-wait disabled:opacity-60"
                >
                  {example}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </form>

      <div aria-live="polite" aria-busy={busy} className="min-h-12">
        {busy ? <p className="text-muted">Looking through the records.</p> : null}

        {error ? (
          <p role="alert" className="panel border-mark-fg border-l-4 p-5">
            {error}
          </p>
        ) : null}

        {result && !result.answered ? (
          <p className="panel p-5">
            That is not in my records, so I will not guess. Try asking about a project, a
            skill, where I studied or what I did at work.
          </p>
        ) : null}

        {result?.answered ? (
          <div className="panel flex flex-col gap-5 p-5 sm:p-6">
            {result.sentences.map((sentence) => (
              <div key={sentence.text}>
                <p className="max-w-[68ch] text-lg">{sentence.text}</p>
                {sentence.sources.length > 0 ? (
                  <ul className="mt-2 flex flex-wrap items-center gap-2">
                    <li className="text-muted text-base">From</li>
                    {sentence.sources.map((source) => (
                      <li key={source.id} className="chip">
                        {source.href ? (
                          <Link href={source.href} className="text-link">
                            {source.title}
                          </Link>
                        ) : (
                          source.title
                        )}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";

import { describeHealth, type StatusView } from "@/lib/health-view";

const REFRESH_MS = 60_000;

type State = { view: StatusView; latencyMs: number | null } | null;

/**
 * The live result of /api/health, as a small pill in the top bar. The first paint says
 * "Checking" and the browser then asks once a minute, so the page never waits for it.
 */
export function StatusPill() {
  const [state, setState] = useState<State>(null);

  useEffect(() => {
    let cancelled = false;

    async function check() {
      let next: State;
      try {
        const response = await fetch("/api/health", { cache: "no-store" });
        // A 503 still carries a JSON body that says what is wrong.
        const body: unknown = await response.json();
        const latency =
          typeof body === "object" && body !== null && "latencyMs" in body
            ? Number((body as { latencyMs: unknown }).latencyMs)
            : null;
        next = {
          view: describeHealth(body),
          latencyMs: Number.isFinite(latency) ? latency : null,
        };
      } catch {
        next = {
          view: { label: "Unreachable", detail: "The server could not be reached." },
          latencyMs: null,
        };
      }
      if (!cancelled) setState(next);
    }

    void check();
    const timer = setInterval(check, REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  const label = state ? state.view.label : "Checking";
  const dot =
    label === "Operational" ? "bg-ok" : label === "Checking" ? "bg-muted" : "bg-mark";

  return (
    <a
      href="/api/health"
      role="status"
      aria-live="polite"
      title={state ? state.view.detail : "Asking the server."}
      className="border-line hover:border-signal inline-flex h-9 items-center gap-2 rounded-md border px-3 text-sm"
    >
      <span aria-hidden="true" className={`h-2 w-2 rounded-full ${dot}`} />
      <span>{label}</span>
      {state?.latencyMs !== null && state?.latencyMs !== undefined ? (
        <span className="text-muted font-mono text-xs">{state.latencyMs} ms</span>
      ) : null}
    </a>
  );
}

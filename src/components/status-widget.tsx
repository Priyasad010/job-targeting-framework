"use client";

import { useEffect, useState } from "react";

import { describeHealth, type StatusView } from "@/lib/health-view";

const REFRESH_MS = 60_000;

type State = { view: StatusView; checkedAt: Date } | null;

/**
 * Shows the live result of /api/health. The first paint says "Checking" and the browser
 * then asks the server once a minute, so the page itself never waits for the database.
 */
export function StatusWidget() {
  const [state, setState] = useState<State>(null);

  useEffect(() => {
    let cancelled = false;

    async function check() {
      let view: StatusView;
      try {
        const response = await fetch("/api/health", { cache: "no-store" });
        // A 503 still carries a JSON body that says what is wrong.
        view = describeHealth(await response.json());
      } catch {
        view = { label: "Unreachable", detail: "The server could not be reached." };
      }
      if (!cancelled) setState({ view, checkedAt: new Date() });
    }

    void check();
    const timer = setInterval(check, REFRESH_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  return (
    <p role="status" aria-live="polite" className="text-muted max-w-[68ch] text-base">
      <span className="text-ink font-semibold">
        Site status: {state ? state.view.label : "Checking"}.
      </span>{" "}
      {state ? (
        <>
          {state.view.detail} Checked at{" "}
          {state.checkedAt.toLocaleTimeString("en-GB", {
            hour: "2-digit",
            minute: "2-digit",
          })}
          .{" "}
          <a href="/api/health" className="text-link">
            Raw status
          </a>
        </>
      ) : (
        "Asking the server."
      )}
    </p>
  );
}

"use client";

import { useActionState } from "react";

import { submitMatch, unlock, type FormState } from "@/app/match/actions";

const initial: FormState = {};
const field = "border-rule bg-surface mt-1 w-full rounded-md border px-3 py-2";
const button =
  "bg-mark text-mark-ink cursor-pointer rounded-md px-5 py-2 font-bold disabled:cursor-wait disabled:opacity-60";

export function AccessForm() {
  const [state, action, pending] = useActionState(unlock, initial);

  return (
    <form action={action} className="mt-6 max-w-sm">
      <label htmlFor="code" className="font-semibold">
        Access code
      </label>
      <input
        id="code"
        name="code"
        type="password"
        autoComplete="current-password"
        required
        className={field}
      />
      <p role="alert" className="mt-2 min-h-6 text-red-700 dark:text-red-400">
        {state.error}
      </p>
      <button type="submit" disabled={pending} className={button}>
        {pending ? "Checking" : "Unlock"}
      </button>
    </form>
  );
}

export function MatchForm() {
  const [state, action, pending] = useActionState(submitMatch, initial);

  return (
    <form action={action} className="mt-6 flex max-w-3xl flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="jobTitle" className="font-semibold">
            Job title
          </label>
          <input id="jobTitle" name="jobTitle" maxLength={200} className={field} />
        </div>
        <div>
          <label htmlFor="company" className="font-semibold">
            Company
          </label>
          <input id="company" name="company" maxLength={200} className={field} />
        </div>
      </div>
      <div>
        <label htmlFor="jobDescription" className="font-semibold">
          Job description
        </label>
        <textarea
          id="jobDescription"
          name="jobDescription"
          required
          rows={14}
          className={`${field} font-mono text-sm`}
          placeholder="Paste the full job description here"
        />
        <p className="text-muted mt-1">Up to 12,000 characters.</p>
      </div>
      <p role="alert" className="min-h-6 text-red-700 dark:text-red-400">
        {state.error}
      </p>
      <div className="flex items-center gap-4">
        <button type="submit" disabled={pending} className={button}>
          {pending ? "Matching" : "Match my records"}
        </button>
        {pending && (
          <span role="status" className="text-muted">
            This takes up to a minute.
          </span>
        )}
      </div>
    </form>
  );
}

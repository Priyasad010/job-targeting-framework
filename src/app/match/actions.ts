"use server";

import { redirect } from "next/navigation";

import {
  checkAccessCode,
  hasSession,
  matcherConfigured,
  startSession,
  underRateLimit,
} from "@/lib/access";
import { UserFacingError } from "@/lib/matcher/errors";
import { matchJobDescription } from "@/lib/matcher";

export type FormState = { error?: string };

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export async function unlock(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  if (!matcherConfigured()) {
    return {
      error:
        "The matcher is not set up. Set MATCHER_ACCESS_CODE and AUTH_SECRET in .env.",
    };
  }
  if (!checkAccessCode(text(formData, "code"))) {
    // A short delay makes guessing the code slow.
    await new Promise((resolve) => setTimeout(resolve, 800));
    return { error: "That access code is not correct." };
  }
  await startSession();
  redirect("/match");
}

export async function submitMatch(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  if (!(await hasSession())) {
    return {
      error: "Your session has ended. Reload the page and enter the access code again.",
    };
  }
  if (!(await underRateLimit())) {
    return { error: "Hourly limit reached. Try again later." };
  }

  let id: string;
  try {
    ({ id } = await matchJobDescription({
      jobTitle: text(formData, "jobTitle"),
      company: text(formData, "company"),
      jobDescription: text(formData, "jobDescription"),
    }));
  } catch (error) {
    if (error instanceof UserFacingError) return { error: error.message };
    console.error("Job match failed", error);
    return { error: "Something went wrong. Check the server log for details." };
  }

  redirect(`/match/${id}`);
}

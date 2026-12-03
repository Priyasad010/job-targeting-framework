import { connection } from "next/server";

import { askPortfolio } from "@/lib/ask";
import { askEnabled, clientIp, visitorKey } from "@/lib/ask/limits";
import { AskError } from "@/lib/ask/run";
import { AskRequestSchema } from "@/lib/ask/schema";
import { UserFacingError } from "@/lib/matcher/errors";

const NO_STORE = { "Cache-Control": "no-store" };
const MAX_BODY = 2000;

function fail(error: string, status: number) {
  return Response.json({ error }, { status, headers: NO_STORE });
}

// "Ask my portfolio": a public question box that answers from the database records only.
export async function POST(request: Request) {
  await connection();

  if (!askEnabled()) return fail("Ask is unavailable right now.", 503);

  // Only this site's own pages may call it from a browser.
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== request.headers.get("host")) {
    return fail("Not allowed.", 403);
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY) return fail("That question is too long.", 400);

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail("Send the question as JSON.", 400);
  }
  const parsed = AskRequestSchema.safeParse(body);
  if (!parsed.success) return fail("Send a question as text.", 400);

  const visitor = visitorKey(
    clientIp(request.headers),
    process.env.AUTH_SECRET ?? "portfolio-ask",
  );

  try {
    const result = await askPortfolio(parsed.data.question, visitor);
    return Response.json(result, { headers: NO_STORE });
  } catch (error) {
    if (error instanceof AskError) return fail(error.message, error.status);
    if (error instanceof UserFacingError) return fail(error.message, 503);
    console.error("Ask failed", error);
    return fail("Something went wrong. Try again later.", 500);
  }
}

import "server-only";

import { connection } from "next/server";

import { hasSession } from "../access";

type Rendered = { buffer: Buffer; filename: string } | null;

function download(result: NonNullable<Rendered>, cache: string): Response {
  const filename = result.filename.replace(/[^A-Za-z0-9 ._-]/g, "");
  return new Response(new Uint8Array(result.buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": cache,
    },
  });
}

/** For the private matcher: session check, 404, and download headers. */
export async function pdfResponse(render: () => Promise<Rendered>): Promise<Response> {
  if (!(await hasSession())) return new Response("Unauthorized", { status: 401 });

  const result = await render();
  if (!result) return new Response("Not found", { status: 404 });
  return download(result, "no-store");
}

/** For the public demo. It reads the portfolio records only and never calls an AI service. */
export async function publicPdfResponse(
  render: () => Promise<Rendered>,
): Promise<Response> {
  await connection();

  const result = await render();
  if (!result) return new Response("Not found", { status: 404 });
  return download(result, "public, max-age=600");
}

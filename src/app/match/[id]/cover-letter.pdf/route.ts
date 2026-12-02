import { pdfResponse } from "@/lib/pdf/response";
import { renderCoverLetter } from "@/lib/pdf/render";

export async function GET(
  _request: Request,
  ctx: RouteContext<"/match/[id]/cover-letter.pdf">,
) {
  const { id } = await ctx.params;
  return pdfResponse(() => renderCoverLetter(id));
}

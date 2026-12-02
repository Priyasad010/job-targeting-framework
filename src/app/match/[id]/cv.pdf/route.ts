import { pdfResponse } from "@/lib/pdf/response";
import { renderCv } from "@/lib/pdf/render";

export async function GET(_request: Request, ctx: RouteContext<"/match/[id]/cv.pdf">) {
  const { id } = await ctx.params;
  return pdfResponse(() => renderCv(id));
}

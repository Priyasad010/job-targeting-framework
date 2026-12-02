import { demoMatch } from "@/lib/demo/example";
import { renderCoverLetterFor } from "@/lib/pdf/render";
import { publicPdfResponse } from "@/lib/pdf/response";

export async function GET() {
  return publicPdfResponse(() =>
    renderCoverLetterFor({
      company: demoMatch.company,
      jobTitle: demoMatch.jobTitle,
      jobDescription: demoMatch.jobSummary,
      payload: demoMatch.payload,
      isPublic: true,
    }),
  );
}

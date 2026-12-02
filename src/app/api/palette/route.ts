import { connection } from "next/server";

import { getProfile, getProjects } from "@/lib/data";
import { externalUrl } from "@/lib/links";

// What the Ctrl+K box needs to list: project names and the profile links. It is loaded the
// first time the box opens, so the page itself never waits for it.
export async function GET() {
  await connection();

  try {
    const [projects, profile] = await Promise.all([getProjects(), getProfile()]);
    return Response.json(
      {
        projects: projects.map((project) => ({
          slug: project.slug,
          title: project.title,
        })),
        github: externalUrl(profile?.githubUrl ?? null),
        linkedin: externalUrl(profile?.linkedinUrl ?? null),
      },
      {
        headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" },
      },
    );
  } catch (error) {
    console.error("Palette data failed", error);
    return Response.json({ projects: [], github: null, linkedin: null }, { status: 503 });
  }
}

import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { getPrisma } from "./prisma";

// Placeholder seed rows are never real evidence, so they are never shown.
const real = { NOT: { id: { startsWith: "placeholder-" } } };

// The records change only when the seed is run, so each read is kept for a while (the
// "portfolio" lifetime in next.config.ts) instead of asking the database on every page view.
// Callers run at request time, after the page has read its query, so a build with no
// database still works. A failed read is never kept.

export async function getProfile() {
  "use cache";
  cacheLife("portfolio");
  cacheTag("portfolio");
  return getPrisma().profile.findFirst({ where: real, orderBy: { createdAt: "asc" } });
}

export async function getProjects() {
  "use cache";
  cacheLife("portfolio");
  cacheTag("portfolio");
  return getPrisma().project.findMany({ where: real, orderBy: { title: "asc" } });
}

export async function getProject(slug: string) {
  "use cache";
  cacheLife("portfolio");
  cacheTag("portfolio");
  return getPrisma().project.findFirst({ where: { slug, ...real } });
}

export async function getExperiences() {
  "use cache";
  cacheLife("portfolio");
  cacheTag("portfolio");
  return getPrisma().experience.findMany({
    where: real,
    orderBy: [{ period: "desc" }, { organization: "desc" }],
  });
}

export async function getEducation() {
  "use cache";
  cacheLife("portfolio");
  cacheTag("portfolio");
  return getPrisma().education.findMany({ where: real, orderBy: { period: "desc" } });
}

export async function getCredentials() {
  "use cache";
  cacheLife("portfolio");
  cacheTag("portfolio");
  return getPrisma().credential.findMany({
    where: real,
    orderBy: [{ issueDate: "desc" }, { title: "asc" }],
  });
}

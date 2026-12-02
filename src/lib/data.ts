import "server-only";

import { getPrisma } from "./prisma";

// Placeholder seed rows are never real evidence, so they are never shown.
const real = { NOT: { id: { startsWith: "placeholder-" } } };

export function getProfile() {
  return getPrisma().profile.findFirst({ where: real, orderBy: { createdAt: "asc" } });
}

export function getProjects() {
  return getPrisma().project.findMany({ where: real, orderBy: { title: "asc" } });
}

export function getProject(slug: string) {
  return getPrisma().project.findFirst({ where: { slug, ...real } });
}

export function getExperiences() {
  return getPrisma().experience.findMany({
    where: real,
    orderBy: [{ period: "desc" }, { organization: "desc" }],
  });
}

export function getEducation() {
  return getPrisma().education.findMany({ where: real, orderBy: { period: "desc" } });
}

export function getCredentials() {
  return getPrisma().credential.findMany({
    where: real,
    orderBy: [{ issueDate: "desc" }, { title: "asc" }],
  });
}

import type { EvidenceRecord } from "./records";
import type { MatchOutput } from "./schema";

// Shared by the matcher tests. The records are invented, not the owner's real data.

export const api: EvidenceRecord = {
  id: "project-api",
  kind: "project",
  title: "Orders API",
  subtitle: null,
  period: null,
  slug: "orders-api",
  techStack: ["Node.js", "PostgreSQL"],
  facts:
    "Project: Orders API\nSummary: REST API for orders.\nTechnologies: Node.js, PostgreSQL\nMetrics: Unit tests: 40",
};

export const ops: EvidenceRecord = {
  id: "project-ops",
  kind: "project",
  title: "Deploy tooling",
  subtitle: null,
  period: null,
  slug: "deploy-tooling",
  techStack: ["Docker", "Render"],
  facts:
    "Project: Deploy tooling\nSummary: Container builds.\nTechnologies: Docker, Render",
};

export const course: EvidenceRecord = {
  id: "credential-azure",
  kind: "credential",
  title: "Azure Basics",
  subtitle: "Example Academy",
  period: "2026-10-22",
  slug: null,
  techStack: [],
  facts: "Certificate: Azure Basics\nIssuer: Example Academy\nIssued: 2026-10-22",
};

export const records = [api, ops, course];
export const knownSkills = ["Node.js", "PostgreSQL", "Docker", "Render", "Kubernetes"];

export function output(overrides: Partial<MatchOutput> = {}): MatchOutput {
  return {
    requirements: [
      {
        text: "Node.js",
        kind: "technical",
        importance: "must",
        status: "met",
        evidenceIds: ["project-api"],
      },
      {
        text: "Kubernetes",
        kind: "technical",
        importance: "must",
        status: "missing",
        evidenceIds: [],
      },
      {
        text: "Docker",
        kind: "technical",
        importance: "nice",
        status: "partial",
        evidenceIds: ["project-ops"],
      },
    ],
    summary: {
      text: "Developer who builds APIs.",
      sourceIds: ["project-api"],
      skills: [],
    },
    bullets: [
      {
        text: "Built a REST API on Node.js and PostgreSQL with 40 unit tests.",
        sourceIds: ["project-api"],
        skills: ["Node.js", "PostgreSQL"],
      },
    ],
    coverLetter: [
      { text: "I built an orders API.", sourceIds: ["project-api"], skills: [] },
    ],
    ...overrides,
  };
}

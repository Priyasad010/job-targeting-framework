import "server-only";

import { renderToBuffer } from "@react-pdf/renderer";

import { CoverLetterDocument, CvDocument } from "@/components/pdf/documents";

import { getPrisma } from "../prisma";
import { getEducation, getProfile } from "../data";
import { listKnownSkills } from "../retrieval";
import { externalUrl } from "../links";
import {
  credentialToEvidence,
  experienceToEvidence,
  projectToEvidence,
} from "../matcher/records";
import { TailoredPayloadSchema, type TailoredPayload } from "../matcher/schema";
import {
  buildCoverLetterModel,
  buildCvModel,
  contactLines,
  type PdfSource,
} from "./models";

/** What a PDF is made from: the match, plus the job it was for. */
export type PdfSubject = {
  company: string;
  jobTitle: string;
  jobDescription: string;
  payload: TailoredPayload;
  /** True for the public demo: email and phone are left off the PDF. */
  isPublic?: boolean;
};

async function loadSubject(id: string): Promise<PdfSubject | null> {
  const log = await getPrisma().jobMatchLog.findUnique({ where: { id } });
  if (!log) return null;

  const payload = TailoredPayloadSchema.safeParse(log.tailoredPayload);
  if (!payload.success) return null;

  return {
    company: log.company,
    jobTitle: log.jobTitle,
    jobDescription: log.rawJd,
    payload: payload.data,
  };
}

async function assemble(subject: PdfSubject) {
  const prisma = getPrisma();

  // Records are read again now, so the PDF reflects what the database says today.
  const ids = subject.payload.recordIds;
  const [projects, credentials, experiences, knownSkills, profile, education] =
    await Promise.all([
      prisma.project.findMany({ where: { id: { in: ids } } }),
      prisma.credential.findMany({ where: { id: { in: ids } } }),
      prisma.experience.findMany({ where: { id: { in: ids } } }),
      listKnownSkills(),
      getProfile(),
      getEducation(),
    ]);

  const source: PdfSource = {
    payload: subject.payload,
    knownSkills,
    jobDescription: subject.jobDescription,
    education: education.map(({ degree, institution, period, details }) => ({
      degree,
      institution,
      period,
      details,
    })),
    records: [
      ...projects.map(projectToEvidence),
      ...experiences.map(experienceToEvidence),
      ...credentials.map(credentialToEvidence),
    ],
  };

  const contact = contactLines({
    location: profile?.location,
    github: externalUrl(profile?.githubUrl ?? null),
    linkedin: externalUrl(profile?.linkedinUrl ?? null),
    email: process.env.CV_CONTACT_EMAIL,
    phone: process.env.CV_CONTACT_PHONE,
    includePrivate: !subject.isPublic,
  });

  return {
    source,
    header: { name: profile?.name ?? "", headline: profile?.headline ?? "", contact },
    links: [
      { label: "GitHub", url: externalUrl(profile?.githubUrl ?? null) },
      { label: "LinkedIn", url: externalUrl(profile?.linkedinUrl ?? null) },
    ].flatMap((link) => (link.url ? [{ label: link.label, url: link.url }] : [])),
  };
}

export async function renderCvFor(subject: PdfSubject) {
  const data = await assemble(subject);
  const buffer = await renderToBuffer(
    <CvDocument header={data.header} cv={buildCvModel(data.source)} />,
  );
  return {
    buffer,
    filename: `${data.header.name || "CV"} - ${subject.company} - CV.pdf`,
  };
}

export async function renderCoverLetterFor(subject: PdfSubject) {
  const data = await assemble(subject);
  const buffer = await renderToBuffer(
    <CoverLetterDocument
      header={data.header}
      letter={buildCoverLetterModel(data.source)}
      date={new Date().toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })}
      company={subject.company}
      jobTitle={subject.jobTitle}
      links={data.links}
    />,
  );
  return {
    buffer,
    filename: `${data.header.name || "Cover letter"} - ${subject.company} - Cover letter.pdf`,
  };
}

export async function renderCv(id: string) {
  const subject = await loadSubject(id);
  return subject ? renderCvFor(subject) : null;
}

export async function renderCoverLetter(id: string) {
  const subject = await loadSubject(id);
  return subject ? renderCoverLetterFor(subject) : null;
}

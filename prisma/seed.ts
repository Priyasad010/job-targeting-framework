/**
 * Seed data. Edit these records, then run `npm run db:seed`.
 *
 * - Each record needs a stable `id`. Re-running the seed updates records by `id`.
 * - Give real records an `id` that does NOT start with "placeholder-".
 * - Placeholder rows that are no longer listed here are deleted on the next run.
 * - Removing a real record from this file does not delete it from the database.
 * - Only enter facts you can prove. Generated resumes are built from these rows.
 */
import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient, type Prisma } from "../src/generated/prisma/client";

type Seeded<T> = T & { id: string };

const PLACEHOLDER_PREFIX = "placeholder-";

const profiles: Seeded<Prisma.ProfileCreateInput>[] = [
  {
    id: "profile",
    name: "Lasitha Priyasad",
    headline: "Full-Stack Developer (Web & Android)",
    bio: "Industrial Information Technology undergraduate at Uva Wellassa University (graduating 2027) building full-stack web and Android products. Experienced with React, Node.js, PostgreSQL and Kotlin through team and personal projects, including an AI-assisted attendance system built in Agile-Scrum sprints, and with PHP through a web development internship at SaiKet Systems.",
    githubUrl: "https://github.com/Priyasad010",
    linkedinUrl: "https://www.linkedin.com/in/lasitha-priyasad-3184732ab",
    location: "Bibile, Sri Lanka",
    photoUrl: "/images/profile.webp",
  },
];

const projects: Seeded<Prisma.ProjectCreateInput>[] = [
  {
    id: "project-smart-class",
    title: "Smart Class Management System",
    slug: "smart-class",
    summary:
      "Group project (team of 4): a web platform for Thusitha Institute covering attendance, payments, exams, seat allocation and parent notifications, with AI-assisted attendance validation. My part: the Admin Hub (audit log, promotions, contact messages, reports), the landing, courses and teachers pages, the login and authentication flow, and the Node.js controllers for auth, users, reports, promotions and contact.",
    architectureNotes:
      "React web app, Node.js/Express API with role-based access, PostgreSQL, and a Python FastAPI computer vision service. A QR scan count is compared with an estimated head count, and face verification runs only on a mismatch.",
    techStack: [
      "React",
      "Vite",
      "Tailwind CSS",
      "Chart.js",
      "Node.js",
      "Express",
      "JWT",
      "PostgreSQL",
      "Python",
      "FastAPI",
      "YOLOv8",
      "OpenCV",
      "dlib",
      "MediaPipe",
      "Moodle",
      "Twilio",
      "Stripe",
      "Google Sheets API",
      "Vercel",
      "Render",
      "Neon",
      "Cloudinary",
    ],
    roleTags: ["full-stack", "backend"],
    repoUrl: "https://github.com/Priyasad010/Smart-Class-Management-System",
    liveUrl: null,
    metrics: { teamSize: 4, featureModules: 13, scrumSprints: 4 },
    diagramUrls: [
      "/diagrams/smart-class-architecture.svg",
      "/diagrams/smart-class-attendance.svg",
    ],
  },
  {
    id: "project-rideprofit",
    title: "RideProfit",
    slug: "rideprofit",
    summary:
      "Personal project: an Android app with a floating overlay that rates ride requests green, amber or red by profit per km for Sri Lankan ride-hailing drivers, with an API, admin dashboard and bank-transfer billing system, in English, Sinhala and Tamil. Built and unit-tested; currently in testing.",
    architectureNotes:
      "An Android AccessibilityService reads the ride request and a profit engine drives the overlay, with history in a Room database. The app syncs with a Node.js API backed by PostgreSQL, which a Next.js admin dashboard also uses. GitHub Actions runs the tests.",
    techStack: [
      "Kotlin",
      "Jetpack Compose",
      "Room",
      "WorkManager",
      "AccessibilityService",
      "Node.js",
      "Express",
      "TypeScript",
      "Prisma",
      "PostgreSQL",
      "Neon",
      "Next.js",
      "Tailwind CSS",
      "Vercel",
      "GitHub Actions",
    ],
    roleTags: ["full-stack", "backend"],
    repoUrl: null,
    liveUrl: null,
    metrics: { unitTests: 169, languages: 3 },
    diagramUrls: ["/diagrams/rideprofit-architecture.svg"],
  },
  {
    id: "project-osuthuru",
    title: "Osuthuru",
    slug: "osuthuru",
    summary:
      "Herbal and Ayurvedic e-commerce platform for Sri Lanka in English and Sinhala, with a herb dictionary, dosha quiz, safety warnings, QR product verification and an admin dashboard with sales forecasting. Version 2, rebuilt by me alone from an earlier four-member university project.",
    architectureNotes:
      "PHP 8.3 application without a framework on MySQL 8, with a separate Python FastAPI service for recommendations and sales forecasts and a PHP fallback. Docker setup for development and production, with PHPUnit and pytest running in GitHub Actions.",
    techStack: [
      "PHP",
      "Apache",
      "MySQL",
      "Bootstrap",
      "JavaScript",
      "Chart.js",
      "Python",
      "FastAPI",
      "Docker",
      "Caddy",
      "GitHub Actions",
      "PHPUnit",
      "pytest",
      "PayHere",
      "Stripe",
      "Gemini API",
    ],
    roleTags: ["full-stack", "backend", "devops"],
    repoUrl: null, // The repository is private.
    liveUrl: "https://osuthuru.alwaysdata.net",
    metrics: { paymentMethods: 4, languages: 2 },
    diagramUrls: ["/diagrams/osuthuru-architecture.svg"],
  },
  {
    id: "project-job-targeting-framework",
    title: "Job-Targeting Framework",
    slug: "job-targeting-framework",
    summary:
      "Personal project: this portfolio. Every skill links to the project that proves it, a role picker puts matching work first, and an Ask page answers questions only from these records, with every sentence cited and checked by code before it is shown. A private job matcher turns a job description into a CV and cover letter that use only the records. Built with Claude Code as an AI coding assistant. Live, with automated tests and continuous integration.",
    architectureNotes:
      "Next.js App Router on Vercel, reading PostgreSQL with pgvector on Neon through Prisma. Gemini embeddings find the records nearest to a question, a model drafts sentences, and a validator removes any sentence whose skills, numbers or cited records are not backed by the records. GitHub Actions runs format, lint, types, unit tests, browser tests, Lighthouse and a Docker build.",
    techStack: [
      "Next.js",
      "React",
      "TypeScript",
      "Tailwind CSS",
      "PostgreSQL",
      "pgvector",
      "Prisma",
      "Zod",
      "Gemini API",
      "Vitest",
      "Playwright",
      "axe-core",
      "Lighthouse CI",
      "Docker",
      "GitHub Actions",
      "Vercel",
      "Neon",
    ],
    roleTags: ["full-stack", "backend", "devops"],
    repoUrl: "https://github.com/Priyasad010/job-targeting-framework",
    liveUrl: "https://job-targeting-framework.vercel.app",
    // Typed in by hand. Update both when the tests change: `npm test` (unit tests) and
    // `npm run test:e2e` (browser tests).
    metrics: { unitTests: 198, browserTests: 61 },
    diagramUrls: ["/diagrams/job-targeting-framework-architecture.svg"],
  },
];

// Where a certificate covers several days, issueDate is the last day.
// Not listed yet because the exact issue date is unknown (both from CODL, University of
// Moratuwa; verify at https://open.uom.lk/verify):
//   - Front-End Web Development (code ZYz9HFs2GD)
//   - Web Design for Beginners (code uLtyGopAHG)
const credentials: Seeded<Prisma.CredentialCreateInput>[] = [
  {
    id: "credential-azure-basics",
    title: "Introduction to the Basics of Azure Services",
    issuer: "Microsoft Learning via Simplilearn SkillUP",
    issueDate: new Date("2026-10-22"),
    verificationUrl: null,
    roleTags: ["devops"],
  },
  {
    id: "credential-pmp-basics",
    title: "PMP Basics",
    issuer: "Simplilearn SkillUP",
    issueDate: new Date("2026-10-21"),
    verificationUrl: null,
    roleTags: [],
  },
  {
    id: "credential-business-analytics-excel",
    title: "Business Analytics with Excel",
    issuer: "Microsoft Learning via Simplilearn SkillUP",
    issueDate: new Date("2026-01-08"),
    verificationUrl: null,
    roleTags: [],
  },
  {
    id: "credential-deepseek-beginners",
    title: "DeepSeek for Beginners",
    issuer: "Simplilearn SkillUP",
    issueDate: new Date("2026-01-02"),
    verificationUrl: null,
    roleTags: [],
  },
  {
    id: "credential-python-beginners",
    title: "Python for Beginners",
    issuer: "CODL, University of Moratuwa",
    issueDate: new Date("2026-01-02"),
    verificationUrl: null,
    roleTags: ["backend"],
  },
  {
    id: "credential-ai-ml-stage-1",
    title: "AI/ML Engineer - Stage 1",
    issuer: "SLIIT, Faculty of Computing",
    issueDate: new Date("2025-11-23"),
    verificationUrl: null,
    roleTags: ["backend"],
  },
  {
    id: "credential-creative-design-season-22",
    title: "Creative Design Workshop (Season 22)",
    issuer: "Southern IRAA",
    issueDate: new Date("2025-10-27"),
    verificationUrl: null,
    roleTags: [],
  },
  {
    id: "credential-creative-design-season-20",
    title: "Creative Design Workshop (Season 20)",
    issuer: "Southern IRAA",
    issueDate: new Date("2025-05-24"),
    verificationUrl: null,
    roleTags: [],
  },
  {
    id: "credential-python-workshop-season-09",
    title: "Programming with Python Workshop (Season 09)",
    issuer: "Southern IRAA",
    issueDate: new Date("2024-08-08"),
    verificationUrl: null,
    roleTags: ["backend"],
  },
];

const experiences: Seeded<Prisma.ExperienceCreateInput>[] = [
  {
    id: "experience-saiket-web-intern",
    role: "Web Development Intern",
    organization: "SaiKet Systems",
    period: "2025 - 2026",
    highlights: [
      "Developed PHP programs applying object-oriented design: a User base class with Admin and Customer subclasses using inheritance and method overriding.",
      "Built a user registration form with Customer/Admin account types that submits to a PHP handler, sanitising user input with htmlspecialchars.",
    ],
    roleTags: ["backend", "full-stack"],
  },
  {
    id: "experience-leo-club-designer",
    role: "Assistant Designer",
    organization: "Leo Club of Uva Wellassa University",
    period: "2025 - 2026",
    highlights: [
      "Create graphic design and video editing content to promote club events.",
    ],
    roleTags: [],
  },
];

// Taken from the public portfolio. Remove an entry here if you do not want it shown.
const education: Seeded<Prisma.EducationCreateInput>[] = [
  {
    id: "education-bsc-iit",
    degree: "BSc in Industrial Information Technology",
    institution: "Uva Wellassa University of Sri Lanka",
    period: "2022 - 2027 (Expected)",
    details: [
      "Faculty of Applied Sciences, Department of Computer Science and Informatics.",
    ],
    roleTags: [],
  },
  {
    id: "education-advanced-level",
    degree: "Advanced Level, Arts stream",
    institution: "Sri Lanka",
    period: "2019 - 2020",
    details: [],
    roleTags: [],
  },
];

/** Matches placeholder rows that were removed from the lists above. */
function stalePlaceholders(records: { id: string }[]) {
  return {
    id: { startsWith: PLACEHOLDER_PREFIX, notIn: records.map((record) => record.id) },
  };
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set");
  }

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

  try {
    await prisma.$transaction([
      // Saved answers may describe records that just changed, so they start again.
      prisma.askCache.deleteMany(),
      prisma.profile.deleteMany({ where: stalePlaceholders(profiles) }),
      prisma.project.deleteMany({ where: stalePlaceholders(projects) }),
      prisma.credential.deleteMany({ where: stalePlaceholders(credentials) }),
      prisma.experience.deleteMany({ where: stalePlaceholders(experiences) }),
      prisma.education.deleteMany({ where: stalePlaceholders(education) }),
      ...profiles.map((data) =>
        prisma.profile.upsert({ where: { id: data.id }, create: data, update: data }),
      ),
      ...projects.map((data) =>
        prisma.project.upsert({ where: { id: data.id }, create: data, update: data }),
      ),
      ...credentials.map((data) =>
        prisma.credential.upsert({ where: { id: data.id }, create: data, update: data }),
      ),
      ...experiences.map((data) =>
        prisma.experience.upsert({ where: { id: data.id }, create: data, update: data }),
      ),
      ...education.map((data) =>
        prisma.education.upsert({ where: { id: data.id }, create: data, update: data }),
      ),
    ]);

    // Verification query.
    console.log("Seed complete:", {
      profiles: await prisma.profile.count(),
      projects: await prisma.project.count(),
      credentials: await prisma.credential.count(),
      experiences: await prisma.experience.count(),
      education: await prisma.education.count(),
    });
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});

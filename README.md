# Job-Targeting Career & Proof-of-Work Framework

[![CI](https://github.com/Priyasad010/job-targeting-framework/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Priyasad010/job-targeting-framework/actions/workflows/ci.yml)

**Live:** https://job-targeting-framework.vercel.app

A developer portfolio where every skill links to the project that proves it, and an Ask page whose
answers must cite the records behind them and pass a code check before anyone sees them.

```mermaid
flowchart LR
  V["Visitor"] --> W["Vercel: Next.js app (region sin1)"]
  W -->|"records and nearest-record search"| DB[("Neon PostgreSQL + pgvector")]
  W -->|"question + nearest records"| AI["Gemini API"]
  AI -->|"draft sentences"| C{"Answer checker (validate.ts)"}
  C -->|"only sentences backed by cited records"| W
  GH["GitHub Actions CI"] -->|"test, build, publish image"| GHCR["GitHub Container Registry"]
```

## Highlights

- Next.js (App Router), TypeScript, PostgreSQL with pgvector and Prisma. The database is the single
  source of truth for every page.
- Answer checker: every generated sentence must cite records, and the skills and numbers in it must
  appear in them. Forged answers are tested, and the results are public on `/quality`.
- Vitest unit tests and Playwright browser tests, with an axe accessibility scan in light and dark
  themes. Unit-test line coverage of `src/lib` is 67.65% (479 of 708 lines, measured by CI on
  `main`). See [the test strategy](docs/qa/TEST_STRATEGY.md).
- CI on every push and pull request: format, lint, types, Prisma validate, unit tests with coverage,
  build, browser tests, Lighthouse and the Docker image.
- Lighthouse CI with enforced accessibility, best-practices and SEO scores.
- Multi-stage Docker image that runs as a non-root user with a health check. Hosted free on Vercel
  and Neon.

**Stack:** Next.js (App Router, TypeScript), Tailwind CSS, PostgreSQL with pgvector, Prisma ORM,
Gemini or Claude for the AI parts (chosen in `src/lib/ai-config.ts`).

## Local setup

Requirements: Node.js 24 and Docker Desktop.

```bash
npm install
cp .env.example .env   # then adjust the values
npm run db:up          # PostgreSQL + pgvector on localhost:5433
npm run db:migrate     # apply migrations
npm run db:seed        # load prisma/seed.ts
npm run dev            # http://localhost:3000, health check at /api/health
```

Portfolio content lives in `prisma/seed.ts`. Edit it, then run `npm run db:seed` again.

## Pages

| Route              | Shows                                                                       |
| ------------------ | --------------------------------------------------------------------------- |
| `/`                | Profile, proof numbers, role picker, evidence matrix, projects and timeline |
| `/skills`          | The full evidence matrix: each skill against what proves it                 |
| `/projects/[slug]` | Project details and architecture diagrams                                   |
| `/cv`              | A printable CV built from the records (no email or phone)                   |
| `/demo`            | A saved example of the job matcher                                          |
| `/ask`             | Ask a question; answers cite the records                                    |
| `/quality`         | How the answer check is tested, and where it falls short                    |

Add `?role=devops`, `?role=backend` or `?role=full-stack` to move matching work to the
top.

The interface has a dark theme by default and a light one (the button in the top bar). Press
`Ctrl+K` (or `/`) to jump to any page, role or project. The theme colours are checked for
WCAG contrast by a unit test, and every page is scanned with axe in both themes.

## Ask a question

`/ask` lets a visitor ask about the projects, skills, study and work. It reuses the matcher's
retrieval and its checker: the nearest records (plus study and the profile) go to the model,
and every sentence it writes must cite those records, and the skills and numbers in it must
appear in them. Sentences that fail are removed; if nothing is left it says "that is not in my
records". For a group project it sees only the summary (which says what the owner did), not the
team's stack or architecture, so it cannot claim the team's work as the owner's.

- It needs `GEMINI_API_KEY` (or the Anthropic/OpenAI pair) on the server and the records
  embedded (`npm run db:embed`). Without a key the page says it is unavailable.
- It protects the free quota: a few questions per visitor and a daily total (`ASK_LIMIT_*`),
  and an answer to the same question is reused for 24 hours.
- Privacy: the question text is never stored. The database keeps only a count per salted
  hash of the visitor's address (deleted after two days) and the checked answers, found by a
  hash of the question.

## Speed

- The portfolio reads in `src/lib/data.ts` are cached (`"use cache"`, the `portfolio` lifetime in
  `next.config.ts`: browsers reuse a page for 5 minutes, the server refreshes it after an hour).
  After `npm run db:seed` on the live database, new content appears within an hour or after the
  next deploy. On Vercel the cache lives in each running function instance and is cleared on every
  deploy.
- `vercel.json` pins the functions to Singapore (`sin1`), next to the Neon database. If your
  Neon project is in another region, change it to the nearest Vercel region.
- Pages show a skeleton of their shape while their records load, and the top-bar links are
  prefetched.
- The first request after Neon's free database has slept can still take a few seconds.

## Quality checks

`/quality` shows how the answer check is tested, from two sources:

- **Forged answers** (`src/lib/eval/cases.ts`): fake model answers with an unknown id, an
  invented skill or number, the team's stack claimed as the owner's, and so on. Each goes
  through the real `runAsk`. The page works the result out when it is built, and a unit test
  fails if any forged sentence gets through.
- **Real questions** (`npm run eval`): about 25 questions through the live pipeline (vector
  search, Gemini, the check), graded by plain code against what each answer must or must not
  contain. It needs the local database (seeded and embedded) and `GEMINI_API_KEY`, makes about
  50 Gemini calls, and writes `src/lib/eval/report.json`. It does not touch the saved-answer
  table or the usage counters. Read the printed answers before committing the file, and never
  edit it by hand. After adding or changing a question, run it again: a test fails when the
  report is out of date.

The page also lists what the code check does not catch (such as an invented employer name),
and a test keeps that list true.

## Job matcher

`/match` turns a job description into a score, a CV and a cover letter (PDF), using only your
database records. It is private (access code) because every run uses an AI quota.
`/demo` is public: a saved example that costs nothing to show.

### Free setup (no card)

A Google AI Studio key does both the writing and the embeddings.

1. Create a key at https://aistudio.google.com and put it in `.env`:
   `GEMINI_API_KEY=...`, plus `MATCHER_ACCESS_CODE` and `CV_CONTACT_EMAIL`
   (`AUTH_SECRET` needs 16+ random characters).
2. `npm run ai:models` lists the models your key can use. Set `MATCHER_MODEL` and
   `EMBEDDING_MODEL` in `.env` if the defaults are not in the list.
3. `npm run db:embed`, then `npm run dev` and open `/match`.

The free Gemini tier may use what you send to improve Google products. Send only public
text. Limits are per project; see https://aistudio.google.com/rate-limit.

Paid alternatives: set `ANTHROPIC_API_KEY` (Claude) and/or `OPENAI_API_KEY` (embeddings).
`MATCHER_PROVIDER` (`gemini` or `anthropic`) and `EMBEDDING_PROVIDER` (`gemini` or
`openai`) override the automatic choice. Embeddings from different providers cannot be
compared, so run `npm run db:embed` again after changing either.

### Recording a real demo

After a real run, `npm run demo:export -- <match id>` saves it as `/demo`. The job
description is not saved and the company name is replaced.

### How it stays honest

Records are found with pgvector, the model must cite record ids for every claim, and the
server drops any claim whose ids, skills or numbers the cited records do not show. The
score is computed by the server. See `src/lib/matcher/validate.ts`.

## Testing

```bash
npm test                          # unit tests
npx playwright install chromium   # once
npm run build && npm run test:e2e # browser tests, needs the seeded database
```

The browser tests expect the records in `prisma/seed.ts`. Update them when the data
changes.

### Lighthouse and analytics

CI also runs Lighthouse (`lighthouserc.json`, three runs per page, reports kept as a build
artifact). Accessibility, best practices and SEO must stay at 90 or more (95 for
accessibility); performance only warns below 60 because it varies a lot between machines.
Run it locally with `npm run build` and then `npx lhci autorun` (set `CHROME_PATH` if Chrome
is not found).

On Vercel the page includes Vercel Web Analytics (page views, no cookies). It is not loaded
anywhere else. Turn it on once in the Vercel project under **Analytics**.

## Scripts

| Command             | Purpose                               |
| ------------------- | ------------------------------------- |
| `npm run dev`       | Start the development server          |
| `npm run build`     | Production build                      |
| `npm run typecheck` | Generate route types and run `tsc`    |
| `npm run lint`      | Run ESLint                            |
| `npm run format`    | Format files with Prettier            |
| `npm run db:up`     | Start the database and wait for it    |
| `npm run db:down`   | Stop the database (data is preserved) |

## Docker

```bash
docker build -t job-targeting .                # the production image (about 300 MB, runs as a normal user)
docker compose --profile app up --build -d     # database + migrations + app on http://localhost:3001
docker compose --profile app stop app          # stop the app, keep the database
```

The image never contains `.env`. Pass settings with `-e` or compose.

## Continuous integration

`.github/workflows/ci.yml` runs on every push to `main` or `dev` and every pull request
into `main`:

| Job           | What it checks                                                                |
| ------------- | ----------------------------------------------------------------------------- |
| Quality       | formatting, lint, types, Prisma schema, unit tests, production build          |
| Browser tests | Playwright against a real PostgreSQL with pgvector, loaded with the seed data |
| Docker image  | builds the image and starts it; from `main` it is published to ghcr.io        |

`npm run ci` runs the quality checks locally.

## Deployment (free: Vercel + Neon)

1. **Database:** create a free Neon project (region Singapore). Neon shows two connection
   strings: a _direct_ one and a _pooled_ one (its host contains `-pooler`). Use the direct one
   for step 2 (Prisma migrations do not work through the pooler) and the pooled one for the
   site in step 3. Remove `&channel_binding=require` from either if it is there.
2. **Load the data once** with the direct string (it stays in the terminal, never in a file):
   ```powershell
   $env:DATABASE_URL = "<the direct Neon connection string>"
   npm run db:deploy      # creates the tables and the vector extension
   npm run db:seed        # your records
   npm run db:embed       # only needed for the private matcher
   ```
3. **Site:** import this repository in Vercel, set `DATABASE_URL` to the pooled string (and nothing else), deploy.
   Set the function region to Singapore in Vercel's project settings.
4. Every push to `main` now deploys automatically.

The public site has no AI keys, so the matcher shows as switched off and `/demo` is the
showcase. Set `GEMINI_API_KEY`, `MATCHER_ACCESS_CODE` and `AUTH_SECRET` only if you want the
private matcher online. The footer shows the live result of `/api/health`.

## Branching

Work is committed to `dev`. `main` changes only through a pull request from `dev`.

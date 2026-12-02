# Job-Targeting Career & Proof-of-Work Framework

A developer portfolio that adapts to target roles and generates CVs and cover letters
grounded in verified database records.

**Stack:** Next.js (App Router, TypeScript), Tailwind CSS, PostgreSQL with pgvector,
Prisma ORM, Anthropic Claude API.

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

| Route              | Shows                                           |
| ------------------ | ----------------------------------------------- |
| `/`                | Profile, projects, experience and certificates  |
| `/skills`          | Each technology with the projects that prove it |
| `/projects/[slug]` | Project details and architecture diagrams       |

Add `?role=devops`, `?role=backend` or `?role=full-stack` to move matching work to the
top.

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

## Branching

Work is committed to `dev`. `main` changes only through a pull request from `dev`.

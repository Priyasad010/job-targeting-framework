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

Replace the placeholder records in `prisma/seed.ts` with your real data, then run
`npm run db:seed` again.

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

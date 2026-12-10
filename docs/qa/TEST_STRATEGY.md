# Test strategy

What is tested, with which tool, and what stops a bad change from being merged. Counts are not
listed here because they go stale; CI shows the current ones.

| Layer                   | Tool                               | What it proves                                                                                                                                                     | Runs                            | Fails the build?                                |
| ----------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------- | ----------------------------------------------- |
| Format, lint, types     | Prettier, ESLint, `tsc`, Prisma    | Consistent style, no `any`, strict types, a valid database schema                                                                                                  | CI `quality` job                | Yes                                             |
| Unit                    | Vitest                             | Logic in `src/lib`: the answer checker, the job matcher, limits and hashing, schemas, PDF models, evidence matrix, role logic, theme contrast (WCAG ratios)        | CI `quality` job, with coverage | Yes, also below the coverage floor (60% lines)  |
| Forged answers          | Vitest (`src/lib/eval`)            | 13 fake model answers (unknown id, placeholder id, invented skill, number or date, the team's stack claimed as mine) are all removed by the real `runAsk`          | CI `quality` job                | Yes                                             |
| Browser (end to end)    | Playwright, Chromium               | Pages and flows against a real PostgreSQL with pgvector: roles, matrix, Ask, matcher access, quality page, theme switch, quick search                              | CI `e2e` job                    | Yes                                             |
| Accessibility           | axe-core in Playwright             | No WCAG 2 A/AA or 2.2 AA violations on every public page, in light and dark themes, and in the open quick-search dialog                                            | CI `e2e` job                    | Yes                                             |
| Layout on a phone       | Playwright                         | No page scrolls sideways at phone width                                                                                                                            | CI `e2e` job                    | Yes                                             |
| Performance, SEO        | Lighthouse CI (median of 3 runs)   | Accessibility at least 0.95, best practices and SEO at least 0.9 on the main pages; performance at least 0.6                                                       | CI `lighthouse` job             | Scores below the floor: yes. Performance: warns |
| Container               | Docker, `curl`                     | The image starts, `/api/health` answers 503 with `"database":"down"` when there is no database, and the process is not root                                        | CI `docker` job                 | Yes                                             |
| Real-model answer check | `npm run eval` (24 real questions) | The live pipeline (vector search, Gemini, the check) behaves as expected on facts, group-project wording, unknown skills, prompt injection and off-topic questions | By hand, before a release       | A stale report fails a unit test                |

## Why the real-model run is not in CI

It spends the free AI quota and a model does not answer the same way every time. So CI never calls
an AI service. The saved result (`src/lib/eval/report.json`) is only ever written by `npm run eval`,
and a unit test fails if the question list changes without a new run.

## What the coverage number means

Coverage is measured for `src/lib` only, the logic that unit tests target. Pages and components are
covered by the browser tests instead. Files that talk to the database or an AI service (`prisma.ts`,
`retrieval.ts`, `store.ts`, the AI adapters) show low unit coverage on purpose: unit tests do not
call them, and the browser tests use them through the real database. A high percentage is not proof
of quality, so the list below says what is missing.

## Not covered

- Only Chromium is tested. No Firefox or Safari.
- No visual-regression or load tests.
- No dependency or security scanning yet (for example Dependabot or CodeQL).
- The AI provider adapters (`claude.ts`, most of `gemini.ts`) run only in the manual real-model run.
- PDFs are checked for their content model, not for how they look.
- The answer checker cannot catch an invented employer name or stronger wording than a record uses.
  These are listed, and tested to stay listed, on the `/quality` page.

import "dotenv/config";

import { expect, test, type Page } from "@playwright/test";
import { Client } from "pg";

import {
  dayKey,
  normaliseQuestion,
  questionKey,
  visitorKey,
} from "../src/lib/ask/limits";

// These tests never call the AI or embeddings services. The server runs with a made-up
// key (see playwright.config.ts), so a question that reached the AI would fail loudly.
// Answers come from the saved-answer table, and limits from the usage table.

const SECRET = "test-secret-with-enough-length";
const CACHED_QUESTION = "What did the end to end test ask?";
const NEW_QUESTION = "Which of your projects has an end to end test only question?";

// The status pill loads after the page has hydrated, so once it shows, the form is live.
async function ready(page: Page, path: string) {
  await page.goto(path);
  await expect(page.getByRole("banner").getByRole("status")).toContainText(
    /Operational|Degraded|Unreachable/,
  );
}

async function withDatabase<T>(work: (client: Client) => Promise<T>): Promise<T> {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    return await work(client);
  } finally {
    await client.end();
  }
}

const cachedAnswer = {
  answered: true,
  sentences: [
    {
      text: "A saved answer from the end to end test.",
      sources: [
        { id: "project-e2e", title: "Osuthuru", href: "/projects/osuthuru" },
        { id: "education-e2e", title: "BSc in Computing", href: null },
      ],
    },
  ],
};

test.beforeAll(async () => {
  await withDatabase(async (client) => {
    await client.query(
      `INSERT INTO "AskCache" (id, "questionHash", answer)
       VALUES ('e2e-ask-cache', $1, $2::jsonb)
       ON CONFLICT ("questionHash") DO UPDATE SET answer = EXCLUDED.answer, "createdAt" = now()`,
      [questionKey(normaliseQuestion(CACHED_QUESTION)), JSON.stringify(cachedAnswer)],
    );
  });
});

test.afterAll(async () => {
  await withDatabase(async (client) => {
    await client.query(`DELETE FROM "AskCache" WHERE id = 'e2e-ask-cache'`);
    await client.query(`DELETE FROM "AskUsage" WHERE id = 'e2e-usage'`);
  });
});

test("the ask page explains itself and offers example questions", async ({ page }) => {
  await page.goto("/ask");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ask a question");
  await expect(page.getByLabel("Your question")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Which project used Docker?" }),
  ).toBeVisible();
  await expect(page.getByText("Questions are not saved")).toBeVisible();
});

test("the ask page is reachable from the menu and the quick search", async ({ page }) => {
  await page.goto("/");
  await page
    .getByRole("navigation", { name: "Pages" })
    .getByRole("link", { name: "Ask" })
    .click();
  await expect(page).toHaveURL("/ask");

  await expect(page.getByRole("banner").getByRole("status")).toContainText(
    /Operational|Degraded|Unreachable/,
  );
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog", { name: "Quick search" });
  await dialog.getByRole("combobox").fill("question");
  await expect(dialog.getByRole("option", { name: "Ask a question" })).toBeVisible();
});

test("a saved answer is shown with the records behind it, and costs no AI call", async ({
  page,
}) => {
  await ready(page, "/ask");
  await page.getByLabel("Your question").fill(`  ${CACHED_QUESTION.toUpperCase()}  `);
  await page.getByRole("button", { name: "Ask", exact: true }).click();

  await expect(page.getByText("A saved answer from the end to end test.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Osuthuru" })).toHaveAttribute(
    "href",
    "/projects/osuthuru",
  );
  // A record without a page of its own is named, not linked.
  await expect(page.getByText("BSc in Computing")).toBeVisible();
  await expect(page.getByRole("link", { name: "BSc in Computing" })).toHaveCount(0);
});

test("the answer endpoint rejects bad requests before doing any work", async ({
  request,
}) => {
  const short = await request.post("/api/ask", { data: { question: "hi" } });
  expect(short.status()).toBe(400);
  expect((await short.json()).error).toMatch(/3 to 300 characters/);

  const long = await request.post("/api/ask", { data: { question: "x".repeat(301) } });
  expect(long.status()).toBe(400);

  const notJson = await request.post("/api/ask", {
    headers: { "Content-Type": "text/plain" },
    data: "not json",
  });
  expect(notJson.status()).toBe(400);

  const wrongShape = await request.post("/api/ask", { data: { question: 42 } });
  expect(wrongShape.status()).toBe(400);

  const foreign = await request.post("/api/ask", {
    headers: { Origin: "https://evil.example" },
    data: { question: CACHED_QUESTION },
  });
  expect(foreign.status()).toBe(403);
});

test("the answer endpoint serves a saved answer and never stores the question", async ({
  request,
}) => {
  const response = await request.post("/api/ask", {
    data: { question: CACHED_QUESTION },
  });
  expect(response.status()).toBe(200);
  expect(response.headers()["cache-control"]).toBe("no-store");
  expect(await response.json()).toEqual(cachedAnswer);

  await withDatabase(async (client) => {
    const stored = await client.query(
      `SELECT count(*)::int AS n FROM "AskCache" WHERE answer::text ILIKE '%' || $1 || '%'`,
      [CACHED_QUESTION],
    );
    expect(stored.rows[0].n).toBe(0);
  });
});

test("a visitor who used today's questions gets a 429, and the AI is not called", async ({
  request,
}) => {
  const ip = "203.0.113.77";
  await withDatabase(async (client) => {
    await client.query(
      `INSERT INTO "AskUsage" (id, day, "keyHash", count) VALUES ('e2e-usage', $1, $2, 999)
       ON CONFLICT (day, "keyHash") DO UPDATE SET count = 999`,
      [dayKey(), visitorKey(ip, SECRET)],
    );
  });

  const response = await request.post("/api/ask", {
    headers: { "X-Forwarded-For": ip },
    data: { question: NEW_QUESTION },
  });
  expect(response.status()).toBe(429);
  expect((await response.json()).error).toMatch(/Come back tomorrow/);

  await withDatabase(async (client) => {
    await client.query(`DELETE FROM "AskUsage" WHERE id = 'e2e-usage'`);
  });
});

import "dotenv/config";

import { expect, test } from "@playwright/test";
import { Client } from "pg";

import { knownSkills, output, records } from "../src/lib/matcher/fixtures";
import { validateMatch } from "../src/lib/matcher/validate";

// These tests never call the AI or embeddings services.

const CODE = "test-access-code-1234";

async function unlock(page: import("@playwright/test").Page) {
  await page.goto("/match");
  await page.getByLabel("Access code").fill(CODE);
  await page.getByRole("button", { name: "Unlock" }).click();
  await expect(page.getByLabel("Job description")).toBeVisible();
}

test("the matcher asks for an access code and shows nothing else", async ({ page }) => {
  await page.goto("/match");
  await expect(page.getByLabel("Access code")).toBeVisible();
  await expect(page.getByLabel("Job description")).toHaveCount(0);
});

test("a wrong access code is rejected", async ({ page }) => {
  await page.goto("/match");
  await page.getByLabel("Access code").fill("not-the-code");
  await page.getByRole("button", { name: "Unlock" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "That access code is not correct.",
  );
  await expect(page.getByLabel("Job description")).toHaveCount(0);
});

test("the right code opens the form and sets an httpOnly cookie", async ({
  page,
  context,
}) => {
  await unlock(page);
  const cookie = (await context.cookies()).find(
    (item) => item.name === "matcher_session",
  );
  expect(cookie?.httpOnly).toBe(true);
  expect(cookie?.sameSite).toBe("Lax");
});

test("a short job description is refused without calling any service", async ({
  page,
}) => {
  await unlock(page);
  await page.getByLabel("Job description").fill("Too short");
  await page.getByRole("button", { name: "Match my records" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "at least 80 characters",
  );
});

test("results and PDFs are not available without the code", async ({ page, request }) => {
  await page.goto("/match/some-id");
  await expect(page).toHaveURL(/\/match$/);

  expect((await request.get("/match/some-id/cv.pdf")).status()).toBe(401);
  expect((await request.get("/match/some-id/cover-letter.pdf")).status()).toBe(401);
});

test("an unknown result id gives a 404 once unlocked", async ({ page }) => {
  await unlock(page);
  expect((await page.request.get("/match/does-not-exist/cv.pdf")).status()).toBe(404);
});

test.describe("a saved match", () => {
  const id = `e2e-${Date.now()}`;
  let db: Client;

  test.beforeAll(async () => {
    db = new Client({ connectionString: process.env.DATABASE_URL });
    await db.connect();
    const { payload } = validateMatch({
      output: output(),
      records,
      knownSkills,
      model: "e2e",
    });
    await db.query(
      `INSERT INTO "JobMatchLog" (id, "jobTitle", company, "rawJd", "matchScore", "missingSkills", "tailoredPayload")
       VALUES ($1, 'E2E Engineer', 'E2E Company', 'created by an automated test', 50, ARRAY['Kubernetes'], $2)`,
      [id, JSON.stringify(payload)],
    );
  });

  test.afterAll(async () => {
    await db.query('DELETE FROM "JobMatchLog" WHERE id = $1', [id]);
    await db.end();
  });

  test("shows the result and serves both PDFs after unlocking", async ({ page }) => {
    await unlock(page);
    await page.goto(`/match/${id}`);

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "E2E Engineer, E2E Company",
    );
    await expect(page.getByText("50%")).toBeVisible();
    await expect(
      page.getByText("Built a REST API on Node.js and PostgreSQL"),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Download CV (PDF)" })).toBeVisible();

    for (const name of ["cv", "cover-letter"]) {
      const response = await page.request.get(`/match/${id}/${name}.pdf`);
      expect(response.status()).toBe(200);
      expect(response.headers()["content-type"]).toBe("application/pdf");
      expect((await response.body()).subarray(0, 5).toString()).toBe("%PDF-");
    }
  });

  test("redirects to the access form without the code", async ({ page }) => {
    await page.goto(`/match/${id}`);
    await expect(page).toHaveURL(/\/match$/);
    await expect(page.getByLabel("Access code")).toBeVisible();
  });
});

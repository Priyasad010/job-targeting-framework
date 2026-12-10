import { readFileSync } from "node:fs";

import { expect, test, type Page } from "@playwright/test";

// These tests expect the records in prisma/seed.ts. Update them when the data changes.

const projectTitles = (page: Page, section: string) =>
  page.getByRole("region", { name: section }).getByRole("heading", { level: 3 });

const roleLink = (page: Page, name: string) =>
  page
    .getByRole("navigation", { name: "Target role" })
    .getByRole("link", { name, exact: true });

test("home page without a role lists every project", async ({ page }) => {
  await page.goto("/");
  await expect(projectTitles(page, "Projects")).toHaveText([
    "Job-Targeting Framework",
    "Osuthuru",
    "RideProfit",
    "Smart Class Management System",
  ]);
  await expect(page.getByText(/Showing work for/)).toHaveCount(0);
});

test("a role moves matching projects to the top", async ({ page }) => {
  await page.goto("/?role=devops");
  await expect(page.getByText(/Showing work for Cloud and DevOps/)).toBeVisible();
  await expect(roleLink(page, "devops")).toHaveAttribute("aria-current", "true");
  await expect(projectTitles(page, "Cloud and DevOps projects")).toHaveText([
    "Job-Targeting Framework",
    "Osuthuru",
  ]);
  await expect(projectTitles(page, "Other work")).toHaveText([
    "RideProfit",
    "Smart Class Management System",
  ]);
  await expect(page.getByText("Fits Cloud and DevOps")).toHaveCount(2);
});

test("an unknown role shows the default view", async ({ page }) => {
  await page.goto("/?role=astronaut");
  await expect(projectTitles(page, "Projects")).toHaveCount(4);
  await expect(page.getByText(/Showing work for/)).toHaveCount(0);
  await expect(roleLink(page, "any")).toHaveAttribute("aria-current", "true");
});

test("the role stays selected across routes", async ({ page }) => {
  await page.goto("/");
  await roleLink(page, "backend").click();
  await expect(page).toHaveURL("/?role=backend");

  const pages = page.getByRole("navigation", { name: "Pages" });
  await pages.getByRole("link", { name: "Skills" }).click();
  await expect(page).toHaveURL("/skills?role=backend");

  await page
    .getByRole("columnheader", { name: /RideProfit/ })
    .getByRole("link")
    .click();
  await expect(page).toHaveURL("/projects/rideprofit?role=backend");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("RideProfit");

  await page.getByRole("link", { name: "Back to all work" }).click();
  await expect(page).toHaveURL("/?role=backend");
});

test("the evidence matrix puts role-matching work first and says what proves each skill", async ({
  page,
}) => {
  await page.goto("/skills?role=devops");
  const table = page.getByRole("table");

  // The devops projects come first (Job-Targeting Framework, then Osuthuru); the first is marked.
  const first = table.getByRole("columnheader").nth(1);
  await expect(first).toContainText("Job-Targeting Framework");
  await expect(first.locator(".highlight")).toHaveCount(1);

  const docker = page.getByRole("row", { name: /^Docker/ });
  await expect(docker).toContainText("built in a project");
  await expect(docker).toContainText("Osuthuru");

  // The internship names PHP in its own text, so it counts as work that used PHP.
  await expect(page.getByRole("row", { name: /^PHP PHP:/ })).toContainText(
    "used at work",
  );
});

test("a project page shows its diagrams and the writer's own part of group work", async ({
  page,
}) => {
  await page.goto("/projects/smart-class");
  const diagrams = page.getByRole("img", { name: /architecture diagram/ });
  await expect(diagrams).toHaveCount(2);
  for (const diagram of await diagrams.all()) {
    await diagram.scrollIntoViewIfNeeded();
    await expect(diagram).not.toHaveJSProperty("naturalWidth", 0);
  }
  await expect(page.getByText("Group project", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "My part" })).toBeVisible();

  await page.goto("/projects/osuthuru");
  await expect(page.getByRole("heading", { name: "My part" })).toHaveCount(0);
});

test("the Job-Targeting Framework page shows its diagram and links", async ({ page }) => {
  await page.goto("/projects/job-targeting-framework");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Job-Targeting Framework",
  );
  const diagram = page.getByRole("img", { name: /architecture diagram/ });
  await expect(diagram).toHaveCount(1);
  await diagram.scrollIntoViewIfNeeded();
  await expect(diagram).not.toHaveJSProperty("naturalWidth", 0);
  await expect(page.getByRole("link", { name: /Source code/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Live site/ })).toBeVisible();
  await expect(page.getByText("Group project", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "My part" })).toHaveCount(0);
});

test("an unknown project shows the not-found message", async ({ page }) => {
  await page.goto("/projects/does-not-exist");
  await expect(page.getByRole("heading", { name: "Project not found" })).toBeVisible();
});

// Read from the saved demo, so the test follows whichever demo is committed.
const demo = JSON.parse(readFileSync("src/lib/demo/example-match.json", "utf8")) as {
  payload: { rejected: unknown[] };
};

test("the public job matcher demo shows a labelled example and serves PDFs", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("navigation", { name: "Pages" })
    .getByRole("link", { name: "Matcher demo" })
    .click();
  await expect(page).toHaveURL("/demo");

  await expect(
    page.getByRole("complementary", { name: "About this demo" }),
  ).toContainText(/Sample output|Recorded from a real run/);
  await expect(page.getByText("Match score")).toBeVisible();
  // The "removed" section exists only when the checker removed something from the saved demo.
  const removed = page.getByText("Removed because the records do not support them");
  if (demo.payload.rejected.length > 0) await expect(removed).toBeVisible();
  else await expect(removed).toHaveCount(0);

  for (const name of ["cv", "cover-letter"]) {
    const response = await page.request.get(`/demo/${name}.pdf`);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toBe("application/pdf");
    expect((await response.body()).subarray(0, 5).toString()).toBe("%PDF-");
  }
});

test("the top bar shows the live site status from /api/health", async ({ page }) => {
  await page.goto("/");
  const status = page.getByRole("banner").getByRole("status");
  await expect(status).toContainText("Operational");
  await expect(status).toContainText(/\d+ ms/);
  await expect(status).toHaveAttribute("href", "/api/health");
});

test("a shared link has a preview image, and search engines skip the matcher", async ({
  page,
  request,
}) => {
  await page.goto("/");
  const image = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect(image).toContain("/opengraph-image");
  expect(await page.locator('meta[property="og:title"]').getAttribute("content")).toBe(
    "Portfolio and proof of work",
  );

  const picture = await request.get("/opengraph-image");
  expect(picture.status()).toBe(200);
  expect(picture.headers()["content-type"]).toBe("image/png");

  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /match");
  expect(robots).toContain("Disallow: /api/");
});

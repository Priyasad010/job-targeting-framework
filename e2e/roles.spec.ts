import { readFileSync } from "node:fs";

import { expect, test, type Page } from "@playwright/test";

// These tests expect the records in prisma/seed.ts. Update them when the data changes.

const projectTitles = (page: Page, section: string) =>
  page.getByRole("region", { name: section }).getByRole("heading", { level: 3 });

test("home page without a role lists every project", async ({ page }) => {
  await page.goto("/");
  await expect(projectTitles(page, "Projects")).toHaveText([
    "Osuthuru",
    "RideProfit",
    "Smart Class Management System",
  ]);
  await expect(page.getByText("Focus:")).toHaveCount(0);
});

test("a role moves matching projects to the top", async ({ page }) => {
  await page.goto("/?role=devops");
  await expect(page.getByText("Focus: Cloud and DevOps")).toBeVisible();
  await expect(projectTitles(page, "Cloud and DevOps projects")).toHaveText(["Osuthuru"]);
  await expect(projectTitles(page, "Other work")).toHaveText([
    "RideProfit",
    "Smart Class Management System",
  ]);
  await expect(projectTitles(page, "Certificates").first()).toHaveText(
    "Introduction to the Basics of Azure Services",
  );
});

test("an unknown role shows the default view", async ({ page }) => {
  await page.goto("/?role=astronaut");
  await expect(projectTitles(page, "Projects")).toHaveCount(3);
  await expect(page.getByText("Focus:")).toHaveCount(0);
});

test("the role stays selected across routes", async ({ page }) => {
  await page.goto("/");
  await page
    .getByRole("navigation", { name: "Target role" })
    .getByRole("link", { name: "Backend" })
    .click();
  await expect(page).toHaveURL("/?role=backend");

  await page.getByRole("link", { name: "Skills and evidence" }).click();
  await expect(page).toHaveURL("/skills?role=backend");

  await page.getByRole("link", { name: "RideProfit" }).first().click();
  await expect(page).toHaveURL("/projects/rideprofit?role=backend");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("RideProfit");

  await page.getByRole("link", { name: "Back to all work" }).click();
  await expect(page).toHaveURL("/?role=backend");
});

test("skills used by the role come first and link to evidence", async ({ page }) => {
  await page.goto("/skills?role=devops");
  const rows = page.getByRole("table").locator("tbody tr");
  await expect(rows.first()).toHaveAttribute("data-match", "true");

  const flags = await rows.evaluateAll((items) =>
    items.map((item) => item.getAttribute("data-match")),
  );
  expect(flags.lastIndexOf("true")).toBeLessThan(flags.indexOf("false"));

  const docker = page.getByRole("row", { name: /^Docker/ });
  await expect(
    docker.getByRole("link", { name: "Live site of Osuthuru" }),
  ).toHaveAttribute("href", "https://osuthuru.alwaysdata.net");
});

test("a project page shows its diagrams", async ({ page }) => {
  await page.goto("/projects/smart-class");
  const diagrams = page.getByRole("img", { name: /architecture diagram/ });
  await expect(diagrams).toHaveCount(2);
  for (const diagram of await diagrams.all()) {
    await diagram.scrollIntoViewIfNeeded();
    await expect(diagram).not.toHaveJSProperty("naturalWidth", 0);
  }
  await expect(page.getByText("Group project", { exact: true })).toBeVisible();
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
  await page.getByRole("link", { name: "Job matcher demo" }).click();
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

test("the footer shows the live site status from /api/health", async ({ page }) => {
  await page.goto("/");
  const status = page.getByRole("status").filter({ hasText: "Site status" });
  await expect(status).toContainText("Site status: Operational");
  await expect(status).toContainText("Database answered in");
  await expect(status.getByRole("link", { name: "Raw status" })).toHaveAttribute(
    "href",
    "/api/health",
  );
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

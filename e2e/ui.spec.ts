import { expect, test, type Page } from "@playwright/test";

// These tests expect the records in prisma/seed.ts. Update them when the data changes.

// The status pill loads after the page has hydrated, so once it shows, key handlers are attached.
async function ready(page: Page, path: string) {
  await page.goto(path);
  await expect(page.getByRole("banner").getByRole("status")).toContainText(
    /Operational|Degraded|Unreachable/,
  );
}

test("the home page shows the person, the proof numbers and the timeline", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Lasitha Priyasad");
  await expect(
    page.getByRole("img", { name: /Portrait of Lasitha Priyasad/ }),
  ).toBeVisible();

  const proof = page.getByRole("region", { name: /Proof, counted from the records/ });
  await expect(proof.getByText("projects")).toBeVisible();
  await expect(proof.getByText("unit tests written")).toBeVisible();

  const timeline = page.getByRole("region", { name: "Timeline" });
  await expect(timeline.getByRole("heading", { level: 3, name: "2022" })).toBeVisible();
  await expect(
    timeline.getByText("BSc in Industrial Information Technology"),
  ).toBeVisible();
  await expect(timeline.getByText("Web Development Intern")).toBeVisible();
});

test("the theme switch changes the colours and remembers the choice", async ({
  page,
}) => {
  await page.goto("/");
  const html = page.locator("html");
  // Light is the first theme a visitor sees.
  await expect(html).toHaveAttribute("data-theme", "light");
  const light = await page.evaluate(
    () => getComputedStyle(document.body).backgroundColor,
  );

  await page.getByRole("button", { name: "Switch between dark and light theme" }).click();
  await expect(html).toHaveAttribute("data-theme", "dark");
  const dark = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(light).not.toBe(dark);

  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "dark");

  await page.getByRole("button", { name: "Switch between dark and light theme" }).click();
  await expect(html).toHaveAttribute("data-theme", "light");
});

test("Ctrl+K opens a quick search that jumps by keyboard", async ({ page }) => {
  await ready(page, "/");
  await page.keyboard.press("Control+k");

  const dialog = page.getByRole("dialog", { name: "Quick search" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("combobox")).toBeFocused();
  // Project names arrive once the box has fetched them.
  await expect(dialog.getByRole("option", { name: "Osuthuru" })).toBeVisible();

  await dialog.getByRole("combobox").fill("skills");
  await expect(dialog.getByRole("option")).toHaveCount(1);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/skills");
  await expect(dialog).toBeHidden();
});

test("the quick search closes with Escape and can pick a role", async ({ page }) => {
  await ready(page, "/skills");
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog", { name: "Quick search" });
  await expect(dialog).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();

  await page.keyboard.press("/");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("combobox").fill("backend");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/skills?role=backend");
});

test("a search with no match says so", async ({ page }) => {
  await ready(page, "/");
  await page.getByRole("button", { name: /^Search/ }).click();
  const dialog = page.getByRole("dialog", { name: "Quick search" });
  await dialog.getByRole("combobox").fill("zzzzzz");
  await expect(dialog.getByText("Nothing matches")).toBeVisible();
});

test("the CV page is built from the records, without private contact details", async ({
  page,
}) => {
  await page.goto("/cv?role=backend");
  const cv = page.getByRole("article", { name: "Curriculum vitae" });
  await expect(cv.getByText("Lasitha Priyasad").first()).toBeVisible();
  await expect(cv.getByRole("heading", { name: "Education" })).toBeVisible();
  await expect(cv.getByText("BSc in Industrial Information Technology")).toBeVisible();
  await expect(cv.getByRole("heading", { name: "Certificates" })).toBeVisible();

  const text = await cv.innerText();
  expect(text).not.toMatch(/@/);
  expect(text).not.toMatch(/(\+94|\b0)[\s-]?\d{2}[\s-]?\d{3}[\s-]?\d{4}\b/);
  expect(await page.content()).not.toContain("mailto:");
});

test("printing the CV leaves only the CV, on white paper", async ({ page }) => {
  await page.goto("/cv");
  await expect(page.getByRole("button", { name: "Print or save as PDF" })).toBeVisible();

  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("banner")).toBeHidden();
  await expect(page.getByRole("contentinfo")).toBeHidden();
  await expect(page.getByRole("button", { name: "Print or save as PDF" })).toBeHidden();
  await expect(page.getByRole("article", { name: "Curriculum vitae" })).toBeVisible();
  const paper = await page.evaluate(
    () => getComputedStyle(document.body).backgroundColor,
  );
  expect(paper).toBe("rgb(255, 255, 255)");
});

test("the skip link jumps to the main content", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/);
});

test("the pages work without motion when the visitor asks for less", async ({
  browser,
}) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/?role=devops");
  const animation = await page
    .locator(".typed")
    .evaluate((element) => getComputedStyle(element).animationName);
  expect(animation).toBe("none");
  await context.close();
});

test("the palette data endpoint lists the projects", async ({ request }) => {
  const response = await request.get("/api/palette");
  expect(response.status()).toBe(200);
  const body = (await response.json()) as { projects: { slug: string }[] };
  expect(body.projects.map((project) => project.slug)).toEqual([
    "job-targeting-framework",
    "osuthuru",
    "rideprofit",
    "smart-class",
  ]);
});

test("no page scrolls sideways on a phone", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  for (const path of [
    "/",
    "/?role=devops",
    "/skills",
    "/cv",
    "/demo",
    "/projects/osuthuru",
  ]) {
    await page.goto(path);
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(width, path).toBeLessThanOrEqual(390);
  }
  await context.close();
});

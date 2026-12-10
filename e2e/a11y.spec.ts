import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Automated accessibility checks (WCAG 2 A and AA) on every public page, in both themes.
// They catch things like low contrast, missing labels and broken heading order. They do not
// replace trying the site with a keyboard and a screen reader.

const PAGES = [
  "/",
  "/?role=devops",
  "/skills",
  "/cv",
  "/demo",
  "/ask",
  "/quality",
  "/projects/smart-class",
  "/projects/osuthuru",
  "/projects/job-targeting-framework",
  "/match",
];

async function scan(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();

  return results.violations.map(
    (violation) =>
      `${violation.id} (${violation.impact}): ${violation.nodes
        .slice(0, 3)
        .map((node) => node.target.join(" "))
        .join(" | ")}`,
  );
}

for (const theme of ["dark", "light"] as const) {
  test.describe(`${theme} theme`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((value) => localStorage.setItem("theme", value), theme);
    });

    for (const path of PAGES) {
      test(`${path} has no accessibility violations`, async ({ page }) => {
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        // Let the live status pill finish loading so it is checked in its final state.
        await expect(page.getByRole("banner").getByRole("status")).toContainText(
          /Operational|Degraded|Unreachable/,
        );
        expect(await scan(page)).toEqual([]);
      });
    }

    test("the quick search box has no accessibility violations while open", async ({
      page,
    }) => {
      await page.goto("/");
      await expect(page.getByRole("banner").getByRole("status")).toContainText(
        /Operational|Degraded|Unreachable/,
      );
      await page.keyboard.press("Control+k");
      await expect(page.getByRole("option", { name: "Osuthuru" })).toBeVisible();
      expect(await scan(page)).toEqual([]);
    });
  });
}

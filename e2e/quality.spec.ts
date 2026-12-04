import { expect, test } from "@playwright/test";

test("the quality page shows the forged-answer result and the limits", async ({
  page,
}) => {
  await page.goto("/quality");

  await expect(
    page.getByRole("heading", { level: 1, name: "Quality checks" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: /Forged answers: (\d+) of \1 removed/ }),
  ).toBeVisible();
  await expect(page.getByText("A claim with no source")).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: "What the check does not catch" }),
  ).toBeVisible();
});

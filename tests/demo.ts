import { expect, type Page } from "@playwright/test";

export async function loadDemo(page: Page) {
  await page.locator("canvas").first().waitFor();
  for (const name of ["More", "Settings", "Load sample books"])
    await page.getByRole("button", { name, exact: true }).first().click();
  await expect(page.locator(".heading small")).toContainText("72 books");
}

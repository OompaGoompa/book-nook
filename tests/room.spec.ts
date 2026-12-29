import { loadDemo } from "./demo";
import { test, expect } from "@playwright/test";
test("tap a jacket, change its cover and drag it to another row", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 920 });
  await page.route("https://openlibrary.org/**", (r) => r.abort());
  await page.goto("/");
  await loadDemo(page);
  await page.locator("canvas").waitFor();
  await page.waitForTimeout(1800);
  await page.mouse.click(720, 377);
  await expect(page.getByLabel("Book details")).toBeVisible();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: "test-results/lift.png" });
  await page.mouse.click(515, 492);
  await expect(
    page.getByRole("dialog", { name: "Change cover" }),
  ).toBeVisible();
  await page.getByLabel("Upload cover").setInputFiles("public/icon192.png");
  await expect(page.getByLabel("Book details")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByLabel("Book details")).toHaveCount(0);
  await page.mouse.move(720, 377);
  await page.mouse.down();
  await page.mouse.move(840, 317, { steps: 8 });
  await expect(page.locator(".drag-label")).toBeVisible();
  await page.mouse.up();
  await page.getByRole("button", { name: "Edit room" }).click();
  await expect(page.getByRole("button", { name: "Undo" })).toBeEnabled();
});

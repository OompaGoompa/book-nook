import { test, expect } from "@playwright/test";
import { loadDemo } from "./demo";
test.use({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
});
test("chair opens on tap, looks around, invites a pet and restores the room", async ({
  page: p,
}) => {
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const tap = (name: string) =>
    p.getByRole("button", { name, exact: true }).first().tap();
  const shot = async (name: string) => {
    await p.waitForTimeout(1150);
    await p.screenshot({ path: "test-results/" + name + ".png" });
  };
  await p.goto("/");
  await loadDemo(p);
  await p.locator("canvas").first().waitFor();
  await p.waitForTimeout(1200);
  await p.touchscreen.tap(299, 456);
  await expect(p.getByLabel("Reading chair", { exact: true })).toBeVisible();
  await shot("chair");
  await tap("Choose companion");
  await tap("Read alone");
  await shot("no-pet");
  await tap("Choose companion");
  await p.getByRole("button", { name: /Maple/ }).tap();
  await p.touchscreen.tap(200, 320);
  await expect(p.locator(".chair-tray")).toBeHidden();
  await p.touchscreen.tap(200, 320);
  await tap("Choose a book");
  await p.getByLabel("Search your books").fill("Secret Garden");
  await p.getByRole("button", { name: /The Secret Garden/ }).tap();
  await expect(p.locator(".chair-book")).toContainText("The Secret Garden");
  await expect(p.getByLabel("Start reading timer")).toHaveCount(0);
  await p.mouse.move(215, 310);
  await p.mouse.down();
  await p.mouse.move(73, 320, { steps: 8 });
  await p.mouse.up();
  await shot("chair-turn");
  await tap("Recenter chair");
  await tap("Leave chair");
  await expect(p.locator("nav")).toBeVisible();
  await shot("chair-exit");
  await tap("More");
  await tap("Reading chair");
  await tap("Edit seat");
  await expect(p.getByRole("heading", { name: "Armchair" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("compact chair keeps the companion accessible after resize", async ({
  page: p,
}) => {
  const tap = (name: string) =>
    p.getByRole("button", { name, exact: true }).first().tap();
  await p.setViewportSize({ width: 320, height: 568 });
  await p.goto("/");
  await tap("More");
  await tap("Reading chair");
  await expect(p.getByLabel("Choose companion")).toBeVisible();
  await p.waitForTimeout(1500);
  await p.screenshot({ path: "test-results/compact-chair.png" });
  await p.touchscreen.tap(160, 343);
  await expect(p.getByRole("status")).toContainText("snuggled closer");
  await expect(p.getByLabel("Start reading timer")).toHaveCount(0);
  await p.setViewportSize({ width: 667, height: 375 });
  await tap("Recenter chair");
  await p.waitForTimeout(1200);
  await p.screenshot({ path: "test-results/wide-chair.png" });
  await expect(p.getByLabel("Choose companion")).toBeVisible();
  await tap("Leave chair");
  await expect(p.locator("nav")).toBeVisible();
});

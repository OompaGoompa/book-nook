import { loadDemo } from "./demo";
import { test, expect } from "@playwright/test";

test.use({
  // Keep the software-only Linux runner responsive while exercising every action.
  reducedMotion: process.env.CI ? "reduce" : "no-preference",
  hasTouch: true,
  isMobile: true,
  viewport: { width: 390, height: 844 },
});
test("phone visits a pet, plays, renames it, catches fireflies and leaves full screen", async ({
  page: p,
}) => {
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const btn = (name: string) =>
    p.getByRole("button", { name, exact: true }).first();
  const tap = (name: string) => btn(name).tap();
  const shot = async (name: string, delay = 1000) => {
    await p.waitForTimeout(delay);
    await p.screenshot({ path: "test-results/" + name + ".png" });
  };
  await p.goto("/");
  await loadDemo(p);
  await p.locator("canvas").waitFor();
  await shot("home");
  await p.touchscreen.tap(183, 500);
  await shot("kitty");
  await expect(btn("Rename pet")).toBeVisible();
  await tap("Play");
  await shot("toy", 540);
  await tap("Nap");
  await expect(btn("Wake")).toBeVisible();
  await tap("Wake");
  await tap("Treat");
  await tap("Rename pet");
  await p.getByLabel("Pet name").fill("Marigold");
  await tap("Save name");
  await expect(btn("Rename pet")).toContainText("Marigold");
  await tap("Close pet");
  await p.reload();
  await tap("Full screen");
  await shot("full");
  await expect(p.locator("nav")).toBeHidden();
  await tap("Nook time");
  await shot("menu", 250);
  await tap("Visit Marigold");
  await tap("Style");
  await tap("Dog");
  await tap("Done");
  await tap("Nook time");
  await tap("Visit Marigold");
  await shot("pup");
  await tap("Style");
  await tap("Rabbit");
  await tap("Done");
  await tap("Nook time");
  await tap("Visit Marigold");
  await shot("rabbit");
  await tap("Close pet");
  await tap("Full screen");
  await tap("Nook time");
  await p.getByRole("button", { name: /Catch fireflies/ }).tap();
  await shot("hunt");
  for (let k = 0; k < 5; k++) await tap("Catch firefly");
  await expect(p.getByText("All five found!")).toBeVisible();
  await tap("Again");
  await expect(p.getByRole("button", { name: "Catch firefly" })).toHaveCount(5);
  await tap("Done");
  await expect(p.locator(".stage.morning")).toBeVisible();
  await tap("Nook time");
  await p.getByRole("button", { name: /Surprise me/ }).tap();
  await expect(p.getByLabel("Book details")).toBeVisible();
  await tap("Close");
  await tap("Exit full screen");
  await expect(p.locator("nav")).toBeVisible();
  expect(errors).toEqual([]);
});

test("phone full screen works without a browser fullscreen API", async ({
  page: p,
}) => {
  await p.addInitScript(() =>
    Object.defineProperty(document, "fullscreenEnabled", { value: false }),
  );
  await p.setViewportSize({ width: 375, height: 667 });
  await p.goto("/");
  await loadDemo(p);
  await p.getByRole("button", { name: "Full screen", exact: true }).tap();
  await expect(p.locator(".immersive .exit-screen")).toBeVisible();
  await p.keyboard.press("Escape");
  await expect(p.locator("nav")).toBeVisible();
  await p.keyboard.press("f");
  await p.getByRole("button", { name: "Exit full screen" }).tap();
  await expect(p.locator("nav")).toBeVisible();
});

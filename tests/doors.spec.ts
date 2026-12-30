import { test, expect } from "@playwright/test";
import { loadDemo } from "./demo";
test.use({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
});
test("connect, walk through and disconnect two rooms without touching books", async ({
  page: p,
}) => {
  const tap = (name: string) =>
    p.getByRole("button", { name, exact: true }).first().tap();
  const shot = async (n: string) => {
    await p.waitForTimeout(1500);
    await p.screenshot({ path: "test-results/" + n + ".png" });
  };
  const heading = p.locator(".heading .title");
  await p.goto("/");
  await loadDemo(p);
  await heading.tap();
  await tap("Create Man Cave");
  await heading.tap();
  await shot("connect");
  await tap("Connect to Reading Room");
  await shot("portal-cave");
  await p.touchscreen.tap(273, 478);
  await expect(heading).toHaveText("Reading Room");
  await shot("portal");
  await p.reload();
  await expect(heading).toHaveText("Reading Room");
  await p.waitForTimeout(1800);
  await p.touchscreen.tap(273, 478);
  await expect(heading).toHaveText("Man Cave");
  await heading.tap();
  p.once("dialog", (d) => d.accept());
  await tap("Disconnect from Reading Room");
  await expect(
    p.getByRole("button", { name: "Connect to Reading Room", exact: true }),
  ).toBeVisible();
  await tap("Reading Room");
  await expect(p.locator(".heading small")).toContainText("72 books");
  await heading.tap();
  await expect(
    p.getByRole("button", { name: "Connect to Man Cave", exact: true }),
  ).toBeVisible();
});

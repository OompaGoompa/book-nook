import { test, expect } from "@playwright/test";
import { loadDemo } from "./demo";
test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});
test("Pet visits, table covers, storms and earned rewards on a phone", async ({
  page: p,
}) => {
  test.setTimeout(process.env.CI ? 240000 : 130000);
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const btn = (name: string) =>
    p.getByRole("button", { name, exact: true }).first();
  const tap = (name: string) => btn(name).tap();
  const shot = async (name: string) => {
    await p.waitForTimeout(950);
    await p.screenshot({ path: "test-results/" + name + ".png" });
  };
  await p.goto("/");
  await loadDemo(p);
  await tap("Pets");
  await tap("Cozy time");
  await p.waitForTimeout(1700);
  await shot("cozy");
  await expect(p.getByText("Leave a clear path", { exact: false })).toHaveCount(
    0,
  );
  await tap("Books");
  await p.locator(".library .book").first().tap();
  await tap("Display on table");
  await expect(p.locator("dialog[open]")).toHaveCount(0);
  await tap("More");
  await tap("Atmosphere");
  await p.getByLabel("Outside the window").selectOption("Storm");
  await tap("Close");
  await shot("storm");
  await tap("More");
  await tap("Games & collections");
  await p.locator(".game-list button").first().tap();
  await tap("Paint studio");
  await tap("Rose");
  await tap("Honey");
  await expect(btn("Next level")).toBeVisible();
  await tap("Close");
  await tap("More");
  await tap("Room rewards");
  await tap("Collect 5 coins");
  await tap("Unlock Mariner scarf for 5 coins");
  await expect(p.locator(".vault strong")).toHaveText("3");
  await p.reload();
  await tap("More");
  await tap("Room rewards");
  await expect(btn("Collected today")).toBeDisabled();
  await expect(p.locator(".gift").first()).toContainText("Owned");
  await shot("rewards");
  await tap("Close");
  await tap("More");
  await tap("Atmosphere");
  await expect(p.getByLabel("Outside the window")).toHaveValue("Storm");
  await tap("Close");
  await shot("living");
  expect(errors).toEqual([]);
});

import { test, expect } from "@playwright/test";
test.use({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
});
test("two pets meet, learn a friendship and keep their clothes", async ({
  page: p,
}) => {
  const tap = (name: string) =>
    p.getByRole("button", { name, exact: true }).first().tap();
  const shot = async (n: string) => {
    await p.waitForTimeout(750);
    await p.screenshot({ path: "test-results/" + n + ".png" });
  };
  await p.goto("/");
  await tap("Pets");
  await tap("Find a playmate");
  await tap("Husky");
  await tap("Done");
  await tap("Pets");
  await tap("Visit Koda");
  await p.getByLabel("Accessory").selectOption("Sailor");
  await shot("koda");
  await tap("Close pet");
  await tap("Pets");
  await shot("friends");
  await tap("Start playdate");
  await expect(p.getByText(/New friends · 1 playdate/)).toBeVisible();
  await shot("pair");
  await p.reload();
  await tap("Pets");
  await expect(p.locator(".playdate")).toContainText("1 visit");
  await shot("friends-saved");
  await tap("Visit Koda");
  await expect(p.getByLabel("Accessory")).toHaveValue("Sailor");
});

import { test, expect } from "@playwright/test";
test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});
test("Puzzle table saves a board and four games are playable", async ({
  page: p,
}) => {
  test.setTimeout(process.env.CI ? 300000 : 130000);
  const btn = (name: string) =>
    p.getByRole("button", { name, exact: true }).first();
  const tap = (name: string) => btn(name).tap();
  const shot = async (name: string) => {
    await p.waitForTimeout(600);
    await p.screenshot({ path: "test-results/" + name + ".png" });
  };
  const launch = async () => {
    await tap("More");
    await tap("Games & collections");
    await p.locator(".game-list button").first().tap();
  };
  await p.goto("/");
  await btn("More").waitFor();
  await p.waitForTimeout(2500);
  await shot("table");
  await p.touchscreen.tap(222, 462);
  await expect(p.locator("dialog .sheet-head")).toContainText("Puzzle box");
  for (const i of [0, 1, 2, 7, 12])
    await p.locator('[data-cell="' + i + '"]').tap();
  await expect(p.getByText("1 / 4 pairs")).toBeVisible();
  await shot("puzzle");
  await p.reload();
  await launch();
  await expect(p.getByText("1 / 4 pairs")).toBeVisible();
  for (const i of [
    5, 6, 11, 16, 17, 18, 3, 4, 9, 8, 13, 14, 19, 24, 10, 15, 20, 21, 22, 23,
  ])
    await p.locator('[data-cell="' + i + '"]').tap();
  await tap("Next level");
  await tap("Paint studio");
  await tap("Rose");
  await shot("paint");
  await tap("Honey");
  await tap("Next level");
  await tap("Postcards");
  await tap("Picture piece 1");
  await tap("Picture piece 5");
  await shot("tiles");
  await tap("Gem sort");
  await p.locator(".gem-jars button").first().tap();
  await p.locator(".gem-jars button").last().tap();
  await tap("Undo");
  await shot("gems");
});

test("Weapons wall swaps displays and remembers a finish", async ({
  page: p,
}) => {
  const btn = (name: string) =>
    p.getByRole("button", { name, exact: true }).first();
  const tap = (name: string) => btn(name).tap();
  const shot = async (name: string) => {
    await p.waitForTimeout(700);
    await p.screenshot({ path: "test-results/" + name + ".png" });
  };
  const launch = async () => {
    await tap("More");
    await tap("Games & collections");
    await p
      .locator(".game-list button")
      .filter({ hasText: "Weapons wall" })
      .tap();
  };
  await p.goto("/");
  await p.locator(".heading .title").tap();
  await tap("Create Man Cave");
  await p.waitForTimeout(2100);
  await shot("case-room");
  await p.touchscreen.tap(307, 342);
  await shot("rifle");
  await tap("Tidebreaker");
  await tap("Jade");
  await expect(btn("Turn right")).toHaveCount(0);
  await p.locator(".display-case canvas").press("ArrowRight");
  await shot("case");
  await tap("↓ Move");
  await tap("Close");
  await p.reload();
  await launch();
  await p.locator(".rack-slots button").nth(1).tap();
  await expect(btn("Jade")).toHaveAttribute("aria-pressed", "true");
  await expect(btn("Tidebreaker")).toHaveAttribute("aria-pressed", "true");
  await tap("Store");
  await tap("Iron crescent");
  await shot("axe");
  await tap("Dusk revolver");
  await shot("revolvers");
  await tap("Star blaster");
  await shot("blaster");
  await tap("Brass coach");
  await shot("coach");
  await tap("Close");
});

test("Arcade controls, best, favorite game and quick placement", async ({
  page: p,
}) => {
  const btn = (name: string) =>
    p.getByRole("button", { name, exact: true }).first();
  const tap = (name: string) => btn(name).tap();
  const shot = async (name: string) => {
    await p.waitForTimeout(400);
    await p.screenshot({ path: "test-results/" + name + ".png" });
  };
  const menu = async () => {
    await tap("More");
    await tap("Games & collections");
  };
  await p.goto("/");
  await p.locator(".heading .title").tap();
  await tap("Create Man Cave");
  await menu();
  await tap("Place puzzle box");
  await expect(p.locator(".trails")).toBeVisible();
  await tap("Close");
  await menu();
  await p.locator(".game-list button").filter({ hasText: "Nova arcade" }).tap();
  await tap("Star snake");
  await tap("Start");
  await expect(p.getByText("Best · 10")).toBeVisible();
  await tap("Brick burst");
  await tap("Start");
  await tap("Left");
  await tap("Pause");
  await shot("bricks");
  await tap("Moon maze");
  await shot("pad");
  for (const dir of "RRRRDDRRDRRRDDRDDDDD")
    await tap(dir === "R" ? "Right" : "Down");
  await expect(p.getByText("Cleared! · 130")).toBeVisible();
  await shot("maze");
  await tap("Next level");
  await expect(p.getByText("Level 2", { exact: true })).toBeVisible();
  await shot("maze2");
  await tap("☆ Set as favorite");
  await tap("Close");
  await p.reload();
  await menu();
  await p.locator(".game-list button").filter({ hasText: "Nova arcade" }).tap();
  await expect(btn("Moon maze")).toHaveAttribute("aria-pressed", "true");
  await expect(p.getByText("Best · 130")).toBeVisible();
  await expect(p.getByText("Level 2", { exact: true })).toBeVisible();
});

import { test, expect } from "@playwright/test";
import { loadDemo } from "./demo";
test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});
test("Man Cave keeps the original room and supports arcade play and reading", async ({
  page: p,
}) => {
  const btn = (name: string) =>
    p.getByRole("button", { name, exact: true }).first();
  const tap = (name: string) => btn(name).tap();
  const shot = async (name: string) => {
    await p.waitForTimeout(1150);
    await p.screenshot({ path: "test-results/" + name + ".png" });
  };
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("/");
  await loadDemo(p);
  await p.locator(".heading .title").tap();
  await shot("create-cave");
  await tap("Create Man Cave");
  await expect(p.locator(".heading .title")).toHaveText("Man Cave");
  await expect(p.locator(".heading small")).toContainText("72 books");
  await shot("man-cave");
  await p.reload();
  await expect(p.locator(".heading .title")).toHaveText("Man Cave");
  await shot("cave-reloaded");
  await p.touchscreen.tap(75, 444);
  await expect(p.locator("dialog .sheet-head")).toContainText("Nova arcade");
  await expect(p.locator(".rune-board [data-open=true]")).toHaveCount(0);
  await tap("Tile 1");
  await expect(p.locator(".rune-board [data-open=true]")).toHaveCount(1);
  await shot("cave-arcade");
  await tap("Restart");
  // Read the tiles in pairs and then replay the unmatched pairs from memory.
  const memory = new Map<string, number[]>();
  for (let i = 1; i <= 12; i++) {
    const tile = btn("Tile " + i);
    await expect(tile).toBeEnabled();
    await tile.tap();
    const glyph = await p
      .locator(".rune-board button")
      .nth(i - 1)
      .textContent();
    memory.set(glyph!, [...(memory.get(glyph!) ?? []), i]);
  }
  await expect(
    p.locator(".rune-board [data-open=true][data-found=false]"),
  ).toHaveCount(0);
  for (const [a, b] of memory.values()) {
    if (await btn("Tile " + a).count()) {
      await tap("Tile " + a);
      await tap("Tile " + b);
    }
  }
  await expect(p.getByText("Board cleared!")).toBeVisible();
  await tap("Play again");
  await expect(p.locator(".rune-board [data-open=true]")).toHaveCount(0);
  await tap("Close");
  await p.touchscreen.tap(103, 419);
  await expect(p.locator("dialog .sheet-head")).toContainText("Rune arcade");
  await tap("Close");
  await p.touchscreen.tap(300, 455);
  await expect(p.getByLabel("Reading chair", { exact: true })).toBeVisible();
  await shot("cave-chair");
  await tap("Leave chair");
  await tap("Edit room");
  await tap("Games");
  await shot("games");
  await p
    .getByLabel("Select in room")
    .selectOption({ label: "2. Weapons wall" });
  await expect(p.locator(".editor h2")).toHaveText("Weapons wall");
  await tap("Move left");
  await tap("Undo");
  p.once("dialog", (d) => d.accept());
  await tap("Objects");
  await tap("Room");
  await tap("Reset furniture");
  await expect(p.getByLabel("Select in room")).toContainText("Nova arcade");
  await tap("Done");
  await p.locator(".heading .title").tap();
  await tap("Reading Room");
  await expect(p.locator(".heading small")).toContainText("72 books");
  expect(errors).toEqual([]);
});

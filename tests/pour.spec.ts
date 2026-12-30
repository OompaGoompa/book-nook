import { test, expect } from "@playwright/test";
import { liquidLevel } from "../src/levels";
test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
  colorScheme: "dark",
});
test("Pour, undo and finish the first water sort board, then remove and restore the box", async ({
  page: p,
}) => {
  const tap = (name: string) =>
    p.getByRole("button", { name, exact: true }).first().tap();
  const shot = async (name: string) => {
    await p.waitForTimeout(540);
    await p.screenshot({ path: "test-results/" + name + ".png" });
  };
  const open = async () => {
    await tap("More");
    await tap("Games & collections");
    await p.locator(".game-list button").first().tap();
  };
  await p.goto("/");
  await open();
  await tap("Water sort");
  await shot("water");
  const tubes = p.locator(".vial-row button");
  const pour = async (a: number, b: number) => {
    const before = await tubes.nth(a).getAttribute("aria-label");
    await tubes.nth(a).tap();
    await tubes.nth(b).tap();
    await expect(tubes.nth(a)).not.toHaveAttribute("aria-label", before!);
  };
  await pour(1, 4);
  await tap("Undo");
  for (const [from, to] of liquidLevel(0).solution) await pour(from, to);
  await tap("Next level");
  await shot("water2");
  await tap("Close");
  await p.reload();
  await open();
  await expect(p.getByText("Level 2", { exact: true })).toBeVisible();
  await tap("Close");
  await tap("Edit room");
  const picker = p.getByLabel("Select in room");
  await picker.selectOption({ label: "15. Puzzle box" });
  await shot("trash");
  await tap("Delete object");
  await expect(picker).not.toContainText("Puzzle box");
  await tap("Undo");
  await expect(picker).toContainText("Puzzle box");
  await tap("Done");
  await open();
  await expect(p.getByText("Level 2", { exact: true })).toBeVisible();
});

import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

test.use({
  hasTouch: true,
  isMobile: true,
  viewport: { width: 390, height: 844 },
});
test("empty first launch, new pets and precise placement with one undo per turn", async ({
  page: p,
}) => {
  test.setTimeout(150000);
  const errors: string[] = [];
  p.on("pageerror", (err) => errors.push(err.message));
  const btn = (name: string) =>
    p.getByRole("button", { name, exact: true }).first();
  const tap = (name: string) => btn(name).tap({ timeout: 10000 });
  const shot = async (name: string, delay = 850) => {
    await p.waitForTimeout(delay);
    await p.screenshot({ path: "test-results/" + name + ".png" });
  };
  await p.goto("/");
  await p.locator("canvas").waitFor();
  await expect(p.locator(".heading small")).toContainText("0 books");
  await shot("welcome", 1500);
  await tap("Add your first book");
  await expect(p.getByRole("dialog")).toBeVisible();
  await tap("Close");
  await tap("Edit room");
  await tap("Pets");
  await shot("pets");
  await tap("Fox");
  await expect(p.getByRole("checkbox", { name: "Snap" })).not.toBeChecked();
  await expect(p.getByLabel(/^(x|y|z)$/i)).toHaveCount(0);
  await shot("move");
  const slider = p.getByRole("slider", { name: "Rotation" });
  const rect = (await slider.boundingBox())!;
  const cdp = await p.context().newCDPSession(p);
  for (const fraction of [0, 0.15, 0.31, 0.41, 0.52, 0.68, 0.72]) {
    await cdp.send("Input.dispatchTouchEvent", {
      type: fraction ? "touchMove" : "touchStart",
      touchPoints: [
        {
          x: rect.x + 8 + (rect.width - 16) * fraction,
          y: rect.y + rect.height / 2,
        },
      ],
    });
  }
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  const angle = Number(await slider.inputValue());
  expect(angle).toBeGreaterThan(30);
  await tap("Undo");
  await expect(slider).toHaveValue("0");
  await tap("Redo");
  await expect(slider).toHaveValue(String(angle));
  await tap("Turn left");
  await expect(slider).toHaveValue(String(angle + 1));
  await tap("Move right");
  await tap("Done");
  await p.reload();
  await tap("More");
  await tap("Settings");
  const exporting = p.waitForEvent("download");
  await tap("Export library");
  const backup = JSON.parse(
    readFileSync(await (await exporting).path(), "utf8"),
  );
  expect(backup.books).toEqual([]);
  const item = backup.rooms[0].items.at(-1);
  expect(item.kind).toBe("fox");
  expect(item.angle).toBe(angle + 1);
  await tap("Close");
  for (const [species, name] of [
    ["Fox", "Ember"],
    ["Panda", "Mochi"],
    ["Raccoon", "Pip"],
  ]) {
    await tap("Nook time");
    await tap("Visit " + name);
    await shot(species);
    await tap("High five");
    await expect(p.getByText("Paw to palm!")).toBeVisible();
    await shot(species + "-paw", 420);
    await tap("Dance");
    await expect(p.getByText(name + " does a little shimmy")).toBeVisible();
    if (species === "Raccoon") {
      await tap("Close pet");
      break;
    }
    await tap("Style");
    await tap(species === "Fox" ? "Panda" : "Raccoon");
    await tap("Done");
  }
  expect(errors).toEqual([]);
});

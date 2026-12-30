import { loadDemo } from "./demo";
import { test, expect } from "@playwright/test";
test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});
test("phone dock keeps room uncluttered and provides sheets for tools", async ({
  page: p,
}) => {
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const btn = (name: string) =>
    p.getByRole("button", { name, exact: true }).first();
  const tap = (name: string) => btn(name).tap();
  const shot = async (name: string, delay = 650) => {
    await p.waitForTimeout(delay);
    await p.screenshot({ path: "test-results/" + name + ".png" });
  };
  await p.goto("/");
  await loadDemo(p);
  await p.locator("canvas").waitFor();
  await shot("newroom", 1800);
  await expect(p.getByRole("searchbox")).toHaveCount(0);
  await expect(btn("Settings")).toBeHidden();
  await tap("More");
  await shot("options");
  await tap("Night");
  await expect(p.locator(".stage.night")).toBeVisible();
  await shot("darkroom");
  await tap("More");
  await tap("Settings");
  await expect(btn("Export library")).toBeVisible();
  await tap("Close");
  await tap("Books");
  await shot("newbooks");
  const dock = (await p.locator("nav.dock").boundingBox())!,
    library = (await p.locator(".library").boundingBox())!;
  expect(library.y + library.height).toBeLessThan(dock.y);
  await p.getByRole("searchbox").fill("Secret Garden");
  await tap("Room");
  await expect(btn("Clear filters")).toBeVisible();
  await tap("Clear filters");
  await expect(btn("Pets")).toHaveText("Pets");
  await tap("Pets");
  await expect(p.locator("dialog .sheet-head")).toContainText("Pets");
  await shot("playsheet");
  await tap("Close");
  await tap("Add book");
  await shot("entrysheet");
  const head = await p.locator("dialog .sheet-head").boundingBox();
  const cdp = await p.context().newCDPSession(p);
  for (const dy of [0, 24, 72, 94])
    await cdp.send("Input.dispatchTouchEvent", {
      type: dy ? "touchMove" : "touchStart",
      touchPoints: [{ x: head!.x + 100, y: head!.y + 20 + dy }],
    });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await expect(p.getByRole("dialog")).toHaveCount(0);
  await tap("Edit room");
  await expect(btn("Empty bookshelf")).toBeVisible();
  await tap("Done");
  await tap("More");
  await tap("Morning");
  await p.setViewportSize({ width: 375, height: 667 });
  await shot("compactroom", 1350);
  await tap("Browse shelf");
  await shot("smallcase", 1250);
  await tap("Room");
  await p.setViewportSize({ width: 844, height: 390 });
  await shot("horizontal", 1250);
  expect(errors).toEqual([]);
});

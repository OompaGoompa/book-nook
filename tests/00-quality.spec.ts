import { loadDemo } from "./demo";
import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

for (const phone of [true, false]) {
  test.describe(phone ? "phone" : "desktop", () => {
    test.use({
      isMobile: phone,
      hasTouch: phone,
      deviceScaleFactor: phone ? 3 : 1,
      viewport: phone
        ? { width: 390, height: 844 }
        : { width: 1440, height: 900 },
    });
    test("4K photo preserves the room and canvas size", async ({ page: p }) => {
      test.setTimeout(150000);
      const errors: string[] = [];
      p.on("pageerror", (err) => errors.push(err.message));
      const button = (name: string) =>
        p.getByRole("button", { name, exact: true }).first();
      await p.goto("/");
      await loadDemo(p);
      const canvas = p.locator("canvas").first();
      await expect(canvas).toBeVisible();
      await p.waitForTimeout(1700);
      const width = await canvas.evaluate(
        (c) => (c as HTMLCanvasElement).width,
      );
      if (phone) expect(width).toBe(1170);
      const mode = phone ? "portrait" : "wide";
      await p.screenshot({ path: "test-results/" + mode + ".png" });
      await button("More").click();
      const shot = p.waitForEvent("download", { timeout: 60000 });
      await button("Screenshot").click();
      const path = "test-results/" + mode + "4k.png";
      await (await shot).saveAs(path);
      const png = readFileSync(path);
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual(
        phone ? [2160, 3840] : [3840, 2160],
      );
      expect(png.length).toBeGreaterThan(450000);
      expect(await canvas.evaluate((c) => (c as HTMLCanvasElement).width)).toBe(
        width,
      );
      await button("Full screen").click();
      await p.waitForTimeout(1600);
      await p.screenshot({ path: "test-results/" + mode + "full.png" });
      await button("Exit full screen").click();
      expect(errors).toEqual([]);
    });
  });
}
test("phone empties a case, cancels, undoes and restores after reload", async ({
  page: p,
}) => {
  test.setTimeout(150000);
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto("/");
  await loadDemo(p);
  const click = (name: string) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await p.locator("canvas").waitFor();
  await click("Edit room");
  await click("Empty bookshelf");
  await p.screenshot({ path: "test-results/confirm-empty.png" });
  await click("Cancel");
  await expect(p.getByRole("button", { name: "Put books back" })).toHaveCount(
    0,
  );
  await click("Empty bookshelf");
  await p
    .getByRole("dialog")
    .getByRole("button", { name: "Empty bookshelf", exact: true })
    .click();
  await expect(p.getByRole("button", { name: "Put books back" })).toBeVisible();
  await click("Undo");
  await expect(p.getByRole("button", { name: "Put books back" })).toHaveCount(
    0,
  );
  await click("Redo");
  await click("Done");
  await expect(p.getByText(/72 off shelf/)).toBeVisible();
  await p.reload();
  await expect(p.getByText(/72 off shelf/)).toBeVisible();
  await p.waitForTimeout(1300);
  await p.screenshot({ path: "test-results/empty.png" });
  await click("Edit room");
  await click("Put books back");
  await click("Done");
  await expect(p.getByRole("button", { name: "Put books back" })).toHaveCount(
    0,
  );
  await expect(p.getByText(/72 off shelf/)).toHaveCount(0);
  await expect(
    p.getByRole("button", { name: "Open The Secret Garden" }),
  ).toBeVisible();
});

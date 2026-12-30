import { loadDemo } from "./demo";
import { test, expect } from "@playwright/test";

test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});
test("phone pinches on a book, pans and customizes furniture with safe reset", async ({
  page: p,
}) => {
  const errors: string[] = [];
  p.on("pageerror", (err) => errors.push(err.message));
  const tap = (name: string) =>
    p.getByRole("button", { name, exact: true }).first().tap();
  const shot = async (name: string) => {
    await p.waitForTimeout(1550);
    await p.screenshot({ path: "test-results/" + name + ".png" });
  };
  await p.goto("/");
  await loadDemo(p);
  await p.locator("canvas").waitFor();
  const cdp = await p.context().newCDPSession(p);
  const touch = (
    type: "touchStart" | "touchMove" | "touchEnd",
    pairs: number[][],
  ) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: pairs.map(([x, y], id) => ({ x, y, id })),
    });
  const swipe = async (x: number, y: number, endX: number, endY: number) => {
    await touch("touchStart", [[x, y]]);
    for (let i = 1; i <= 4; i++)
      await touch("touchMove", [
        [x + ((endX - x) * i) / 4, y + ((endY - y) * i) / 4],
      ]);
    await touch("touchEnd", []);
    await p.waitForTimeout(420);
  };

  await shot("welcome");
  await touch("touchStart", [
    [165, 390],
    [215, 390],
  ]);
  await touch("touchMove", [
    [122, 390],
    [258, 390],
  ]);
  await touch("touchMove", [
    [45, 390],
    [335, 390],
  ]);
  await touch("touchEnd", []);
  await shot("immersive");
  await expect(p.locator("nav")).toBeHidden();
  await expect(p.locator(".now-looking")).toBeVisible();
  const before = await p.locator(".now-looking strong").textContent();
  // Begin on the wooden lip under the row. A slow software renderer can
  // otherwise hold a book for 380ms before CDP delivers its first move,
  // which intentionally starts a reorder instead of a camera pan.
  await swipe(75, 410, 250, 410);
  await shot("slide");
  await expect(p.locator(".now-looking strong")).not.toHaveText(before!);
  await tap("Reset camera");
  await p.waitForTimeout(1100);
  await p.touchscreen.tap(299, 456);
  await tap("Edit seat");
  await shot("seat");
  await expect(p.getByRole("heading", { name: "Armchair" })).toBeVisible();
  await tap("Sofa");
  await expect(p.getByRole("heading", { name: "Sofa" })).toBeVisible();
  await tap("Pine");
  await shot("sofa");
  // The editor uses the whole screen. Start the drag on the ceramic pot.
  await swipe(64, 295, 118, 273);
  await shot("plant-drag");
  await expect(p.getByRole("heading", { name: "Houseplant" })).toBeVisible();
  await tap("Daisies");
  await expect(p.getByRole("heading", { name: "Daisies" })).toBeVisible();
  await tap("Lavender");
  await shot("flowers");
  await tap("Objects");
  await p.locator(".edit-tabs").getByRole("button", { name: "Room" }).tap();
  await tap("Moonlight");
  await shot("decor");
  await tap("Done");
  await shot("midnight");
  await p.reload();
  await expect(p.locator(".stage.night")).toBeVisible();
  await tap("Edit room");
  const objects = p.getByLabel("Select in room");
  await expect(objects).toContainText("Sofa");
  await expect(objects).toContainText("Daisies");
  await shot("catalog");
  p.once("dialog", async (d) => {
    expect(d.message()).toContain("books");
    await d.dismiss();
  });
  await tap("Reset furniture");
  await expect(objects).toContainText("Sofa");
  p.once("dialog", (d) => d.accept());
  await tap("Reset furniture");
  await expect(objects).toContainText("Armchair");
  await expect(objects).not.toContainText("Daisies");
  await tap("Undo");
  await expect(objects).toContainText("Sofa");
  await tap("Done");
  await expect(p.locator(".heading small")).toContainText("72 books");
  expect(errors).toEqual([]);
});
test("phone renders a downloaded jacket upright in the WebGL room and on the shelf", async ({
  page: p,
}) => {
  const tap = (name: string) =>
    p.getByRole("button", { name, exact: true }).first().tap();
  const png = await p.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 200;
    c.height = 300;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#ff00f8";
    ctx.fillRect(0, 0, 200, 150);
    ctx.fillStyle = "#00ffff";
    ctx.fillRect(0, 150, 200, 150);
    return c.toDataURL().split(",")[1];
  });
  await p.route("https://openlibrary.org/**", (r) =>
    r.fulfill({
      json: {
        docs: [
          { title: "Color Study", author_name: ["Faye Moon"], cover_i: 99 },
        ],
      },
    }),
  );
  await p.route("https://covers.openlibrary.org/**", (r) =>
    r.fulfill({
      body: Buffer.from(png, "base64"),
      contentType: "image/png",
      headers: { "Access-Control-Allow-Origin": "*" },
    }),
  );
  await p.goto("/");
  await loadDemo(p);
  await tap("Add book");
  await p.getByLabel("Search Open Library").fill("Color Study");
  await tap("Search");
  await tap("Add Color Study now");
  await expect(
    p.getByRole("button", { name: "Open Color Study" }),
  ).toBeVisible();
  await expect(
    p.getByRole("button", { name: "Open Color Study" }),
  ).toBeInViewport({ ratio: 0.95 });
  // Ignore the HTML thumbnails. Count only the two bands on the rendered book.
  const pixels = () =>
    p.locator(".canvas canvas").evaluate((c: HTMLCanvasElement) => {
      const d = document.createElement("canvas");
      d.width = c.width;
      d.height = c.height;
      const ctx = d.getContext("2d")!;
      ctx.drawImage(c, 0, 0);
      const a = ctx.getImageData(0, 0, c.width, c.height).data;
      // Warm lighting shifts the swatches. Count vertical pairs on the same
      // x-coordinate so unrelated teal bindings cannot affect the result.
      let pairs = 0;
      const gap =
        Math.round(
          c.width * (document.querySelector(".focused") ? 0.1 : 0.016),
        ) *
        c.width *
        4;
      for (let i = 0; i < a.length - gap; i += 4) {
        const j = i + gap;
        const magenta = Math.min(a[i], a[i + 2]) - a[i + 1] > 95;
        const cyan = Math.min(a[j + 1], a[j + 2]) - a[j] > 35 && a[j + 2] > 150;
        if (magenta && cyan) pairs++;
      }
      return pairs;
    });
  await p.waitForTimeout(1300);
  await p.screenshot({ path: "test-results/color-room.png" });
  await expect.poll(pixels, { timeout: 10000 }).toBeGreaterThan(15);
  await p.reload();
  await expect.poll(pixels, { timeout: 12000 }).toBeGreaterThan(15);
  await tap("Browse shelf");
  await p.waitForTimeout(1300);
  await p.screenshot({ path: "test-results/color-shelf.png" });
  await expect.poll(pixels, { timeout: 10000 }).toBeGreaterThan(1200);
});
test("phone shelf locks, pages by swipe, lifts a jacket and returns to the room", async ({
  page: p,
}) => {
  const errors: string[] = [];
  p.on("pageerror", (err) => errors.push(err.message));
  const tap = (name: string) =>
    p.getByRole("button", { name, exact: true }).first().tap();
  const shot = async (name: string) => {
    await p.waitForTimeout(1550);
    await p.screenshot({ path: "test-results/" + name + ".png" });
  };
  await p.goto("/");
  await loadDemo(p);
  await p.locator("canvas").waitFor();
  const cdp = await p.context().newCDPSession(p);
  const touch = (
    type: "touchStart" | "touchMove" | "touchEnd",
    pairs: number[][],
  ) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: pairs.map(([x, y], id) => ({ x, y, id })),
    });
  const swipe = async (x: number, y: number, endX: number, endY: number) => {
    await touch("touchStart", [[x, y]]);
    for (let i = 1; i <= 4; i++)
      await touch("touchMove", [
        [x + ((endX - x) * i) / 4, y + ((endY - y) * i) / 4],
      ]);
    await touch("touchEnd", []);
    await p.waitForTimeout(420);
  };
  await shot("phone-room");
  await tap("Browse shelf");
  await shot("shelf");
  await swipe(307, 383, 78, 380);
  await expect(p.getByText("Page 2 of 8")).toBeVisible();
  await tap("Previous covers");
  await expect(p.getByText("Page 1 of 8")).toBeVisible();
  await p.waitForTimeout(450);
  await p.touchscreen.tap(195, 420);
  await expect(p.getByLabel("Book details")).toBeVisible();
  await shot("book");
  const title = await p.locator(".detail h2").textContent();
  await swipe(245, 267, 88, 265);
  await expect(p.locator(".detail h2")).not.toHaveText(title!);
  await tap("Close");
  await expect(p.getByLabel("Book details")).toHaveCount(0);
  await tap("As arranged");
  await shot("as-arranged");
  await touch("touchStart", [
    [158, 396],
    [235, 396],
  ]);
  await touch("touchMove", [
    [90, 396],
    [305, 396],
  ]);
  await touch("touchEnd", []);
  await shot("pinch");
  await touch("touchStart", [
    [160, 395],
    [230, 395],
  ]);
  await touch("touchMove", [
    [60, 395],
    [330, 395],
  ]);
  await touch("touchEnd", []);
  await shot("bindings");
  await expect(p.getByLabel("Book details")).toHaveCount(0);
  await tap("Fit shelf");
  await p.locator(".shelf-header .back").tap();
  await expect(p.getByRole("button", { name: "Browse shelf" })).toBeVisible();
  await p.setViewportSize({ width: 375, height: 667 });
  await shot("small");
  await expect(p.locator("body")).toHaveJSProperty("scrollWidth", 375);
  expect(errors).toEqual([]);
});

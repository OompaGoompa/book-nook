import { loadDemo } from "./demo";
import { test, expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
function actions(p: Page) {
  const click = (name: string) =>
    p.getByRole("button", { name, exact: true }).first().click();
  async function exportFile() {
    await click("More");
    await click("Settings");
    const file = p.waitForEvent("download");
    await click("Export library");
    const path = await (await file).path();
    await click("Close");
    return { path, data: JSON.parse(readFileSync(path, "utf8")) };
  }
  return { click, exportFile };
}
test("cover lookup, book and placed object survive restore", async ({
  page: p,
}) => {
  const { click, exportFile } = actions(p);
  p.on("dialog", (d) => d.accept());
  await p.route("https://openlibrary.org/**", (route) =>
    route.fulfill({
      json: {
        docs: [
          {
            title: "An Atlas of Trees",
            author_name: ["Sam Hill"],
            number_of_pages_median: 360,
            first_publish_year: 2024,
            cover_i: 22,
            subject: ["Nature"],
          },
        ],
      },
    }),
  );
  await p.route("https://covers.openlibrary.org/**", (route) =>
    route.fulfill({
      path: "public/icon192.png",
      contentType: "image/png",
      headers: { "Access-Control-Allow-Origin": "*" },
    }),
  );
  await p.goto("/");
  await loadDemo(p);
  await click("Add book");
  await p.getByLabel("Search Open Library").fill("Atlas");
  await click("Search");
  await p.locator("button.hit").first().click();
  await expect(p.getByText("Saving cover…")).toHaveCount(0);
  await p.locator("input[name=Tags]").fill("garden, family");
  await click("Save book");
  await click("Edit room");
  await click("Clock");
  await click("Done");
  await p.reload();
  const a = await exportFile();
  expect(a.data.books.at(-1).cover).toMatch(/^data:image/);
  expect(a.data.rooms[0].items.at(-1).kind).toBe("clock");
  expect(a.data.rooms[0].order[0].pose).toBe("Facing out");
  await click("More");
  await click("Settings");
  await click("Remove sample books");
  await click("More");
  await click("Settings");
  await p.locator("input[type=file]").setInputFiles({
    name: "backup.json",
    mimeType: "application/json",
    buffer: readFileSync(a.path),
  });
  await expect(p.getByText("Library restored")).toBeVisible();
  const b = await exportFile();
  expect(b.data).toEqual(a.data);
  await click("Books");
  await p.getByLabel("Search books", { exact: true }).fill("garden");
  await expect(
    p.getByRole("button", { name: "Find An Atlas of Trees in room" }),
  ).toBeVisible();
  await click("Room");
  await expect(p.getByRole("button", { name: "Clear filters" })).toBeVisible();
  await click("Books");
  await expect(p.locator(".library .book")).toHaveCount(2);
  await click("List");
  await click("Find An Atlas of Trees in room");
  await expect(p.locator("canvas")).toBeVisible();
});
test("uploaded jackets wrap upright and stacked spines on the phone shelf", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 390, height: 844 });
  const { click, exportFile } = actions(p);
  await p.goto("/");
  await loadDemo(p);
  const { data } = await exportFile();
  const jackets = await p.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 350;
    c.height = 530;
    const g = c.getContext("2d")!;
    return [
      ["#14142d", "#cca378", "The Moon Atlas"],
      ["#058f94", "#faf091", "Tidal Gardens"],
      ["#983552", "#ffce9c", "A Quiet Sun"],
      ["#2a3924", "#d3edb0", "In The Pines"],
      ["#edd098", "#70222b", "Amber Fields"],
    ].map(([bg, fg, title]) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, 350, 530);
      g.fillStyle = g.strokeStyle = fg;
      g.lineWidth = 3;
      g.strokeRect(12, 12, 326, 506);
      g.font = "bold 36px Georgia";
      g.textAlign = "center";
      g.fillText(title, 175, 99, 292);
      g.beginPath();
      g.arc(175, 266, 91, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = bg;
      g.beginPath();
      g.arc(203, 243, 79, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = fg;
      for (let k = 1; k < 35; k++)
        g.fillRect(28 + ((k * 137) % 287), 120 + ((k * 91) % 267), 4, 4);
      g.font = "24px Georgia";
      g.fillText("Willow Vale", 175, 455);
      return { title, cover: c.toDataURL() };
    });
  });
  data.books = data.books.slice(0, 8).map((b: object, i: number) => ({
    ...b,
    ...jackets[i % 5],
    color: "#ff0000",
    pages: 480,
    author: "Willow Vale",
  }));
  const room = data.rooms[0];
  room.order = data.books.map((b: { id: string }, i: number) => ({
    id: b.id,
    shelf: "",
    row: -1,
    pose: i === 0 ? "Facing out" : i === 6 || i === 7 ? "Flat" : "Upright",
  }));
  p.on("dialog", (d) => d.accept());
  await click("More");
  await click("Settings");
  await p.locator("input[type=file]").setInputFiles({
    name: "wrap.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(data)),
  });
  await expect(p.getByText("Library restored")).toBeVisible();
  await p.reload();
  await click("Browse shelf");
  await click("As arranged");
  await p.waitForTimeout(1700);
  await p.screenshot({ path: "test-results/jackets.png" });
  // A teal jacket and a red manual fallback. Only the uploaded cover can
  // provide the large teal region on this spine.
  const teal = () =>
    p.locator(".canvas canvas").evaluate((canvas: HTMLCanvasElement) => {
      const copy = document.createElement("canvas");
      copy.width = canvas.width;
      copy.height = canvas.height;
      const g = copy.getContext("2d")!;
      g.drawImage(canvas, 0, 0);
      const data = g.getImageData(0, 0, copy.width, copy.height).data;
      let count = 0;
      for (let k = 0; k < data.length; k += 4)
        if (Math.min(data[k + 1], data[k + 2]) - data[k] > 42) count++;
      return count;
    });
  await expect.poll(teal).toBeGreaterThan(900);
});
test("phone manual entry, upload, filters, edit and undo", async ({
  browser,
}) => {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const { click, exportFile } = actions(p);
  await p.route("https://openlibrary.org/**", (r) => r.abort());
  await p.goto("/");
  await loadDemo(p);
  await click("Add book");
  await click("Enter manually");
  await p.getByLabel("title", { exact: true }).fill("Personal Notes");
  await p.getByLabel("Notes", { exact: true }).fill("keepsake");
  await click("Change cover");
  await p.getByLabel("Upload cover").setInputFiles("public/icon192.png");
  await click("Save book");
  await click("Books");
  await p.getByLabel("Search books", { exact: true }).fill("keepsake");
  await expect(p.locator(".library .book")).toHaveCount(1);
  await p.locator(".library .book button").first().tap();
  await click("Toggle favorite");
  await click("Close");
  await click("Clear");
  await click("Filters");
  await p.getByLabel("Favorites only").check();
  await p.getByLabel("Preset name").fill("Stars");
  await click("Save");
  await p.getByRole("button", { name: /Show .* books/ }).click();
  await expect(p.locator(".library .book")).toHaveCount(12);
  await click("Room");
  await click("Edit room");
  await click("Tea table");
  await click("Undo");
  await click("Redo");
  await click("Done");
  await p.reload();
  const a = await exportFile();
  expect(a.data.presets[0].name).toBe("Stars");
  expect(a.data.books.at(-1).cover.length).toBeGreaterThan(100);
  expect(a.data.rooms[0].items.at(-1).kind).toBe("table");
  await p.close();
});

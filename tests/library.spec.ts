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

import { test, expect } from "@playwright/test";
test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});
test("collections share books, follow the series order, and filter the room", async ({
  page: p,
}) => {
  const tap = (name: string) =>
    p.getByRole("button", { name, exact: true }).first().tap();
  const choose = async (title: string) => {
    await p.getByLabel("Find books to add").fill(title);
    await tap("Include " + title);
  };
  await p.goto("/");
  for (const name of [
    "More",
    "Settings",
    "Load sample books",
    "Books",
    "Collections",
    "Series",
  ])
    await tap(name);
  await p.getByLabel("Collection name").fill("My reading order");
  await choose("Exhalation");
  await choose("Dune");
  await tap("Move volume 2 up");
  await tap("Save collection");
  await expect(p.getByText("1 of 2 read")).toBeVisible();
  await tap("Collector set");
  await p.getByLabel("Collection name").fill("Golden Editions");
  await p.getByLabel("Total volumes").fill("5");
  for (const title of ["Dune", "The Hobbit", "Piranesi"]) await choose(title);
  await tap("Save collection");
  await expect(p.getByText("3 of 5 collected")).toBeVisible();
  await p.waitForTimeout(400);
  await p.screenshot({ path: "test-results/collections.png" });
  await tap("Next up · Exhalation");
  await expect(
    p.getByRole("region", { name: "Book details" }).locator("h2"),
  ).toHaveText("Exhalation");
  await p.reload();
  await tap("Books");
  await p.getByLabel("Search books").fill("Golden Editions");
  await expect(p.locator(".library .book")).toHaveCount(3);
  await tap("Collections");
  await p.getByText("My reading order", { exact: true }).tap();
  await expect(p.locator(".library .book")).toHaveCount(2);
  await expect(p.locator(".library .book").first()).toContainText("1. Dune");
  await tap("Room");
  await expect(p.locator(".filter-chip")).toContainText("2 matches");
  await tap("Books");
  await tap("Collections");
  await tap("Edit My reading order");
  p.once("dialog", (d) => d.accept());
  await tap("Delete collection");
  await expect(p.locator(".set-card")).toHaveCount(1);
  await tap("Close");
  await expect(p.locator(".library .book")).toHaveCount(72);
});

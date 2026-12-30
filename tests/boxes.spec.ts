import { test, expect } from "@playwright/test";
test.use({
  viewport: { width: 375, height: 812 },
  hasTouch: true,
  isMobile: true,
  colorScheme: "dark",
});
test("place a box, find it and move all volumes without horizontal sheet scroll", async ({
  page: p,
}) => {
  const tap = (name: string) =>
    p.getByRole("button", { name, exact: true }).first().tap();
  const shot = async (name: string) => {
    await p.waitForTimeout(1250);
    await p.screenshot({ path: "test-results/" + name + ".png" });
  };
  const check = async (selector: string) => {
    const state = await p
      .locator(selector)
      .first()
      .evaluate((el) => {
        el.scrollLeft = 300;
        return [
          el.scrollLeft,
          el.scrollWidth - el.clientWidth,
          getComputedStyle(el).scrollbarWidth,
        ];
      });
    expect(state).toEqual([0, 0, "none"]);
  };
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("/");
  for (const name of [
    "More",
    "Settings",
    "Load sample books",
    "Books",
    "Collections",
    "Collector set",
  ])
    await tap(name);
  await p.getByLabel("Collection name").fill("After Dark");
  await tap("Midnight finish");
  for (const title of ["Dune", "Wildwood", "The Night Circus", "The Odyssey"])
    await tap("Include " + title);
  await p.locator("dialog").evaluate((el) => (el.scrollTop = 0));
  await check("dialog");
  await shot("new-box");
  await tap("Save collection");
  await tap("Find box");
  await expect(p.getByRole("button", { name: "As arranged" })).toBeVisible();
  await shot("box");
  await p.reload();
  await tap("Books");
  await p.getByLabel("Search books").fill("After Dark");
  await expect(p.locator(".library .book")).toHaveCount(4);
  await p.locator(".library .book").filter({ hasText: "Dune" }).first().click();
  await check(".detail");
  await tap("Move box");
  await check("dialog");
  await tap("Row 3");
  await shot("move");
  await tap("Move here");
  await expect(p.getByRole("button", { name: "As arranged" })).toBeVisible();
  await expect(p.locator(".now-looking")).toContainText("Dune");
  await shot("box-moved");
  await p.touchscreen.tap(170, 370);
  await expect(p.locator(".book-turn")).toBeVisible();
  await check(".detail");
  await p.setViewportSize({ width: 320, height: 690 });
  await p
    .locator(".detail h2")
    .evaluate(
      (h) =>
        (h.textContent =
          "A Dance with Dragons: A Song of Ice and Fire, Book Five"),
    );
  await shot("toolbar");
  const close = (await p.locator(".detail [aria-label=Close]").boundingBox())!,
    next = (await p.getByLabel("Next book", { exact: true }).boundingBox())!;
  expect(next.x + next.width + 4).toBeLessThanOrEqual(close.x);
  await check(".detail");
  await p.setViewportSize({ width: 375, height: 812 });
  await p
    .locator(".detail")
    .evaluate((el) => el.scrollTo(200, el.scrollHeight));
  await check(".detail");
  await shot("detail-bottom");
  await p.reload();
  await tap("Books");
  await p
    .locator(".library .book")
    .filter({ hasText: "Wildwood" })
    .first()
    .click();
  await tap("Move box");
  await expect(
    p.getByRole("button", { name: "Row 3", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await tap("Close");
  await tap("Close");
  await p
    .locator(".library .book")
    .filter({ hasText: "The Secret Garden" })
    .first()
    .click();
  await tap("Move book");
  await tap("Row 4");
  await tap("Move here");
  await expect(p.getByRole("button", { name: "As arranged" })).toBeVisible();
  await expect(p.locator(".now-looking")).toContainText("The Secret Garden");
  await shot("loose");
  await p.touchscreen.tap(140, 380);
  await expect(p.locator(".book-turn")).toBeVisible();
  await check(".detail");
  await p
    .locator(".detail")
    .evaluate((el) => el.scrollTo(200, el.scrollHeight));
  await check(".detail");
  await shot("shelf-menu");
  expect(errors).toEqual([]);
});

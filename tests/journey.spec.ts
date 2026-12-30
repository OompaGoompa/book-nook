import { test, expect } from "@playwright/test";
import { loadDemo } from "./demo";

test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});
test("Journey saves automatic reading history and unlocks room rewards", async ({
  page: p,
}) => {
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const tap = (name: string) =>
    p.getByRole("button", { name, exact: true }).first().tap();
  const shot = (n: string) =>
    p.screenshot({ path: "test-results/" + n + ".png" });
  await p.clock.install();
  await p.goto("/");
  await loadDemo(p);
  await tap("Journey");
  await expect(p.getByRole("heading", { name: "My journey" })).toBeVisible();
  const dock = p.getByRole("navigation");
  await expect(dock.getByRole("button")).toHaveCount(6);
  expect(
    await dock.evaluate((el) =>
      [...el.children].every(
        (c) =>
          c.getBoundingClientRect().bottom <=
          el.getBoundingClientRect().bottom + 1,
      ),
    ),
  ).toBe(true);
  await shot("journey");
  const viewport = (await p.locator(".journey").boundingBox())!;
  expect(viewport.y + viewport.height).toBeLessThan(
    (await dock.boundingBox())!.y,
  );
  await tap("Set daily goal");
  await p.getByLabel("Minutes per day").fill("20");
  await tap("Save goal");
  await expect(p.getByText("Manual timer")).toHaveCount(0);
  await p.evaluate(async () => {
    const storage = "/src/storage.ts",
      sessions = "/src/sessions.ts";
    const { current, save } = await import(storage);
    const { addTime } = await import(sessions);
    const data = current();
    const book = data.books.find(
      (b: { title: string }) => b.title === "The Secret Garden",
    );
    save(
      addTime(data, [
        { book: book.id, kind: "read", end: Date.now(), seconds: 960 },
      ]),
    );
  });
  await expect(p.getByLabel("Tracked time")).toContainText("16m");
  await p.waitForTimeout(500);
  await shot("journey-active");
  await p.clock.fastForward(60000);
  await expect(p.getByLabel("Tracked time")).toContainText("16m");
  await p.reload();
  await tap("Journey");
  await expect(p.getByLabel("Tracked time")).toContainText("16m");
  await expect(p.getByText("Unlocked in Edit → Objects")).toBeVisible();
  await p.locator(".j-row").first().tap();
  await shot("journey-book");
  await tap("Close");
  await tap("Year in books");
  await shot("recap");
  await tap("Close");
  await p
    .locator(".j-calendar")
    .evaluate((el) => el.scrollIntoView({ block: "center" }));
  await shot("calendar");
  await p.locator(".j-month button.today").tap();
  await expect(p.locator(".j-row")).toContainText("The Secret Garden");
  await p.emulateMedia({ colorScheme: "dark" });
  await p.setViewportSize({ width: 320, height: 690 });
  await p.locator(".j-header").scrollIntoViewIfNeeded();
  await shot("journey-small");
  expect(
    await p
      .locator(".journey")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).toBe(true);
  await p.setViewportSize({ width: 390, height: 844 });
  await p.locator(".j-rewards").scrollIntoViewIfNeeded();
  await shot("milestones");
  await tap("Edit room");
  await tap("Moon lantern");
  await expect(p.getByRole("heading", { name: "Moon lantern" })).toBeVisible();
  expect(errors).toEqual([]);
});

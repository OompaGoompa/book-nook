import { test, expect } from "@playwright/test";
test.use({
  viewport: { width: 375, height: 812 },
  hasTouch: true,
  isMobile: true,
  colorScheme: "dark",
});
test("reading milestones unlock collectibles and reward themes persist", async ({
  page: p,
}) => {
  const btn = (name: string) =>
    p.getByRole("button", { name, exact: true }).first();
  const tap = async (name: string) => btn(name).tap();
  await p.goto("/");
  await p.locator("nav").waitFor();
  await p.evaluate(async () => {
    const storage = "/src/storage.ts",
      sessions = "/src/sessions.ts";
    const { current, save } = await import(storage);
    const { addTime } = await import(sessions);
    save(
      addTime(current(), [
        { kind: "read", book: "", seconds: 36100, end: Date.now() },
      ]),
    );
  });
  await tap("Journey");
  await expect(p.getByText("Unlocked in Edit → Objects")).toHaveCount(6);
  await p.locator(".j-rewards").scrollIntoViewIfNeeded();
  await p.screenshot({ path: "test-results/trophies.png" });
  await tap("Room");
  await tap("More");
  await tap("Room rewards");
  await p.locator("summary").filter({ hasText: "Achievements" }).click();
  await expect(p.locator(".medals > div")).toHaveCount(12);
  await p.screenshot({ path: "test-results/medals.png" });
  await tap("Unlock Rain garden for 8 coins");
  await tap("Apply Rain garden");
  await p.reload();
  await p.locator("nav").waitFor();
  await tap("More");
  await tap("Room rewards");
  await expect(btn("Apply Rain garden")).toBeVisible();
  await tap("Close");
  await tap("Edit room");
  await tap("Firecap lamp");
  await expect(p.getByRole("heading", { name: "Firecap lamp" })).toBeVisible();
  await tap("Done");
  await p.waitForTimeout(1000);
  await p.screenshot({ path: "test-results/garden.png" });
});

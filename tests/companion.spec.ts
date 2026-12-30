import { test, expect } from "@playwright/test";
test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});
test("pet levels unlock a bow and the room remembers weather", async ({
  page,
}) => {
  const tap = (name: string) =>
    page.getByRole("button", { name, exact: true }).first().tap();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await tap("Pets");
  await tap("Visit Maple");
  const accessory = page.getByLabel("Accessory");
  await expect(
    accessory.getByRole("option", { name: "Bow", exact: true }),
  ).toBeDisabled();
  await tap("Rename pet");
  await page.getByLabel("Personality").selectOption("Playful");
  await tap("Save name");
  await tap("Treat");
  await tap("High five");
  await accessory.selectOption("Bow");
  await expect(page.getByText(/Level 2/)).toBeVisible();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: "test-results/bow.png" });
  await tap("Close pet");
  await tap("More");
  await tap("Atmosphere");
  await page.getByLabel("Scenery").selectOption("Alpine");
  await page.getByLabel("Outside the window").selectOption("Snow");
  await page.getByLabel("Follow local time").check();
  await tap("Rain");
  await expect(
    page.getByRole("button", { name: "Rain", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await tap("Off");
  await page.screenshot({ path: "test-results/ambience.png" });
  await tap("Close");
  await page.reload();
  await page.locator("canvas").first().waitFor();
  await page.waitForTimeout(1600);
  await page.screenshot({ path: "test-results/snow.png" });
  await tap("More");
  await tap("Atmosphere");
  await expect(page.getByLabel("Outside the window")).toHaveValue("Snow");
  await expect(page.getByLabel("Scenery")).toHaveValue("Alpine");
  await expect(page.getByLabel("Follow local time")).toBeChecked();
  await tap("Close");
  await tap("Pets");
  await tap("Visit Maple");
  await expect(accessory).toHaveValue("Bow");
  await tap("Rename pet");
  await expect(page.getByLabel("Personality")).toHaveValue("Playful");
  expect(errors).toEqual([]);
});

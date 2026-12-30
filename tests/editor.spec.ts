import { test, expect } from "@playwright/test";
test.use({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  colorScheme: "dark",
});
test("The dark room inspector separates taps, preserves placement and fits a phone", async ({
  page: p,
}) => {
  const btn = (name: string) =>
    p.getByRole("button", { name, exact: true }).first();
  const tap = (name: string) => btn(name).tap();
  const shot = async (name: string) => {
    await p.waitForTimeout(450);
    await p.screenshot({ path: "test-results/" + name + ".png" });
  };
  await p.goto("/");
  await p.locator(".heading .title").tap();
  await tap("Create Man Cave");
  await tap("Edit room");
  const picker = p.getByLabel("Select in room");
  await picker.selectOption({ label: "2. Weapons wall" });
  await expect(p.locator(".editor h2")).toHaveText("Weapons wall");
  const layout = async () => {
    const faults = await p.locator(".editor").evaluate((el) => {
      const body = el.querySelector(".editor-body")!,
        header = el.querySelector(".edit-head")!;
      const bad: string[] = [];
      if (
        body.scrollWidth > body.clientWidth + 1 ||
        header.scrollWidth > header.clientWidth + 1
      )
        bad.push("horizontal overflow");
      if (
        header.getBoundingClientRect().bottom >
        body.getBoundingClientRect().top + 1
      )
        bad.push("header overlap");
      const room = document.querySelector(".canvas")!.getBoundingClientRect(),
        sheet = el.getBoundingClientRect();
      if (room.bottom > sheet.top + 1 && room.right > sheet.left + 1)
        bad.push("room overlap");
      const controls = [...el.querySelectorAll("button,input,select")].map(
        (c) => c.getBoundingClientRect(),
      );
      for (let a = 0; a < controls.length; a++)
        for (let b = a + 1; b < controls.length; b++) {
          const one = controls[a],
            two = controls[b];
          if (
            Math.min(one.right, two.right) - Math.max(one.left, two.left) > 1 &&
            Math.min(one.bottom, two.bottom) - Math.max(one.top, two.top) > 1
          )
            bad.push("tap targets overlap");
        }
      return bad;
    });
    expect(faults).toEqual([]);
  };
  await shot("editor-wall");
  await layout();
  await tap("Move left");
  await tap("Make smaller");
  await expect(p.locator(".size-step")).toContainText("90%");
  await tap("Undo");
  await expect(p.locator(".size-step")).toContainText("100%");
  await tap("Style");
  await tap("Ocean");
  await expect(btn("Ocean")).toHaveAttribute("aria-pressed", "true");
  await shot("editor-style");
  await layout();
  await tap("Details");
  await p.getByLabel("Size (%)").fill("85");
  await p.getByLabel("Size (%)").press("Enter");
  await expect(p.getByLabel("Size (%)")).toHaveValue("85");
  await shot("editor-details");
  await layout();
  await picker.selectOption({ label: "4. Leather chair" });
  await shot("editor-seat");
  await tap("Floor plan");
  const plan = p.getByLabel("Place selected furniture");
  const rect = (await plan.boundingBox())!;
  await p.touchscreen.tap(
    rect.x + rect.width * 0.5,
    rect.y + rect.height * 0.82,
  );
  await expect(btn("Place here")).toBeDisabled();
  await expect(p.locator(".floor-plan [role=status]")).toContainText(
    "Space occupied",
  );
  await p.touchscreen.tap(
    rect.x + rect.width * 0.38,
    rect.y + rect.height * 0.8,
  );
  await shot("plan-check");
  await expect(btn("Place here")).toBeEnabled();
  await shot("plan");
  await tap("Place here");
  await tap("Undo");

  // Reserve a notched phone's status area and home indicator in the browser fixture.
  const safe = await p.addStyleTag({
    content:
      "main {padding-top:47px} .stage.editing {--sheet:min(62%,clamp(404px,46%,460px))} .stage.editing .editor-body {padding-bottom:34px}",
  });
  await layout();
  await shot("editor-insets");
  const size = p.locator(".size-step");
  expect(
    await size.evaluate((el) => el.getBoundingClientRect().bottom),
  ).toBeLessThanOrEqual(844 - 34);
  await safe.evaluate((el) => el.parentNode?.removeChild(el));
  await layout();
  await p.getByLabel("Snap").check();
  await p.setViewportSize({ width: 320, height: 568 });
  await shot("editor-small");
  expect(
    await size.evaluate((el) => el.getBoundingClientRect().bottom),
  ).toBeLessThanOrEqual(568);
  await layout();
  await tap("Style");
  await layout();
  await shot("editor-style-small");
  await p.emulateMedia({ colorScheme: "light" });
  await p.setViewportSize({ width: 375, height: 667 });
  await shot("editor-light");
  await layout();
  await picker.selectOption({ index: 1 });
  await tap("Details");
  await shot("editor-shelf");
  await layout();
  await expect(p.getByLabel("Auto-arrange")).toBeAttached();
  await p.setViewportSize({ width: 844, height: 390 });
  await shot("editor-landscape");
  await layout();
  await tap("Objects");
  await tap("Room");
  await shot("editor-room");
  await layout();
  await tap("Done");
});

import { test, expect } from "@playwright/test";
import { preview } from "vite";

test("built app reopens offline with a custom image and room", async ({
  page,
  context,
}) => {
  const server = await preview({ preview: { port: 59912, strictPort: true } });
  try {
    await page.goto("http://localhost:59912/");
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.route("https://openlibrary.org/**", (route) =>
      route.fulfill({ json: { docs: [] } }),
    );
    const click = (name: string) =>
      page.getByRole("button", { name, exact: true }).first().click();
    await click("Add book");
    await click("Enter manually");
    await page.getByLabel("title", { exact: true }).fill("Winter Notebook");
    await click("Change cover");
    await page.getByLabel("Upload cover").setInputFiles("public/icon192.png");
    await click("Save book");
    await click("Books");
    const src = await page.locator(".library img").last().getAttribute("src");
    expect(src).toMatch(/^data:image\//);
    await context.setOffline(true);
    await page.reload();
    await expect(page.locator("canvas")).toBeVisible();
    await click("Books");
    await page
      .getByLabel("Search books", { exact: true })
      .fill("Winter Notebook");
    await expect(page.locator(".book img")).toHaveAttribute("src", src!);
  } finally {
    await context.setOffline(false);
    server.httpServer.close();
  }
});

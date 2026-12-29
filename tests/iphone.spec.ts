import { test, expect } from "@playwright/test";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const home = resolve("ios/build/Library/index.html");
test("iPhone bundle boots from disk, saves and exports through the host", async ({
  page,
}) => {
  test.skip(!existsSync(home), "Build the iPhone package first");
  await page.setViewportSize({ width: 390, height: 844 });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const store: Record<string, string> = {};
  await page.exposeFunction(
    "nativeMessage",
    ({ command, value }: { command: string; value: string }) => {
      if (command === "startup") return store.startup ?? "room";
      if (command === "read") return store.write ?? null;
      store[command] = value;
      return null;
    },
  );
  await page.addInitScript(() => {
    Object.defineProperty(window, "webkit", {
      value: {
        messageHandlers: {
          bookNook: { postMessage: Reflect.get(window, "nativeMessage") },
        },
      },
    });
  });
  await page.goto(pathToFileURL(home).href);
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await expect(page.locator("canvas")).toBeVisible();
  await click("Add book");
  await click("Enter manually");
  await page.getByLabel("title", { exact: true }).fill("Evening Notes");
  await click("Save book");
  await expect.poll(() => store.write?.includes("Evening Notes")).toBe(true);
  await page.reload();
  await click("Books");
  await page.getByLabel("Search books", { exact: true }).fill("Evening Notes");
  await expect(
    page.getByRole("button", { name: "Find Evening Notes in room" }),
  ).toBeVisible();
  await click("Clear");
  await click("Room");
  await page.locator("canvas").waitFor();
  await click("More");
  await click("Screenshot");
  await expect
    .poll(() => store.photo?.slice(0, 8), { timeout: 45000 })
    .toBe("iVBORw0K");
  const png = Buffer.from(store.photo, "base64");
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([2160, 3840]);
  await click("More");
  await click("Settings");
  await click("Export library");
  await expect.poll(() => store.export).toBe(store.write);
  store.startup = "books";
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Books", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Evening Notes", exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
test("iPhone web bundle sends track selection and transport commands to the native player", async ({
  page,
}) => {
  test.skip(!existsSync(home), "Build the iPhone package first");
  await page.setViewportSize({ width: 390, height: 844 });
  const calls: string[] = [];
  let library: string | null = null;
  await page.exposeFunction(
    "hostMedia",
    ({ command, value }: { command: string; value: string }) => {
      if (command === "read") return library;
      if (command === "write") library = value;
      if (command !== "media") return null;
      const data = JSON.parse(value);
      calls.push(data.op);
      if (data.op === "pick")
        return JSON.stringify([
          { name: "Night.m4b", key: "a".repeat(32), size: 4300000000 },
        ]);
      return JSON.stringify({
        duration: 72005,
        index: 0,
        time: 3605,
        playing: data.op === "play",
        speed: 1,
        deadline: 0,
        error: "",
      });
    },
  );
  await page.addInitScript(() =>
    Object.defineProperty(window, "webkit", {
      value: {
        messageHandlers: {
          bookNook: { postMessage: Reflect.get(window, "hostMedia") },
        },
      },
    }),
  );
  await page.goto(pathToFileURL(home).href);
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await click("Add book");
  await page.getByRole("button", { name: /^Import from Files/ }).click();
  await click("Listen");
  await expect(page.getByLabel("Audio position")).toHaveAttribute(
    "aria-valuetext",
    "1:00:05",
  );
  await click("Play audio");
  await click("Forward 15 seconds");
  await click("Minimize player");
  await click("Hide audio controls");
  await click("Show audio controls");
  expect(calls).not.toContain("stop");
  await click("Open player");
  await click("Stop listening");
  await expect
    .poll(() => calls)
    .toEqual(expect.arrayContaining(["pick", "load", "play", "seek", "stop"]));
});

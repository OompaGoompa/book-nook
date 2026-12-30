import { test, expect } from "@playwright/test";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

test("a slow iPhone save confirms a reward only after it is durable", async ({
  page,
}) => {
  test.skip(!existsSync(home), "Build the iPhone package first");
  await page.setViewportSize({ width: 390, height: 844 });
  let library: string | null = null;
  let release!: () => void;
  const waiting = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.exposeFunction(
    "rewardHost",
    async ({ command, value }: { command: string; value: string }) => {
      if (command === "read") return library;
      if (command === "write") {
        const data = JSON.parse(value);
        if (data.rewards?.owned.includes("scarf")) await waiting;
        library = JSON.stringify({ ...data, minutes: { "2026-01-01": 10 } });
      }
      return null;
    },
  );
  await page.addInitScript(() =>
    Object.defineProperty(window, "webkit", {
      value: {
        messageHandlers: {
          bookNook: { postMessage: Reflect.get(window, "rewardHost") },
        },
      },
    }),
  );
  await page.goto(pathToFileURL(home).href);
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await page.locator("nav").waitFor();
  await page.reload();
  await click("More");
  await click("Room rewards");
  await click("Unlock Mariner scarf for 5 coins");
  const card = page.locator(".gift").first();
  try {
    await expect(card).toContainText("Saving", { timeout: 4500 });
    await expect(page.locator(".vault strong")).toHaveText("10");
  } finally {
    release();
  }
  await expect(card).toContainText("Owned");
  await page.reload();
  await click("More");
  await click("Room rewards");
  await expect(card).toContainText("Owned");
  await expect(page.locator(".vault strong")).toHaveText("5");
});

test("iPhone bundle streams a ZIP, refuses damaged data and restores under fresh keys", async ({
  page,
}) => {
  test.skip(!existsSync(home), "Build the iPhone package first");
  await page.setViewportSize({ width: 390, height: 844 });
  const original = Buffer.alloc(1200000, 31);
  let library: string | null = null,
    zip: Buffer | undefined,
    copy: Buffer | undefined;
  let parts: Buffer[] = [],
    ext = "";
  const oldKey = "b".repeat(32),
    newKey = "c".repeat(32);
  await page.exposeFunction(
    "fileHost",
    ({ command, value }: { command: string; value: string }) => {
      if (command === "read") return library;
      if (command === "write") library = value;
      if (command !== "media") return null;
      const d = JSON.parse(value);
      switch (d.op) {
        case "pick":
          return JSON.stringify([
            { name: "Quiet.m4b", key: oldKey, size: original.length },
          ]);
        case "begin":
          parts = [];
          ext = d.ext;
          return JSON.stringify({ key: newKey });
        case "bytes":
          return original
            .subarray(d.offset, d.offset + d.length)
            .toString("base64");
        case "position":
          return JSON.stringify({
            time: 80,
            index: 0,
            speed: 1,
            duration: 100,
            stamp: 12,
          });
        case "chunk":
          parts.push(Buffer.from(d.data, "base64"));
          break;
        case "commit":
          if (ext === "zip") zip = Buffer.concat(parts);
          else copy = Buffer.concat(parts);
          break;
        case "abort":
          parts = [];
          break;
      }
      return "{}";
    },
  );
  await page.addInitScript(() =>
    Object.defineProperty(window, "webkit", {
      value: {
        messageHandlers: {
          bookNook: { postMessage: Reflect.get(window, "fileHost") },
        },
      },
    }),
  );
  await page.goto(pathToFileURL(home).href);
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await click("Add book");
  await page.getByRole("button", { name: /^Import from Files/ }).click();
  await click("Close");
  await click("More");
  await click("Settings");
  await click("Back up with media");
  await expect(page.getByText(/Backup ready/)).toBeVisible();
  const input = page.locator('input[accept*=".zip"]');
  const send = (buffer: Buffer) =>
    input.setInputFiles({
      name: "room.zip",
      mimeType: "application/zip",
      buffer,
    });
  page.on("dialog", (d) => d.accept());
  const bad = Buffer.from(zip!);
  bad[100000] ^= 1;
  const before = library;
  await send(bad);
  await expect(page.getByText(/library is unchanged/)).toBeVisible();
  expect(library).toBe(before);
  await send(zip!);
  await expect(page.locator(".bp-continue")).toContainText("01:20");
  expect(copy?.equals(original)).toBe(true);
  expect(library).toContain(newKey);
  expect(library).not.toContain(oldKey);
});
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
  await expect.poll(() => store.export).toBeTruthy();
  // A cold launch validates the record without rewriting it. Object key order is immaterial.
  expect(JSON.parse(store.export)).toStrictEqual(JSON.parse(store.write));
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

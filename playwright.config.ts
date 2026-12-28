import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  workers: 1,
  timeout: 90000,
  expect: { timeout: 20000 },
  use: {
    baseURL: "http://localhost:59911",
    channel: process.env.EDGE ? "msedge" : undefined,
    launchOptions: { args: ["--mute-audio", "--enable-unsafe-swiftshader"] },
  },
  webServer: {
    command: "pnpm dev --port 59911",
    url: "http://localhost:59911",
    reuseExistingServer: !process.env.CI,
  },
});

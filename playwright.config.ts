import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  workers: 1,
  // Hosted Linux runs WebGL in software. Allow time for compositing during a tap.
  timeout: process.env.CI ? 300000 : 150000,
  expect: { timeout: process.env.CI ? 40000 : 20000 },
  use: {
    actionTimeout: process.env.CI ? 40000 : 0,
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

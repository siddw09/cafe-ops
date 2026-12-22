import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  testMatch: /.*\.spec\.ts/,
  workers: 1,
  timeout: 90000,
  expect: { timeout: 14000 },
  use: {
    baseURL: "http://127.0.0.1:3110",
    launchOptions: { executablePath: process.env.CHROME_PATH },
  },
  webServer: {
    command: "npm run dev -- -p 3110",
    url: "http://127.0.0.1:3110",
    timeout: 120000,
    env: { CAFE_TEST: "1" },
  },
});

import { defineConfig, devices } from "@playwright/test";

const APP_PORT = 8090;
const COMPANION_PORT = 4848;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  workers: 1, // the mock companion keeps shared, mutable state
  retries: process.env.CI ? 1 : 0,
  timeout: 45_000,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://localhost:${APP_PORT}/`,
    viewport: { width: 1440, height: 900 },
    trace: "retain-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
  ],
  webServer: [
    {
      command: `BUILD_TARGET=web npx webpack serve --port ${APP_PORT}`,
      url: `http://localhost:${APP_PORT}/`,
      reuseExistingServer: true,
      timeout: 180_000,
    },
    {
      command: `PORT=${COMPANION_PORT} node companion/index.mjs --mock --quiet`,
      url: `http://127.0.0.1:${COMPANION_PORT}/health`,
      reuseExistingServer: true,
    },
  ],
});

import { defineConfig, devices } from "@playwright/test";

const executablePath = process.env.PW_CHROME_PATH || undefined;
const baseURL = process.env.E2E_BASE_URL || "http://localhost:3000";

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1, // los recorridos comparten la carta demo
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL, trace: "retain-on-failure", screenshot: "only-on-failure", launchOptions: { executablePath } },
  projects: [
    { name: "movil", use: { ...devices["Pixel 7"], launchOptions: { executablePath } } },
    { name: "escritorio", use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 860 }, launchOptions: { executablePath } } },
  ],
  webServer: {
    command: "npm run start -- -p 3000",
    url: baseURL,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});

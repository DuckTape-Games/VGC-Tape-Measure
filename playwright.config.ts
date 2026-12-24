/** Shared unit and browser-test configuration with no downloaded-browser requirement in this environment. */
import { existsSync } from "node:fs";
import { defineConfig } from "@playwright/test";

// The environment switch chooses browser flows or pure unit tests, not both.
const runBrowserTests = process.env.PLAYWRIGHT_E2E === "1";
// Reuse a system browser when installed; otherwise let Playwright use its own.
const systemChromium = "/usr/bin/chromium";

export default defineConfig({
  testDir: runBrowserTests ? "./tests/e2e" : "./tests/unit",
  // Single-worker tests avoid competing writes to the local app and browser.
  fullyParallel: false,
  workers: 1,
  reporter: "line",
  use: {
    baseURL: "http://127.0.0.1:4173",
    // A failing browser test leaves a trace for inspecting what was visible.
    trace: "retain-on-failure",
    launchOptions: existsSync(systemChromium) ? { executablePath: systemChromium } : undefined,
  },
  // Browser tests need a real server; unit tests import functions directly.
  webServer: runBrowserTests ? {
    command: "npm run dev -- --host 127.0.0.1 --port 4173",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: false,
    timeout: 120_000,
  } : undefined,
});

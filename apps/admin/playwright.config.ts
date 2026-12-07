import { defineConfig } from "@playwright/test";

/*
 * Screenshot tests for the redesign: each /dc-preview state at its Figma
 * frame's size, light and dark (e2e/frames.ts). The previews render only in
 * development, so this starts `next dev` unless DC_BASE_URL points at one
 * already running.
 *
 *   npm run e2e -w @moa/admin                    # compare with the baselines
 *   npm run e2e -w @moa/admin -- --update-snapshots   # (re)write baselines
 *
 * Baselines are code-vs-code (they catch regressions after a screen is
 * signed off against Figma); the Figma diff itself is the capture script in
 * docs/clubs-redesign/QUALITY_BAR_PIXEL.md §2 (same recipe, admin frames).
 *
 * DC_CHROME: a Chromium/chrome-headless-shell binary to use instead of
 * Playwright's download (this repo pins @playwright/test 1.64.0, whose
 * revision is chromium-headless-shell 1248).
 */
const baseURL = process.env.DC_BASE_URL ?? "http://localhost:3001";

export default defineConfig({
  testDir: "./e2e",
  testMatch: /.*\.spec\.ts$/,
  outputDir: "./e2e/.out",
  snapshotPathTemplate: "{testDir}/__screenshots__/{arg}{ext}",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  reporter: [["list"]],
  expect: {
    toHaveScreenshot: {
      // Anti-aliasing only; a 1px shift fails.
      maxDiffPixelRatio: 0.002,
      threshold: 0.1,
      animations: "disabled",
      caret: "hide",
      scale: "css",
    },
  },
  use: {
    baseURL,
    browserName: "chromium",
    headless: true,
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
    timezoneId: "Asia/Kolkata",
    locale: "en-IN",
    launchOptions: process.env.DC_CHROME ? { executablePath: process.env.DC_CHROME } : {},
  },
  webServer: process.env.DC_BASE_URL
    ? undefined
    : {
        command: "npm run dev",
        url: `${baseURL}/dc-preview/sec1`,
        reuseExistingServer: true,
        timeout: 180_000,
      },
});

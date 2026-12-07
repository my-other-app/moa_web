import { expect, test, type Page } from "@playwright/test";

import { FROZEN_NOW, SCREENS, type DcFrame } from "./frames";

/** Opens a preview at the frame's size with the clock frozen, in one theme, and waits for fonts. */
async function open(page: Page, f: DcFrame, theme: "light" | "dark") {
  await page.clock.setFixedTime(FROZEN_NOW);
  await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
  await page.addInitScript((t) => window.localStorage.setItem("moa.theme", t), theme);
  await page.setViewportSize({ width: f.width, height: f.height });
  await page.goto(`/dc-preview/${f.preview}`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  // Next's dev indicator and the React Query devtools button are not part of the design.
  await page.addStyleTag({ content: "nextjs-portal,.tsqd-parent-container{display:none!important}" });
}

test.describe("dc screens signed off against Figma", () => {
  for (const f of SCREENS) {
    for (const theme of ["light", "dark"] as const) {
      if (theme === "dark" && !f.dark) continue;
      test(`${f.name} · ${theme}`, async ({ page }) => {
        await open(page, f, theme);
        await expect(page).toHaveScreenshot(`${f.name}-${theme}.png`, { fullPage: true });
      });
    }
  }
});

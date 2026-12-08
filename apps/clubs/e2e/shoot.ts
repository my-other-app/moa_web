import { expect, test, type Page } from "@playwright/test";

import { FROZEN_NOW, type DcFrame } from "./frames";

/** Opens a preview at the frame's size with the clock frozen, in one theme, and waits for fonts. */
export async function openFrame(page: Page, f: DcFrame, theme: "light" | "dark") {
  await page.clock.setFixedTime(f.now ?? FROZEN_NOW);
  await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
  await page.addInitScript((t) => window.localStorage.setItem("moa.theme", t), theme);
  // Figma frames are full pages scrolled in a 963-tall window (the sidebar stays 931 tall).
  await page.setViewportSize({ width: f.width, height: Math.min(f.height, 963) });
  await page.goto(`/dc-preview/${f.preview}`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  // Next's dev indicator and the React Query devtools button are not part of the design.
  await page.addStyleTag({ content: "nextjs-portal,.tsqd-parent-container{display:none!important}" });
  // The capture is at least the frame's height: a page shorter than its frame shows page background below, as the app would.
  // (Set through the CSSOM: the dev CSP drops injected <style> tags, so the line above may not hold.)
  await page.evaluate(() => document.querySelectorAll<HTMLElement>("nextjs-portal,.tsqd-parent-container").forEach((el) => (el.style.display = "none")));
  await page.evaluate((h) => document.querySelectorAll<HTMLElement>(".dc.min-h-dvh").forEach((el) => (el.style.minHeight = `${h}px`)), f.height);
}

/** One screenshot test per frame and theme; the baseline is `<name>-<theme>.png`. */
export function screenshotFrames(title: string, frames: DcFrame[]) {
  test.describe(title, () => {
    for (const f of frames) {
      for (const theme of ["light", "dark"] as const) {
        if (theme === "dark" && !f.dark) continue;
        test(`${f.name} · ${theme}`, async ({ page }) => {
          await openFrame(page, f, theme);
          await expect(page).toHaveScreenshot(`${f.name}-${theme}.png`, { fullPage: true });
        });
      }
    }
  });
}

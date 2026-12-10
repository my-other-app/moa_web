import { test } from "@playwright/test";

import { CLOSEOUT, DOOR, GUESTS, MEASURE, MESSAGES, OVERVIEW, REVIEW, SCREENS, TICKETS, type DcFrame } from "./frames";
import { openFrame } from "./shoot";

/**
 * Pixel check against Figma (QUALITY_BAR_PIXEL): with PX_OUT set, saves every
 * frame's capture (both themes) to PX_OUT; e2e/tools/pixel_compare.py then
 * compares each with e2e/figma-refs/<name>-<theme>.png. Skipped otherwise.
 */
const out = process.env.PX_OUT;
const only = process.env.PX_ONLY ? new RegExp(process.env.PX_ONLY) : null;
const all: DcFrame[] = [...SCREENS, ...OVERVIEW, ...GUESTS, ...TICKETS, ...DOOR, ...CLOSEOUT, ...MESSAGES, ...REVIEW, ...MEASURE].filter((f) => /^[A-Z]\d/.test(f.name) && (!only || only.test(f.name)));

test.describe("pixel captures", () => {
  test.skip(!out, "set PX_OUT to capture");
  for (const f of all) {
    for (const theme of ["light", "dark"] as const) {
      test(`${f.name} · ${theme}`, async ({ page }) => {
        await openFrame(page, f, theme);
        await page.screenshot({ path: `${out}/${f.name}-${theme}.png`, fullPage: true });
      });
    }
  }
});

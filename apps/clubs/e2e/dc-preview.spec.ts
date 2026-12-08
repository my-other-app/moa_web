import { expect, test, type Page } from "@playwright/test";

import { FROZEN_NOW, PILOT, type DcFrame } from "./frames";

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

test.describe("dc pilot screens", () => {
  for (const f of PILOT) {
    for (const theme of ["light", "dark"] as const) {
      if (theme === "dark" && !f.dark) continue;
      test(`${f.name} · ${theme}`, async ({ page }) => {
        await open(page, f, theme);
        await expect(page).toHaveScreenshot(`${f.name}-${theme}.png`, { fullPage: false });
      });
    }
  }
});

test("the design faces load (DM Sans at automatic optical size, Plex Mono)", async ({ page }) => {
  await open(page, PILOT[0]!, "light");
  const probe = await page.evaluate(() => {
    const dc = document.querySelector(".dc") as HTMLElement;
    const eyebrow = document.querySelector(".dc-eyebrow") as HTMLElement;
    const cs = getComputedStyle(dc);
    return {
      sans: cs.fontFamily,
      variation: cs.fontVariationSettings,
      optical: cs.fontOpticalSizing,
      mono: eyebrow ? getComputedStyle(eyebrow).fontFamily : "",
      loaded: [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family),
    };
  });
  expect(probe.sans).toMatch(/dmSans|DM Sans/i);
  // Figma sets DM Sans's opsz to the font size (QUALITY_BAR_PIXEL §6): nothing pinned.
  expect(probe.variation).toBe("normal");
  expect(probe.optical).toBe("auto");
  expect(probe.mono).toMatch(/plexMono|Plex Mono/i);
  expect(probe.loaded.join(" ")).toMatch(/dmSans|DM Sans/i);
});

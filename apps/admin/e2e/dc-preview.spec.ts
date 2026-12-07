import { expect, test, type Page } from "@playwright/test";

import { ADMIN_FRAMES, FROZEN_NOW, type DcFrame } from "./frames";

/** Opens a preview at the frame's size with the clock frozen, in one theme, and waits for fonts. */
async function open(page: Page, f: DcFrame, theme: "light" | "dark") {
  await page.clock.setFixedTime(FROZEN_NOW);
  await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
  await page.addInitScript((t) => window.localStorage.setItem("moa.theme", t), theme);
  await page.setViewportSize({ width: f.width, height: f.height });
  await page.goto(`/dc-preview/${f.preview}`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({ content: "nextjs-portal{display:none!important}" });
  if (f.open === "menu") await page.getByRole("button", { name: "Open menu" }).click();
}

test.describe("admin v2 screens", () => {
  for (const f of ADMIN_FRAMES) {
    for (const theme of ["light", "dark"] as const) {
      if (theme === "dark" && !f.dark) continue;
      test(`${f.name} · ${theme}`, async ({ page }) => {
        await open(page, f, theme);
        await expect(page).toHaveScreenshot(`${f.name}-${theme}.png`, { fullPage: false });
      });
    }
  }
});

test("the design faces load (DM Sans)", async ({ page }) => {
  await open(page, ADMIN_FRAMES[0]!, "light");
  const sans = await page.evaluate(() => getComputedStyle(document.querySelector(".dc") as HTMLElement).fontFamily);
  expect(sans).toMatch(/dmSans|DM Sans/i);
});

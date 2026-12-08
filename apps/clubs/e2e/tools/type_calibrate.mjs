#!/usr/bin/env node
/*
 * Text-width calibration (QUALITY_BAR_PIXEL §6). Opens /dc-preview/type-calibration in one
 * chrome-headless-shell at 8x, shoots every sample row and writes the PNGs to
 * OUT; type_ink.py then compares each row's ink width with Figma's
 * (src/dc/preview/type-calibration.json) and fits a letter-spacing per style.
 *
 *   node e2e/tools/type_calibrate.mjs OUT [tracking-overrides.json]
 *
 * Overrides ({"body": "0.05px", ...}) are set on the page's .dc root as
 * --dc-type-<style>-tracking (a key starting with -- is set as is), to try a
 * correction before it goes into tokens.
 * Needs `next dev` (DC_BASE_URL, default http://localhost:3002).
 */
import { chromium } from "@playwright/test";
import { mkdirSync, readFileSync } from "node:fs";

const [out, overrides] = process.argv.slice(2);
if (!out) throw new Error("usage: type_calibrate.mjs OUT [overrides.json]");
mkdirSync(out, { recursive: true });
const base = process.env.DC_BASE_URL ?? "http://localhost:3002";
const ls = overrides ? JSON.parse(readFileSync(overrides, "utf8")) : {};

const browser = await chromium.launch(process.env.DC_CHROME ? { executablePath: process.env.DC_CHROME } : {});
try {
  const page = await browser.newPage({ deviceScaleFactor: 8, viewport: { width: 700, height: 800 } });
  await page.goto(`${base}/dc-preview/type-calibration`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  // Next's dev indicator sits over the rows near the bottom (CSSOM: the dev CSP drops <style> tags).
  await page.evaluate(() => document.querySelectorAll("nextjs-portal").forEach((el) => el.style.setProperty("display", "none", "important")));
  await page.evaluate((m) => {
    const root = document.querySelector(".dc");
    for (const [k, v] of Object.entries(m)) root.style.setProperty(k.startsWith("--") ? k : `--dc-type-${k}-tracking`, v);
  }, ls);
  for (const el of await page.locator("[data-cal]").all()) {
    const id = (await el.getAttribute("data-cal")).replace(":", "_");
    await el.screenshot({ path: `${out}/${id}.png`, animations: "disabled" });
  }
} finally {
  await browser.close();
}

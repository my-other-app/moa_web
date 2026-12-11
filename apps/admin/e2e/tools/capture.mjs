#!/usr/bin/env node
/**
 * Pixel capture for the admin redesign (docs/clubs-redesign/QUALITY_BAR_PIXEL.md §5).
 *
 *   node e2e/tools/capture.mjs <frame-name-regex> [light|dark|both]
 *
 * For each frame in e2e/pixel-frames.json that matches: opens /dc-preview/<preview>
 * at the frame's size in ONE chrome-headless-shell (one page at a time), with
 * the clock frozen at the frame's "now", the theme set, and every /api/gateway
 * call answered from e2e/fixtures/<fixture>.json ({"GET /api/v1/x": body,
 * "GET /api/v1/x?a=1": body, ...}; the exact path+query wins over the path).
 * e2e/fixtures/_shell.json answers the shell's own calls under every frame.
 * Unanswered calls get a 404 and are listed, so a fixture can be completed.
 * A frame's "check" ticks checkboxes by label first (CL1's two ticked rows);
 * "fill" types into fields by label ([{label, text}], N1's reply box);
 * "click" presses a button by name, the "clickIndex"-th match (0 = first;
 * M4's Record payout on the second row opens the dialog), or a list of
 * steps [{role?, name, index?}] (M2: the row's ⋯, then the menu's Refund…);
 * "press" keys after the clicks (K1: Control+k); "select" picks a native
 * select's option by its words ([{label, option}], O1); "wait" ms after.
 * Saves to $PX_OUT (default /tmp/admin-px)/<name>-<theme>.png, padded to the
 * frame's height with the page background.
 *
 * Env: DC_BASE_URL (default http://localhost:3101), DC_CHROME (default the
 * Playwright chrome-headless-shell in ~/Library/Caches/ms-playwright).
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const E = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const frames = JSON.parse(fs.readFileSync(path.join(E, "pixel-frames.json"), "utf8"));
const only = new RegExp(process.argv[2] ?? ".");
const themes = (process.argv[3] ?? "both") === "both" ? ["light", "dark"] : [process.argv[3]];
const base = process.env.DC_BASE_URL ?? "http://localhost:3101";
const out = process.env.PX_OUT ?? "/tmp/admin-px";
const chrome =
  process.env.DC_CHROME ??
  path.join(os.homedir(), "Library/Caches/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-mac-arm64/chrome-headless-shell");
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ executablePath: chrome, args: ["--disable-gpu", "--js-flags=--max-old-space-size=256"] });
try {
  for (const f of frames.frames.filter((x) => only.test(x.name))) {
    for (const theme of themes) {
      if (theme === "dark" && !f.dark) continue;
      const fixture = f.fixture ?? f.name;
      const fp = path.join(E, "fixtures", `${fixture}.json`);
      const read = (p) => (fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : {});
      const stubs = { ...read(path.join(E, "fixtures", "_shell.json")), ...read(fp) };
      const ctx = await browser.newContext({
        viewport: { width: f.width, height: f.window ?? f.height },
        deviceScaleFactor: 1,
        colorScheme: theme,
        reducedMotion: "reduce",
        timezoneId: "Asia/Kolkata",
        locale: "en-IN",
      });
      const page = await ctx.newPage();
      const missing = new Set();
      await page.route("**/api/gateway/**", async (route) => {
        const req = route.request();
        const u = new URL(req.url());
        const p = u.pathname.replace(/^\/api\/gateway/, "");
        // "fail": calls the frame draws as failed (X2's money panel) answer 502.
        if ((f.fail ?? []).some((k) => `${req.method()} ${p}${u.search}`.startsWith(k)))
          return route.fulfill({ status: 502, contentType: "application/json", body: '{"detail":"Bad Gateway"}' });
        const body = stubs[`${req.method()} ${p}${u.search}`] ?? stubs[`${req.method()} ${p}${decodeURIComponent(u.search)}`] ?? stubs[`${req.method()} ${p}`];
        if (body === undefined) {
          missing.add(`${req.method()} ${p}${u.search}`);
          return route.fulfill({ status: 404, contentType: "application/json", body: '{"detail":"Not Found"}' });
        }
        return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
      });
      await page.clock.setFixedTime(new Date(f.now ?? frames.now));
      // "systemTheme": the app follows the device (S7's menu reads "Match my device"); colorScheme picks light or dark.
      await page.addInitScript((t) => window.localStorage.setItem("moa.theme", t), f.systemTheme ? "system" : theme);
      await page.goto(`${base}/dc-preview/${f.preview}${f.query ?? ""}`, { waitUntil: "networkidle", timeout: 90_000 });
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() =>
        document.querySelectorAll("nextjs-portal,.tsqd-parent-container").forEach((el) => el.style.setProperty("display", "none", "important")),
      );
      for (const l of f.check ?? []) await page.getByRole("checkbox", { name: l }).check({ timeout: 5000 }).catch(() => console.log(`  no checkbox "${l}"`));
      if (typeof f.click === "string") await page.getByRole("button", { name: f.click, exact: true }).nth(f.clickIndex ?? 0).click();
      for (const c of Array.isArray(f.click) ? f.click : []) await page.getByRole(c.role ?? "button", { name: c.name, exact: true }).nth(c.index ?? 0).click({ timeout: 8000 }).catch(() => console.log(`  no ${c.role ?? "button"} "${c.name}"`));
      // "press": keys after the clicks (K1 opens with ⌘K / Ctrl+K).
      for (const k of f.press ?? []) await page.keyboard.press(k);
      for (const x of f.fill ?? []) await page.getByLabel(x.label, { exact: true }).first().fill(x.text, { timeout: 5000 }).catch(() => console.log(`  no field "${x.label}"`));
      // "select": picks an option by its words in a native select ([{label, option}], O1's Opens).
      for (const x of f.select ?? []) await page.getByLabel(x.label, { exact: true }).first().selectOption({ label: x.option }, { timeout: 5000 }).catch(() => console.log(`  no select "${x.label}"`));
      // Typing leaves the field focused; Figma draws it at rest unless the frame names a "focus".
      if (f.fill && !f.focus) await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
      if (f.focus) await page.focus(f.focus);
      // "wait": ms after the steps (B1's person search waits out its 300 ms debounce, then its fetch).
      await page.waitForTimeout(f.wait ?? 250);
      if (f.wait) await page.waitForLoadState("networkidle");
      const file = path.join(out, `${f.name}-${theme}.png`);
      await page.screenshot({ path: file, fullPage: true });
      if (process.env.PX_PROBE)
        console.log(
          (await page.evaluate(([sel, withFont]) => [...document.querySelectorAll(sel)].slice(0, 12).map((el) => { const r = el.getBoundingClientRect(); return `${el.tagName.toLowerCase()}${el.className && typeof el.className === "string" ? "." + el.className.split(" ").slice(0, 3).join(".") : ""} ${Math.round(r.x * 10) / 10},${Math.round(r.y * 10) / 10} ${Math.round(r.width * 10) / 10}x${Math.round(r.height * 10) / 10}${withFont ? ((cs) => ` ${cs.fontSize}/${cs.fontWeight} ls ${cs.letterSpacing} opsz ${cs.fontOpticalSizing} var ${cs.fontVariationSettings} ${cs.fontFamily.slice(0, 30)}`)(getComputedStyle(el)) : ""}`; }), [process.env.PX_PROBE, Boolean(process.env.PX_PROBE_FONT)])).join("\n"),
        );
      console.log(`${f.name}-${theme}${missing.size ? `  unanswered: ${[...missing].join(" , ")}` : ""}`);
      await ctx.close();
    }
  }
} finally {
  await browser.close();
}

# Clubs /v2 redesign — pixel quality bar vs Figma

Audit only (no code changed). Branch feat/clubs-redesign @ c0fb31a, 8 Dec 2026.
Figma file HWxdE3fIrxxKkVdZvjIqLF, page "Club Dashboard — Redesign" (165:11891).
Written step by step; sections fill in as each step finishes.

## 1. Tokens (Figma variables vs `apps/clubs/src/dc/dc.css`)

Variables were read from D1 Home (165:11892), F2.1 Guest list (220:7836) and their Dark twins (184:4078, 221:10209).
Tailwind is v4 with no config file: tokens reach Tailwind through `@theme inline` in dc.css. Spacing uses Tailwind's 4px scale, which covers every Figma `--dc-space-*` step (2…48).

**Matches:** all the core light/dark surface, ink, line, accent, link-text, chart and good colours; all ten radii; all 13 text styles: size, weight, line-height and tracking. Figma reports tracking in %, so Title XL −1% is −0.3px, Title L −0.5% is −0.11px, Eyebrow 8% is 0.88px, Metric L −1% is −0.28px, and Metric XL −2% is −0.8px. The code matches all of them.

**Mismatches (14):**

| # | Figma token | Figma value (L / D) | Code value | Where used |
|---|---|---|---|---|
| 1 | font family "DM Sans" (every App/* style) | DM Sans | `var(--font-dm-sans)` is **never defined** (no `next/font` loader). Because the var() is invalid at computed-value time, `.dc` **inherits the body's Inter**: measured `getComputedStyle` gives Inter on every DM-Sans text | every screen |
| 2 | `--dc-muted` | #636b78 in D1; **#6b7280** in F2.1 (Figma itself is inconsistent) | #636b78 | secondary text everywhere |
| 3 | `--dc-link-soft` dark | #11253a | #12262e | link chips, info fills |
| 4 | `--vf-warn-ink` dark | #e3b86a | #e8b45a | warn badges/banners |
| 5 | `--vf-warn-bg` dark | #2b2112 | #2a2212 | warn banners |
| 6 | `--vf-warn-line` dark | #574521 | #5a4a1f | warn borders |
| 7 | `--vf-bad-bg` dark | #2d1613 | #2c1614 | error banners |
| 8 | `--vf-bad-line` dark | #5b2b25 | #5a2620 | error borders |
| 9 | `--dc-warn` | #d97706 / **#e3b86a** | not a token; `--vf-warn` dark is #e3a33b | warn icons/dots in lists |
| 10 | `--dc-field-line` | #878e99 / #565d65 | missing: inputs use `--dc-line` (#e5e7eb / #2a302d), so field borders are much lighter than Figma | every input, select and search box |
| 11 | `--dc-link` | #0284c7 / #7fbbe8 | missing (closest is `--vf-info` #0284c7 / **#5fb4e8**) | "saved"/info links |
| 12 | `--dc-save-ink` | #075985 / #7fbbe8 | missing (`--vf-info-ink` #075985 / **#8cc8ee**) | save-state text |
| 13 | `--dc-radius-full` | 999 | not a token (Tailwind `rounded-full`, equivalent) | pills, avatars: cosmetic only |
| 14 | shadows/effects | none defined as variables; 0 effect styles in metadata | 5 ad-hoc shadows (`shadow-lg`×3, `shadow-xl`, `shadow-sm`, 3 arbitrary rgba) | menus, dialogs, toasts: need checking against frame effects |

Also: 8 hard-coded hex colours in dc/ and app/v2 (#e3b341, #dc6803, #d92d20, #b45309, #a16207, #1570ef, #079455, #111827). None of them are Figma variables.

**Fonts:** IBM Plex Mono is loaded (400/500/600) and matches. **DM Sans is not loaded (worst finding).** Every heading, body and label renders in Inter. That changes glyph widths (about 3–6% on SF Pro), so text widths, wrapping and button widths drift on every screen, before any other fix.
**Icons:** the code uses lucide-react (43 imports). Figma icons are vector instances. Shapes in the pilot look Lucide-like, but stroke width is unconfirmed (checked per screen below).
**Motion:** dc.css holds M0–M8 durations and easings (80/150/220/320/600 ms). Figma has no motion variables, so nothing can be diffed.

## 2. Pixel pilot

Method: `/dc-preview/<state>` captured in chrome-headless-shell over the DevTools protocol at the frame's exact size (DPR 1, reduced motion, `prefers-color-scheme` emulated for dark). The Figma frame was exported at 900px wide. The capture was resized to the same size and diffed with sharp: mean absolute RGB difference, the % of pixels that differ by more than 24/255, and the positions of strong horizontal and vertical edges. DOM text boxes came from `getComputedStyle` and Range rects. "view px" means the 900-wide comparison; ×1.6 gives frame px. The Next dev-mode "N" badge (bottom-left) is ignored.
Fixture data (dates, counts) differs from the Figma sample data. Where only the data differs, it is not counted as drift.

### 2.1 Event Overview: F1.2 Published (218:6445), 1440×1002, preview `event-published`

Light: mean diff 5.9, 6.3% of pixels differ. Shell, event menu and header line up to within about 2px. Vertical edges (sidebar 11/57/68, menu 230/231, columns 248/871/889 view px) match **exactly**.
- **Font:** Inter instead of DM Sans in every text (title, KPI labels, menu). The glyph shapes differ visibly: "Share event link", "Registrations".
- **Club sidebar:** Figma shows 8 nav icons with **no** selected state on this screen. Code shows 6 icons (no Money/wallet icon, plus an extra panel-toggle at the top), and its Events icon has a lime fill and a black indicator bar at the left edge. The Figma bell has a red unread dot; the preview has none.
- **Event menu:** the rows sit about 5px lower than Figma (Overview text centre 148.5 vs about 144 frame px); 46px row pitch in both.
- **KPI row:** same boxes. Code adds an "↗" icon button on "Waiting for review", which Figma lacks. The Figma sub-line "of 120 places · no cap" loses "· no cap" in code.
- **Needs attention:** Figma status pills ("Waiting", "Short", "Scheduled") are about 22px tall with a 1px coloured border. The code pill is about 18px with no visible border, so it is shorter and lighter. The Review button matches. The code row shows a two-line description where Figma has a one-line "Oldest has waited 3 days" (copy and density differ). The fixture has 1 item vs Figma's 3, so the panel is 80px shorter.
- **Where sign-ups come from:** the code bars are thicker (about 6–7px vs Figma's 4px), and they run nearly full width with no visible grey track. Row pitch is about 46px in code vs 45px in Figma. The code bar label weight is 500 where Figma looks 500. Copy: Figma's "30 days" range label reads "all time" in code.
- **Registrations per day:** the panel starts about 8px lower (a knock-on from the panel above). Bar shapes match. Copy: the right label in Figma is "on pace for ~210 · no cap"; code shows "152% of 120 places".
- **Verdict (light): noticeable drift.** The layout grid is exact. The drift comes from the font, the sidebar, pill/bar styling and a few copy lines.

Dark (252:39252): mean diff 5.7, 6.2% of pixels differ. Sampled surfaces are **identical** to Figma: page #0b0e0d, sidebar/menu/cards #151918, top bar and stage strip #1b201e, accent #f9ffa1. Dark-only deltas:
- The selected event-menu icon tile is **solid lime** in Figma dark. Code draws a dark tile with a light icon (the light theme is correct).
- The theme toggle's sun glyph is filled in Figma and outlined (Lucide `Sun`) in code.
- The club sidebar's settings icon sits in a bordered square in code; Figma has a bare glyph with a divider line above the footer.
- **Verdict (dark): noticeable drift**, the same as light. Colour tokens hold up; the drift is in components.

### 2.2 Club home: D1 Home between events (165:11892), 1440×1161, preview `home`

Light: mean diff 7.8, 7.0% of pixels differ. The shell (264px sidebar, top bar, 16px gutters), greeting row, hero and the column split of the two lower panels all match to within about 2px.
- **KPI cards are 12px short:** 136px in code vs 148px in Figma. The label sits 3px higher and the number 10px higher. Every block below shifts up 8px: the Last event panel starts at 512 vs 520 frame px, and Reach at 902 vs 911.
- **Reach by event table:** the column x-positions differ. Figma's right edges are Page views 877 / Applications 1013 / Confirmed 1139 / Conversion 1264 / Turnout 1370 frame px. Code's are 952 / 1072 / 1182 / 1291 / 1370, so the code columns are about 20px narrower each and the Event column is wider.
- **Sidebar:** the "Money" nav item (wallet icon) is missing. The footer is pinned to the viewport bottom; in Figma it ends at 992px tall (1024 viewport). That is equal at a 1024 viewport, so it is not counted.
- **4th KPI:** Figma shows "Average rating 4.6 / from 10 ratings · Gemini Hackathon". Code shows "Page views 3,926". Check whether this is a data rule or drift.
- Inline arrows: code uses the "→" text glyph in "Open event →", "Followers →" and "Billing & usage →". Figma uses a smaller Lucide-style arrow icon.
- The Figma bell has an unread dot; the preview has none. Font: Inter instead of DM Sans (the greeting H1 is visibly wider in code).
- **Verdict (light): close.** The geometry is right apart from the KPI card height and the table columns.

Dark (184:4078): mean diff 7.2, 6.8% of pixels differ. The hero (#242a28), cards (#151918), selected nav (#262a1b), the Repeat-attendees inset (#1b201e) and the All-clear fill (#122a1c vs #11291b, within antialiasing) all match.
- The hero's secondary button "Duplicate…" is **#2d302f in code vs #151918 in Figma**. The code button is a lighter grey slab; Figma uses the dark card colour with a line border.
- The code theme toggle (sun) sits in a filled, bordered square. Figma's has no fill.
- The same KPI-height, table-column and missing-Money deltas as light.
- **Verdict (dark): close.**

### 2.3 Guest list: F2.1 Registrations coming in (220:7836), 1440×1078, preview `guests`

Light: mean diff 6.5, 6.7% of pixels differ. Dark (221:10209): mean diff 6.1, 6.5% of pixels differ.
- **Search field fill:** Figma uses the sunken fill (#f3f4f6 / #1b201e). Code uses the page bg (#ffffff / #151918) with a border. The field is also **318px wide vs 250px**, sits about 10px lower, and is taller.
- **Ticket-delivery strip progress bar:** Figma uses `--chart-data` (#0f8a73 / #4fcdb0). Code uses a green "good" colour (#1ba54e light, #5ecb8e dark).
- **Filter chips:** Figma has 5 chips: Everyone · Confirmed · Waiting for review · Not delivered · Speakers. Code has 4 in a different order and **no "Confirmed" chip**. The role and sort selects sit about 30px further left in code.
- **Table:** the header starts about 14px lower (y 459 vs 459+14 frame). Rows are about 2px shorter (59 vs 61px), so the last row lands on the same line. Column x-positions run 10–30px left of Figma: Institution 699 vs 715, Role 859 vs 878, Ticket 952 vs 970, Ticket sent 1102 vs 1133 frame px.
- **Status pills** ("Delivered", "Read", "Bounced"): about 20px tall with 11px text in code vs about 26px with 12–13px text in Figma, with less padding. This is the same pill primitive drift as on Overview.
- **Pager:** Figma's prev and next are both bordered 32px squares. Code's disabled prev has no border.
- **Breadcrumb:** code adds a chevron (event switcher) after the event name; Figma has none.
- Copy: the header subline is "182 registered · 141 confirmed · 41 waiting for review" in Figma vs "182 confirmed · 7 waiting for review · 3 not delivered" in code. The strip reads "141 of 141 confirmed guests sent their ticket · 3 not delivered" vs "179 of 182 sent their ticket · 1 failed · 2 not sent yet". The code formats may be deliberate, but they are not Figma's.
- **Verdict: noticeable drift** (light and dark).

### 2.4 Setup › Tickets & pricing: F8.2 Paid event (234:23139), 1440×969, preview `tickets-paid`

Light: mean diff 7.4, 6.9% of pixels differ. Dark (253:41181): mean diff 7.9, 6.9% of pixels differ.
- **Extra element:** code shows a full-width info banner, "Payments go through MyOtherApp… How payouts work" (about 64px plus a 16px gap), because the fixture has no club gateway. Figma F8.2 has no banner; that state is drawn separately in F8.6. It pushes every panel about 100px down. To match F8.2, the preview needs a gateway-connected variant.
- **Header action:** "Share event link" is a secondary (white/outline) button in Figma on Setup pages; code renders the lime primary.
- **Ticket types table:** column positions are Price right edge 1027 vs 987, Places 1040 vs 1013, Status 1171 vs 1152 frame px. The capacity bar is drawn under "50 / 50", about 200px long, and runs under the status pill in Figma. The code bar is about 116px and fits the column. **Bar colours:** Figma uses `--chart-data` (#0f8a73) and `--chart-data-muted` for sold-out/ended. Code uses greens. Status pills are smaller in code (12px/500 text, about 20px tall vs about 26px).
- **Discount codes:** code adds a "⋯" row menu. Figma's "Used" column is DM Sans and code's is mono; Figma's "Off" is regular and code's looks medium. Figma's CLUBMEMBER row is 78px tall, which is probably a Figma auto-layout slip; code rows are a uniform 58px.
- **Waitlist panel:** the title reads "WAITLIST · PROFESSIONAL" in Figma and "WAITING LIST" in code. Code adds a "Manage the list" button and uses different helper copy ("1 offered now · 1 took their place…" vs "2 seats offered · 1 paid · 1 waiting to pay").
- **Event menu:** the sub-rows have the correct 36px pitch, but the whole menu sits about 5px low. This matches Overview, so it is systemic (the Back link's height in the event menu).
- The page title "Tickets & pricing" is 22px/600 Inter, so the size is right but the face is wrong.
- **Verdict: noticeable drift.** Once the banner is excluded, the geometry is close; the table-cell primitives are off.

### 2.5 Event day › Door: F5.2 Doors open (227:16143), 1440×1034, preview `door-live`

Light: mean diff 5.4, 5.3% of pixels differ. Dark (228:16907): mean diff 5.3, 5.2% of pixels differ. This is the best of the pilot.
- The KPI row, the two chart panels and the table card all line up to within about 2px horizontally. The chart panel's plot area starts about 10px higher in code, and its bars are the same chart tokens (teal, correct).
- **Every admission table:** rows are **57px vs 53px**. The time column is mono in code ("01:06") and DM Sans medium in Figma ("10:15"). Column x-positions: Door 738 vs 706 (+32), Method 922 vs 869 (+53), By 1158 vs 1187 (−29) frame px. Code adds a footer, "The latest 5 of 212 · Export has every one". Figma has none.
- The "Shut the door now" button is about 24px wider in code (padding).
- Copy: "Scanned at a door" vs "QR scan"; "Walk-up at the door" vs "Walk-up · new ticket"; KPI sublines "of 389 registered" vs "reminder at 11:00" and "registered at the door" vs "at the desk". The By-door second line drops "· 4 lost tickets".
- The Figma "already in — let in again" row gets a lime-soft highlight. The fixture has no such row, so this is untested.
- **Phone (F5.3 · Door mode on a phone, 372×800 mock inside 228:16005):** not measurable. "Open door mode" links to the **old `/gate/{id}` screen** (event-door.tsx:14,157), which was never rebuilt on the dc system and has no /dc-preview state. Treat it as **far off / not built**.
- **Verdict (desktop): close.** Phone door mode: not built.

### 2.6 Closeout › Checklist & report: F9.2 Wrap up the day (237:24935), 1440×963, preview `closeout-live`

(The `closeout` preview, event 101 closed, is a different state from F9.2. Use `closeout-live`.)
Light: mean diff 5.0, 4.5% of pixels differ. Dark (253:41818): mean diff 6.4, 4.4% of pixels differ.
- **Checklist row edges match exactly:** horizontal edges at 204/245/326/367/407 view px in both. Status dots use `--vf-good` (#16a34a / #5fcf90), identical to Figma.
- **Main canvas height:** Figma's white main panel hugs its content and ends at about 750px, leaving page bg below. Code's panel fills the viewport, so in dark the area below the content is #151918 where Figma has #0b0e0d. This is systemic to the shell (`main` min-height). The design file itself is inconsistent here: other frames fill the viewport.
- **Header action:** "Open door mode" is lime primary in code. In Figma it is secondary on Closeout, because "Close the event" is the page's primary action. This is the same rule as on Tickets: **one lime primary per screen** is not followed by the event header.
- **"Next" step marker:** Figma draws the "Close the doors" ring in blue (`--dc-link`, #0284c7). Code draws a neutral ring, and the token is missing (see §1, row 11).
- **Right panel "When you close the event":** bullet row pitch is 32px in Figma vs 28px in code. Copy differs on 3 of 4 lines plus the footnote: "Door devices sign out" vs "The door shuts on every device"; "Certificates can be issued" vs "The checklist takes over here"; "reopen it for 7 days" vs "move it back to Live".
- Checklist: the fixture has 5 items vs Figma's 6 (no "Thank-you email"). The button reads "Live room" in code vs "End now" in Figma. The event menu sits about 5px low (systemic, as on Overview).
- **Verdict: close** (light), **close** (dark, apart from the main-panel height).

### 2.7 Phone check: F25.1 Phone — Event on the day (287:62512, 372×800 mock), preview `event-live` at 372×800

None of the six pilot screens has its own 390 frame. The phone frames in the file are F25.1 (event Overview on the day), F5.3/F24 (door mode), F38.9 (sign-in) and F50 (guest phone check-in). This check compared F25.1 with `event-live` at the mock's 372×800.
- **Far off.** Code shows the desktop layout reflowed. Figma's phone layout is a different composition:
  - The app bar is a "‹ Events" back link plus a "Menu" button; code has a hamburger, breadcrumb, search, bell and theme in the top bar.
  - The title block is "Build with AI…" plus a Live pill and one meta line; code repeats the desktop event header with the thumbnail and a wrapped meta line.
  - KPI tiles are compact, with an eyebrow label and an 18–20px number. Code uses the desktop Metric XL tiles, 40px numbers and about 140px tall cards.
  - Figma's "Needs you" list has chevron rows.
  - Figma has a **sticky full-width "Open door mode"** button at the bottom.
- Code adds the desktop "Live" status strip and an "↗" button, which Figma's phone omits.
- To match, the code needs a phone variant of the event header, KPI tiles and section tabs. A breakpoint reflow is not enough.

### Pilot summary

| Screen | Light | Dark | Mean diff L/D | Main causes |
|---|---|---|---|---|
| Club home (D1) | close | close | 7.8 / 7.2 | KPI card 12px short, table columns, missing Money nav, dark secondary button |
| Event Overview (F1.2) | noticeable drift | noticeable drift | 5.9 / 5.7 | font, club sidebar, pills, sign-up bars, dark selected-icon tile |
| Guest list (F2.1) | noticeable drift | noticeable drift | 6.5 / 6.1 | search field, chips (Confirmed missing), columns, pills, bar colour |
| Setup › Tickets (F8.2) | noticeable drift | noticeable drift | 7.4 / 7.9 | extra gateway banner, primary button, bar colours/length, columns |
| Event day › Door (F5.2) | close | close | 5.4 / 5.3 | admissions row height, time font, columns, copy |
| Closeout (F9.2) | close | close | 5.0 / 6.4 | main-panel height, header primary, blue "next" ring, copy |
| Phone (F25.1 / F5.3) | far off | — | — | no phone composition; door mode is the old /gate |

Nothing in the pilot is pixel-perfect. No desktop screen is far off. The phone layouts are.

## 3. Systemic vs per-screen

**Fixed once, fixing it everywhere (about 60–70% of the measured drift):**
1. **Font:** load DM Sans (`next/font/google`, variable `--font-dm-sans`) in app/layout.tsx. Today every screen renders in Inter, so every text width, wrap and button width is off.
2. **Missing tokens:** add `--dc-field-line`, `--dc-link`, `--dc-save-ink`, `--dc-warn` and `--dc-radius-full`, and correct the 6 dark warn/bad/link-soft values (§1). Then point the input/search primitive (ui/form.tsx:15 uses `border-dc-line`, `bg-dc-bg`) at the field-line border and sunken fill.
3. **DcTag/status pill (ui/primitives.tsx:189):** set the height, padding and text size to Figma's (about 26px, 12–13px/500) and add the 1px tone border on every tone. This touches every list screen.
4. **Progress/capacity bars:** one bar primitive using `--chart-data` / `--chart-data-muted` and a 4px track. Today bars are inline spans with `bg-dc-good` (event-guests.tsx:510–532, tickets, sign-up sources).
5. **Shell:**
   - Club sidebar: add **Money** to `CLUB_NAV` (shell/nav.ts:31–39).
   - Collapsed sidebar: match Figma's icon list and selected state (Figma shows no lime tile on event pages).
   - Bell unread dot, theme-toggle glyph and box, footer divider.
   - The breadcrumb's extra chevron (event-jump).
   - `main` min-height: Figma hugs content in some frames. Decide one rule.
6. **Event menu:** about 5px vertical offset on every event screen (Back link and first-row spacing). The selected icon tile in dark should be solid lime.
7. **Event header:** a "one primary per page" rule. Share/Open door mode should be secondary on Setup and Closeout, where the page has its own primary.
8. **Data table primitive:** fixed column widths, row heights (53/61px), and mono vs sans per column type (time = sans medium, ids/emails = mono). Every table measured was 10–50px off per column.
9. **KPI card** (home 136 vs 148px) and the **secondary button on dark surfaces** (#2d302f vs #151918).
10. **Inline arrows:** use the Lucide arrow icon, not the "→" glyph.
11. **Phone:** a phone shell (app bar with back + Menu, section chips, compact KPI tiles, sticky primary action), shared by every event page. Door mode needs a dc rebuild of /gate.

**Per-screen (left after the systemic pass):** copy and helper text (seen on all 6 screens), missing or extra elements (Confirmed chip, ↗ KPI button, table footers, "Manage the list", row menus), panel-specific spacing, and preview fixtures that don't reproduce the Figma state (Tickets banner, Closeout `closeout` vs `closeout-live`, item counts).

**Estimate for the other ~45 screens:** they are built from the same shell, event menu, tags, tables, inputs and cards, so they will show the same systemic drift. Expect about 1/3 close, about 2/3 noticeable drift, and the far-off ones concentrated where the design has phone frames (F24 door mode, F25, F38.9, F50 phone check-in) or bespoke editors (Designs/Layout board, F10.2 reused editor). Screens dominated by forms (Settings, Setup Details, Sign-up form) will move the most from fixes 2 and 3.

## 4. Fix plan

**Tolerance (the bar for "pixel-perfect"):** exact token values (colour hex, radius, type style). Box positions and sizes within **±1px** at 1440 (and at 390 for phone frames). Text baseline within ±1px. Copy identical to Figma unless the parity log records a deliberate change. Mean RGB diff ≤ 2.0 and ≤ 1.5% of pixels over 24/255 against the Figma export, with the same fixture data as the frame.

**Phase 1: tokens and primitives (about 2–3 days).**
- Load DM Sans.
- Add or fix the 14 token mismatches.
- Fix the DcTag, input/search, bar, table, KPI card, secondary-on-dark button and arrow icon primitives.
- Shell: Money nav, sidebar states, bell dot, theme toggle, breadcrumb, main height.
- Event menu offset and dark selected tile; the event-header primary rule.
- Re-run the 6 pilot screens. Expected: home, Door and Closeout reach the tolerance on geometry; the rest fall to copy-level drift.

**Phase 2: per-screen passes (about 50 screens × 2 themes, about 0.5 day each ≈ 4–5 weeks for one person; parallelisable by area).**
For each screen:
1. Make the /dc-preview fixture reproduce the frame's data and state exactly (same names, counts, dates, a gateway-connected variant).
2. Capture at the frame size.
3. Diff, and align copy, elements and spacing.
4. Sign off side by side at the tolerance, light and dark.

Then build the phone compositions (F25, door mode, F50) as their own pass, about 1–2 weeks.

**Phase 3: automated screenshot tests (about 2 days to set up).**
Playwright against /dc-preview, one test per Figma frame (light + dark), driven by a table mapping frame id → preview key → size. Commit baseline Figma exports (900px or 1×) and assert the mean-diff and %-pixel thresholds above. Freeze time and fixture dates: the previews currently render "now"-relative dates, which breaks pixel stability. Add `toHaveScreenshot` code-vs-code baselines to catch regressions after sign-off. Fonts must be self-hosted in CI.

**Shared with the admin redesign (same file, page 651:2426):**
- dc.css tokens, including the fixes above.
- The DM Sans/Plex font loading.
- The DcTag, input, table, bar, KPI card and button primitives.
- Shell pieces: top bar, search, bell, theme toggle, sidebar pattern.
- Motion tokens.
- The whole screenshot harness: capture script, diff thresholds, frame→preview map format.

Do Phase 1 in a shared place (`packages/ui` or a shared `dc` folder) before admin work starts, so the admin pages start on corrected primitives instead of copying the drift.


## 5. Pass rule (owner, 9 Dec, all products)

A state **passes** when all four hold:
1. every box edge (borders, fills, dividers, bars, buttons, chips) is within **±1px** of the frame;
2. colours are the exact tokens;
3. copy is identical (or an owner-approved difference, masked with its reason);
4. the mean RGB difference is **≤ 2.0**.

Text-width drift of **up to 2px along a long line** is allowed: DM Sans advances in Chrome differ from Figma's by about 0.3%, so a 300px line can end 1–2px off while its box is exact. Nothing else is loosened.
Check: `e2e/tools/pixel_compare.py --edges` lists ref box edges (straight runs ≥ 48px) with no capture edge within ±1px; a pass needs mean ≤ 2.0 and no unmatched edge. Tile offsets of 2px that sit only on text are drift, not failures.
Short pills, tags and small buttons (owner, 11 Dec; ported from the admin lane): `--pills` (`PX_PILLS=1` in `pixel_all.sh`) re-checks flagged edges only when every one is at most 120px long and the mean already passes. Each edge must step within 1px of the reference at 25/50/75% along it, and for a top/bottom pair the pill's two sides must sit within 1px on its middle row. Any longer flagged edge fails as before; the 48px run rule is unchanged.

## 6. Text-width calibration (owner, 8 Dec; measured 9 Dec)

**Result: the drift was the optical size, not the spacing.** Figma draws DM Sans with its `opsz` axis equal to the font size in px (12px text at opsz 12, 30px at opsz 30). We pinned `"opsz" 14` on every style, so 12–13px text came out narrower than Figma and 16–30px text came out wider. Now `tokens.json` `font.sans-variation` is `normal` and `.dc` sets `font-optical-sizing: auto` (Chrome then uses opsz = px, like Figma). With that, every text style matches Figma within **0.2px over up to 516px**. The letter-spacing correction is **0 for every style**. The tokens keep Figma's own tracking unchanged.

**Method.**
1. **Figma widths.** Sample strings come from text nodes in nine club frames (F1.2, F1.6, F2.1, F3.2, F4.1, F5.2, F8.2, F9.6, F42.1), plus F-frames on page 165:11891 for the eyebrow, Metric L and Title XL. For each style we took the longest single-line, auto-width, single-style nodes (3–6 each). Their ink width is max x − min x over the glyph outlines in Figma's `exportAsync({format: "SVG_STRING", svgOutlineText: true})`. The node `width` can't be used because Figma rounds it to whole px. Strings and widths are in `apps/clubs/src/dc/preview/type-calibration.json`.
2. **Browser widths.** The dev-only page `/dc-preview/type-calibration` draws each string in its `dc-<style>` class. `e2e/tools/type_calibrate.mjs OUT [overrides.json]` shoots each row at 8x in one chrome-headless-shell; overrides set `--dc-type-<style>-tracking`, or any `--var`, on the root to try a value. `e2e/tools/type_ink.py OUT` then measures each row's ink width (sub-pixel edges from the edge columns' coverage). It prints the difference from Figma and the least-squares letter-spacing that would close it: d / (characters − 1).
3. **Rule.** ±0.5px over about 300px of text.

**Per style: browser vs Figma ink width.** + means the browser was narrower. The table gives the fitted correction per character, with the worst sample in brackets.

| Style | Figma | `opsz` 14 pinned (before) | opsz auto (now) | Letter-spacing in tokens |
|---|---|---|---|---|
| title-xl | DM Sans SemiBold 30, −1% | −0.523px (−20.3 / 510px) | 0.000px (0.01) | −0.3px (Figma) + 0 |
| title-l | SemiBold 22, −0.5% | −0.031px (−0.69 / 174px) | −0.002px (0.07) | −0.11px (Figma) + 0 |
| title-m | SemiBold 16 | −0.007px (−0.26 / 242px) | 0.000px (0.05) | 0 + 0 |
| body | Regular 14 | 0.000px (0.06) | 0.000px (0.06) | 0 + 0 |
| body-medium | Medium 14 | +0.001px (0.08) | +0.001px (0.08) | 0 + 0 |
| small | Regular 13 | +0.015px (+1.32 / 305px) | +0.002px (0.20) | 0 + 0 |
| small-medium | Medium 13 | +0.014px (+0.95 / 303px) | −0.001px (0.08) | 0 + 0 |
| caption | Regular 12 | +0.020px (+1.06 / 186px) | 0.000px (0.07) | 0 + 0 |
| eyebrow | IBM Plex Mono Medium 11, 8%, upper | −0.004px (0.17) | same | 0.88px (Figma) + 0 |
| mono | Plex Mono Regular 12 | −0.003px (0.07) | same | 0 + 0 |
| mono-medium | Plex Mono Medium 13 | +0.003px (0.07) | same | 0 + 0 |
| metric-m | Plex Mono Medium 18 | +0.001px (0.05) | same | 0 + 0 |
| metric-l | Plex Mono Regular 28, −1% | −0.002px (0.04) | same | −0.28px (Figma) + 0 |
| metric-xl | Plex Mono Regular 40, −2% | +0.009px (0.05) | same | −0.8px (Figma) + 0 |

IBM Plex Mono has no optical axis and already matched. A letter-spacing per style, the original plan, would have needed +0.015 to +0.020px at 12–13px and −0.52px at 30px. It would still leave every glyph at the wrong optical shape, and sizes outside the 14 styles (`text-[12.5px]` and others) would still drift. Optical size fixes every size at once.

**Re-measure (every club frame with a ref, 39 × light/dark, `pixel_all.sh`, `PX_EDGES=1`, same server and browser, before vs after):**
- **Passes:** 23 of 78 before and 23 after, then 25 with the O28 mask on F1.1. Nothing that passed fails.
- **Means:** all 78 are equal or lower. The biggest drops: F2.6 5.6 → 4.21 (edges 51 → 24), F3.1 1.67 → 1.26, F3.3 1.79 → 1.49, F42.1 1.36 → 1.03.
- **Text-drift tiles:** tiles whose best shift is 2px, over the frames that pass. Before: 11, on F1.1 L, F1.6 L/D, F3.4 L/D and F42.1 L/D. After: 0 on F1.1, F1.6 and F42.1.
- **Watch:** F3.4's status-chip row now shows 6 tiles at dx 2, up from 1, and F2.4 shows 1, up from 0. Edges still pass and the means fell. The chips hug their text, so with the text now Figma-exact this points to chip padding or rounding, not text width. Check DcChip against Figma.
- **e2e baselines:** refreshed (88 passed). The font probe test now expects `normal` variation and `auto` optical sizing.

**Other users of the tokens:**
- **Website (moa_events):** `scripts/sync-tokens.mjs` copies `tokens.css` byte for byte, and its `index.css` reads `--dc-font-sans-variation`. The next sync therefore brings opsz auto to the site, which loads DM Sans with its `opsz` axis. The comment in its `src/app/layout.jsx` ("optical size 14 as Figma sets it") goes stale and should be changed in that repo. Not edited here.
- **Admin (feat/admin-redesign):** reads the same `@moa/dc`. Its "values render 2–4px narrower" note (C1) is probably this cause; re-measure after it picks up this commit.
- **App (Flutter):** needs its own calibration. Flutter only applies `opsz` if the bundled DM Sans is the variable font and each style passes `FontVariation('opsz', size)`. A static DM Sans instance is fixed at one optical size, so it drifts the same way. Measure it with the same strings and Figma widths (`type-calibration.json`).

The §5 allowance (2px of text drift along a long line) stays in the rule for other fonts and engines. For DM Sans in Chrome the measured drift is now below 0.2px.

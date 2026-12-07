# dc-base — shared design base for the club + admin redesigns

Branch feat/dc-base (from feat/clubs-redesign @ 91fce43). Spec: docs/clubs-redesign/QUALITY_BAR_PIXEL.md.

## Log

- **Step 1 · shared package** — `packages/dc` (`@moa/dc`): tokens (`@moa/dc/dc.css`), primitives,
  controls, states, blocks, form, motion, use-client, offline banner (`@moa/dc`), and the frame
  (`@moa/dc/shell`: DcFrame, DcSidebar, DcTopBar, DcCrumbs, DcThemeToggle, DcNavLink, DcSubNavLink,
  nav types, DcPreviewPath/useDcPath). Nav, bell, search, help, event menu stay in clubs and are passed
  in. Clubs imports updated (no old paths left); package-lock has the workspace link.
- **Step 2 · fonts** — `@moa/dc/fonts` self-hosts DM Sans (variable, wght+opsz) and IBM Plex Mono
  400/500/600 through next/font/local; woff2 subsets (Latin, Latin Ext, punctuation, ₹, arrows) of the
  Google Fonts originals, OFL beside them. Clubs layout puts `dcFonts` on <html>, so `--font-dm-sans`
  is defined; Plex no longer comes from next/font/google. Both preloaded. Inter stays for old pages.
- **Step 3 · tokens** — added --dc-field-line, --dc-link (Tailwind `dc-link-blue`; `dc-link` stays the
  teal link text), --dc-save-ink, --dc-warn (Tailwind `dc-warn` now reads it; --vf-warn aliases it),
  --dc-radius-full, --dc-space-2…48 (incl. 32). Dark fixed: link-soft #11253a, warn-ink #e3b86a,
  warn-bg #2b2112, warn-line #574521, bad-bg #2d1613, bad-line #5b2b25 (+ warn #e3b86a). Admin H1
  dark matches the club values exactly.
  - --dc-muted: **owner decided #6b7280** for every product (8 Dec); set in tokens.json.
  - Not changed (not Figma variables): --vf-info #0284c7/#5fb4e8, --vf-info-ink, --vf-info-line.
- **Tokens as one framework-free file** (coordinator, for the website): source `packages/dc/tokens/tokens.json`;
  `npm run tokens -w @moa/dc` writes `src/tokens.css` (plain custom properties, sha256 of the body in its
  header); `npm test -w @moa/dc` fails on drift. dc.css imports it and only adds the Tailwind mapping, text
  styles and motion. Size/type/motion vars sit on `:root, .dc` (menus portal outside .dc); colours on `.dc`.
  DM Sans pinned to `font-variation-settings: "opsz" 14` (Figma). `--dc-focus-halo` = --dc-link at 18%.
- **Step 4 · systemic fixes** (measured with get_design_context):
  - DcTag = Figma App Tag 202:828: 28px, 1px tone border, 13/18 medium, one size (`size="sm"` draws the same);
    info tone = --dc-link border + --dc-save-ink text.
  - DcDataBar: 8px, sunken track (or `track="muted"`), `thin` 6px, tones data/muted/warn; ticket bars teal
    (ended = muted, full = warn); guest-list strip teal on muted; sign-up sources share = of all sign-ups.
  - dcInput: --dc-field-line border; focus = ink border + 3px halo. New DcCheckbox (App Checkbox 202:836).
  - KPI card label row 28 with link (card 148, D1) / 18 without (138, F1.2).
  - Shell: Money (wallet) after Grow → /finance until a /v2 page exists, hidden without `money`; rail per
    220:7837 (toggle under the mark, 48px items, bare Settings glyph, 48px divider); inside an event the rail
    marks nothing; bell dot in every preview (fixtures seed unread alerts); event menu back link = Figma
    (text arrow, no extra 4px), which removes the ~5px offset.
  - Event header: badge in the title row (210:828); Upcoming badge text teal; `quiet` on Setup + Closeout
    pages makes the header action outlined (one lime per screen).
  - Tables: guest list columns 46/·/162/92/162/104/116/44; home reach right edges per D1; door rows 53.
  - Kept: main card fills the viewport (Figma frames disagree; most fill).
- **Step 5 · phone foundation** (Figma RS3 727:23169, RS4, F25.1 287:62512): below 640 no floating cards,
  page on --dc-subtle with 16px margins; top bar loses its strip (outlined menu, page name only, search +
  bell, theme toggle hidden); sidebar stays the left drawer. Event pages: phone app bar "‹ Events" + Menu,
  the event menu as a row of App Chips (new DcChip, 159:11910). `DC_BREAKPOINTS`/`DC_MEDIA` in @moa/dc.
  Per-screen phone compositions (compact KPI tiles, sticky primary, door mode) are later work.
- **Step 6 · screenshot harness** (apps/clubs/playwright.config.ts, e2e/frames.ts, e2e/dc-preview.spec.ts):
  @playwright/test pinned 1.64.0 (= cached chrome-headless-shell 1248; DC_CHROME overrides), clock frozen at
  2026-12-12 10:15 IST, light + dark via colorScheme + moa.theme, font probe test. Baselines NOT generated.

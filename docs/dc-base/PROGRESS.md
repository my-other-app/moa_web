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
  - **Owner decision:** --dc-muted #636b78 (D1) vs #6b7280 (F2.1). Kept #636b78; one line in dc.css.
  - Not changed (not Figma variables): --vf-info #0284c7/#5fb4e8, --vf-info-ink, --vf-info-line.

# dc-base — shared design base for the club + admin redesigns

Branch feat/dc-base (from feat/clubs-redesign @ 91fce43). Spec: docs/clubs-redesign/QUALITY_BAR_PIXEL.md.

## Log

- **Step 1 · shared package** — `packages/dc` (`@moa/dc`): tokens (`@moa/dc/dc.css`), primitives,
  controls, states, blocks, form, motion, use-client, offline banner (`@moa/dc`), and the frame
  (`@moa/dc/shell`: DcFrame, DcSidebar, DcTopBar, DcCrumbs, DcThemeToggle, DcNavLink, DcSubNavLink,
  nav types, DcPreviewPath/useDcPath). Nav, bell, search, help, event menu stay in clubs and are passed
  in. Clubs imports updated (no old paths left); package-lock has the workspace link.

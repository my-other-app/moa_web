# Club dashboard /v2 — progress

## Resume here (session 7, 10 Dec)

**Done this session**
- Figma refs: 180 more 1x PNGs in `apps/clubs/e2e/figma-refs` (D1, D2, E1, E2, V1, F4.6, F4.7, F5.3, F6.1, F6.4, F7.3/F7.4 light only, F21.4–F37.7 all, F37.8–F38.7, F39.1 light). The Figma MCP hit its plan's call limit; **234 renders still to export**, listed in `scratchpad/club-lane/refs_todo.tsv` (frame, stem, theme, node, size) — re-create from SCREENS.md if the scratchpad is gone. Use `get_screenshot` with `maxDimension` = the frame's long side, then `curl` the URL.
  - Size notes: F26.2/F26.4/F29.2 1472x1027, F30.1 1442x975, F30.4 1452x975, F32.3/F32.4 1472x1063 (content overflows the frame in Figma; crop to 1440 wide from the left before comparing). F6.4 dark is 1440x963 against light 1440x1004.
- Owner answers (10 Dec), recorded in SCREENS.md:
  - O13: "Change times" stays in the door panel's header; masked as approved (`pixel_masks.txt`).
  - F5.1: Kiran V. shows "KV"; Figma's "SS" masked as a slip.
  - F2.6: the list behind the panel exactly as Figma: head Ticket · Check-in 20px left of the columns; the open guest's row carries ticket + delivery; other rows institution · role · ticket, the table (776 wide) running under the panel's edge. Built, not yet measured.
- F2.5/F2.6 fixtures: tickets tally 389 · 388 delivered · 1 bounced; 33 given back.
- F5.2 / F5.4 title buttons are 36px (sm + h-9), like F5.1. Not yet measured.

**Next**
1. With the visual lock: measure F2.6, F5.1, F5.2, F5.4 (and F2.5, which shares the fixtures) light + dark; tune the F5.1 masks to the real link/avatar boxes; update SCREENS.md.
2. Export the remaining 234 refs once the Figma MCP limit resets.
3. Messages F4.x, then tickets F8.x (BATCH13/14 contracts in moa_be_wt/scale-clubs-v2/docs/scale).

**Assumptions / open**
- F5.1 Neha S.: Figma draws "NB"; ours is "NS" (from Neha Sharma). Not masked; owner question.

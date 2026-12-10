# Club dashboard /v2 — progress

## Resume here (end of session 7, 10 Dec ~23:45)

**Counts (measured):** done in code 10 / 252 · built 138 · working 34 · pixel light 13 · pixel dark 13.

**Done this session**
- Figma refs: 180 more 1x PNGs in `apps/clubs/e2e/figma-refs`. The Figma MCP hit its plan's call limit; **234 renders still to export** — list in `scratchpad/club-lane/refs_todo.tsv` (frame, stem, theme, node, size); re-derive from SCREENS.md if it is gone. Recipe: `get_screenshot` with `maxDimension` = the frame's long side, then `curl` the URL into `figma-refs/<stem>-<theme>.png`.
  - Size notes: F26.2/F26.4/F29.2 1472x1027, F30.1 1442x975, F30.4 1452x975, F32.3/F32.4 1472x1063 (Figma content overflows the frame; their 30–50 means are mostly that — crop the ref to the frame before tuning). F6.4 dark is 1440x963 vs light 1440x1004; F6.4 measures 222 (the preview renders something else entirely — check first).
- `e2e/frames.ts` `MEASURE`: 56 frames with a ref + preview now go through `pixel_all.sh` (D1, E1, V1 and F-frames; clock per frame is a first guess). Runner globs any `[A-Z][0-9]*` capture.
- Owner answers (10 Dec) applied: O13 “Change times” masked; F5.1 “KV” avatar masked (Figma “SS” slip); F2.6 list exactly as Figma.
- **F5.1 passes** (1.05 / 1.0, 0 edges): 16px panel gap, first-row heights, capitalised duties, `invited_at` → “Invited 2 days ago” (schema field asked of backend), DcSwitch 44×26 with field-line grey off.
- F2.6 3.4 → 2.6 (8 edges). F4.1 5.25 → 3.21 L / 3.33 D. F4.2 → 5.82 / 6.14. Baselines refreshed.

**Next (in order)**
1. F4.1 left: “This month” eyebrow (owner Q). F2.6 left: checkbox 1.5px border renders as 1px in Chrome (Figma half-px AA), pager buttons (Figma: both enabled-looking with arrow icons), row 1 grey bg.
2. F5.2 (2.24, 13 edges) / F5.4 (4.37, 50 edges): rows of the admissions table (see QUALITY_BAR_PIXEL “Every admission table”).
3. F4.4 rebuild (spec below), F4.3/F4.5/F4.7, then tickets F8.x.
4. BATCH15: optional “Decide by” date-time on the event create/edit form for approval events — send `decide_by` on /events/create and /events/update/{id}; `clear_fields=decide_by` empties it. If Figma's form has no spot, put it under the approval setting and record the assumption.
5. Export the 234 remaining refs when the Figma limit resets; then work the MEASURE list (first numbers below).

**First measurement of MEASURE frames (light / dark mean)** — D1 2.93/2.85 (8/12 edges) · E1 5.4/7.26 · V1 8.91/11.91 · F4.7 14.26/8.68 · F6.1 6.13/5.9 · F7.3 3.72 · F7.4 4.22 · F21.4 5.9/6.14 · F22.1 2.6/3.32 · F23.4 4.51/5.53 · F23.5 5.29/7.1 · F25.1 9.96/14.58 · F26.1 6.52 · F26.3 9.29 · F27.1 5.04 · F27.2 5.42 · F28.1 6.15 · F28.2 17.49/8.01 · F29.1 6.39 · F29.3 5.49 · F30.1 26.61/11.58 · F32.1 2.84/3.62 · F32.2 5.2 · F33.1 4.01 · F33.2 4.15 · F33.3 45.01/7.96 · F33.4 4.44 · F33.5 4.86 · F34.1 3.89 · F34.2 4.92 · F34.3 2.91/2.83 · F35.1 4.05 · F35.2 45.45/8.61 · F35.3 5.25 · F35.4 3.91 · F36.1 4.85 · F36.2 4.19 · F36.3 3.4 · F36.5 19.46/8.58 · F36.6 3.01 · F36.7 3.58 · F37.1 6.86 · F37.2 6.27 · F37.3 4.25 · F37.4 5.22 · F37.5 5.57 · F37.6 5.18 · F37.7 5.94 · F37.8 5.05 · F38.1 13.9/10.08 · F38.6 13.27/7.79 · F39.1 13.49. Light far above dark (F33.3, F35.2, F36.5, F28.2) usually means a photo slot or light-only asset.

**F4.4 (After the event) is a different page in Figma — spec for the rebuild**
- No New message button, no stats panel, no Sent table. Subtitle “What guests hear from you once it’s over · 1 sent, 3 to go”.
- One “After-event journey” panel, meta “1 of 4 sent”, rows [when-label 150 · title + caption · status tag · action]:
  - `21 Dec · 16:57` Thank you + feedback survey — “to 289 who came · 24 replies so far” — Sent (good), no action.
  - `Draft` Recording and slides — “to 289 who came · links to YouTube and the slide deck” — Ready to send (warn) — Review.
  - `Waiting` Your certificate — “to 288 who came · goes out when certificates are issued” — Needs certificates (neutral) — Issue first.
  - `Suggested` Sorry we missed you — “to 101 no-shows · recording + the next event” — Suggested (info) — Write it (opens compose to Not checked in).
- Four KPI cards: Feedback replies 24 “8% of 289 · send a nudge?”; Recommend score +57 “67% would recommend”; Certificates sent 0 “288 can get one”; Unsubscribed 2 “after the thank-you”.
- Data needs: broadcast drafts, feedback reply count + NPS, unsubscribes since the thank-you (backend).

**Backend asks recorded this session (null-safe in code)**
- Messages list: each message's `stage` + `triggerMode`; a page `summary {messages, sends, guests, deliveredPct, readPct, failed}`.
- Volunteers: `invited_at`.

**Assumptions / open**
- Event `duration` is read as hours (event-new and fixtures agree; `features/events/schemas.ts:233` treats it as minutes — check with the backend).
- F4.1 stats eyebrow: Figma “This month” on an event page; ours “This event”. Owner question.
- F5.1 Neha S.: Figma “NB”, ours “NS”. Owner question.

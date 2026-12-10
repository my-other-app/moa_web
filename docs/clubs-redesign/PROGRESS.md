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

- F4.1/F4.2 (ff82cee, not yet measured): Figma's sample data (4 coming up incl. "Your certificate" as a timed custom email, 5 sent rows, "9 sent · 1,120 sends to 333 guests · 98% delivered"), 36px centred New message, "Journey →", journey "to 182 registered / confirmed, not checked in / everyone who came", When "as confirmed / as they register", "Journey · on registering / sent by hand". **Backend asks (null-safe in code):** each message's `stage` + `triggerMode`; a page `summary {messages, sends, guests, deliveredPct, readPct, failed}`.

**Next**
1. With the visual lock: measure F2.6, F5.1, F5.2, F5.4 (and F2.5, which shares the fixtures) light + dark; tune the F5.1 masks to the real link/avatar boxes; update SCREENS.md.
2. Export the remaining 234 refs once the Figma MCP limit resets.
3. Messages F4.x, then tickets F8.x (BATCH13/14 contracts in moa_be_wt/scale-clubs-v2/docs/scale).

**F4.4 (After the event) is a different page in Figma — spec for the rebuild**
- No New message button, no stats panel, no Sent table. Subtitle “What guests hear from you once it’s over · 1 sent, 3 to go”.
- One “After-event journey” panel, meta “1 of 4 sent”, rows [when-label 150 · title + caption · status tag · action]:
  - `21 Dec · 16:57` Thank you + feedback survey — “to 289 who came · 24 replies so far” — Sent (good), no action.
  - `Draft` Recording and slides — “to 289 who came · links to YouTube and the slide deck” — Ready to send (warn) — Review.
  - `Waiting` Your certificate — “to 288 who came · goes out when certificates are issued” — Needs certificates (neutral) — Issue first.
  - `Suggested` Sorry we missed you — “to 101 no-shows · recording + the next event” — Suggested (info) — Write it (opens compose to Not checked in).
- Four KPI cards below: Feedback replies 24 “8% of 289 · send a nudge?”; Recommend score +57 “67% would recommend”; Certificates sent 0 “288 can get one”; Unsubscribed 2 “after the thank-you”.
- Data needs: message drafts (status draft on broadcast messages), feedback reply count + NPS, certificates issued/eligible (have), unsubscribes since the thank-you (backend).

**Assumptions / open**
- F4.1 stats panel: Figma's eyebrow is “This month” (on an event page) with “Read (app + WhatsApp)”; ours says “This event” and shows Read only when the server sends `summary.readPct`. Owner question.
- F5.1 Neha S.: Figma draws "NB"; ours is "NS" (from Neha Sharma). Not masked; owner question.

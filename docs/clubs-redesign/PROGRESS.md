# Club dashboard /v2 — progress

## Resume here (session 12 end, 11 Dec — stopped by the owner)

**Counts:** done in code 23 / 252 · built 139 · working 35 · pixel light 38 · pixel dark 38. These are the session 10 full run plus five frames measured one at a time with `PX_EDGES=1 PX_PILLS=1`. **No full run of all frames was done this session: do it first.** Watch F21.x, E1/E2, V1, F33/F34 and F5.4 for regressions from: the sidebar switcher and Inbox count, the geminiDate fixture fix, and the roomy `Note`.

**Passes this session:**

| Frame | Light / dark | Commit |
|---|---|---|
| F1.4 | 0.79 / 0.76 | 46edc7e |
| F9.2 | 1.62 / 1.52 | 1494b4c |
| F9.3 | 0.81 / 0.76 | b0441ad |
| F9.1 | 1.03 / 0.99 | cdcdb2b |
| D1 | 0.9 / 0.8 | cdcdb2b |

- D1 is a signed-off frame now. Its window is 1024 and its clock is Tue 22 Dec 19:00. Inbox count = WhatsApp + mail unread, through a new optional `counts` prop on the shared `packages/dc` sidebar (admin tsc is clean).
- Commit a6a2569: batch 25 `title` is sent as its own field (≤80). A title-only update sends the title as the text. Rows read `title`.

**Stash:** `s12 WIP F9.4 certificates issued` (`git stash list`). It has:
- the Didn’t arrive chip, which sends `status=failed`;
- the row meta reads `ticket_type`;
- Figma's table, banner and small Resend button;
- the preview moved to event 101 issued on 20 Dec.

It measured 1.4 only when Figma's filter row slip is copied (125 tall, from a 100px spacer). Without that copy the table sits 68px higher than Figma. Still to do: masks for the pager (Figma has none on 288 rows) and for "279 arrived" (correct is 278 = 287 − 9). Then baselines.

**Coordinator decisions (12 Dec):**
- F4.7 opening from F4.3's "Reaches …" line is accepted.
- F4.7 title: now sent as `title` (batch 25).
- The five Figma-slip masks (F4.7, F4.5, F2.3, F2.5/F2.6, F1.5) are approved.
- Payout has no minimum.

**Batch 25 is on feat/scale-clubs-v2.** `attended_on`, `door_phones`, `email_sent` and `read_in_app` were already read as optional.

**Referrals (BATCH24_REFERRALS.md) are NOT started.** The owner said to stop first. Next: check Figma for a club referrals screen. If there is none, add a minimal settings card where the promotion settings live, as an owner question.

**Owner questions (session 12):**
- F1.4 "3 of 6 done": a Figma slip, because only two rows are Done. Masked. *Recommend:* approve.
- F9.2 "reopen for 7 days": no reopen window exists, so the page says "An owner can reopen it." Masked. *Recommend:* accept, unless a window is wanted.
- F9.3 dark: the sample is the real render, the same in both themes. Masked. *Recommend:* approve.
- D1: "Gemini Hackathon" is the title after "Series: ". *Recommend:* accept.
- F9.1 "Certain roles" note: Figma says "Speakers, volunteers or attendees only.", but the role chip is "Staff". *Recommend:* rename the chip to Volunteers, or keep Staff and change the note.
- F9.4 filter row: Figma's is 125 tall (a 100px spacer slip). *Recommend:* keep a normal 57px row and approve a shifted-table difference.
- F9.4 has no pager in Figma for 288 rows, and shows 279 arrived where 278 is correct. *Recommend:* keep the pager and the correct number, and mask both.
- F29.1–F29.3 need a backend batch before the layout (see asks). *Recommend:* build after that batch.
- F1.4: the report's "In progress"/note and guest data's "Not started" depend on new optional fields.

**Backend asks (new, all optional in code):**
- closeout report `note`;
- retention `chosen`;
- certificates list `status=failed` and row `ticket_type`;
- deliveries: an App/push channel filter, per-channel tallies, a problem reason class (typo vs not on WhatsApp) and SMS fallback (F29).

**Next (in order):**
1. Full run of all frames.
2. Referrals card/screen.
3. Pop the F9.4 stash and finish it.
4. F9.7 (3.94).
5. F3.5 (6.65).
6. F29 after the backend.
7. The 114 unbuilt screens (event day and setup first).
8. F2.6 missing answers.

## Earlier: Resume here (session 10 end, 12 Dec — stopped by the owner)

**Counts (measured, full run of all 95 frames with refs, both themes, `PX_EDGES=1 PX_PILLS=1`):** done in code 22 / 252 · pixel light 33 · pixel dark 33 (built/working: +F4.7, F4.5 working now yes).
- Tooling: `pixel_compare.py --pills` (ported from the admin lane; short pill/tag edges ≤120px re-checked at 3 points + sides; 48px rule unchanged) and `--crop`; `pixel_all.sh` uses `~/.pyenv/versions/3.11.11/bin/python3` (plain python3 here prints nothing) and `PX_PILLS=1`. New helpers in `apps/clubs/e2e/tools/`: `figdump.py NODE` (Figma tree, token read at run time) and `px_scan.py` (colour steps along a row/column).
- Passes this session: F8.1 light + F4.3 both + F1.6 dark (pill check: box edges within 1px — the F1.6 'Check' button is 1px narrow from text rounding, DcFit is on the admin branch only, not here); **F4.7** (new page `/messages/update`, opened from F4.3's Reaches line; reach from GET /updates/reach) 0.71/0.68; **F4.5** (a closed event's delivery log: fix per row) 0.92/1.0; **F2.3** 1.15/1.06; **F2.5** 1.23/1.09; **F1.5** 0.81/0.78 (DcTaskRow now Figma's one-row Task).
- Fixed: `?compose` on the Messages route was preview-only; it now opens the composer (after the event too).
- e2e baselines refreshed: tickets, messages (incl. F4.7), guests, overview.
- F29.1/F29.2 previews now use the upcoming event 202 at 14 Dec; F29 needs its own layout (no KPI row, channel chips) — not started.

**Owner decision (12 Dec, via coordinator): payouts have NO minimum** — clubs can request a payout for any amount owed; drop any ₹10,000 minimum line/threshold and mask it as approved. Checked: no clubs Figma frame (page 165:11891, all text searched) and no clubs code has a payout minimum or threshold, so nothing to drop or mask here; the decision applies wherever that screen lives (likely the admin lane).

**New backend asks (all optional in code):** update `title`; registration list `attended_on`; summary `door_phones`; cancel notice `email_sent`/`email_bounced`; delivery row `read_in_app`.

**Owner questions**
- F4.7 entry: the F4.3 "Reaches …" line is the link to the full page (keeps F4.3 pixel-identical). *Recommend:* accept.
- F4.7 title: the server has no title, so it is sent as "Title: message". *Recommend:* accept until the backend adds `title`.
- Figma-slip masks added: F4.7 ('doors open', 164/142 counts, focused box), F4.5 (focused field), F2.3 ('RN' avatar, '61' last-15, menu counts), F2.5/F2.6 (menu 'Review queue 0'/'Closeout 3'), F1.5 (refund bars not following their numbers). *Recommend:* approve.

**Next (in order):** F1.4 (2.47, 15 edges), F9.2, F9.3, D1; F29.1–F29.3 layout; frames at 3–7; the 114 unbuilt screens; F2.6 missing answers.

## Earlier: Resume here (session 9 end, 12 Dec)

**Counts (measured, full run of every frame 12 Dec):** done in code 19 / 252 (20 with F8.1's yes*) · built 138 · working 33 · pixel light 26 (27 with F8.1*) · pixel dark 26.
- New passes: F8.2–F8.6 both themes, F8.1 dark (light: one tag edge run ends at 47px of the detector's 48, box edges identical), F2.1 both, F9.5 both.
- **Regression:** F1.6 dark (0.99, 2 edges) — the "Check" button in the attention list is 1px narrower (left 963 vs 962; right 1027 both). Not caused by an intentional change I can find (no DcButton/DcTaskRow change); light passes. Look first next session.
- **F4.3 rebuilt to Figma** (4.99 → 1.28 light, 5.52 → 1.73 dark). 2 edges left in both: the General chip's 46px straight top/bottom run; its box (799–873) is identical to Figma. Chips use Figma's widths (`CHIP_W`). On the live day the Messages page is the update composer + Sent today only (no New message button, no journey/sent lists — Figma F4.3; ?compose still opens the composer). Optional fields read: `pushes_left_today`/`pushes_limit`, `audience.not_checked_in`, `reach.{audience}.{push,whatsapp,email}`, item `read_pct`/`bounced`/`channels`; kind `food`; audience `not_checked_in`; body `channels` only when not push-only. New token `--dc-hero-muted`.
- Door re-entry tests added (features/gate/reentry.test.tsx): organiser-only "Let in again", request body `{door, again: true}` (+ `test_mode`).
- e2e screenshot baselines for tickets (F8.2/F8.3/F8.6) and messages-live need `--update-snapshots` (not run: the browser slot was released).
- The scratchpad (club-lane: figexport/figdump/sbs helpers, Figma dumps) was wiped at the end of this session; recreate the helpers from QUALITY_BAR_PIXEL.md if needed.

**Owner questions (session 9)**
- F4.5 vs F29.1 both map to the delivery log but differ (F4.5: closed event, KPIs, Everything/Tickets/Messages/Problems chips, GUEST/WHAT/WHY IT FAILED/FIX table; F29.1: problems first, channel chips, warn banner, To/Message/Channel/When). *Recommend:* F4.5 after the event, F29.x before/on the day.
- F4.3 vs F4.7: two designs for Send an update (F4.7: Who gets it as three cards with "Inside or not." notes, a Title + Message form, "How it reaches them" per-channel counts, "Send to 389"). *Recommend:* F4.3 inline on Messages (built), F4.7 as the full-page "Send an update" opened from it.
- Live-day Messages drops New message per Figma F4.3. *Recommend:* keep an outlined New message button (costs pixel on F4.3) or accept ?compose/menu only.
- Closed header line inconsistency (F19.4 Ended with the GDG line, F5.4 Closed with "ended"). *Recommend:* Ended → "ended HH:MM · N came", Closed → times · co-hosts.
- F8.3 focus style (Figma 2px link edge vs our ink border + halo). *Recommend:* keep ours (one focus style everywhere).
- Short-link domain for ticket links (fixture uses myo.app). *Recommend:* confirm the domain with the backend.
- Paid events drop per-person limit and Total places (Figma). *Recommend:* accept; an overall cap that differs from the types' sum still shows.
- "Ask the owner" is a mailto to the club email. *Recommend:* accept until in-app owner messaging exists.
- "X filled first — half didn't come" note wording. *Recommend:* accept Figma's copy.

**Backend asks added this session (all optional in code):** ticket type `short_link`, `sell_at_door` (G23); sales `by_type[].checked_in` / `walk_ins`; summary `ended_at`; updates `pushes_left_today`/`pushes_limit`, `audience.not_checked_in`, `reach`, item `read_pct`/`bounced`/`channels`, kind `food`, audience `not_checked_in`, POST body `channels`.

**Next (in order)**
1. F1.6 dark regression; F4.7 (needs a route/preview decision, above); F4.5 after the owner's call.
2. Near-passes: F2.3 (40 edges), F2.5, F1.4, F1.5, F9.2, F9.3, D1.
3. Frames at 3–7, then the worst; 114 unbuilt screens; F2.6 missing answers.

## Earlier: Resume here (session 9 start, 11–12 Dec)

**Counts (measured):** done in code 14 / 252 · built 138 · working 33 · pixel light 19 · pixel dark 19.

**Done this session (owner answers of 11 Dec applied)**
- **F4.4 passes both themes** (1.22 / 1.14, 0 edges). `useDcPage({ menuAs })` lets a page mark another menu entry while it is open; a closed event's Messages page marks Automatic emails (Figma F4.4).
- **F5.2 passes, copy identical** (0.66 / 0.63, no masks):
  - frame clock 10:16;
  - "Last 15 minutes" is the last complete quarter while the newest still fills;
  - the By-door caption lists everyone who scanned there, owner included, from `by_door[].scanners` (new backend ask, optional; falls back to the door's volunteers);
  - "registered at the desk" (Figma copy); the chart reads "<door opened> → now".
  - Fixtures: event 203 pinned to 09:00–18:00 on 20 Dec, door opened 08:30, admissions 10:15…10:13, live-phase reminder at start + 2 h (11:00). Same values as before on the 11:00 frames: every FIGMA_DAY frame re-measured, no number moved.
- **F5.4 passes** (0.85 / 0.81). Masks (owner, 11 Dec, Figma slips): "shut itself at 17:30" and the chart's "→ 17:30" (we show 18:30; the chart now runs to the door's shut time when it shut itself), "Busiest 09:30 – 09:45" (we show 09:15 – 09:30). The volunteer advice line lost its 1px top margin.

- **F4.2 passes** (1.58 / 1.49, 0 edges). Composer rebuilt to the Figma tree: one column with 16 between every part, 36px bar with the panel-left-close icon, audience cards 10/14 inside a 1px line (2px accent line when picked; 58/60 tall), 13/12 type, Email · App · WhatsApp switches, eyebrows as siblings of the fields, 40/140 fields, 24px sunken token chips, DcCheckbox, footer "Reaches N guests · email + app" with **Save draft** (a switched-off CUSTOM email sent by hand, the same thing F4.4 lists as a draft) and Review. Confirmed now pushes to "all" registrations (requests aren't registrations). While composing, the header's New message is outlined and the Reached text runs under the panel edge as Figma. The preview opens with Figma's half-written message (`compose={draft}`).
  - **DcSwitch knob** is Figma's 20px at 4px from the edge (was 18 at 3); F5.1 moved 1.05 → 1.01.
  - WhatsApp on a message: the switch is drawn off and says "coming" when pressed (G79, backend). So F4.2 "working" is partial; working count 34 → 33.

- **Tickets F8.1 4.49 → 1.39 / 6.04 → 1.54, F8.2 3.17 → 1.59 / 3.63 → 1.54** (both now held only by owner questions below):
  - table heads: a 2px line under the panel header (header bottom + head top, as Figma), sunken fill, muted labels; codes table rebuilt as Figma's grid (code · off 80 · used 80 right · status 90 right, 12 apart, 20 in) with no row menu: the code opens its dialog, which now has **Delete** (`onDelete`), and on/off was already there;
  - Page Header action centred on the title block; Labeled Bar label 18 + 4 + an 8px bar; panel bodies 20 all round, 14 between;
  - "Ended 14 Dec" / "on sale until 4 Jan" without a weekday; event 205 pinned to Sat 9 Jan 10:00–16:00 (F26.1's clock is now 7 Jan, "2 days to go"); waitlist 14 waiting (was 22, the types table said 14);
  - a free event with several types draws no Waitlist panel (Figma F8.1); it stays in Setup › Features.
  - Mask: F8.2 "40 days to go" (Figma slip, see pixel_masks.txt).

- **F2.1:** O10's mask now covers the chip row after Everyone and Arjun's status cell ("Waiting review" in Figma); edges pass (1.36 / 1.24, 0 edges). Guest dates pinned to Figma's (Today 09:12 … 29 Nov). Copy still differs in the counts (below).

- **Door re-entry (owner decision relayed 11 Dec: organiser override only).** Gate console (scan and Find):
  - a volunteer who scans a guest already in gets a red "Already in" card that says not to admit and to fetch an organiser;
  - an organiser (`permissions.full`) gets an amber card with **Let {name} in again**, and Find shows **Let in again** beside "In · time". It posts `POST /gate/.../check-in/{id}` `{door, again: true}` (plus `test_mode` in test mode). The answer is a CHECKED_IN with `again` (and `reentries` when sent), shown as "Let in again · Recorded: re-entry N".
  - A server without batch 21 answers "already in"; the console then says the feature isn't on yet rather than pretending.
  - In test mode, an already-in scan reads "Test · Would be refused: already in".
  - `again` / `reentries` are optional in the scan schema. The dashboard's admissions log already tints `again` rows ("Already in — let in again", Figma F5.2). Tests are in outcome-copy.test.ts and gate.test.tsx.
  - **Contract assumed** (batch 21 has no doc yet): the `again: true` body on the hand check-in route, and `again`/`reentries` on the result. If batch 21 picks another route, change `letInAgain` in features/gate/api.ts.

**Owner questions (new)**
- F2.1 counts: Figma says "182 registered · 141 confirmed · 41 waiting", "141 of 141 sent their ticket", "Everyone 182" and a pager "of 389 guests" (389 is a slip). Under O10 the list holds confirmed guests only, and our fixture has 182 confirmed (F1.2's "182 registered"), so we show "223 registered · 182 confirmed · 41 waiting" and "179 of 182". *Recommend:* make the sample event 141 confirmed + 41 waiting everywhere (F1.2 then reads 182 registered including the 41), show "Everyone 141" as O10 implies, and mask Everyone's count and the 389 pager as slips.
- F8.2: Figma's CLUBMEMBER row is 125px tall because of an empty 87×100 spacer in it; the other rows are 53. *Recommend:* treat it as a Figma slip, keep every row 53 and mask that row.
- F8.1: Figma's main card stops at y 836 (it hugs the content) while every other frame runs it to the bottom. *Recommend:* a Figma slip; keep the card full height and mask the strip below 836.

**Backend asks (batch, optional in code):** WhatsApp as a message channel (G79); check-in row `again`; `by_door[].lost_tickets`; `by_door[].scanners [{id, name, admits}]`; `timing.door_opened_at`.

**Next (in order)**
1. Tickets: F8.3 (3.4): dim the unpicked rows in the compact list (46px rows), field lines in the editor (Figma uses the light line), formatted date fields ("Now", "Sat 19 Dec, 18:00") instead of native datetime inputs, no "Per person" or "Blank:" captions, Save changes / Cancel under the form; Figma's 60 places / 37 holders against the list's 52/80 is a slip (mask). F8.4 (3.16). F8.5 (3.03) needs per-ticket-type "came" from the backend (ask: `by_type[].checked_in` by ticket type), plus "ended 18:20 · 288 came", Download CSV and walk-ins. F8.6 (5.37). Then F4.5 (5.58).
   - F4.3/F4.7 (Send an update) need product calls first: the Food & breaks kind (G83), WhatsApp/Email on an update (G79), a "Not in yet" audience, read % (G82) and the daily push quota line ("7 of 10 pushes left today").
2. Near-passes: F2.1, F2.3 (40 edges), F2.5, F1.4, F1.5, F9.2, F9.3, D1.
3. Frames at 3–7, then F26.2, F29.2, F32.3, F33.3, F35.2, F30.1, F36.5.
4. Build the 114 unbuilt screens; F2.6 missing-answers state + ask button.
- F1.3 passes on numbers but its copy differs from Figma ("Now 10:15", "Door open since 08:30 · 2 doors · 3 volunteers on duty", "reminder goes at 11:00", door captions). Revisit with the F5.2 fixtures.

## Earlier: Resume here (end of session 8, 11 Dec)

**Counts (measured, 11 Dec full run of 95 frames × 2 themes):** done in code 11 / 252 · built 138 · working 34 · pixel light 16 · pixel dark 15.

**Full run, means light/dark (fails only, edges in brackets):** D1 2.93/2.85 · E1 5.4/7.26 · F1.4 2.47/2.4 · F1.5 1.34/1.24 (8) · F2.1 1.63/1.49 (8) · F2.3 1.54/1.42 (40) · F2.5 2.15/1.55 (24) · F3.5 6.61/8.41 · F4.2 4.35 · F4.3 5.06 · F4.5 5.58 · F4.7 14.26 · F6.1 6.1 · F6.4 4.36 (real refs now) · F7.3 3.7 · F7.4 4.2 · F8.1 4.49 · F8.2 3.19 · F8.3 3.48 · F8.4 3.16 (10) · F8.5 3.15 · F8.6 5.4 · F9.1 4.25 · F9.2 2.4 (15) · F9.3 2.48 (13) · F9.4 4.16 · F9.7 3.9 · F21–F39 3–7 mostly. The ones that are far off are F26.2 49, F29.2 49, F30.1 26.6, F32.3 52, F33.3 45, F35.2 45 and F36.5 19 (light). Those are overlays and photo slots: the refs are now cropped to the frame, so the preview's sheet/overlay or photo is what differs. F1.6 dark keeps its known 47-vs-48 Check-button line.

**Done this session**
- **Figma refs: all exported.** The 234 left went through the REST API with the token (`scratchpad/club-lane/bin/figexport.py`, batches of 50, 20 s apart, no 429). Wide renders cropped to the frame from the top-left (their overflow is a side sheet on the right): F11.3, F13.2, F13.5, F17.2/3/6, F26.2/4, F29.2, F30.1/4, F32.3/4, F43.2/3, F44.3, F45.2, F46.4, F47.2/3. MEASURE sizes set to 1440 × frame. **F6.4:** the old light ref held the dark frame and the dark ref held F7.1 (MCP mix-up); both re-exported. F18.3/F48.x/F49.x "light" refs are dark by design (kiosk and big screen). 493 refs in `e2e/figma-refs`.
- **Pass:** F2.6 (1.72/1.55), F4.1 (1.27/1.2), F4.4 light (1.44). Numbers pass but copy is left: F5.2 (0.84/0.78) and F5.4 (1.05/1.0). See the owner questions below.
- **Shared fixes:**
  - The table head has a bottom line on guests and messages.
  - DcCheckbox draws its line as an inset 1.5px shadow, because Chrome floors a 1.5px border to 1px.
  - The breadcrumb's event switcher has no chevron (Figma F30.2 draws none).
  - Messages takes the quiet header (Share event link outlined) when New message is the page's accent.
- **F4.4 rebuilt** as the spec (now on BATCH17 `GET /messages/after`):
  - rows: thank-you sent, drafts with Review, "Your certificate" waiting with Issue first, and "Sorry we missed you" suggested with Write it (opens compose to no-shows);
  - four KPI cards.
- **BATCH17 wired:**
  - `thisMonth` drives "This month".
  - `duration` is read as hours in `eventStatus` and the social `after_end` timer, with tests.
- **BATCH15 "Decide by":** under the review switch in the event form. Figma has no spot for it (assumption). It sends `decide_by`; an edit that empties it sends `clear_fields=decide_by`. The client refuses a time after the start, and 422 `DECIDE_BY_AFTER_START` shows the same words. Tests are in event-form.test.ts.
- **Door, asked of the backend (null-safe):**
  - the check-in row's `again` ("Already in — let in again", warn row);
  - `by_door[].lost_tickets`;
  - `timing.door_opened_at` ("Open since 08:30" and "doors opened 08:30").
- **BATCH14 test scans:** a strip on the report ("2 test scans on 19 Dec at 21:02 were left out…", Show them).

**Next (in order)**
1. F4.4 dark: 2 edges at y 389/423, x 132–345. Figma highlights **Automatic emails** in the sidebar on F4.4, in both themes; ours highlights Compose & sent. The light theme passes only because its tint is faint. This is an owner question (below).
2. Owner answers for F5.2/F5.4 copy (below), then mask or build.
3. F4.2 compose (4.5), F4.3/F4.5/F4.7, then tickets F8.x.
4. Every MEASURE frame from the full run (numbers in `scratchpad/club-lane/run_all.txt`, summarised below), then the frames with new refs that have no preview yet (build the 114 unbuilt screens).

**Owner questions (with recommendation)**
- F4.4 sidebar: Figma marks "Automatic emails" active on the After-the-event page; ours marks "Compose & sent", because the page is /messages. *Recommend:* follow Figma. After the event, the journey is the subject, so mark Automatic emails while a closed event's Messages page is open.
- F5.4 "The door shut itself at 17:30" and the chart's "08:30 → 17:30": the event runs 09:00–18:00 with a 30-minute close, so the door shuts at 18:30. *Recommend:* keep 18:30 and mask both as a Figma slip.
- F5.4 "Busiest 15 minutes 09:30 – 09:45": Figma's dark bar is the 4th, which is 09:15 from 08:30. *Recommend:* keep 09:15 – 09:30 and mask it as a slip.
- F5.2 "Last 15 minutes 61 · about 4 a minute": Figma's current quarter (the pale bar) has 11. *Recommend:* show the last complete quarter (61) while the current one is still filling, so it matches Figma and stays true.
- F5.2 "reminder at 11:00" and "Rahul P. 7" (the owner, who isn't a volunteer, listed under Registration). *Recommend:* set the frame clock to 10:16, which is Figma's latest admission, and count the owner's scans in the door caption.

## Earlier: Resume here (end of session 7, 10 Dec ~23:45)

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

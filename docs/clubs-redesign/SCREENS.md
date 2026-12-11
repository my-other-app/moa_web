# Club dashboard /v2 — screens to DONE

One row per Figma screen (file `HWxdE3fIrxxKkVdZvjIqLF`, page 165:11891; motion specs M0–M8 and the prototype map left out). Dark twins share the row.
Phases P2 (correctness) + P4 (pixel) of `moa_mobileapp/docs/redesign/MASTER_PLAN.md`. Specs: PARITY.md (G/D gaps), QUALITY_BAR_PIXEL.md, QUALITY_BAR_SCALE.md (Q/S/R items).

**Done** = yes only when every column applies: built in the new design and reachable from the route; working (every action on a real endpoint, no old-page links unless logged, error states, keyboard); pixel light and dark (±1px at the frame's size, exact tokens, identical copy, Playwright baseline checked in under `apps/clubs/e2e/__screenshots__`); scale (FE) (server paging/search/sort, no whole-table loads, loading/empty/error, double-submit guarded); nothing waiting on the backend; typecheck + lint + tests pass.

Values: yes · no · partial · — (not applicable / not assessed yet). "Pixel" = e2e/tools/pixel_all.sh against e2e/figma-refs (mean ≤ 2.0, no tile off by more than 1px, owner-approved differences masked); "no (n)" gives the mean. "Done in code" = every column yes (a row may still wait for a deploy); "Live" = deployed. "Preview" = `/dc-preview/<name>` (dev only).

## Progress

**Done in code 23 / 252 · Live 0 / 252.** Built yes: 139 · Working yes: 35 · Pixel light yes: 38 · Pixel dark yes: 38 · Scale (FE) yes: 38 · rows waiting on backend/deploy: see column. (Session 12: the session 10 full run plus F1.4, F9.1, F9.2, F9.3, D1 measured one by one with `--pills`; no full re-run yet; built/working counted from session 9 plus F4.7 and D1. `yes*`/`no*` = box edges identical, one short edge run under the detector's 48px threshold.)

## Screens

| Frame | Screen | Figma light / dark | Size | Route | Preview | Built | Working | Pixel light | Pixel dark | Scale (FE) | Waits on backend | Done in code | Live |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| D1 | Home — between events | 165:11892 / 184:4078 | 1440x1161 | `/v2` | home | yes | yes (s12: Average rating from the last event’s app reviews; this month’s sends from GET message-usage; the switcher names the club; Inbox count = WhatsApp + mail unread, as the current sidebar) | yes (0.9, 0 edges, s12: clock Tue 22 Dec 19:00, window 1024; “Gemini Hackathon” = the title after “Series: ”, owner question) | yes (0.8, 0 edges) | yes | — | yes | no |
| D2 | Home — event upcoming (state preview · sample event) | 166:12166 / 184:4202 | 1440x1336 | `/v2` | — | no | — | no | no | — | — | no | no |
| E1 | Events — upcoming (empty) | 166:12646 / 184:4360 | 1440x1024 | `/v2/events` | events | yes | — | no | no | — | — | no | no |
| E2 | Events — past | 166:12956 / 184:4382 | 1440x1024 | `/v2/events` | — | no | — | no | no | — | — | no | no |
| V1 | Event overview — closed | 167:13013 / 184:6371 | 1440x3678 | `/v2/events/[id]` | event-closed | partial | — | no | no | — | — | no | no |
| F1.1 | Overview — Draft | 218:5794 / 252:39163 | 1440x963 | `/v2/events/[id]` | event-draft | yes | yes | yes (1.02, 0 edges; O28: Figma’s card date SUN 21 DEC masked as a Figma slip) | yes (0.98, 0 edges; same) | yes | waits on deploy (short_url, BATCH6 E5) | no | no |
| F1.2 | Overview — Published | 218:6445 / 252:39252 | 1440x1002 | `/v2/events/[id]` | event-published | yes | yes | yes | yes | yes | waits on deploy (O5 volunteers/reminder, BATCH2) | yes | no |
| F1.3 | Overview — Live | 219:6029 / 252:39464 | 1440x963 | `/v2/events/[id]` | event-live | yes | yes | yes | yes | yes | yes (door volunteers, Q&A count) | no | no |
| F1.4 | Overview — Closed | 215:4208 / 252:39533 | 1440x1175 | `/v2/events/[id]` | event-closed | yes | yes (s12: Figma’s one-line wording per step; a free event’s Money row; report made-not-sent = In progress → Open report (`closeout?view=report`); guest data not chosen = Not started → Choose; themes from batch 13) | yes (0.79, 0 edges, s12; mask: “3 of 6 done” with two Done rows, Figma slip) | yes (0.76; `--pills`; same mask) | yes | waits on deploy (batch 13 themes); backend asks (optional): report `note`, retention `chosen` | no | no |
| F1.5 | Overview — Cancelled | 219:6667 / 252:39652 | 1440x963 | `/v2/events/[id]` | event-cancelled | yes | yes | yes (0.81, 0 edges, s10: Task rows as Figma — one row from sm up with the 110 tag slot always, the title running on, the detail wrapping; '120 of 120 sent · 2 bounced' + Fix from optional notice.email_sent/email_bounced; mask: refund bars that don't follow their numbers, Figma slip) | yes (0.78, 0 edges; same mask) | yes | yes (notice email_sent/email_bounced, optional) | no | no |
| F1.6 | Overview — Test event | 252:37749 / 252:39354 | 1440x1086 | `/v2/events/[id]` | event-test | yes | partial | yes | yes (1.04; `--pills`: the 'Check' button's 2 short top runs within 1px at 3 points and both sides; button 962–1027 vs 963–1027, s10) | yes | yes (`is_test`, `test_source`) | no (working partial) | no |
| F2.1 | Guest list — Registrations coming in | 220:7836 / 221:10209 | 1440x1078 | `/v2/events/[id]/guests` | guests | yes | yes | yes (1.35, 0 edges, s9 run) | yes (1.23, 0 edges) | yes | — | yes | no |
| F2.2 | Guest list — No guests yet | 220:9838 / 221:10652 | 1440x963 | `/v2/events/[id]/guests` | guests-empty | yes | yes | yes (0.61) | yes (0.6) | yes | waits on deploy (`published_at` on /events/info, BATCH8 item 11) | yes | no |
| F2.3 | Guest list — Check-in live | 220:8515 / 221:10404 | 1440x1078 | `/v2/events/[id]/guests` | guests-live | yes | yes | yes (1.15, 0 edges, s10: 'In · 10:09' from attended_on, check-in in Figma's 24px slot, 'door mode on 3 phones' from optional summary.door_phones; masks: 'RN' avatar, '61' last-15 count, menu counts — Figma slips) | yes (1.06, 0 edges; same masks) | yes | yes (walk-up filter; door_phones; attended_on on the list) | no | no |
| F2.4 | Guest list — No matches at the desk | 220:9188 / 221:10599 | 1440x963 | `/v2/events/[id]/guests` | guests-nomatch?q=joel+mathew | yes | yes | yes (0.96) | yes (0.92) | yes | waits on deploy (Walk-ups count/filter, BATCH6 E4) | yes | no |
| F2.5 | Guest list — No-shows, bulk selected | 213:3850 / 221:10680 | 1440x1130 | `/v2/events/[id]/guests` | guests-bulk?f=out | yes | yes | yes (1.23, 0 edges, s10: bulk bar 10 apart with Figma's 8px spacer, frame clock after the day, F2.3's delivery words; mask: menu 'Review queue 0' / 'Closeout 3' Figma slips) | yes (1.09, 0 edges; same mask) | yes | yes (delivered/bounced split) | no | no |
| F2.6 | Guest list — Guest panel | 216:4488 / 221:10885 | 1440x1086 | `/v2/events/[id]/guests` | guests-panel | yes | partial (no missing-answers state or ask button, MISSING_PAGES) | yes (1.72, 0 edges; header line, open row sunken + 60, 36px pager, 1.5px checkbox line) | yes (1.55, 0 edges; same) | yes | — | no | no |
| F3.1 | Review queue — Waiting | 222:10184 / 223:14042 | 1440x963 | `/v2/events/[id]/guests/review` | review | yes | yes | yes | yes | yes | waits on deploy (O22 hold + O23 answer search, BATCH4 3a/3b) | yes | no |
| F3.2 | Review queue — One by one | 222:10949 / 223:14175 | 1440x963 | `/v2/events/[id]/guests/review` | review-one | yes | yes | yes (1.01; O27/O29 built: preview menu 182/41 and “12 of 41” carried apart from the data) | yes (1.42; same) | yes | waits on deploy (G71 note + source, BATCH6 E2/E3; O22, BATCH4) | yes | no |
| F3.3 | Review queue — Decided, ready to notify | 223:10723 / 223:14258 | 1440x963 | `/v2/events/[id]/guests/review` | review-decided | yes | yes | yes (1.41; O27 built) | yes (1.24; same) | yes | waits on deploy (`decided`, `unsent_by_outcome`, BATCH6 E1; O22, BATCH4) | yes | no |
| F3.4 | Review queue — Closed on the day | 223:11203 / 223:14388 | 1440x963 | `/v2/events/[id]/guests/review` | review-closed | yes | yes (the F3.1 page with registration closed: no actions) | yes (1.42, 0 edges; O27 built; DcChip gap 7px puts each chip within 1px) | yes (1.36, 0 edges; same) | yes | — | yes | no |
| F3.5 | Review queue — Final outcomes | 223:11600 / 223:14471 | 1440x963 | `/v2/events/[id]/guests/review` | review-done | yes | — | no (6.65, 25 edges) | no (8.46, 26 edges) | — | — | no | no |
| F4.1 | Messages — Sent & coming up | 224:12817 / 252:39723 | 1440x1032 | `/v2/events/[id]/messages` | messages | yes | yes | yes (1.27, 0 edges; This month from BATCH17 `thisMonth`, rows in small-medium, header line, quiet header) | yes (1.2, 0 edges; same) | yes | waits on deploy (BATCH17 summary/thisMonth/stage) | yes | no |
| F4.2 | Messages — Compose | 224:13500 / 252:39847 | 1440x1032 | `/v2/events/[id]/messages` | messages-compose | yes | partial (Save draft = a switched-off custom email, G81; the WhatsApp switch shows the channel but a message can't go by WhatsApp yet, G79 backend) | yes (1.58, 0 edges; Figma's half-written message in the preview) | yes (1.49, 0 edges) | yes | waits on backend (G79 WhatsApp on a message); deploy (O19 audiences, batch 3) | no | no |
| F4.3 | Messages — Send an update | 225:13322 / 252:40140 | 1440x967 | `/v2/events/[id]/messages` | messages-live | yes | yes (optional backend fields; WhatsApp/email/Not in yet/Food sent, server refuses until G79/G83) | yes (1.28; `--pills`: the General chip's 2 short runs within 1px at 3 points and both sides, s10) | yes (1.73; same) | yes | waits on backend (G79 WhatsApp/email on an update, G83 Food & breaks, reach/read %) | no (server refuses the new channels/kind until G79/G83) | no |
| F4.4 | Messages — After the event | 225:13978 / 252:40303 | 1440x963 | `/v2/events/[id]/messages` | messages-after | yes (rebuilt as Figma, 11 Dec) | yes | yes (1.22, 0 edges) | yes (1.14, 0 edges; the menu marks Automatic emails on a closed event's Messages page, owner 11 Dec) | yes | waits on deploy (BATCH17 /messages/after) | yes | no |
| F4.5 | Messages — Delivery problems | 225:14626 / 252:40370 | 1440x963 | `/v2/events/[id]/messages/log` (closed event) | log-after | yes (s10: the closed event's log, owner 11 Dec) | yes (Fix per row: address + Resend (registration email + ticket again), Send by email, Try again, Try again → Compose for a message, Leave it; read_in_app optional backend ask) | yes (0.92, 0 edges; mask: the focused address field, decision 5) | yes (1.0, 0 edges) | yes | waits on deploy (deliveries log) | yes | no |
| F4.6 | Messages — Draft from an AI assistant | 252:38135 / 252:40002 | 1440x1258 | `—` | — | no | — | no | no | — | — | no | no |
| F4.7 | Messages — Send an update, by channel | 252:38537 / 252:40222 | 1440x963 | `/v2/events/[id]/messages/update` (from F4.3's Reaches line, ?audience=&message=) | send-update | yes (s10) | yes (GET /updates/reach per channel, batch 13; POST /updates with channels; the title leads the text until the update has a title field, backend ask) | yes (0.71, 0 edges after `--pills` on the picked card's 48px side; masks: 'doors open', the 164/142 counts (F4.3 says 212/177), the focused Message box, owner 11 Dec) | yes (0.68, 0 edges; same masks) | yes | waits on deploy (batch 13 reach/channels); backend ask: update `title` | yes | no |
| F5.1 | Door — Set-up | 227:15418 / 228:16784 | 1440x985 | `/v2/events/[id]/day` | door | yes | yes | yes (1.05, 0 edges; masks: O13 “Change times” and Kiran V.’s “KV” avatar, owner 10 Dec; invited_at shown when sent, asked of backend) | yes (1.0, 0 edges; same) | yes | waits on deploy (O14 open_before_minutes, batch 3; invited_at; BATCH14 test_scans) | yes | no |
| F5.2 | Door — Doors open | 227:16143 / 228:16907 | 1440x1034 | `/v2/events/[id]/day` | door-live | yes | yes | yes (0.66, 0 edges; copy identical: clock 10:16, last complete quarter, scanners caption incl. the owner — owner 11 Dec) | yes (0.63, 0 edges; same) | yes | waits on deploy (backend batch: `again`, `by_door[].lost_tickets`, `by_door[].scanners`, `timing.door_opened_at`; all optional) | yes | no |
| F5.3 | Door — Door mode on a phone | 228:16005 / 228:17012 | 1440x1000 | `—` | — | no | — | no | no | — | — | no | no |
| F5.4 | Door — Report | 228:16130 / 228:17082 | 1440x963 | `/v2/events/[id]/day` | door-report | yes | yes | yes (0.85, 0 edges; masks: Figma slips 17:30 shut/chart end and busiest 09:30, owner 11 Dec) | yes (0.81, 0 edges; same) | yes | waits on deploy (door_opened_at; BATCH14 test_scans) | yes | no |
| F6.1 | Live room — Prepare | 229:17201 / 230:19355 | 1440x963 | `/v2/events/[id]/day/live` | live-prepare | yes | — | no | no | — | — | no | no |
| F6.2 | Live room — Run | 229:17913 / 230:19466 | 1440x1086 | `/v2/events/[id]/day/live` | live-run | yes | — | no | no | — | — | no | no |
| F6.3 | Live room — Nothing on air yet | 230:17784 / 230:19571 | 1440x1036 | `/v2/events/[id]/day/live` | live-empty | yes | — | no | no | — | — | no | no |
| F6.4 | Live room — Results | 230:18658 / 230:19861 | 1440x1004 | `/v2/events/[id]/day/live` | live-results | yes | — | no | no | — | — | no | no |
| F7.1 | Links — No links yet | 231:19421 / 232:22209 | 1440x963 | `/v2/events/[id]/promotion/links` | links-empty | yes | — | no | no | — | — | no | no |
| F7.2 | Links — Links working | 231:20055 / 232:22259 | 1440x963 | `/v2/events/[id]/promotion/links` | links | yes | — | no | no | — | — | no | no |
| F7.3 | Links — Link detail | 231:20770 / 232:22394 | 1440x1003 | `/v2/events/[id]/promotion/links` | links-detail | yes | — | no | no | — | — | no | no |
| F7.4 | Links — New link | 232:20207 / 232:22533 | 1440x963 | `/v2/events/[id]/promotion/links` | links-new | yes | — | no | no | — | — | no | no |
| F7.5 | Links — On the day | 232:20879 / 232:22635 | 1440x1025 | `—` | — | no | — | no | no | — | — | no | no |
| F7.6 | Links — Who each link brought | 232:21519 / 232:22739 | 1440x963 | `—` | — | no | — | no | no | — | — | no | no |
| F8.1 | Tickets — Free event | 234:22445 / 253:41079 | 1440x963 | `/v2/events/[id]/setup/tickets` | tickets-free | yes | yes | yes (1.1; `--pills`: the 'Hidden · own link' tag's 47px bottom run within 1px at 3 points and both sides, s10; mask 0,828,1440,963 card cut, owner 11 Dec) | yes (1.05, 0 edges; same mask) | yes | — | yes | no |
| F8.2 | Tickets — Paid event | 234:23139 / 253:41181 | 1440x969 | `/v2/events/[id]/setup/tickets` | tickets-paid | yes | yes | yes (0.86, 0 edges; mask CLUBMEMBER 125px row, owner 11 Dec) | yes (0.80, 0 edges) | yes | — | yes | no |
| F8.3 | Tickets — Edit ticket type | 236:23004 / 253:41306 | 1440x1029 | `/v2/events/[id]/setup/tickets` | tickets-edit | yes | yes | yes (0.86, 0 edges; masks: 60/37 vs 52/80 data slip, focused Places box, Until slip) | yes (0.86, 0 edges) | yes | — | yes | no |
| F8.4 | Tickets — On the day | 236:23679 / 253:41543 | 1440x963 | `/v2/events/[id]/setup/tickets` | tickets-live | yes | partial | yes (1.05, 0 edges; masks: walk-ins/came vs F5.2, 31 vs 34 left, App Track meta, card cut at 784) | yes (1.0, 0 edges) | yes | yes (door sales per type) | no | no |
| F8.5 | Tickets — Final numbers | 236:24348 / 253:41647 | 1440x963 | `/v2/events/[id]/setup/tickets` | tickets-closed | yes | yes | yes (0.73, 0 edges; mask: 200px show-up bars in a 150 column) | yes (0.71, 0 edges) | yes | — | yes | no |
| F8.6 | Tickets — Where the money goes | 253:39270 / 253:41405 | 1440x1153 | `/v2/events/[id]/setup/tickets` | tickets-money | yes | partial | yes (0.98, 0 edges; F8.2 slips at F8.6 offsets) | yes (0.93, 0 edges) | yes | — | no | no |
| F9.1 | Certificates — Set up before the day | 237:24316 / 253:41755 | 1440x963 | `/v2/events/[id]/closeout/certificates` | certificates | yes | yes (s12: “Not made yet” empty state, Figma’s rule notes, Send-by chips; the after-feedback panel shows only on a server with BATCH9) | yes (1.03, s12, `--pills`) | yes (0.99, 0 edges) | yes | waits on backend deploy | no | no |
| F9.2 | Closeout — Wrap up the day | 237:24935 / 253:41818 | 1440x963 | `/v2/events/[id]/closeout` | closeout-live | yes | yes (s12: “End now” closes every live poll; Thank-you email row from the post-event journey email’s timer and audience; “all N door devices” from optional summary.door_phones) | yes (1.62, 0 edges, s12, frame clock 17:35; mask: “for 7 days” — no reopen window exists, owner question) | yes (1.52, 0 edges; same) | yes | waits on backend deploy; backend ask: door_phones (optional) | no | no |
| F9.3 | Certificates — Ready to issue | 237:25581 / 253:41903 | 1440x963 | `/v2/events/[id]/closeout/certificates` | certificates-issue | yes | yes (s12: the design drawn for a sample guest from batch 12 `sample-preview` — image, “v2 · made 17 Dec”, “Takes about 2 minutes”; placeholder on a server without it) | yes (0.81, s12; `--pills`; O17 Change link approved) | yes (0.76, 0 edges; mask: the sample is the real render, the same in both themes — owner question) | yes | waits on backend deploy (batch 12 sample-preview) | no | no |
| F9.4 | Certificates — Issued | 238:25841 / 253:42039 | 1440x1087 | `/v2/events/[id]/closeout/certificates` | certificates-issued | yes | yes | no (4.16, 55 edges) | no (4.02, 56 edges) | yes | waits on backend deploy | no | no |
| F9.5 | Feedback — Results | 238:26573 / 253:42165 | 1440x963 | `/v2/events/[id]/closeout/feedback` | feedback-results | yes | yes | yes (0.89, 0 edges, s9 run) | yes (0.85, 0 edges) | yes | waits on deploy (choices/quotes/show/export BATCH3 item 21; anonymous quotes BATCH8 item 5) | yes | no |
| F9.6 | Money — After a paid event | 238:27237 / 253:42282 | 1440x963 | `/v2/events/[id]/closeout/money` | money | yes | yes | yes | yes | yes | — (O16 ledger kept) | yes | no |
| F9.7 | Closeout — Guest data | 253:40019 / 253:42404 | 1440x963 | `/v2/events/[id]/closeout/guest-data` | guest-data | yes | yes | no (3.94, 39 edges) | no (5.56, 39 edges) | yes | waits on backend deploy | no | no |
| F10.1 | Automatic emails — Before the event | 240:28180 / 253:42465 | 1440x1325 | `/v2/events/[id]/messages/automatic` | automatic | yes | — | no | no | — | — | no | no |
| F10.2 | Automatic emails — Edit an email | 240:28906 / 253:42592 | 1440x963 | `/v2/events/[id]/messages/automatic/review/[stage]` | email-edit | yes | — | no | no | — | — | no | no |
| F10.3 | Automatic emails — Send to people who missed it | 241:28717 / 253:42708 | 1440x1325 | `/v2/events/[id]/messages/automatic` | automatic-resend | yes | — | no | no | — | — | no | no |
| F10.4 | Automatic emails — On the day | 241:29183 / 253:42995 | 1440x963 | `/v2/events/[id]/messages/automatic` | automatic-live | yes | — | no | no | — | — | no | no |
| F10.5 | Automatic emails — After the event | 241:29810 / 253:43074 | 1440x963 | `/v2/events/[id]/messages/automatic` | automatic-after | yes | — | no | no | — | — | no | no |
| F10.6 | Automatic emails — Credits running low | 253:39655 / 253:42860 | 1440x1409 | `—` | — | no | — | no | no | — | — | no | no |
| F11.1 | ID cards — Get cards ready | 242:30845 / 243:32484 | 1440x963 | `/v2/events/[id]/day/cards` | cards | yes | — | no | no | — | — | no | no |
| F11.2 | ID cards — Printing at the door | 242:31502 / 243:32578 | 1440x971 | `/v2/events/[id]/day/cards` | cards-live | yes | — | no | no | — | — | no | no |
| F11.3 | ID cards — Reprint with a reason | 243:31372 / 243:32692 | 1440x971 | `/v2/events/[id]/day/cards` | cards-again | yes | — | no | no | — | — | no | no |
| F11.4 | ID cards — Card log | 243:31809 / 243:32837 | 1440x963 | `/v2/events/[id]/day/cards` | cards-after | yes | — | no | no | — | — | no | no |
| F12.1 | Details — Draft, getting ready | 244:32977 / 245:34836 | 1440x1511 | `/v2/events/[id]/setup` | setup-draft | yes | — | no | no | — | — | no | no |
| F12.2 | Sign-up form — Questions with conditions | 244:33697 / 245:35010 | 1440x1113 | `/v2/events/[id]/setup/form` | form-draft | yes | — | no | no | — | — | no | no |
| F12.3 | Sign-up form — Editing a question people answered | 245:33527 / 245:35139 | 1440x1207 | `/v2/events/[id]/setup/form` | form-live | yes | — | no | no | — | — | no | no |
| F12.4 | Details — On the day | 245:33979 / 245:35281 | 1440x1579 | `/v2/events/[id]/setup` | setup-live | yes | — | no | no | — | — | no | no |
| F12.5 | Details — After, locked | 245:34404 / 245:35425 | 1440x1593 | `/v2/events/[id]/setup` | setup-closed | yes | — | no | no | — | — | no | no |
| F13.1 | Team & roles — This event’s team | 249:35640 / 253:43136 | 1440x963 | `/v2/events/[id]/setup/team` | team | yes | — | no | no | — | — | no | no |
| F13.2 | Team & roles — Add door volunteers | 249:36339 / 253:43248 | 1440x963 | `/v2/events/[id]/setup/team` | team-add | yes | — | no | no | — | — | no | no |
| F13.3 | Team & roles — Who’s working now | 249:36766 / 253:43538 | 1440x963 | `—` | — | no | — | no | no | — | — | no | no |
| F13.4 | Team & roles — After, access ended | 249:37441 / 253:43651 | 1440x963 | `—` | — | no | — | no | no | — | — | no | no |
| F13.5 | Team & roles — Invite a club to co-host | 253:40640 / 253:43390 | 1440x963 | `/v2/events/[id]/setup/team` | team-cohost | yes | — | no | no | — | — | no | no |
| F14.1 | Swag & merch — Items for this event | 255:41507 / 255:43501 | 1440x963 | `/v2/events/[id]/day/swag` | swag | yes | — | no | no | — | — | no | no |
| F14.2 | Swag & merch — Handing out at the door | 255:42225 / 255:43638 | 1440x963 | `/v2/events/[id]/day/swag` | swag-live | yes | — | no | no | — | — | no | no |
| F14.3 | Swag & merch — Leftovers | 255:42856 / 255:43726 | 1440x963 | `/v2/events/[id]/day/swag` | swag-after | yes | — | no | no | — | — | no | no |
| F15.1 | Posts & share kit — Ready to post | 257:43046 / 257:45189 | 1440x963 | `/v2/events/[id]/promotion` | posts | yes | — | no | no | — | — | no | no |
| F15.2 | Posts & share kit — Editor post waits for approval | 257:43664 / 257:45251 | 1440x1041 | `/v2/events/[id]/promotion` | posts-approval | yes | — | no | no | — | — | no | no |
| F15.3 | Posts & share kit — On the day | 257:43992 / 257:45326 | 1440x963 | `/v2/events/[id]/promotion` | posts-live | yes | — | no | no | — | — | no | no |
| F15.4 | Posts & share kit — Recap | 257:44574 / 257:45374 | 1440x963 | `—` | — | no | — | no | no | — | — | no | no |
| F16.1 | Designs & look — What this event uses | 259:44960 / 259:47078 | 1440x1293 | `/v2/events/[id]/setup/designs` | designs | yes | — | no | no | — | — | no | no |
| F16.2 | Designs & look — Edit the ticket | 259:45640 / 259:47182 | 1440x963 | `—` | — | no | — | no | no | — | — | no | no |
| F16.3 | Designs & look — On the day | 259:46342 / 259:47305 | 1440x1293 | `—` | — | no | — | no | no | — | — | no | no |
| F16.4 | Designs & look — After the event | 259:46706 / 259:47412 | 1440x1295 | `—` | — | no | — | no | no | — | — | no | no |
| F17.1 | Agenda — Sessions and speakers | 269:47044 / 301:61896 | 1440x969 | `/v2/events/[id]/setup/agenda` | agenda | yes | — | no | no | — | — | no | no |
| F17.2 | Agenda — Add a speaker | 269:47836 / 301:62064 | 1440x969 | `/v2/events/[id]/setup/agenda` | agenda-few | yes | — | no | no | — | — | no | no |
| F17.3 | Agenda — Add a session | 301:59993 / 301:62265 | 1440x969 | `/v2/events/[id]/setup/agenda` | agenda-add | yes | — | no | no | — | — | no | no |
| F17.4 | Agenda — Call for talks | 301:60558 / 301:62474 | 1440x1002 | `—` | — | no | — | no | no | — | — | no | no |
| F17.5 | Agenda — Speaker’s link (what the speaker sees) | 301:61288 / 301:62631 | 1440x934 | `—` | — | no | — | no | no | — | — | no | no |
| F17.6 | Agenda — Check a speaker’s details | 301:61356 / 301:62662 | 1440x969 | `—` | — | no | — | no | no | — | — | no | no |
| F17.7 | Agenda — Running late on the day | 269:48371 / 301:62859 | 1440x969 | `/v2/events/[id]/setup/agenda` | agenda-live | yes | — | no | no | — | — | no | no |
| F17.8 | Agenda — Slides and recordings | 269:49093 / 301:62984 | 1440x969 | `—` | — | no | — | no | no | — | — | no | no |
| F18.1 | Devices — Set up before the day | 271:49420 / 271:51403 | 1440x963 | `/v2/events/[id]/day/devices` | devices | yes | — | no | no | — | — | no | no |
| F18.2 | Devices — Health on the day | 271:50070 / 271:51491 | 1440x984 | `/v2/events/[id]/day/devices` | devices-live | yes | — | no | no | — | — | no | no |
| F18.3 | Devices — What the programme screen shows | 271:50763 / 271:51610 | 1440x810 | `—` | — | no | — | no | no | — | — | no | no |
| F18.4 | Devices — After the event | 271:50800 / 271:51650 | 1440x963 | `/v2/events/[id]/day/devices` | devices-after | yes | — | no | no | — | — | no | no |
| F19.1 | Activities — Plan before the day | 280:50971 / 280:53704 | 1440x1045 | `/v2/events/[id]/day/activities` | activities | yes | — | no | no | — | — | no | no |
| F19.2 | Activities — Hackathon is on | 280:51679 / 280:53816 | 1440x975 | `/v2/events/[id]/day/activities` | activities-live | yes | — | no | no | — | — | no | no |
| F19.3 | Activities — Judging | 280:52383 / 280:53932 | 1440x963 | `/v2/events/[id]/day/activities` | activities-judging | yes | — | no | no | — | — | no | no |
| F19.4 | Activities — After the event | 280:53053 / 280:54047 | 1440x963 | `/v2/events/[id]/day/activities` | activities-after | yes | — | no | no | — | — | no | no |
| F20.1 | Results — Set up prizes | 281:53083 / 281:55770 | 1440x963 | `/v2/events/[id]/closeout/results` | results | yes | — | no | no | — | — | no | no |
| F20.2 | Results — While judges score | 281:53729 / 281:55852 | 1440x963 | `—` | — | no | — | no | no | — | — | no | no |
| F20.3 | Results — Ready to publish | 281:54387 / 281:55957 | 1440x1049 | `/v2/events/[id]/closeout/results` | results-placed | yes | — | no | no | — | — | no | no |
| F20.4 | Results — Published | 281:55079 / 281:56080 | 1440x963 | `/v2/events/[id]/closeout/results` | results-shown | yes | — | no | no | — | — | no | no |
| F21.1 | Checklist & report — What’s left | 282:55207 / 282:57670 | 1440x987 | `/v2/events/[id]/closeout` | closeout | yes | — | no | no | — | — | no | no |
| F21.2 | Checklist & report — Event report | 282:55874 / 282:57766 | 1440x990 | `/v2/events/[id]/closeout` | closeout-report | yes | — | no | no | — | — | no | no |
| F21.3 | Checklist & report — Share with partners | 282:56553 / 282:57893 | 1440x990 | `—` | — | no | — | no | no | — | — | no | no |
| F21.4 | Checklist & report — Closed | 282:57023 / 282:58091 | 1440x1044 | `/v2/events/[id]/closeout` | closeout-done | yes | — | no | no | — | — | no | no |
| F22.1 | Create an event — How to start | 283:57268 / 283:59150 | 1440x960 | `/v2/events/new` | new-event | yes | — | no | no | — | — | no | no |
| F22.2 | Create an event — Basics | 283:57334 / 283:59201 | 1440x960 | `/v2/events/new` | — | no | — | no | no | — | — | no | no |
| F22.3 | Create an event — Review | 283:57436 / 283:59282 | 1440x960 | `/v2/events/new` | — | no | — | no | no | — | — | no | no |
| F22.4 | Publish — Check and publish | 283:57533 / 283:59349 | 1440x963 | `/v2/events/[id]` | — | no | — | no | no | — | — | no | no |
| F22.5 | Cancel — Cancel the event | 283:57948 / 283:59487 | 1440x1002 | `—` | — | no | — | no | no | — | — | no | no |
| F22.6 | Duplicate — Copy for next time | 283:58364 / 283:59629 | 1440x1044 | `/v2/events/[id]` | — | no | — | no | no | — | — | no | no |
| F22.7 | Reopen — Reopen closeout | 283:58787 / 283:59783 | 1440x1044 | `/v2/events/[id]/closeout` | — | no | — | no | no | — | — | no | no |
| F23.1 | States — Loading (skeleton) | 285:59443 / 285:63063 | 1440x1005 | `(all)` | — | no | — | no | no | — | — | no | no |
| F23.2 | States — Couldn’t save | 285:60062 / 285:63153 | 1440x963 | `(all)` | — | no | — | no | no | — | — | no | no |
| F23.3 | States — Offline on the day | 285:60689 / 285:63215 | 1440x963 | `(all)` | — | no | — | no | no | — | — | no | no |
| F23.4 | States — Something broke on our side | 285:61310 / 285:63296 | 1440x963 | `(all)` | state-error | yes | — | no | no | — | — | no | no |
| F23.5 | States — No access (Editor opens Money) | 285:61866 / 285:63323 | 1440x963 | `(all)` | state-no-access | yes | — | no | no | — | — | no | no |
| F23.6 | States — Read-only (co-host club) | 285:62443 / 285:63359 | 1440x963 | `/v2/events/[id]` | — | no | — | no | no | — | — | no | no |
| F24.1 | Door mode — When a scan isn’t a yes | 286:62285 / 286:62594 | 1440x1000 | `/gate/[id]` | — | no | — | no | no | — | — | no | no |
| F24.2 | Door mode — Offline and back online | 286:62436 / 286:62637 | 1440x1000 | `/gate/[id]` | — | no | — | no | no | — | — | no | no |
| F25.1 | Phone — Event on the day | 287:62445 / 287:63024 | 1440x1000 | `/v2/events/[id]` | event-live | yes | — | no | no | — | — | no | no |
| F25.2 | Tablet — Overview on the day (menu folds into a switcher) | 287:62792 / 287:63142 | 1180x963 | `—` | — | no | — | no | no | — | — | no | no |
| F26.1 | Guests — Waitlist | 288:63080 / 288:65482 | 1440x963 | `/v2/events/[id]/guests` | waitlist | yes | — | no | no | — | — | no | no |
| F26.2 | Guests — Refund or move a guest | 288:63748 / 288:65578 | 1440x963 | `/v2/events/[id]/guests` | refund | yes | — | no | no | — | — | no | no |
| F26.3 | Guests — Refund on its way (undo) | 288:64365 / 288:65678 | 1440x963 | `/v2/events/[id]/guests` | refunded | yes | — | no | no | — | — | no | no |
| F26.4 | Guests — Transfer a ticket | 288:64425 / 288:65745 | 1440x963 | `—` | — | no | — | no | no | — | — | no | no |
| F26.5 | Guests — Refund requests after the event | 288:64851 / 288:65838 | 1440x963 | `—` | — | no | — | no | no | — | — | no | no |
| F27.1 | Features — Pick what this event uses | 291:53025 / 291:54904 | 1440x1215 | `/v2/events/[id]/setup/features` | features | yes | — | no | no | — | — | no | no |
| F27.2 | Features — Paid tickets need payments first | 291:53647 / 291:55010 | 1440x1215 | `/v2/events/[id]/setup/features` | features-paid | yes | — | no | no | — | — | no | no |
| F27.3 | Features — Locked while doors are open | 291:54278 / 291:55120 | 1440x1215 | `—` | — | no | — | no | no | — | — | no | no |
| F28.1 | Guest posters — Guests spread the word | 292:54300 / 292:55469 | 1440x996 | `/v2/events/[id]/promotion/posters` | posters | yes | — | no | no | — | — | no | no |
| F28.2 | Guest posters — “I was there” | 292:54912 / 292:55583 | 1440x963 | `/v2/events/[id]/promotion/posters` | posters-closed | yes | — | no | no | — | — | no | no |
| F29.1 | Delivery log — Problems first | 292:55651 / 292:57211 | 1440x963 | `/v2/events/[id]/messages/log` (before/on the day) | log (event 202, 14 Dec) | yes | — | no (6.17; needs the F29 layout: no KPI row, channel chips) | no (7.63) | — | — | no | no |
| F29.2 | Delivery log — Fix and resend | 292:56258 / 292:57296 | 1440x963 | `/v2/events/[id]/messages/log` (before/on the day) | log-fix (event 202) | yes | — | no (49) | no (20.6) | — | — | no | no |
| F29.3 | Delivery log — Sending right now | 292:56649 / 292:57413 | 1440x963 | `/v2/events/[id]/messages/log` | log-sending | yes | — | no | no | — | — | no | no |
| F30.1 | Notifications — grouped by event | 293:56331 / 293:56978 | 1440x975 | `(shell)` | bell | yes | — | no | no | — | — | no | no |
| F30.2 | Switch event or club — from the breadcrumb | 293:56501 / 293:57130 | 1440x975 | `(shell)` | — | no | — | no | no | — | — | no | no |
| F30.3 | Search everything — ⌘K | 293:56658 / 293:57278 | 1440x975 | `(shell)` | — | no | — | no | no | — | — | no | no |
| F30.4 | Help for this page | 293:56821 / 293:57437 | 1440x975 | `(shell)` | — | no | — | no | no | — | — | no | no |
| F31.1 | Money — Overview | 616:93410 / 616:94718 | 1440x1436 | `/v2/money` | — | no | — | no | no | — | — | no | no |
| F31.2 | Money — Ledger | 616:93873 / 616:94916 | 1440x1029 | `/v2/money` | — | no | — | no | no | — | — | no | no |
| F31.3 | Money — Add to the ledger | 616:94263 / 616:95043 | 1440x1029 | `/v2/money` | — | no | — | no | no | — | — | no | no |
| F32.1 | Sponsors — None yet | 302:61757 / 302:65341 | 1440x963 | `/v2/events/[id]/setup/sponsors` | sponsors-empty | yes | — | no | no | — | — | no | no |
| F32.2 | Sponsors — By tier | 302:62354 / 302:65404 | 1440x999 | `/v2/events/[id]/setup/sponsors` | sponsors | yes | — | no | no | — | — | no | no |
| F32.3 | Sponsors — Add a sponsor | 302:63056 / 302:65557 | 1440x999 | `/v2/events/[id]/setup/sponsors` | sponsors-add | yes | — | no | no | — | — | no | no |
| F32.4 | Sponsors — Tiers and what each gets | 302:63575 / 302:65752 | 1440x999 | `—` | — | no | — | no | no | — | — | no | no |
| F32.5 | Sponsors — On the day | 302:64058 / 302:65947 | 1440x963 | `—` | — | no | — | no | no | — | — | no | no |
| F32.6 | Sponsors — After the event | 302:64671 / 302:66017 | 1440x963 | `—` | — | no | — | no | no | — | — | no | no |
| F33.1 | People — Followers | 294:58269 / 303:66235 | 1440x1024 | `/v2/people` | people | yes | — | no | no | — | — | no | no |
| F33.2 | People — Speakers | 303:64734 / 303:66323 | 1440x1024 | `/v2/people/speakers` | people-speakers | yes | — | no | no | — | — | no | no |
| F33.3 | People — Speaker profile | 303:65118 / 303:66433 | 1440x1024 | `/v2/people/speakers` | people-speaker | yes | — | no | no | — | — | no | no |
| F33.4 | People — Partners | 303:65516 / 303:66572 | 1440x1024 | `/v2/people/partners` | people-partners | yes | — | no | no | — | — | no | no |
| F33.5 | People — Past guests | 303:65896 / 303:66681 | 1440x1024 | `/v2/people/past` | people-past | yes | — | no | no | — | — | no | no |
| F34.1 | Inbox — WhatsApp and email together | 294:58650 / 304:66698 | 1440x1024 | `/v2/inbox` | inbox | yes | — | no | no | — | — | no | no |
| F34.2 | Inbox — Connect WhatsApp | 304:66155 / 304:66762 | 1440x1024 | `/v2/inbox` | inbox-none | yes | — | no | no | — | — | no | no |
| F34.3 | Inbox — All caught up | 304:66408 / 304:66787 | 1440x1024 | `/v2/inbox` | inbox-empty | yes | — | no | no | — | — | no | no |
| F35.1 | Posts & templates — Posts | 294:58986 / 304:68070 | 1440x1024 | `/v2/posts` | club-posts | yes | — | no | no | — | — | no | no |
| F35.2 | Posts & templates — New post | 304:66842 / 304:68126 | 1440x1024 | `/v2/posts` | posts-new | yes | — | no | no | — | — | no | no |
| F35.3 | Posts & templates — Edit an email template | 304:67171 / 304:68216 | 1440x1024 | `/v2/posts/emails` | posts-emails | yes | — | no | no | — | — | no | no |
| F35.4 | Posts & templates — Merch | 304:67431 / 304:68263 | 1440x1024 | `/v2/posts/merch` | posts-merch | yes | — | no | no | — | — | no | no |
| F35.5 | Posts & templates — Add a merch item | 304:67720 / 304:68337 | 1440x1024 | `/v2/posts/merch` | — | no | — | no | no | — | — | no | no |
| F36.1 | Grow — Overview | 295:58771 / 305:70279 | 1440x1024 | `/v2/grow` | grow-overview | yes | — | no | no | — | — | no | no |
| F36.2 | Grow — Links | 305:68241 / 305:70399 | 1440x1024 | `/v2/grow/links` | grow-links | yes | — | no | no | — | — | no | no |
| F36.3 | Grow — Discount codes | 305:68611 / 305:70481 | 1440x1024 | `/v2/grow/codes` | grow-codes | yes | — | no | no | — | — | no | no |
| F36.4 | Grow — Confirm a free-ticket code | 305:68935 / 305:70535 | 1440x1024 | `/v2/grow/codes` | — | no | — | no | no | — | — | no | no |
| F36.5 | Grow — Website | 305:69215 / 305:70614 | 1440x1024 | `/v2/grow/website` | grow-website | yes | — | no | no | — | — | no | no |
| F36.6 | Grow — Social | 305:69575 / 305:70697 | 1440x1024 | `/v2/grow/social` | grow-social | yes | — | no | no | — | — | no | no |
| F36.7 | Grow — Templates | 305:69938 / 305:70761 | 1440x1024 | `/v2/grow/templates` | grow-templates | yes | — | no | no | — | — | no | no |
| F37.1 | Settings — Club profile | 295:59170 / 307:72309 | 1440x1041 | `/v2/settings` | settings-profile | yes | — | no | no | — | — | no | no |
| F37.2 | Settings — People & roles | 306:70199 / 307:72383 | 1440x1024 | `/v2/settings/people` | settings-people | yes | — | no | no | — | — | no | no |
| F37.3 | Settings — Your account | 306:70570 / 307:72513 | 1440x1024 | `/v2/settings/account` | settings-account | yes | — | no | no | — | — | no | no |
| F37.4 | Settings — Plan & messages | 306:70869 / 307:72592 | 1440x1024 | `/v2/settings/plan` | settings-plan | yes | — | no | no | — | — | no | no |
| F37.5 | Settings — Payments | 307:71171 / 307:72681 | 1440x1024 | `/v2/settings/payments` | settings-payments | yes | — | no | no | — | — | no | no |
| F37.6 | Settings — Integrations | 307:71444 / 307:72757 | 1440x1024 | `/v2/settings/integrations` | settings-integrations | yes | — | no | no | — | — | no | no |
| F37.7 | Settings — AI assistants | 307:71735 / 307:72831 | 1440x1024 | `/v2/settings/ai` | settings-ai | yes | — | no | no | — | — | no | no |
| F37.8 | Settings — Help | 307:72016 / 307:72911 | 1440x1024 | `/v2/settings/help` | settings-help | yes | — | no | no | — | — | no | no |
| F38.1 | Sign in — Email | 310:72380 / 310:72858 | 1440x1024 | `/login` | auth-login | yes | — | no | no | — | — | no | no |
| F38.2 | Sign in — Password | 310:72437 / 310:72895 | 1440x1024 | `/login` | — | no | — | no | no | — | — | no | no |
| F38.3 | Sign in — Wrong password | 310:72493 / 310:72930 | 1440x1024 | `/login` | — | no | — | no | no | — | — | no | no |
| F38.4 | Sign in — Two-factor code | 310:72549 / 310:72965 | 1440x1024 | `/login` | — | no | — | no | no | — | — | no | no |
| F38.5 | Sign in — Pick a club | 310:72606 / 310:73010 | 1440x1024 | `/login` | — | no | — | no | no | — | — | no | no |
| F38.6 | Forgot password — Check your email | 310:72667 / 310:73055 | 1440x1024 | `/forgot-password` | auth-forgot | yes | — | no | no | — | — | no | no |
| F38.7 | Forgot password — Set a new one | 310:72718 / 310:73086 | 1440x1024 | `/login` | — | no | — | no | no | — | — | no | no |
| F38.8 | Sign in — Signed out, work saved | 310:72769 / 310:73122 | 1440x1024 | `/login` | — | no | — | no | no | — | — | no | no |
| F38.9 | Sign in — Phone | 310:72827 / 310:73159 | 390x844 | `/login` | — | no | — | no | no | — | — | no | no |
| F39.1 | Sign up — Create your account | 311:72564 / 311:73371 | 1440x1024 | `/signup` | auth-signup | yes | — | no | no | — | — | no | no |
| F39.2 | Sign up — Check your email | 311:72636 / 311:73414 | 1440x1024 | `/signup` | — | no | — | no | no | — | — | no | no |
| F39.3 | Sign up — Code expired | 311:72694 / 311:73458 | 1440x1024 | `/signup` | — | no | — | no | no | — | — | no | no |
| F39.4 | Sign up — What brings you here | 311:72747 / 311:73503 | 1440x1024 | `/signup` | — | no | — | no | no | — | — | no | no |
| F39.5 | Start a club — Your club | 311:72794 / 311:73534 | 1440x1024 | `/signup` | — | no | — | no | no | — | — | no | no |
| F39.6 | Start a club — Verify | 311:72871 / 311:73574 | 1440x1024 | `/signup` | — | no | — | no | no | — | — | no | no |
| F39.7 | Start a club — First look while we check | 311:72955 / 311:73613 | 1440x1024 | `/signup` | — | no | — | no | no | — | — | no | no |
| F39.8 | Invite — Accept and join | 311:73267 / 311:73636 | 1440x1024 | `/signup` | — | no | — | no | no | — | — | no | no |
| F39.9 | Invite — Link has ended | 311:73331 / 311:73679 | 1440x1024 | `/signup` | — | no | — | no | no | — | — | no | no |
| F40.1 | Announcements — Sent | 617:94748 / 617:97300 | 1440x1024 | `—` | — | no | — | no | no | — | — | no | no |
| F40.2 | Announcements — New announcement | 617:95074 / 617:97383 | 1440x1024 | `—` | — | no | — | no | no | — | — | no | no |
| F40.3 | Threads — Club posts to followers | 617:95431 / 617:97494 | 1440x1494 | `—` | — | no | — | no | no | — | — | no | no |
| F40.4 | WhatsApp — Broadcasts | 617:95829 / 617:97604 | 1440x1024 | `—` | — | no | — | no | no | — | — | no | no |
| F40.5 | WhatsApp — New broadcast | 617:96180 / 617:97702 | 1440x1024 | `—` | — | no | — | no | no | — | — | no | no |
| F40.6 | WhatsApp — Templates | 617:96573 / 617:97841 | 1440x1024 | `—` | — | no | — | no | no | — | — | no | no |
| F40.7 | WhatsApp — New template | 617:96918 / 617:97933 | 1440x1024 | `—` | — | no | — | no | no | — | — | no | no |
| F41.1 | Inbox — Set up the club’s address | 618:97648 / 619:99780 | 1440x1024 | `—` | — | no | — | no | no | — | — | no | no |
| F41.2 | Inbox — Mail settings | 618:97903 / 619:99814 | 1440x1024 | `—` | — | no | — | no | no | — | — | no | no |
| F41.3 | Settings — WhatsApp number | 618:98166 / 619:99849 | 1440x1260 | `—` | — | no | — | no | no | — | — | no | no |
| F41.4 | Settings — Connect a WhatsApp number | 618:98471 / 619:99931 | 1440x1446 | `—` | — | no | — | no | no | — | — | no | no |
| F41.5 | Settings — Security | 619:98362 / 619:99974 | 1440x1363 | `—` | — | no | — | no | no | — | — | no | no |
| F41.6 | Security — Turn on two-factor | 619:98763 / 619:100106 | 1440x1363 | `—` | — | no | — | no | no | — | — | no | no |
| F41.7 | Security — Recovery codes | 619:99388 / 619:100486 | 1440x1363 | `—` | — | no | — | no | no | — | — | no | no |
| F42.1 | Events — season strip and what’s waiting on you | 620:100259 / 620:100958 | 1440x1499 | `/v2/events` | events | yes | yes | yes (1.03, copy identical) | yes (0.94) | yes | waits on deploy (`doors_open[].door`, BATCH8 item 12; BATCH2; O26 role_line BATCH6 E6) | yes | no |
| F42.2 | Events — invitations, past included | 620:100653 / 620:101035 | 1440x1139 | `—` | — | no | — | no | no | — | — | no | no |
| F43.1 | Quest — Tasks, milestones and rewards | 624:103435 / 624:105722 | 1440x1121 | `/v2/events/[id]/day/activities` | — | no | — | no | no | — | — | no | no |
| F43.2 | Quest — Add a task | 624:104032 / 624:105888 | 1440x1121 | `/v2/events/[id]/day/activities` | — | no | — | no | no | — | — | no | no |
| F43.3 | Quest — Milestone and reward | 624:104608 / 624:106099 | 1440x1121 | `/v2/events/[id]/day/activities` | — | no | — | no | no | — | — | no | no |
| F43.4 | Quest — On the day: stations and progress | 624:105130 / 624:106305 | 1440x1127 | `/v2/events/[id]/day/activities` | — | no | — | no | no | — | — | no | no |
| F44.1 | Games — Hero Cards set-up | 625:103437 / 625:105443 | 1440x1109 | `/v2/events/[id]/day/activities` | — | no | — | no | no | — | — | no | no |
| F44.2 | Games — Scavenger Hunt is live | 625:103989 / 625:105571 | 1440x1024 | `/v2/events/[id]/day/activities` | — | no | — | no | no | — | — | no | no |
| F44.3 | Games — Add a QR point | 625:104514 / 625:105686 | 1440x1024 | `/v2/events/[id]/day/activities` | — | no | — | no | no | — | — | no | no |
| F44.4 | Games — Shared look and venue screen | 625:104951 / 625:105820 | 1440x1024 | `/v2/events/[id]/day/activities` | — | no | — | no | no | — | — | no | no |
| F45.1 | Store — Orders to hand over | 626:105383 / 626:106908 | 1440x1024 | `/v2/events/[id]/day/swag` | — | no | — | no | no | — | — | no | no |
| F45.2 | Store — Settle an oversold order | 626:105955 / 626:107057 | 1440x1024 | `/v2/events/[id]/day/swag` | — | no | — | no | no | — | — | no | no |
| F45.3 | Store — Choose items for this event | 626:106438 / 626:107234 | 1440x1024 | `/v2/events/[id]/day/swag` | — | no | — | no | no | — | — | no | no |
| F46.1 | Sign-up form — What this edit changes | 627:106769 / 627:108909 | 1440x1024 | `—` | — | no | — | no | no | — | — | no | no |
| F46.2 | Sign-up form — Before you save | 627:107245 / 627:108970 | 1440x1024 | `—` | — | no | — | no | no | — | — | no | no |
| F46.3 | Guest list — Saved, ask the people already signed up? | 627:107570 / 627:109044 | 1440x1024 | `—` | — | no | — | no | no | — | — | no | no |
| F46.4 | Guest list — Ask for missing answers | 627:108026 / 627:109123 | 1440x1024 | `—` | — | no | — | no | no | — | — | no | no |
| F46.5 | Messages — Tracking the ask | 627:108422 / 627:109255 | 1440x1024 | `—` | — | no | — | no | no | — | — | no | no |
| F47.1 | Details — Interests, label and contact | 628:108970 / 628:110138 | 1440x1024 | `/v2/events/[id]/setup` | — | no | — | no | no | — | — | no | no |
| F47.2 | Details — Interests | 628:109416 / 628:110193 | 1440x1024 | `/v2/events/[id]/setup` | — | no | — | no | no | — | — | no | no |
| F47.3 | Details — Who to ask | 628:109792 / 628:110283 | 1440x1024 | `/v2/events/[id]/setup` | — | no | — | no | no | — | — | no | no |
| F48.1 | Kiosk — Ready to scan | 630:110344 / — | 1194x834 | `/kiosk` | — | no | — | no | no | — | — | no | no |
| F48.2 | Kiosk — Welcome in, card printing | 630:110657 / — | 1194x834 | `/kiosk` | — | no | — | no | no | — | — | no | no |
| F48.3 | Kiosk — Refused: not paid | 630:110690 / — | 1194x834 | `/kiosk` | — | no | — | no | no | — | — | no | no |
| F48.4 | Kiosk — Staff PIN | 630:110721 / — | 1194x834 | `/kiosk` | — | no | — | no | no | — | — | no | no |
| F48.5 | Kiosk — Staff mode | 630:110769 / — | 1194x834 | `/kiosk` | — | no | — | no | no | — | — | no | no |
| F48.6 | Kiosk — Not paired | 630:110814 / — | 1194x834 | `/kiosk` | — | no | — | no | no | — | — | no | no |
| F49.1 | Present — Scan to join | 630:110834 / — | 1920x1080 | `/present/[id]` | — | no | — | no | no | — | — | no | no |
| F49.2 | Present — Quiz lobby | 630:111176 / — | 1920x1080 | `/present/[id]` | — | no | — | no | no | — | — | no | no |
| F49.3 | Present — Question open | 630:111517 / — | 1920x1080 | `/present/[id]` | — | no | — | no | no | — | — | no | no |
| F49.4 | Present — Leaderboard | 630:111881 / — | 1920x1080 | `/present/[id]` | — | no | — | no | no | — | — | no | no |
| F49.5 | Present — That’s the quiz | 630:111916 / — | 1920x1080 | `/present/[id]` | — | no | — | no | no | — | — | no | no |
| F50.1 | Phone check-in — Your name | 631:110379 / 631:110592 | 390x844 | `/s/[token]` | — | no | — | no | no | — | — | no | no |
| F50.2 | Phone check-in — Code from your email | 631:110413 / 631:110615 | 390x844 | `/s/[token]` | — | no | — | no | no | — | — | no | no |
| F50.3 | Phone check-in — Check me in | 631:110458 / 631:110649 | 390x844 | `/s/[token]` | — | no | — | no | no | — | — | no | no |
| F50.4 | Phone check-in — You’re in, card printing | 631:110495 / 631:110681 | 390x844 | `/s/[token]` | — | no | — | no | no | — | — | no | no |
| F50.5 | Phone check-in — Two people share the name | 631:110523 / 631:110700 | 390x844 | `/s/[token]` | — | no | — | no | no | — | — | no | no |
| F50.6 | Phone check-in — Can’t check in here | 631:110563 / 631:110731 | 390x844 | `/s/[token]` | — | no | — | no | no | — | — | no | no |

## Owner decisions needed

**Pass rule (owner, 9 Dec, all products):** every box edge ±1px, exact colours, identical copy, mean ≤ 2.0; text-width drift up to 2px along a long line is allowed (QUALITY_BAR_PIXEL §5).

Decided by the owner (8 Dec): O1 follow Figma (a grey "Live", "Selling" labels) · O2 KEEP the one-line status hint under each event row (needs per-row data) · O3 pager only when there is more than one page (stands) · O4 all-time sources, labelled "All time" (a deliberate difference from Figma) · O5 build the "volunteers confirmed" and "reminder scheduled" to-dos (backend fields below; the frontend is ready) · O6 "of 120 places" (stands).

| # | Screen | Question | Default taken meanwhile |
|---|---|---|---|
| O1 | F42.1 | ~~Neutral "Live" / "Selling" badges or the stages used elsewhere?~~ **Decided: follow Figma.** | Done (grey Live / Selling on rows) |
| O2 | F42.1 | ~~Drop the per-row signal line?~~ **Decided: keep it.** Needs per-row data (see Waits on backend) | Done: one line from the list `hint` (BATCH2), waits on deploy |
| O3 | F42.1 | ~~Pager footer when everything fits?~~ **Decided: only with more than one page.** | Done |
| O4 | F1.2 | ~~30 days or all time?~~ **Decided: all time, labelled "All time".** | Done |
| O5 | F1.2 | ~~Build volunteers / reminder to-dos?~~ **Decided: yes.** Frontend reads `summary.volunteers {needed, confirmed}` and `summary.reminder {scheduled_at}` (optional; rows appear when the API sends them) | Waits on backend |
| O6 | F1.2 | ~~"of 120 places · no cap"?~~ **Decided: "of 120 places".** | Done |
| O7 | F1.5 | **Decided 8 Dec: Copy Figma exactly.** "Who was told" rows in the frame squeeze the text to ~40px ("120 of 120 sent · 2 boun ced", rows 143/89 tall): an auto-layout slip? | Rows laid out like every other task row (text full width, tag + action after it); rows 111/71 |
| O9 | F2.x | **Decided 8 Dec: Keep the switcher (approved diff).** The top bar adds a chevron after the event name (switch to another event); Figma has none. Keep the switcher? | Kept |
| O10 | F2.1 | **Decided 8 Dec: Drop the chip; guest list stays confirmed-only (approved diff).** Figma has a "Confirmed 141" chip next to "Everyone 182". The guest list only holds confirmed guests (people under review are in the review queue), so "Confirmed" would equal "Everyone". Drop it, or make Everyone include people under review? | Not drawn; "Waiting for review" links to the queue |
| O11 | F8.x | **Decided 8 Dec: Keep the extra panels below Figma's (approved diff).** Paid frames (F8.2, F8.6) have no "Total places" / "Who gets a ticket" panels and F8.1 has no waitlist; the product sets those there. Drop them from these states (where else?) or keep? | Kept below the frame's panels |
| O12 | F8.2/F8.6 | **Decided 8 Dec: Copy Figma exactly.** The CLUBMEMBER discount row is 125 tall (a 100px spacer): auto-layout slip? | Rows 53 like the others |
| O8 | V1 vs F1.4 | **Decided 8 Dec: F1.4 replaces V1.** V1 (3678 tall, the older closed overview with Networking etc.) and F1.4 draw the same route and state differently. Is V1 superseded by F1.4? | F1.4 is built; V1's extra panels (networking, arrivals) live on Closeout › Report |
| O13 | F5.1 | **Decided 8 Dec: One setting: opens __ min before · shuts __ min after, default 30/30 (backend).** Figma has no "Shuts after the end" control under "Opens and shuts itself" (only its caption says "30 min after the end"). Where does a club change it? **Placement decided 10 Dec: the "Change times" link stays in the door panel's header; approved difference, masked in `pixel_masks.txt`.** | Built behind “Change times” |
| O14 | F5.1 | ~~Figma opens the door at 08:30 for a 09:00 start; the product opens it a day before the start. Which is right?~~ **Decided: the door opens a per-event number of minutes before the start, default 30 (backend batch 3). Built as "Opens before the start" under "Opens and shuts itself"; waits on deploy.** | Kept the product rule |
| O15 | F5.4 | **Decided 8 Dec: Copy Figma exactly ('scans' on row 1 only).** "Who ran the door" shows "scans" only on the first row ("256 scans · 89%", then "18 · 6%"). Slip? | "scans" on every row |
| O16 | F9.6 | ~~Figma's Money is a payout statement (Sold / Taken off / To your account, fees, a payout row with status, by ticket type, GST note); ours is a club ledger (came in / went out / left, merch, logged costs, how people paid). Clubs take money in their own Razorpay, so there is no platform payout. Which one?~~ **Decided: keep the club ledger. The layout difference is approved and masked in the pixel check.** | Kept the ledger; amounts in sans like Figma |
| O17 | F9.3 | **Decided 8 Dec: Chosen rule + a 'Change' link opening the 3 rules.** Ready-to-issue shows only the chosen rule ("Everyone who checked in"). Where does a club pick another rule there? | Built 10 Dec: the chosen rule card + a header “Change” link (a copy difference Figma lacks, decided by the owner); F9.3 4.12 → 2.53 |
| O18 | F9.5 | **Decided 8 Dec: Build all of Figma: multi-choice, name+session, club-page reviews switch, Download CSV (backend).** Figma shows multi-choice results (Best parts / What to fix), names + session under each quote, and an "On the club page · show chosen reviews" switch; the header action is "Download CSV". | Built 10 Dec: choice panels, quotes, club-page switch, Download CSV (BATCH3 item 21, waits on deploy). Names under quotes follow BATCH8 item 5 (only when the guest shared one); session stays. F9.5 4.07 → 1.09, 0 edges |
| O19 | F4.2 | ~~Figma's audiences are Everyone registered / Confirmed / Waiting for review / Not in yet; the product sends to everyone, inside, or not in yet (the last two on the event day). Add "Confirmed" and "Waiting for review" (backend audience values)?~~ **Decided: add Figma's "Confirmed" and "Waiting for review" (backend batch 3 audience values). Built; waits on deploy (email only: the app push has no such audience).** | Product's audiences |
| O20 | F1.2 | **Decided 8 Dec: Copy Figma exactly in preview data; live numbers stay real.** Figma's "+23 this week" and "today · 25" don't match its own chart (the last 7 bars add up to far more), and the chart starts 30 Nov for a 14-day window ending 14 Dec. Slip? | Numbers come from the data |
| O21 | F9.x | **Decided 8 Dec: Add an 'Ended' stage between Live and Closed.** Every closeout frame's header shows an amber "Ended" badge with "Finish closeout": a stage between Live and Closed that the product doesn't have (ours: Upcoming/Live/Closed). Add it (ended, not closed)? | Not built; it is the main dark-header diff on F9.x |
| O22 | F3.1 | **Decided 9 Dec: BUILD decide-then-send** — confirm/decline stays private until the club presses "Send outcomes" (backend contract in BATCH4; FE optional until deployed, then "waits on deploy"). Was: Figma's note reads "Decide now, tell people later — decisions stay private until you send outcomes, so you can change your mind" (with F3.3 "Decided, ready to notify"). The product sends the ticket the moment a person is confirmed. Copying the line would describe behaviour we don't have. Build Figma's decide-then-send model (backend), or keep the product's note (approved diff)? | Product note kept, drawn in Figma's box (link border); the only text left between F3.1 and its frame |
| O23 | F3.1 | **Decided 9 Dec: ADD answer search;** placeholder "Name, email or answer" (backend adding it). Was: Figma's search says "Name, email or answer"; the review search (approvals `_search`) matches name, email and phone, not answers. Add answer search (backend) or keep "Name, email or phone"? | "Name, email or phone" |
| O24 | F1.2 | **Decided 9 Dec: preview fixtures carry Figma's caption numbers and Figma's bar heights as independent values; live data stays real.** Built: `FIGMA_FIGURES` (week 23, today 25, pace ~210) through `PreviewFiguresContext` (dc/preview/figures.tsx, provided only by /dc-preview); bars = Figma's heights. | Done |
| O25 | F1.1 | **Built against BATCH6 E5 (waits on deploy).** The draft card shows `/events/info` `short_url` (wraps after each "/" like Figma). Left for the owner: the API answers `short_url` on the API host (`api.myotherapp.in/e/…`, three lines on the card); Figma’s `myotherapp.in/e/…` needs the site’s own `/e/[slug]` redirect and `short_url` pointed at the site. Preview carries Figma’s address. **Decided 8 Dec: the backend moves `short_url` to the site host (batch 8)**, so the card reads Figma’s `myotherapp.in/e/…` once batch 8 deploys. | `/events/{slug}` before deploy |
| O26 | F42.1 (every club-level page) | **Built: team names (BATCH6 E6, waits on deploy).** The sidebar shows `/me` `role_line` ("Owner · Core team"); Settings › People has a Teams panel and per-member moves. | API role label until deploy |
| O27 | F3.4 | **Decided 8 Dec (owner, “copy Figma exactly”): no masks.** Preview fixtures carry Figma’s sample numbers (sidebar Guest list 182, Review queue 41) as independent values, like O24; live data stays real. Was: Figma's sidebar shows Guest list 182 and Review queue 41 while the page says 3 still waiting and 158 confirmed (other frames of the same event show 389). | real counts until the fixtures carry Figma’s numbers |

## Log

### F42.1 Events — season strip and what's waiting on you (8 Dec)

- Built the season strip (Upcoming · next event + co-hosted, Registered of places, Collected + still owed, Waiting on you) and the Waiting-on-you panel (Now / Review / Closing / Attendance / Draft, each with its one action) from `GET /clubs/events/figures`; actions go to /v2 pages (review queue, promotion links, guests, setup); "Open gate" stays the full-screen `/gate/{id}`.
- Rows per F42.1: host line ("Hosted by A and B", "Co-hosted with A"), "Venue not set", figures Views · Registered · Collected (Checked in while live; Confirmed · Checked in after), chevron only with the row menu swapped in on hover/focus; groups by calendar (Today, This week, This month, Later); 24px rhythm between eyebrows and rows; full-width line under the tabs.
- Q5 fixed: the subtitle no longer adds up the 20 rows on screen; it uses server figures only ("4 upcoming · 612 registered · ₹2,34,000 collected · 9 past").
- Shared (packages/dc): Panel Header 50px with a meta (was 51); Theme Toggle glyph solid (Figma 134:110); DcTabs/DcSegmented arrow-key roving focus (R2, minus tabpanel).
- Pixel: preview `events-season` at 1440×1499; every box within 1px of the frame once the missing detail lines are accounted for; text widths within 1px; dark surfaces identical. Light mean diff 2.48 / dark 2.27 on the top 560px (rasterisation + the items below). Baselines `e2e/__screenshots__/F42-1-events-season-{light,dark}.png`.
- **Waits on backend:** the attention refs carry only id/name/at, so the second line of "Doors are open" (door + checked in so far), "Closing" (N of M places taken) and "Draft" (what's missing) can't be drawn — each row is 4px short (61 vs 57). Needs a `detail` (or the counts) on each attention item in `/clubs/events/figures`. Also the past tab's totals (confirmed, checked in, turnout across every past event) need fields on the same endpoint. Not in CLUBS_V2_SCALE.md yet.
- Fixture dates follow the frozen clock (Sat 12 Dec 2026), so weekdays/dates differ from the frame's sample data (not counted as drift).

### F1.2 Overview — Published (8 Dec)

- Needs-attention rows are Figma's Closeout Task (410:95197): bordered rows 71 tall, 14px gaps, tag in a 110 slot and action in a 130 slot; the review row says "Oldest has waited N days".
- "Waiting for review" KPI has no ↗ (card 138 as in the frame); the chart's label is "on pace for ~N" (last week's daily average carried to the day).
- Shared: Panel Header is 50 with a two-line eyebrow too (py 10; was 53 on "Where sign-ups come from"); event menu Closeout icon = check in a circle.
- Pixel: every panel within 1px (needs attention 436/487, sources 262, chart 718 vs 721 only because the fixture has 1 task, not 3); light mean 1.91, dark 1.88. Remaining: fixture data (dates, counts, club-login account row) and O4–O6.
- Working: every action is /v2 (review queue, delivery log, guests, setup); no old links. Scale: the summary endpoint, no lists.


### F1.x Event › Overview, every stage (8 Dec)

- Shared (packages/dc): `DcTaskRow`, Figma's Closeout Task (71 tall, tag in a 110 slot, action in 130) for every checklist and Needs attention; additive, `DcCheckRow` unchanged. App-kit summary schema: optional `volunteers` and `reminder` (O5).
- F1.1 Draft: each step reads the event: ticket types ("2 types · free · 120 places"), questions ("3 questions · review registrations is on", In progress + Continue), volunteers ("No volunteers yet", Not started + Add people), agenda blocks; preview card 150 art strip, 20/14 rhythm.
- F1.2 Published: Needs attention through DcTaskRow; sources "All time" (O4); volunteers/reminder rows (O5) when the API sends them.
- F1.3 Live: plot 120 tall, axis ends at now, "Not in yet" without the link (cards 138), live room says the next agenda block. Every box equals the frame.
- F1.4 Closed: the six closeout rows come from the Closeout page's own steps (`useCloseoutSteps`, exported); panels 642/340 stretched; "Recommend score" from the survey's NPS when there is one; "What to change next time" quotes the survey's text answers.
- F1.5 Cancelled: panels 622/360 stretched, KPI captions per frame (₹ each · total, the failure reason), app notification "N delivered · M without the app", Retry without icon.
- F1.6 Test event: banner (64) + Delete test event when the detail says `is_test`; preview `event-test`.
- Pixel (light, frame px, vs the 1024 exports): means 2.5 / 2.2 / 2.1 / 3.0 / 2.6 / 3.1 (F1.1–F1.6); remaining bands are fixture copy. Dark: tokens only (no dark exports on disk) — partial. Baselines `e2e/__screenshots__/F1-{1..6}-overview-*-{light,dark}.png`, spec `e2e/overview.spec.ts` (shared `e2e/shoot.ts`).
- **Waits on backend:** F1.2 `summary.volunteers {needed, confirmed}`, `summary.reminder {scheduled_at}`; F1.3 per-door volunteer counts ("Kiran V. 156 · …") and the live room's Q&A waiting count on the summary; F1.4 a theme label per survey text answer (the tags "Schedule", "Queues"); F1.5 the cancel notice's email delivered/bounced counts (`notice.email_delivered`, `notice.email_bounced`); F1.6 `is_test` + `test_source` on the event detail (and tests kept out of club numbers). None of these are in CLUBS_V2_SCALE.md.

### F2.x Event › Guest list, every state (8 Dec)

- Correctness: Door →, Delivery log →, ID cards now go to /v2 (were old `/events/{id}/check-ins`, `/deliveries`, `/idcards`). Still old (no /v2 page yet): "Import a list" (`/events/{id}/attendees`) and "Open as page" (`/events/{id}/people/{id}`).
- F2.1 copy: "N registered · N confirmed · N waiting for review"; strip "N of N confirmed guests sent their ticket · N not delivered"; chips Everyone · Waiting for review · Not delivered · Speakers (with its count, one limit=1 read). Columns exact (actions column 42), row tag/time hang from a 24 slot, ticket code 2px under the type, row menu 36, header actions centred 16 apart.
- F2.3 live strip "212 of 389 in · 61 in the last 15 minutes" (from the summary's arrivals); searching (F2.4) and after the day the tickets strip shows. No-match title 16/600.
- F2.5: "101 no-shows · 3 selected — send them the recording and next event"; the bulk bar leads with an indeterminate box that clears the selection.
- F2.6: the panel is a 400 column the full height of the page (beside the event header), 24 inside; toolbar drops the selects and puts the search on the chips' last row; tags 6 apart, sections 15/10 rhythm, avatar 40 (shared: `DcAvatar` size 40), "Issue certificate" when checked in without one. The identity line wraps in Figma and not here (font metrics) → the panel's lower blocks sit 18px higher.
- Shared (packages/dc): `DcChip` label–count gap 8 (Figma chip widths 111/123/97 now exact); `DcAvatar` 40.
- Pixel (light): means 3.2 / 3.2 / 3.4 / 2.6 / 3.9 / 5.7; left column boxes within 1px everywhere; dark tokens only. Baselines `F2-{1..6}-guests-*`, spec `e2e/guests.spec.ts`.
- **Waits on backend:** a walk-up filter on registrations (F2.3/F2.4 "Walk-ups 4" chip); "door mode on N phones" on the live strip; delivered vs bounced split for the tickets strip after the day (F2.5 "388 delivered · 1 bounced").

### F8.x Setup › Tickets & pricing (8 Dec)

- Preview `tickets-paid` is a club with its own Razorpay (F8.2 has no banner); new `tickets-money` is the same event without one (F8.6). Payouts banner → /v2/settings/payments (was old `/payments`); Sales "Money →" → /v2 closeout/money.
- Ticket types table on Figma's columns (518 · 80 · 120 · 150 · 40, 12 apart): every header exact; price medium; the 200-wide labeled bar runs on under the status tag. Codes rows 53, "Used" in sans. Waitlist: "Waitlist · {type}" when one type has people waiting, "14 waiting" opens the guest list's Waitlist chip (the old sheet is gone), "2 seats offered · 1 paid · 1 waiting to pay", "12 hours to pay". Sales figure 22/600.
- F8.4: compact stat cards, "At the door" panel with a header row.
- Pixel (light): means 4.7 / 3.3 / 3.5 / 3.9 / 4.3 / 5.5. Baselines `F8-{1..6}-tickets-*`, spec `e2e/tickets.spec.ts`.
- **Waits on backend:** per-type "Sell at the door" switch (F8.4). **To build:** F8.6's second banner "The club moves to the Free plan on {date}" (data exists: billing `current_period_end` + `cancel_at_period_end`; needs the Free plan's limits).

### F5.x Event day › Door (8 Dec)

- F5.1: "Test the scanner" (scan icon, small) opens door mode; doors table on Figma columns (1fr · 130 · 62 · 150 · 32, 14 apart, rows 61), quest doors read "Quest station"; "How the door behaves" p-5 gap 14; volunteers on 160 · 150 · 1fr · 170.
- F5.2: arrivals + By door top-aligned 16 apart, bodies p-5, By door gap 14; admissions rows 53 in small type, methods "QR scan" / "Walk-up · new ticket". The "latest N of M · Export has every one" footer stays until the log gets its pager.
- F5.4: subtitle leads with how the door shut; "message them →" is a link in the caption (cards stay 138); arrivals + "Who ran the door" (no header bar, like Figma) top-aligned; the by-hand row takes the desk door's name when there is one desk.
- Pixel (light): means 3.9 / 2.3 / 5.3 (F5.1 and F5.4 carry fixture dates and the missing test-scan note). Baselines `F5-{1,2,4}-door-*`, spec `e2e/door.spec.ts`. F5.3 (door mode on a phone) is not built.
- **Waits on backend:** volunteer `invited_at` ("Invited 2 days ago"); excluded test scans `{count, at}` for the F5.4 note + "Show them"; the door's actual open time ("doors opened 08:30"); check-ins `export.csv` + an offset pager for the log (CLUBS_V2_SCALE, not deployed).

### F9.x Closeout (8 Dec)

- F9.2: "Close the event" at full size; rows already on DcTaskRow from F1.4.
- F9.3: Design 1fr / Issue 440, 16 apart; Issue body p-5 gap 14; counts side by side 24 apart; "Send by" as chips like Figma.
- F9.6: ledger, totals and costs in sans (Figma), not mono.
- Pixel (light): means 4.7 / 3.4 / 4.6 / 4.3 / 4.2 / 5.1 / 3.8, mostly O16–O18 and fixture copy. Baselines `F9-{1..7}-*`, spec `e2e/closeout.spec.ts`.
- **Waits on backend:** certificate design `updated_at` ("v2 · made 17 Dec") and a sample holder for the preview; an issue-time estimate; survey quote author + session; "show chosen reviews" on the club page; payout/settlement data if O16 goes Figma's way.

### F4.x Messages (8 Dec)

- F4.1: journey + "This event" top-aligned 16 apart (682/300), journey rows 61 on 150 · 1fr · tag, Sent on Figma's columns (440 · 170 · 200 · 110, 12 apart) with 18/16 text; reached bar in the chart colour; New message small.
- F4.2: the composer is a 440 column the full height of the page beside the event header (bleeds like F2.6's guest panel); the list keeps Message + Reached; New message stays in the header.
- F4.3: one "Messages" header, Send an update under it (no second title); panels top-aligned.
- Pixel (light): means 4.9 / 6.6 / 4.9 / 5.2 / 5.2 (fixture copy, O19). Baselines `F4-{1..5}-*`, spec `e2e/messages.spec.ts`. F4.6 (AI draft) not built; F4.7 (update by channel, mean 13.8) waits on backend.
- **Waits on backend:** read rate (app + WhatsApp) for "This month"/"read 71%"; pushes left today (quota); update kinds "Food & breaks"; update audience "not in yet"; update channels WhatsApp/email (F4.7); bounced count per update; compose "Save draft".

| O28 | F1.1, F42.1 | **Decided 8 Dec: mask F1.1’s card date as a Figma slip** (the frame contradicts itself). Done: `pixel_masks.txt` F1.1 1100,510,1240,524 (both themes); F1.1 passes light + dark. Was: Figma’s dates follow a 2025 calendar in places: F1.1’s card says SUN 21 DEC under a header on Sun 20 Dec; F42.1 captures on Sun 7 Dec 2025 so its copy is identical. | Done |
| O29 | F3.x | **Decided 8 Dec: no masks (with O27).** Preview fixtures carry Figma’s sample numbers (sidebar Guest list 182, F3.2’s “12 of 41”) independently, like O24; live data stays real. Was: F3.2/F3.3 show Figma’s sidebar Guest list 182 against the event’s 141 confirmed, and F3.2 says “12 of 41” beside two ticks. | real counts until the fixtures carry Figma’s numbers |

### Pixel check against Figma, light and dark (8 Dec)

- References: 68 renders at 1x (both themes for F42.1, F1.1–F1.6, F2.1–F2.6, F8.1–F8.6, F5.1/5.2/5.4, F9.1–F9.7, F4.1–F4.5) in `apps/clubs/e2e/figma-refs/`. Tool: `e2e/tools/pixel_compare.py` (mean, worst 64px tile, 128px tiles that align better off by more than 1px, masks); runner `e2e/tools/pixel_all.sh` (with `e2e/pixel.spec.ts`); masks in `e2e/tools/pixel_masks.txt` (O4 "All time" on F1.2, O16 ledger on F9.6).
- Frames now carry Figma's clock (`now` in e2e/frames.ts): before = Mon 14 Dec 09:00, day = Sun 20 Dec 11:00, after = Tue 5 Jan 09:00, so the Gemini Hackathon reads "Sun 20 Dec · 09:00–18:00 · 6 days to go" as in Figma. Baselines regenerated.
- Pass: F1.2 light + dark, F1.3 light, F9.6 light. Close: F42.1 (1.56 / 1.40, three tiles 2px off from row copy), F1.6 (1.57 / 1.87, test-event header), F1.3 dark (2.29).
- Why the rest fail: fixture copy differs from Figma's sample data (names, counts, dates, quotes), content that waits on backend (Q&A count, per-door volunteers, read rates, test-scan note), Figma slips (O7, O12, O20) and O21 (the "Ended" header on every F9 frame). Means per frame are in the Pixel columns.
- fix(dc): DcTaskRow's tag hangs in a 24-tall slot like Figma's Task (2px below centre).
- Backend batch 2 (BATCH2.md) wired: list row `hint` (O2, one line under the row), figures attention counts (F42.1 second lines), summary `volunteers`/`reminder` (O5), volunteer `confirmed_at`; O1 grey "Live"/"Selling" badges on rows. All wait on deploy.

### Next (handover, 8 Dec)

- Order: tickets (F8.2, pilot "noticeable drift": gateway-connected fixture, outline header action), door (F5.2; adopt the check-ins `export.csv` link for S14, pager for the log), closeout (F9.2), settings (F37.1), phone sign-in (F38.9, not built), then by use: guests F2.1 (adopt `/registration/{id}/counts` for S10, `payments?status=refunded&limit` for S11), review F3.1, messages F4.1, delivery log F29.1 (`after`/`next_after`, `export.csv`), ID cards F11.2 (`print-requests?status&offset`, `/jobs/summary`), People F33.1 (followers `after`), past guests F33.5 (`contacts?with_groups=false`), inbox F34.1 (`threads?waiting=true`, Q8), bell (`alerts?offset`).
- Backend params are on feat/scale-clubs-v2, not deployed: each screen adopting one must keep working on the live API (new fields optional) or be marked "waits on backend deploy".
- Tools: /dc-preview/<name> captured at the frame size with the frozen clock (2026-12-12 10:15 IST); `e2e/screens.spec.ts` holds signed-off screens (`SCREENS` in e2e/frames.ts). Captures hide `nextjs-portal` and `.tsqd-parent-container`.

### Session 9 Dec: shell height, Ended stage, review queue

- Shell (packages/dc frame): the content card (event menu + main) hugs its content and stops 16px above the bottom like every Figma frame (page bg below), capped at the viewport with the inner scroll. This alone moved F1.5 and F9.6 to pass and cut every short frame's dark mean (e.g. F2.2 5.0 → 1.4, F3.1 dark 8.3 → 1.9 with the bar fix).
- O21 built: summary `stage` (batch 3 item 18, optional) or derived (end passed, status published/live, door shut) → amber "Ended" + "Finish closeout"; pages draw an ended event as after-the-event. Feedback, Money and Tickets' final numbers keep the header's lime primary (F8.5, F9.5, F9.6); preview draws F8.5 and F9.3–F9.7 ended.
- F1.6: a test event's header is "Hidden" + "Preview as a guest"; its band has no border. Left: long text runs drift 2px over ~300px (DM Sans glyph advances in Chrome vs Figma, measured: box edges within 1px).
- Review queue (F3.1–F3.5 refs exported light + dark; frames in e2e/frames.ts `REVIEW`): F3.1 rebuilt on Figma's table (rows 63, Person 230 · Ticket 90 · answers · Decide 170, 16 in, 12 apart), App Chips, 240 search, DcCheckbox, "Select all N waiting"; preview uses Figma's six people and counts (41 · 141 · 12, no cap) with two ticked. Left on F3.1: O22, O23.
- Bulk bars (review, guests) on `bg-dc-hero` (dark in both themes, as Figma); was `bg-dc-ink`, which turned light in dark mode.
- Tools: pixel_all.sh runs Pillow with `-E` (user-site Pillow; `-I` hid it). Baselines for overview/closeout/guests regenerated.
- F3.5 (final outcomes) is a different composition in Figma: KPI captions ("21 Nov – 20 Dec", "390 approved · 1 cancelled later", "96 cancelled · 10 never reviewed"), a **Decisions per day** chart (not registrations) beside a "For next time" insight ("Applicants waited ~12 days for an answer"), and no list or Export below. Needs decisions-per-day + wait-time figures from the approvals API (not in BATCH2/3) — waits on backend.
- F3.2 (9 Dec): O22 ticks in the list, starts at the first undecided, header/panel spacing to Figma; blocked by G71 (private team note) + request source ("came from Instagram") — backend; "12 of 41" vs ours "3 of 41" is Figma's sample slip.
- F3.4 (9 Dec): passes L/D. Closed-with-waiting header carries no actions (Figma); banner adds the walk-ups line, sm button, 10 padding; date "Sat 19 Dec, 18:00". Copy: only the sidebar counts differ — Figma 182/41 vs this event's 389/3 (Figma slip; 41 contradicts "3 still waiting") → O27 asks to approve a mask.
- Messages (BATCH4 item 1, waits on deploy): "Waiting for review" stays sendable (no greyed Send existed in v2); the ticket-PDF option hides for it, since waiting people have no ticket.
- Next: F3.5, + geometry, F2.x copy, then door, messages, tickets; O17/O18/O13 when reached. Q&A KPI (F1.3 "Q&A to review"): read `/live/questions?limit=1` `counts.to_review` (batch-3 field, optional).

### 9 Dec (cont.): pass rule applied, document scroll, F1.3

- Pass rule (QUALITY_BAR_PIXEL §5) applied with the new `--edges` check; every pixel column above re-marked. F1.2 drops to no (copy "+135 this week" vs Figma's "+23", bar heights; O24) — the mean-only check had hidden it. F1.6, F42.1, F1.1, F2.2, F2.4 stay no: each has box edges off by more than 1px (F1.6 shares F1.2's bars/rail; F42.1's tabs are 1–2px narrower each, "All 14" lands 6px left; F1.1/F2.2/F2.4 have header or panel edges 2–3px off).
- Shell: the page now scrolls as a document (Figma's model) with a sticky, viewport-tall club sidebar; captures run in a 963 window padded with page background to the frame's height (e2e/shoot.ts; the dev CSP drops injected styles, so the badge hide and pad go through the DOM).
- F1.3 passes light + dark: "Q&A to review 6 · in the live room" from `/live/questions?limit=1` (`counts.to_review`; list length on older servers).
- F9.6 passes light + dark: page headers 50 tall with actions centred (Figma Page Header, closeout + review); masks for O16 now also cover "Log a cost" and the card bottom that follows the ledger's height.
- O22 (decide-then-send): not wired yet — BATCH4.md has no contract for it so far (items 1–2 only). The FE needs: a per-request "decided, not sent" state, a count for the Send outcomes bar, and the send endpoint. Wire as optional once the contract lands.
- BATCH4 item 1 makes WAITING_FOR_REVIEW sendable (the 422 is gone): the greyed Send for that audience can go once batch 4 deploys.
- O23: placeholder "Name, email or answer" (backend adding answer search).

### 9 Dec (session 3): near-misses, O24

- O24 built (see the table). F1.2 now passes light + dark; O6 ("of 120 places", the chart's "· 120 places") and O4 ("All time") masked on F1.2 and F1.6.
- F1.6 passes light + dark. Dark: the checker still lists the "Check" button's top line (a 47 vs 48px run): the button is 1px narrower from its text (left edge 963 vs 962, the rest equal), so every box is within 1px.
- F42.1: edges pass (1.54 / 1.38). Figma draws the club sidebar the whole frame tall, so the capture uses a frame-tall window (`window` in e2e/frames.ts). DcTabs text boxes get 1px (Figma's tab boxes are whole pixels: 90 · 80 · 63 · 51 · 46, now within 1px). Copy left: fixture dates (Figma's clock for F42.1 is 7 Dec), "Gate 2 ·" on the doors row, sidebar footer (O26).
- F2.2: preview is now a published event with nobody (207, `event-fresh`); the empty state is the table's solid frame + Figma App Empty State inside it (`DcEmptyInset` in @moa/dc: 6-on-6 dash inset 1px, 49/12 rhythm, 24 glyph, body 420). Edges pass; "published today" needs a `published_at` (backend, not in any batch).
- F2.4: edges pass. The search is drawn focused (Figma): page colour, 1.5px `--dc-link` edge, no clear button while focused; captures can focus a field (`focus` in frames). Query "joel mathew" like the frame. Copy left: Walk-ups chip and "388 delivered · 1 bounced" (backend).
- F1.1: preview card lines 6 apart (card 84 tall, exact). Left: O25.

### 9 Dec (session 3, cont.): O22 decide-then-send, F3.1 + F3.3

- O22 built against BATCH4 3a, optional until deployed (an older server reads as off): items `decision` / `decision_note`, page `hold_outcomes` + `counts.unsent`, approve/decline `held` ids (the bulk runner counts them as decided: "N marked confirmed — not sent yet"), `POST …/send-outcomes`, `POST …/undecide`. Not built yet: the event-settings switch (`PUT …/requests/settings`); new events start held, so the dashboard must ship with the Send button before batch 4 deploys (BATCH4 risk note).
- F3.1 passes light + dark: Figma's note when decisions are held (border is the blue `--dc-link`; `border-dc-link` is the teal link text — watch this token pair), header actions on Figma's Page Header buttons (`DcButton size="header"`: 36 tall, 12 in, 13px). Answer search (O23, 3b) needs no FE change: same `q`.
- F3.3 built (preview `review-decided`, refs exported): subtitle "18 waiting · 23 decided but not told yet · 141 confirmed earlier", dark bar with Preview emails + Send 23 outcomes (32 tall, 10 apart, 16/14 in), decided rows "not told yet" + Confirmed/Declined tag + Change (undecide). Left: the "Decided, not told" chip (no list filter for decided rows) and the bar's second line ("18 confirmed get their ticket · 5 declined …" needs the split of `unsent`): both backend asks.
- Checker gap: `--edges` matches a horizontal edge by overlap, so a 36-tall button moved sideways passes (F3.1's header buttons were 12px wide and still "passed"). Header rows are now spot-checked by row scans; `--run 16` exists but flags icon strokes, so it is not the default.
- Top bar ⌘K box is Figma's 29×20 (was text-sized). Baselines refreshed for every spec (+ new e2e/review.spec.ts).

### Session 10 Dec: backend batch 6 wired, payouts, teams

- Batch 6 (BATCH6.md E1–E6, A1), all optional, all "waits on deploy": review `?decided=any` + `counts.unsent_by_outcome` (the counts parser now ignores objects inside `counts`; before, that object would have voided every count); `PUT …/requests/{id}/note` (G71, saved on blur/Enter, never shown to the guest); request/guest `source` ("came from Instagram"); `/registration/{id}/counts` `walk_ups` + `?walk_up=true`; messages `deliveredCount` / `bouncedCount`; `/clubs/access/me` `role_line`, access rows `team_id/team_name`, `owner_team`, Teams panel; `published_at` and `short_url` on the event detail.
- O22 switch: Setup › Features "Decide first, tell people later" (`PUT …/requests/settings`), shown with review on and a server that sends `hold_outcomes`.
- F3.2 passes L/D: team note block (eyebrow, 40 field, 14 under its rule), "Confirm  ·  C" double-spaced copy, source line. F3.3 passes L/D: "Decided, not told" chip takes Declined’s place while decisions are kept (Figma), bar line "18 confirmed get their ticket · 5 declined get a kind note you can edit", header primary steps back under the Send bar. F2.2 passes ("published today"). F2.4 passes (Walk-ups chip on the day, tickets strip "388 delivered · 1 bounced" from the delivery log’s ticket tally, on and after the day). F42.1 passes with identical copy (role_line, door name "Gate 2", Figma’s 2025 clock, muted sign-out icon via `DcSidebarAccount.signOutMuted`). F1.1 edges pass: `DcTaskRow` hangs every tag 2px under centre (Figma Task), draft fixture (cover, 2 types, 3 questions), O24 `stepsDone` caption; copy left O28.
- Payouts (owner 8 Dec "PAYOUTS REVERSED"; BATCH7 item 5): Settings › Payments has a Payouts panel (held / available or carried forward / owed / paid out this month, next payout, history with Show more); own-keys clubs get one line. The Money nav still opens the old /finance (no /v2 money page yet). Refund sheet: "this is taken from your next payout" (`from_next_payout`, item 3).
- Backend asks (not in any batch): `published_at` on `/events/info` (F2.2); `doors_open[].door` on the season figures (F42.1 "Gate 2").
- Not reached this session: O17, O18, O13; messages F4.x (means 5–7: fixtures and This month/Read panels), guests F2.1/F2.3/F2.5/F2.6, door, tickets.
- Text-width drift (for the letter-spacing calibration; shared letter-spacing untouched): F1.6 long text runs end 2px short over ~300px; F42.1 DcTabs labels 1–2px narrower each before the whole-pixel boxes; F1.6 dark "Check" button 1px narrow from its label; F3.2’s right-aligned "Nobody is told until you send outcomes" and F3.3’s Change links sit within 1px (no drift recorded).

### 9 Dec (session 4): text-width calibration, O25/O27/O28/O29

- **The cause:** the text-width drift came from DM Sans's optical size, not its spacing. Figma draws `opsz` = font size; we pinned `"opsz" 14`. `@moa/dc` now leaves optical sizing on auto (`tokens.json` `font.sans-variation: normal`). Every text style matches Figma's ink widths within 0.2px over up to 516px. The letter-spacing correction is 0 for every style. Method and the per-style table are in QUALITY_BAR_PIXEL §6.
- **Re-measured every frame with a ref** (39 × L/D). Passes went 23 → 23, then 25 with the O28 mask. No regressions, and every mean is equal or lower. The pixel columns above carry the new numbers.
- **Drift entries:**
  - **Fixed:** F1.6 long text runs (2px tiles gone, light and dark); F42.1 DcTabs labels (tiles gone). The DcTabs whole-pixel text boxes stay; they still pass.
  - **Not fixed:** F1.6 dark "Check" button 1px narrow. It is a box width, not text; the same 2 runs are flagged.
  - **Unchanged:** F3.2/F3.3, still within 1px.
  - **New to watch:** F3.4 status chips. 2px tiles went 1 → 6 and edges still pass. With the text now exact, suspect DcChip padding or rounding.
- **Website:** `moa_events` `scripts/sync-tokens.mjs` copies `tokens.css`, so the next sync brings opsz auto. Its `layout.jsx` comment about opsz 14 goes stale. Not edited here.
- **Admin:** shares `@moa/dc`; its C1 "2–4px narrower" note should be re-measured after it picks this up.
- **Owner decisions recorded (8 Dec, "copy Figma exactly"):**
  - **O27 and O29:** no masks. Preview fixtures carry Figma's sample numbers independently, like O24. Built 10 Dec (`PreviewFigures.menu`, `oneOf`).
  - **O28:** F1.1's card date is masked as a Figma slip. F1.1 passes light and dark.
  - **O25:** the backend is moving `short_url` to the site host in batch 8.



### 10 Dec (session 5): BATCH8–10 wiring, O17/O18/O27/O29, DcChip

- **Done in code 6 → 9:** F2.2 (`published_at` on /events/info, BATCH8 item 11) and F42.1 (`doors_open[].door`, BATCH8 item 12) only waited on fields; both were read already. F3.4 marked working (the F3.1 page with registration closed).
- **Waits on deploy, wired:** Settings › Payouts gets per-payout “Lines” per event with Razorpay fee and MyOtherApp commission (`/clubs/finance/payouts/{id}`, BATCH8 item 2). Certificates get an “After feedback” panel (`GET/PUT …/certificates/settings`, waiting count, “Unlocked for everyone on …: the survey closed” from `unlocked_at`; BATCH9 item 3, BATCH10 item 2); hidden on a server without it and in previews (no Figma frame). Payments: `source: "admin"` reads “Refunded by MyOtherApp support · reason” with no retry, `self_cancel` reads “Guest cancelled” (BATCH10 item 3; also fixes the old page’s schema). Ratings anonymous (BATCH8 item 5): the reviews panel lost faces and names (a name only when `name_shown`), and the closeout and feedback quotes use the same rule.
- **O27/O29 built:** `PreviewFigures.menu` (Guest list 182, Review queue 41 on F3.1–F3.4) and `oneOf` (F3.2 “12 of 41”).
- **DcChip:** label-to-count gap 8 → 7px. F3.4’s four chips are each within 1px (they ran about 1px wide each, adding up along the row). No frame regressed in the full 78-capture run; F2.3/F2.5/F2.6/F3.3 means fell slightly.
- **O17 (F9.3):** the chosen rule + “Change”. Left on F9.3: the design preview Figma draws with a sample guest (needs a rendered sample of the design), “made 17 Dec” and the time estimate.
- **O18 (F9.5):** built as above. The preview carries Figma’s “46%” (beside “121 of 288”) and “survey closed 23 Dec” (3 days after the event, while the real window is 7) as O24-style figures. Left: “good for a free event” (owner question: what benchmark?).
- **Not reached:** F2.6 (4.13), O13 (F5.1), messages/door/tickets frames.
- **Refs needed from Figma** (no MCP this session): none for the frames above. For the rows with no ref: D1, D2, E1, E2, V1, F4.6, F4.7, F5.3, F6.1–F6.4, F7.1–F7.6, F10.1–F10.6, F11.x and later.

### 10 Dec (session 6): F2.6, O13, BATCH14

- **Shared visual lock** with the website lane (`scratchpad/visual.lock`); one server + one browser only while held.
- **F2.6** 4.13 → 3.4: panel matches Figma (stamps “20 Dec · 18:00” in IST, collapse glyph, ⋯ menu, “+91 ••••• ••151 · Show”, 14px section tops, preview on Figma's clock). Left: the list behind the panel and fixture copy.
- **F5.1 / O13** 3.68 → 2.74: one “Opens __ before · shuts __ after” setting behind a header “Change times” link (Figma has no control; O13 placement is mine), 56px choice cards, 36px “Test the scanner” centred on the title (fixes the 213px edge on F5.1).
- **BATCH14 (waits on deploy):** gate test mode (`test_mode: true` stamped on each scan when made and on hand check-ins, not the session header, so queued real scans stay real; banner; “Test · Would be let in / Would not be let in: the door is shut” cards); “Test the scanner” opens `/gate/{id}?test=1`. Summary `test_scans` on the door set-up line. Features › Sign-up: ticket transfer switch + cutoff + latest moves (off in previews; no Figma frame).
- **Next:** F5.2/F5.4 header buttons, messages F4.x, tickets F8.x, then ref exports (Figma MCP now listed as available).
### 10 Dec (session 7): refs, owner answers, F2.6 list, door buttons

- **Refs:** 180 more 1x Figma renders (see PROGRESS.md for the list and the 234 still to export after the Figma MCP call limit).
- **Owner answers (10 Dec):** O13 placement — “Change times” in the door panel header, masked as approved. F5.1 Kiran V. “KV”, Figma’s “SS” masked as a slip. F2.6 — the list behind the panel exactly as Figma, the open row’s columns too (built).
- **F2.5/F2.6 fixtures:** 389 of 389 sent · 388 delivered · 1 bounced; 33 gave their ticket back.
- **F5.2/F5.4:** title buttons 36px like F5.1.
- **Measured (session 7):** F5.1 passes light 1.05 / dark 1.0, 0 edges → done in code 10. F2.6 3.4→2.6 (8 edges). F4.1 5.25→3.21 L, 5.94→3.33 D. F4.2 6.93→5.82 L. DcSwitch now Figma’s 44×26 with the field-line grey off state (no passing frame moved). First measurement of 56 more frames is in PROGRESS.md.
- **BATCH15 (to do):** optional “Decide by” on the event form for approval events (`decide_by`, `clear_fields=decide_by`).

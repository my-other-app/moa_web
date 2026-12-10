# Club dashboard redesign — parity log

The redesign is built under `/v2` beside the live dashboard (`apps/clubs/src/dc`,
routes in `apps/clubs/src/app/v2`). This file is the running list of where every
current page goes, what is built, and **what the design does not cover** — the list
to send back to design.

Status: ✅ built · 🟡 in progress · ⬜ not started · ⛔ no design (needs a frame)

Figma: "Club Dashboard — Redesign" (`HWxdE3fIrxxKkVdZvjIqLF`, page `165:11891`).
Local copy of its structure: `docs/redesign/figma/structure.xml` (moa_mobileapp).

---

## 1. Route map — every current route → its new home

### Club level

| Current route | New route | Design | Status |
|---|---|---|---|
| `/` | `/v2` | D1, D2 | ✅ |
| `/events` | `/v2/events` | E1, E2 | ✅ |
| `/events/new` | `/v2/events/new` | F22.1–F22.3 | ✅ Full-screen, 4 steps: copy a past event (duplicate: pick one of the last six, what else to copy) or start blank; basics (name, kind, day + hours, in person / online, venue or joining link); tickets (free/paid, price, places, several types with price + places); review with Edit per row, Create draft → the draft's Overview. `?from=ID` preselects the copy. The poster draft (AI) stays on the current form, linked from step 1. Gaps G122–G126 |
| Publish / Duplicate / Reopen (header, event menu, Closeout) | dialogs | F22.4, F22.6, F22.7 | ✅ Publish: date and venue, tickets, sign-up form, poster (optional) with Ready / Missing + Fix or Add, Publish now (blocked while date or place is missing). Duplicate: name, date, start; always-copied settings; door rules, merch, team, agenda switches; guests locked; opens the new draft. Reopen closeout: guests aren't told, it stays Live until closed, when personal details still clear. Cancel (F22.5) keeps the current dialog — G130 |
| Page states | everywhere | F23.1–F23.6 | ✅ Loading skeleton (F23.1). Couldn't save (F23.2): red banner with the server's reason + Try again; the save bar is the dark one with "N changes not saved · N need fixing". Offline (F23.3): banner in the shell while the browser is offline, Retry now refetches. Something broke (F23.4): centred card, Try again, error code + time. No access (F23.5): "Only owners can see Money". Co-host (F23.6): banner on every event page naming the host and what stays with them. Gaps G131–G134 |
| `/invitations` | `/v2/events` (merged; "Invites used to live under Invitations") | in E1 | ✅ pending invites answered on the list; past invites (declined/expired history) have no frame — see G17 |
| `/followers`, `/followers/[userId]` | `/v2/people` | F33.1 | ✅ |
| `/speakers` | `/v2/people/speakers` | F33.2, F33.3 | ✅ |
| `/contacts` | `/v2/people/past` | F33.5 | ✅ |
| — (partners) | `/v2/people/partners` | F33.4 | ✅ |
| `/mail`, `/mail/settings` | `/v2/inbox` | F34.1–F34.3 | ✅ |
| `/whatsapp` | `/v2/inbox` | F34.1, F34.2 | ✅ |
| `/whatsapp/broadcasts` | — | ⛔ | ⛔ |
| `/whatsapp/templates`, `/whatsapp/settings` | — | ⛔ | ⛔ |
| `/threads` | — | ⛔ | ⛔ |
| `/announcements` | `/v2/posts`? | F35.1 posts are social posts — confirm | ⛔ |
| `/emails`, `/emails/[templateId]` | `/v2/posts/emails` | F35.3 | ✅ |
| `/templates` | `/v2/grow/templates` | F36.7 | ✅ (old page linked for the deep flows) |
| `/merchandise` | `/v2/posts/merch` | F35.4, F35.5 | ✅ |
| `/links` | `/v2/grow/links` | F36.2 | ✅ (old page linked for the deep flows) |
| `/discount-codes` | `/v2/grow/codes` | F36.3, F36.4 | ✅ (old page linked for the deep flows) |
| `/website` | `/v2/grow/website` | F36.5 | ✅ (old page linked for the deep flows) |
| `/settings/social` | `/v2/grow/social` | F36.6 | ✅ (old page linked for the deep flows) |
| `/profile`, `/profile/edit` | `/v2/settings` | F37.1 | ✅ (old page linked for the deep flows — G161–G172) |
| `/access` | `/v2/settings/people` | F37.2 | ✅ (old page linked for the deep flows — G161–G172) |
| `/security` | `/v2/settings/account` | F37.3 (partial — see gaps) | ✅ (old page linked for the deep flows — G161–G172) |
| `/billing` | `/v2/settings/plan` | F37.4 | ✅ (old page linked for the deep flows — G161–G172) |
| `/payments` | `/v2/settings/payments` | F37.5 | ✅ (old page linked for the deep flows — G161–G172) |
| `/settings/integrations` | `/v2/settings/integrations` | F37.6 | ✅ (old page linked for the deep flows — G161–G172) |
| — (MCP / AI) | `/v2/settings/ai` | F37.7 | ✅ (old page linked for the deep flows — G161–G172) |
| `/help`, `/help/requests/[id]` | `/v2/settings/help` | F37.8 | ✅ (old page linked for the deep flows — G161–G172) |
| `/finance` | — | ⛔ club-wide money has no frame | ⛔ |

### Event level (`/events/[id]/…` → `/v2/events/[id]/…`)

| Current tab | New section › page | Design | Status |
|---|---|---|---|
| Overview | Overview | F1.1–F1.5 (F1.6 see G19) | ✅ draft · published · live · closed · cancelled; header ⋯ keeps edit/duplicate/public link/cancel/delete |
| Settings (`/edit`) | Setup › Details & sign-up form | F12 | ✅ Details ✅ (F12.1: poster, name, kind, about + AI write, day/start/end, sign-up window, in person/online, venue + map pin, speakers/sponsors/interests/contact opening in place, readiness rail, card preview; same load + save as `/edit`, incl. ticket types and the questions-impact flow). Sign-up form ✅ (F12.2–F12.3: starters, own questions, every answer type, choices as chips, required, conditions on earlier choice questions to any depth, move/delete with the branch rules, answered-by counts, the "people answered this" note with Undo / Save change, removed choices struck through, live guest preview; saving still shows the impact dialog and offers to ask for missing answers). F12.4/F12.5 ✅ as stage notices — no lock (G54) |
| Tickets, Payments, Finance | Setup › Tickets & pricing | F8 | ✅ Tickets (F8.1–F8.6): types table + edit panel (name, price, places, description, sale window, per-person limit, hidden + its link, move, hide, remove), one-type ↔ several, total places, who gets a ticket, discount codes (new/edit/on-off/delete), waiting list (on/off + the full list in a side sheet), sales so far, payments notice; live and final views. Types are saved with the event as before. Payments/Finance: ✅ in Closeout › Money (F9.6) |
| Agenda | Setup › Agenda & speakers | F17 | ✅ F17.1/F17.2/F17.3/F17.7: running order per day (time, session + speakers, room, menu: edit/remove), free-room band, programme preview (the A4 PDF) + design link when none, speakers panel (Ready / No bio yet) editing the event's speakers in a side sheet, add/edit session sheet with room-clash warning and a free-room suggestion, live view with On now and "Shift later sessions" (moves every later session by 5/10/15/30 min, with Undo). F17.4–F17.6, F17.8 ⬜ (no product feature: G30–G33) |
| Doors (`/team`), Co-hosts | Setup › Team & roles | F13 | ✅ F13.1/F13.2/F13.5: the club's team (owner, active members with last seen, pending club invites, link to Club settings), co-host clubs (end co-hosting, pending invites with expiry + cancel), door volunteers (summary row, See all sheet with remove), what each role can do (from the server's roles + co-host + volunteer), Add people sheet (volunteers one at a time, or search + invite a club with a note). Doors, gate links and per-volunteer powers stay on the old Door team page (linked) until Event day is rebuilt. F13.3/F13.4 ⬜ (G45/G46). A co-host club's own view and "Leave this event" ⬜ (G179); organisers shown on the event page ⬜ (G180) |
| Design (`/design`) | Setup › Designs & look | F16 | ✅ F16.1: ticket, ID card, certificate and programme cards — the design in use (ready design name + its thumbnail, or custom / starter), version, where it comes from (club's / this event's own / starter not saved), programme session count, and Edit / Choose a design into the current designer. F16.2 (the editor) stays the current designer (G48). F16.3/F16.4 ⬜ (G49) |
| Event form switches (Entry, approval, self-cancel, high demand, merch, swag, outside payments) | Setup › Features | F27 | ✅ F27.1/F27.2: every real per-event switch in one list (review each sign-up with its on/off notes, waiting list, guests give a ticket back, High demand tag, registrations paid elsewhere when paid, merch at sign-up, swag at the door) saved with the event; paid tickets point to Tickets & pricing, or to connecting payments first; door mode, ID cards, live room, games, quests, certificates, feedback listed as always there with Open. F27.3 ⬜ (G53) |
| Event sponsors & partners (in the event editor) | Setup › Sponsors & partners | F32 | ✅ F32.1–F32.3 on the real model: sponsors then partners in page order (move up/down, edit, open link, remove), logo status + "no logo yet" notice, sponsorship received from the event's money (owners with money access), where logos show, the club's partners added in one click, add/edit sheet (name, logo, sponsor/partner, label, link). F32.4–F32.6 ⬜ (G36–G42) |
| Promote, Posters | Promotion › Posts & share kit, Guest posters | F15, F28 | ✅ Posts & share kit (F15.1–F15.3): the poster (4:5, plus square), each network's words with its own tracking link and Copy text, landscape posters per network, Download kit (one zip: texts + posters); WhatsApp included. Editors' posts waiting for approval show as F15.2 cards with Approve (owners/admins) and Edit; with social posting on the server the note gives the campaign's count and opens the current campaign page (MISSING_PAGES §12), without it the design's "Posting for you is coming". Live: "Today's photos" goes to the club site's photo library. Draft: "Publish the event to get its share kit". Guest posters ✅ (F28.1–F28.2): posters made / link clicks / sign-ups from posters (share of all sign-ups), the poster drawn by the designer's builder with a sample guest for the moment guests are in, the on/off switch (with the confirm) and the three moments as switches, the ticket-email token, top sharers by sign-ups; closed: the "I was there" banner and before/after counts. Words, formats and per-role designs stay on the current page (linked). F15.4 ⬜ (G62) |
| Links | Promotion › Links | F7 | ✅ F7.1–F7.4: period, CSV of the table, 4 figures (clicks, registered via links + share of all, top link, direct), every link with where / short link / clicks / registered / converts (weak ones flagged), copy / details / retire; side panel with copy + QR, three figures, clicks per day with the peak, devices, tracking tags, rename, retire; new link in the same panel (name, where, tags filled in, optional campaign/content), copied on creation. F7.5/F7.6 ⬜ (G56/G57) |
| Attendees, Registrations, People/[ref] | Guests › Guest list (+ guest panel) | F2 | ✅ F2.1–F2.6: chips that follow the stage (before: everyone / not delivered / speakers, plus "Waiting for review" to the queue and Missing answers when any; on the day: in the house / not in yet / not delivered; after: checked in / no-shows / not delivered / given back) with counts, role and order, search by name/email/phone/ticket (as you type), 25/50/100 a page; rows with guest, institution, role, ticket type + code, how the ticket went, registered or check-in (Check in button on the day); the tickets bar (sent / failed / not sent, Delivery log) or the live bar (in of confirmed, Door); pick rows → Message (one guest: email or app; several: one email through Messages, ≤500), Export the picked rows, Change role, Remove (event address typed once); row menu: open, open as page, message, edit details, attending as, remove; the guest panel (status chips, check in, message, timeline, answers, contact with copy); no guests yet; no match on the day → Add as walk-up (added and checked in). Import stays on the current page (linked). Also fixed: the event menu dropped a page's counts (Review queue 12 now shows) |
| Review (`/requests`) | Guests › Review queue | F3 | ✅ |
| — | Guests › Waitlist, refund, move, transfer | F26 | ✅ Waitlist chip + view (F26.1: auto-offer switch, line per ticket type, offer now / copy offer link / take off), Refunded chip, refund panel from a paid guest's row (F26.2: all back + ticket cancelled, or a part back and ticket kept; team-only reason; who on the waiting list is next) with an 8-second undo (F26.3, held in the dashboard). F26.4, F26.5 not built (G74–G78) |
| Messages | Messages | F4 | ✅ Compose & sent (F4.1): journey emails still to come (turn one on), this event's figures, sent list with reach. New message (F4.2) docked at xl / sheet below: everyone, inside or not yet in (on the day), email + app push, subject, tokens, ticket PDF, review before send. On the day (F4.3/F4.7): Send an update (schedule / room / general, in the house or everyone, phone preview, today's updates). After (F4.4): the after-event journey. F4.5 → F29, F4.6 not built (G84) |
| Emails, Emails/review/[stage] | Messages › Automatic emails | F10 | ✅ In the order guests get them (F10.1): register / before / day / after; review emails always on with source tag + Edit + send-again (F10.3: count, confirm); journey emails switch on/off, timing, audience, sent stats; "Pay for your ticket" not needed on a free event; certificate row. Live (F10.4): what is going out now, done groups fold to one line, no source column. After (F10.5): locked note, what went out, Delivery log. F10.2 editing opens the product's editor inside the v2 event shell (G177); F10.6 not built (G90) |
| Deliveries | Messages › Delivery log | F29 | ✅ Problems first (F29.1/F4.5): four figures, chips by kind + Problems, the why in words, search, CSV export; Fix and resend (F29.2: correct the email on the registration, send the ticket/certificate again); Sending right now (F29.3: progress, live list, refreshes every 3 s) |
| Check-ins | Event day › Door | F5 | ✅ One page through the event. Before (F5.1): doors with kind, who scans, gate-link state, new link / turn off / remove, Add a door; how the door behaves (opens and shuts itself, always open, shut; shuts N min after the end; desk registration admitted at once; ask for a mobile number); volunteers with door, duties, confirmed / invited. Live (F5.2): in the house, last 15 min, not in yet (journey reminder time), walk-ups; arrivals per 15 min; by door with each volunteer's count; every admission (live, export, undo); shut / open the door now. After (F5.4): came, first in, busiest 15 min, no-shows → messages, arrivals through the day, who ran the door with the one-scanner advice. F5.3 is the current gate screen (/gate/{id}) |
| — (kiosk + print stations) | Event day › Devices | F18 | ✅ partial. Before (F18.1): door phones (gate links ready, who can scan) and every paired kiosk / print station with kind, what it does, door, Tested / Not connected; Pair a device (kiosk or print station, door) with the link shown once; new link / unpair per device. Live (F18.2): online of all, kiosk check-ins, cards printed; every device problems first. After (F18.4): unpair what's still paired, what the print stations printed. Screens (F18.1 rows, F18.3) not built (G93) |
| ID cards | Event day › ID cards | F11 | ✅ Before (F11.1): with a ticket, printed ahead, print at check-in; print ahead per role (marked as printed / preview only) and everyone not printed; print stations; card set-up (design version, print at first check-in switch, who may print a second card, what's on the blank). Live (F11.2): each station's state and queue, print one guest's card by search, the live queue (waiting / printing / printed / didn't print, try again). F11.3 Print another card (override, station). After (F11.4): card holders, second cards, all printed, every print by source, what the log says, CSV. Number format stays in Designs (D-gap in MISSING_PAGES #10) |
| Live | Event day › Live room | F6 | ✅ Three views, opened on the one the event is at. Prepare (F6.1): the quiz's questions with their kind, Add question / Rules (open the current quiz editor), polls & survey with Draft / On air / Closed / Ready, how the big screen looks. Run (F6.2): what's on air (poll: votes, big screen, close; quiz: players, host it on the presenter), Q&A to review (approve / reject), on the board (mark answered), up next (go live). F6.3 nothing on air: open presenter / big screen, ready to launch, how guests join (QR + address, copy link), the push rule. Results (F6.4): in the house, quiz players, poll votes, questions; the last round's top ten with right answers and marked winners, Download CSV; a poll's results; Q&A still open; Closeout for feedback. Writing questions, polls and the look stays in the current editor (/events/{id}/live) |
| Competition | Event day › Activities | F19 | ✅ Activities filtered by kind (competition, quest, quiz, games add-on). Before (F19.1): each with what it is, when, prize, ready / draft / stations without a link; hackathon set-up (tracks, teams formed and people looking, judges, rubric weights). Live (F19.2): submitted of all with the last time, office hours booked, quest players; teams not submitted first with what they've added and the submission state. Judging (F19.3): leaderboard with judges scored and average, ties highlighted with a note; each judge's progress. After (F19.4): one figure per activity, Results when scores are in, projects by score with their link. Editing stays in the current competition / quests / games pages |
| Swag (`/merch`) | Event day › Swag & merch | F14 | ✅ One list of door swag (merch items) and the club's store items at the event. Before (F14.1): who gets it (free / for sale, roles), given or sold and what's left, sizes asked at sign-up (or stock by size), stock shared with the club. Live (F14.2): handed out / sold per item, the sized item's sizes handed out and left with Running low, paid orders to hand over, hand-by-hand note. After (F14.3): final count, paid orders not collected, merch sales into Money. Adding and editing stay on the current /merch and /store pages |
| Store (paid merch) | Event day › Swag & merch (listed; orders and edits on the current page) | F14 | ✅ listed |
| Quests | Event day › Activities (listed; edits in the current page) | F19 | ✅ listed |
| Games | Event day › Activities (listed when on; edits in the current page) | F19 | ✅ listed |
| Closeout | Closeout › Checklist & report | F21, F9.2 | ✅ Before the end (F9.2): door count, swag handed out, shut the door, end the live room, the survey's schedule, what closing does; Close the event. After (F21.1): progress and the checklist (attendance, money, certificates, feedback, results, the report, closing, guest data) on the current Closeout rules, each with its one action. Report (F21.2): signed up, came (walk-ins), rating, projects; arrivals; who came by role; best-rated written feedback; Download PDF makes a fresh report. All done (F21.4): what's kept (report, certificates, guest list, money statement), Reopen moves it back to Live. Closeout now has sub-pages Checklist & report / Feedback / Certificates / Results / Money / Guest data |
| Feedback | Closeout › Feedback | F9.5 | ✅ Sent: would recommend (NPS, % would / wouldn’t), the first rating question’s average, answered (of those it went to); every rating question’s average out of 5; last event’s score; what people said (the survey’s written answers + the app’s written reviews, 3 then All). Not sent yet: the questions with their kind, send by itself after the event + when, Send it now behind a confirm (an email to everyone who came). Writing questions stays in the current editor (/events/{id}/live?view=feedback) |
| Certificates | Closeout › Certificates | F9.1, F9.3, F9.4 | ✅ Before the end (F9.1): the design (version + Edit design, or "No certificate design yet" + Design the certificate), who earns one, how it reaches them (saves the event’s certificate channel); issuing unlocks after the end. Ended (F9.3): who earns one (checked in / registered / certain roles), earned / have one / to issue, send by, Issue and send behind a confirm. Issued (F9.4): what didn’t arrive + Resend (failed only, confirm), not sent yet + Send, more earned / older design + Issue again, All PDFs (ZIP), the list (All / Revoked, search, number, sent by, result) with Open PDF / Send it again / Revoke (confirm) / Reinstate. The design preview is a stand-in card, not a render of the club’s design |
| Results | Closeout › Results | F20.1–F20.4 | ✅ Hackathons: nothing to announce yet before scores (F20.1); judges still scoring with the count and Open judging (F20.2); each track’s top teams with project, score and a place select (1st/2nd/3rd, saved per team), ties called out (F20.3); Show the winners / Hide from the event page = the leaderboard on the event page, "The winners are out" (F20.4); prizes = tracks with reward and how they’re picked, Add a prize / Edit open Activities › Hackathon. Other events: the guests placed, with Remove; placing is from the guest’s panel |
| Money | Closeout › Money | F9.6 | ✅ Came in (tickets + merch + other income), went out (refunds + costs), left (with margin); still owed → Guests; a ledger line for ticket sales, merch, other income, refunds and every cost logged, with the total; how people paid (online / cash); costs by kind; Download statement (CSV); Log a cost opens the current Finance page. Refund and cancel are not rebuilt here (Guests keeps refunds) |
| Guest data (Closeout retention panel) | Closeout › Guest data | F9.7 | ✅ Keep contacts for the club (switch; count kept once cleared), Keep N contacts (accent); clear the list: when (N days/hours after the end, or only by hand) + report recipients in Change date; Clear now (what goes, type the event address); cleared state lists what was removed; failed / still-running notes; co-host events: host only; Download CSV (guest list). Gaps G119–G121, D21 |

### Full-screen pages (outside the shell)

| Route | Design | Status |
|---|---|---|
| `/gate/[eventId]` (door console) | F5.3, F24 | ⬜ |
| `/kiosk` | ⛔ | ⛔ |
| `/print-station` | in F18 (panel only) | ⬜ |
| `/screen/[eventId]` (programme screen) | F18.3 | ⬜ |
| `/present/[eventId]` | ⛔ | ⛔ |
| `/s/[token]` (guest share link) | ⛔ | ⛔ |
| `/login`, `/forgot-password` | F38.1–F38.9 | 🟡 frame built (DcAuthFrame, previews auth-*); forms are the product's — G173–G176 |
| `/signup` | F39.1–F39.7 | 🟡 frame built (DcAuthFrame, previews auth-*); forms are the product's — G173–G176 |
| `/join` (invite accept) | F39.8, F39.9 | 🟡 frame built (DcAuthFrame, previews auth-*); forms are the product's — G173–G176 |
| `/confirm/[token]`, `/impersonate`, `/integrations/connect` | ⛔ (functional pages) | ⛔ |

---

## 2. Gaps — features in production with no frame in the design

Found while building. Each needs a design before it can be rebuilt; until then the
current page keeps working at its old route.

| # | Feature | Why it matters | Found in |
|---|---|---|---|
| G1 | **Quests** — tasks → milestones → rewards | Food and swag at DevFest were unlocked through it | design-wide search |
| G2 | **Games** — Hero Cards, Scavenger Hunt | Live add-on clubs pay for | design-wide search |
| G3 | **Kiosk / self check-in** — tablet, guest's own phone, staff PIN | A whole check-in mode | design-wide search |
| G4 | **Paid merch store** — selling at registration, orders, hand-over | Revenue | design-wide search |
| G5 | **Door links** — per-door link, walk-up switch, new link, expiry | How volunteers without accounts run doors | design-wide search |
| G6 | **Auto-print on check-in** switch, reprint policy, pre-printed stock | Was off on DevFest morning; no place to turn it on | design-wide search |
| G7 | **Threads** (community posts) | Live feature | design-wide search |
| G8 | **Announcements** (club → followers, with push) | Live feature; F35 posts look like social posts | design-wide search |
| G9 | **WhatsApp broadcasts and templates** (club's own number) | Enterprise feature | design-wide search |
| G10 | **Present mode** | Live feature | design-wide search |
| G11 | **Club mail address setup** (`club@myotherapp.in`, handle) | Inbox reads mail but nothing sets the address | design-wide search |
| G12 | **Asking guests for missing answers** after a form edit | F12.3 warns, but no "ask them" flow | design-wide search |
| G13 | **Club-wide Finance** (money and payouts across events) | No home; Settings › Payments is gateway set-up | design-wide search |
| G14 | **2FA / sessions management** | Only at sign-in + a "Signed in on" panel | design-wide search |
| G15 | **Guest share link page** (`/s/[token]`) | Guests' phone check-in | route audit |
| G17 | **Invitation history** (declined / expired / ended co-host invites) | The old Invitations page listed them; E1 shows only pending ones | building E1 |
| G18 | **Events season strip + attention list** (next event countdown, money collected/outstanding, "closing soon", "attendance not marked", stale drafts) | The current Events page leads with these; E1/E2 have only a one-line summary. Signal line on each row kept | building E1 |
| G19 | **Test events** (F1.6: "made by College ERP with a test key") | The product has no test-event flag; the frame needs a backend feature first | building F1 |
| G20 | **Autosave** ("Saved 2 min ago") | The design autosaves each field; the current form saves on a button. v2 keeps an explicit Save in a bar that appears once something changed, so nothing half-typed goes live. Designer: confirm or draw the save bar | building F12.1 |
| G21 | **Inner editors still in the old style** | Speakers, sponsors, interests and contact open in place on Details, but use the current editors (not yet redrawn). Frames F12.4/F12.5 cover some of them; the rest need frames | building F12.1 |
| G22 | **Readiness item "Interests, so followers find it"** | The rail has 9 items in the frame; the product checks a 10th (interests). Kept | building F12.1 |
| G23 | **Selling at the door per ticket type** (F8.4 "Sell at the door" switches) | Built to Figma (12 Dec): switch per type saved as `ticket_types[].sell_at_door`; "Left at the door" sums the door types; Closed tag when off. Backend ask: `sell_at_door` on GET/PUT ticketing types (and walk-ins limited to those types). Until the server sends it, the switch draws off and says it isn't on yet | backend ask |
| G24 | **"Ticket types are locked on the day / after the event"** (F8.4, F8.5) | The product lets an organiser edit types at any time (changes apply to new registrations). v2 keeps editing open on the day and shows the final numbers once closed; no lock is invented | building F8 |
| G25 | **Plan downgrade warning** (F8.6 "The club moves to the Free plan on 30 Dec") | No frame source for when it shows; needs the plan's renewal date on the event page. Not built | building F8 |
| G26 | **Per-person limit** on a ticket type | Exists in the product, missing from F8.3. Added under the sale window | building F8 |
| G27 | **"Save change" on one question** (F12.3) | The form saves as a whole. The button saves the whole event, and on a live event the impact dialog (who it affects, ask them now) still comes first: kept from the current product | building F12.3 |
| G28 | **Session kind** (F17.3 Talk / Workshop / Break with default lengths) | Sessions have no kind. v2 leaves it out; the times are typed | building F17 |
| G29 | **"Show on the programme screens" per session** (F17.3) | Every session shows everywhere; no hidden sessions. Not built | building F17 |
| G30 | **Call for talks** (F17.4, and "from call for talks" on speakers) | No submissions feature. Not built | building F17 |
| G31 | **Speaker's own link + "Waiting for details" / Resend** (F17.1, F17.5, F17.6) | Speakers can't fill in their own details; the organiser does. v2 shows Ready / "No bio yet" from what's saved and opens the speakers editor instead of Resend | building F17 |
| G32 | **Tell guests about a delay** (F17.7) | "Shift later sessions" is built (each later session moved through the agenda API, with Undo), but nothing notifies guests; screens and the event page just follow | building F17 |
| G33 | **Slides and recordings per session** (F17.8) | No upload or link per session. Not built | building F17 |
| G34 | **"Speakers get an email with their time and room"** (F17.3 footer) | No such email exists. Line left out | building F17 |
| G35 | **A day picker for sessions** | The frame has only Starts/Ends; the product allows multi-day agendas, so v2 adds a Day field | building F17 |
| G36 | **Sponsorship money per sponsor** (F32.2 "Cash promised", "Paid up", "₹30,000 due 18 Dec", invoices) | Sponsors carry no money. Only sponsorship income logged in the event's money is known, as one total. v2 shows that total ("Sponsorship received") | building F32 |
| G37 | **Tiers with a cap and benefits** (F32.3/F32.4 Title 1 of 1, Gold 1 of 3; "They get": logo, booth, talk slot, guest list) | A sponsor is a sponsor or a partner with a free-text label. v2 offers Sponsor/Partner and the label ("Gold") | building F32 |
| G38 | **Two logos (on light / on dark), and asking a sponsor for their logo by link** (F32.3, "Ask again") | One logo, uploaded by the club. v2 has "Add logo" instead of "Ask again" | building F32 |
| G39 | **Where logos show — switches** (tickets and emails, programme screens, certificates, ID cards) | Logos show on the event page and in the app, always; designs don't pick them up. v2 shows this read-only and points to Designs & look | building F32 |
| G40 | **Sponsor contact** ("only your team sees it") and **sharing the guest list with sponsors** (F32.3 "112 of 389 ticked Share my details") | No contact field; no consent-to-share question or export to sponsors. Not built | building F32 |
| G41 | **On the day: deliverables checklist and booth scans** (F32.5) | Nothing tracks what a sponsor was promised or booth visits. Not built; the page stays the same list on the day | building F32 |
| G42 | **After the event: sponsor report** (F32.6) | No per-sponsor reach report. Not built | building F32 |
| G43 | **A person as co-organiser** (F13.1 "Fathima R. · Co-organiser · from the co-host club") | Co-organising is per club: a co-host club's owner and admins. v2 lists the club, not people in it | building F13 |
| G44 | **Bulk invites by email or phone, one a line, by WhatsApp** (F13.2) | Volunteers are added one at a time with a name and email; the invite goes by email. v2 keeps "Add another" in the sheet | building F13 |
| G45 | **Access only on the day / until the event ends** (F13.2 Access cards; F13.1 "Until 23 Dec", "Sun 07:00–20:00") and **"Access ended" after** (F13.4) | Volunteer access has no window in the product. Not built | building F13 |
| G46 | **Who's working now** (F13.3: on shift, checked in N, last scan) | Check-ins per volunteer exist on the door team (check_ins); there's no shift or "now" view. Comes with Event day | building F13 |
| G47 | **A "Partner" choice when inviting a club** (F13.5 "Logo on the event page only — no access") | Partners are added under Sponsors (logo only, no invite). v2 points there instead | building F13 |
| G48 | **The designer itself redrawn** (F16.2 "Edit the ticket": side panel over a live preview) | The current designer (35 ready designs + the layer canvas, per audience) is large and works; v2 links into it rather than rebuild it now. Designer: confirm it can keep its own look, or draw its v2 | building F16 |
| G49 | **Designs on the day / after** (F16.3 reprints and "locked while doors are open"; F16.4 "sent with these designs") | No lock on designs during the event and no per-design send history. The page stays the same on the day | building F16 |
| G50 | **"Preview with a guest" / "Use club's again"** (F16.1) | Both exist inside the designer (a registration's preview, reset to the club's). v2 doesn't duplicate them on the card | building F16 |
| G51 | **Switching off door mode, ID cards, live room, activities, certificates, feedback per event** (F27.1) | These are always available; there's no per-event switch. v2 lists them as "Always there" with a link | building F27 |
| G52 | **"The menu follows these switches"** (F27.1 notice) | The menu is fixed; pages for unused features stay. Needs G51 first | building F27 |
| G53 | **Features locked while doors are open** (F27.3) | Nothing locks during the event. Not built | building F27 |
| G54 | **Details locked on the day / after, "Reopen for 7 days"** (F12.4, F12.5) | The product locks nothing, and an update sends no email or push. v2 shows the stage notice instead: on the day "a new time or place reaches the page at once, but nobody is told — send an update"; after, "changes still save and the report and certificates use them". Needs a backend lock (+ who may reopen) to build as drawn | building F12.4 |
| G55 | **Choosing the short code** (F7.4 "myo.app/e/gemini-hack/ig-story", "can't change once used") | The code is made by the server. v2 says so | building F7 |
| G56 | **Pausing a link** (F7.3 "Pause link") and **links on the day** (F7.5) | A link can only be retired (it stops counting; still opens the page). No pause, no on-the-day view | building F7 |
| G57 | **Who each link brought** (F7.6: the guests per link) | Registrations carry their source, but there's no per-link guest list API. Not built; Guests can filter by source later | building F7 |
| G58 | **The short domain myo.app** (F7.2–F7.4) | Links are myotherapp.in/l/<code>. Shown as they are | building F7 |
| G59 | **A 9:16 story poster** (F15.1 "Story 9:16") | The share kit's posters are 4:5, square, 1.9:1 and 16:9 (backend social SIZES); guest posters do have a story format. "Square 1:1" is offered instead | building F15 |
| G60 | **Sending a post back to its editor** (F15.2 "Send back") | A waiting post can be approved, edited or cancelled; there's no "send back" with a note | building F15 |
| G61 | **Quick posts on the day** (F15.3 "Story · doors are open", "Post · keynote starting") | No on-the-day texts exist; the kit is the same all through. The photo card goes to the club site's photo library (there is no per-event photo store) | building F15 |
| G62 | **The recap** (F15.4: thank-you post with the day's numbers, photos 6 of 20, recordings, "Publish recap" to the event page / club site / thank-you email) | No recap, event photos or recordings exist. Closeout has the thank-you email and certificates | building F15 |
| G63 | **A switch for the guest's photo** (F28.1 "Let guests add their photo") | The photo is always offered (optional for the guest) and deleted 30 days after the event; shown in the preview caption instead | building F28 |
| G64 | **Views per network** (F28.1 "2,340 views on WhatsApp, LinkedIn, Instagram") | The product counts clicks on guests' links (and unique people), not views, and not per network. Shown as Link clicks | building F28 |
| G65 | **A reward for top sharers** (F28.1 "top 3 get a hoodie", "Gets a hoodie" tags) | Top sharers are listed by sign-ups; nothing ties them to swag (Quests and swag are separate) | building F28 |
| G66 | **"Next time" tips** (F28.2: "Posters brought 1 in 5 sign-ups", "Most views came from WhatsApp status") | No such insights; the figures are there | building F28 |
| G67 | **Walk-ups as their own group** (F2.3 "Walk-ups 4" chip) | A walk-up is a guest added by hand and checked in; nothing marks them as walk-ups, so there is no chip or count | building F2 |
| G68 | **Issuing one guest's certificate from the panel** (F2.6 "Issue certificate") | Certificates are issued from the Certificates page (to everyone who came, or re-sent there); the panel shows "No certificate yet" and links to the full page | building F2 |
| G69 | **A "Confirmed" chip and review rows in the list** (F2.1 "Confirmed 141", a "Waiting review" row) | The list holds confirmed guests only; registrations waiting for review live in Review queue, so the chip links there | building F2 |
| G70 | **Decide now, tell people later** (F3.1 banner "decisions stay private until you send outcomes", F3.2 "Nobody is told until you send outcomes", F3.3 Send outcomes) | A decision is sent the moment it is made: confirming sends the ticket (or the pay link), declining sends the decline email. v2 says so in the banner and under the buttons; F3.3 is not built | building F3 |
| G71 | **A private team note on a registration** (F3.2 "Note for your team (private)") | Requests carry the decline note only (sent to the person); there is no internal note | building F3 |
| G72 | **"For next time" tips on the closed queue** (F3.5 "Applicants waited ~12 days…") | No such insights; the KPIs and the per-day chart are shown | building F3 |
| G74 | **Switch a guest to another ticket type** (F26.2 "Switch to a Student ticket", the difference refunded) | No endpoint moves a registration between ticket types | building F26 |
| G75 | **Give a ticket to someone else** (F26.4 transfer: new name and email, old QR stops, ask them to fill the form) | No transfer endpoint; today it's remove + add by hand, which issues a new ticket and loses the payment link | building F26 |
| G76 | **Message the waiting list** (F26.1 "Message waitlist") | Messages go to registrations only (everyone / checked in / not, roles, or picked guests); the waiting list isn't an audience | building F26 |
| G77 | **Refund requests from guests and a refund policy** (F26.5: guests ask after the event, the club accepts or declines; "Your policy: no refunds after the event", Edit policy) | Guests can give a free ticket back from their email (Given back); there is no refund request and no refund policy on the event | building F26 |
| G78 | **Undo after a refund** (F26.3) | A refund goes to Razorpay at once and can't be called back; v2 holds it for 8 seconds in the browser before sending | building F26 |
| G79 | **WhatsApp as a channel for a message or an update** (F4.2, F4.3, F4.7 toggles) | Messages go by email (with app push as a separate send); live updates by app push. WhatsApp sends only the ticket and set templates | building F4 |
| G80 | **"Waiting for review" as an audience** (F4.2) | Message audiences are registrations (everyone / checked in / not); requests can only be told by the review emails | building F4 |
| G81 | **Saved drafts of a message** (F4.2 "Save draft") | A message is sent or discarded; journey templates are the only saved emails | building F4 |
| G82 | **Read rates** (F4.1 "Read (app + WhatsApp) 61%", F4.3 "read 71%") | Deliveries report sent / delivered / failed; push sends count reads club-wide only (Posts & templates), not per event message | building F4 |
| G83 | **A "Food & breaks" update kind** (F4.3) | Updates are schedule, room or general | building F4 |
| G84 | **An AI assistant's draft waiting for approval on the page** (F4.6) | Assistant actions over MCP are confirmed from their own link (one per action); there is no list of pending drafts to show here | building F4 |
| G85 | **Filter the log by channel** (F29.1 Email / WhatsApp / App chips) | The log filters by kind (ticket, certificate, message) and problems; channel is shown per row | building F29 |
| G86 | **SMS when a number isn't on WhatsApp** (F29.1 "Sent as SMS", F29.3 "WhatsApp → SMS") | There is no SMS channel; a WhatsApp send that can't go falls back to email when the event allows | building F29 |
| G87 | **A suggested fix for a typo and resending a message to one guest** (F29.2 "We suggested this", both messages resent) | The log gives the provider's reason; v2 lets the club correct the address. Tickets and certificates are resent; a broadcast message can't be resent to one person | building F29 |
| G88 | **WhatsApp on automatic emails** (F10.1 "Email + WhatsApp", "Doors are open" on WhatsApp only) | Journey and review emails go by email; there's no WhatsApp channel per automatic email | building F10 |
| G89 | **Schedule a send-again and its breakdown** (F10.3 "Now / Schedule", "Confirmed 3–3 Dec while it was off 8 · Added by import 4 · Already have it 219") | A send-again goes now, to one eligible count (+ people with no email); no schedule, no breakdown by why | building F10 |
| G90 | **WhatsApp credits warning** (F10.6) | No WhatsApp sending, so no credits | building F10 |
| G91 | **Test the scanner, and leaving test scans out of the figures** (F5.1 "Test the scanner", F5.4 "2 test scans … were left out") | Every scan is a real check-in; there's no test mode | building F5 |
| G92 | **A logged "let in again"** (F5.2 "Already in — let in again" row, F5.3 "Let in again (logged)") | The gate says "Already checked in" and stops; a re-entry isn't recorded | building F5 |
| G93 | **Programme screens** (F18.1 "Main hall screen", "Pair with code", "Add a screen"; F18.3 what the screen shows; F18.2 "Screens 2") | Kiosks and print stations pair; there's no screen device and no 6-digit pairing code. The Live room has its own big-screen page | building F18 |
| G94 | **A door phone's health** (F18.2 battery, last seen, "Offline · 4 waiting", "Waiting to sync 4 check-ins"; F18.4 "every check-in reached the server", "collect borrowed phones") | Gate phones queue offline check-ins on the phone; the server doesn't see the phone, its battery or its queue. Kiosks and print stations report online / last seen | building F18 |
| G95 | **Why a second card was printed** (F11.3 "Lost it / Name is wrong / Damaged / Other", F11.4 "Lost 5 · name fixed 3 · damaged 1", "Reprint — lost card · by Arjun N.") | A second card is an override; the job records that, not the reason or who printed it | building F11 |
| G96 | **A station's test print** (F11.1 "Test print", "test print OK at 10:02") | Stations report online / last seen; there's no test job | building F11 |
| G97 | **Guests who joined on their phones** (F6.2 "168 joined on their phones", F6.4 "Joined on phones 168 · 79% of the 288 who came") | The room has no join count; quiz players per round is the nearest | building F6 |
| G98 | **Phone pings left today** (F6.2 "4 pushes left today", F6.3 "Phone pings today 0 of 4 used") | The server enforces one push every 3 minutes, 10 a day, but doesn't report how many are used; the page states the rule | building F6 |
| G99 | **Spam flags on questions** (F6.2 "Looks like spam", "Reject 2 flagged") | Questions are approved or rejected by hand; nothing scores them | building F6 |
| G100 | **Start / stop Q&A** and **Email answers** (F6.3 "Start Q&A", F6.4 "Email answers") | Q&A is always open while the room is; there's no switch and no email of answers. The empty state opens the presenter and big screen instead | building F6 |
| G101 | **Match solo people into teams** (F19.1 "Match 23 solo people") | People looking for a team are listed; there's no matcher. The row opens the teams view | building F19 |
| G102 | **Reminders from Activities** (F19.1 "Remind Sara", F19.2 "Remind 13 teams" via app + WhatsApp, F19.3 "Nudge", "Message all teams") | No judge or team reminder; the banner opens Messages | building F19 |
| G103 | **A judge's own scoring link** (F19.3 "Copy judge link", F19.1 "Judges get their own link — no account needed") and **scores lock at a time** | Judges are scored for in the console; there's no judge link or lock time | building F19 |
| G104 | **Extend the deadline** in one tap (F19.2) and a time / prize on a quiz (F19.1 "12:30", "Google swag") | The close time is edited in the competition settings; quizzes have no time or prize | building F19 |
| G105 | **Offer another size when one runs out** (F14.2 "Offer L instead", door mode offering L when M runs out) | Door mode reports a size has gone; volunteers hand another by hand | building F14 |
| G106 | **Return leftovers to stock / Back to club** (F14.3) | Store items already share the club's stock; door swag has the event's own stock with no return | building F14 |
| G107 | **Message the people who didn't collect paid items** (F14.3 "Message 4") | The orders list shows them; no per-order message from here | building F14 |
| G108 | **Share the report with partners** (F21.2/F21.3: a read-only link with Numbers / Feedback quotes / Photos / Money switches, "opened 5 times", link expiry) | The report is a PDF; the report list gets it by email | building F21 |
| G109 | **Pick the feedback quotes** for the report (F21.2 "3 picked by you", "11 people said this") | The report shows the best-rated written feedback | building F21 |
| G110 | **"For next time" notes** carried into a duplicate (F21.4) | Duplicate copies tickets, form and agenda; no notes | building F21 |
| G111 | **Prize money** — teams' bank details, pay-by date, reminders (F21.1 "4 teams haven't sent bank details · pay by Wed 30 Dec") | Results place winners; prizes aren't paid through the product | building F21 |
| G112 | **Choice questions in the survey** (F9.5 "Best parts" / "What to fix", pick up to two, shown as bars) | The survey has rating, 0–10 and written questions only | building F9 |
| G113 | **Showing chosen reviews on the club page** (F9.5 "On the club page — Show chosen reviews") | App reviews are shown as they are; no choosing | building F9 |
| G114 | **"Didn’t arrive" filter on the certificates list** (F9.4 chip "Didn’t arrive 9") | The list filters by issued/revoked only; problems are counted from the summary and resent in one go, and the Delivery log lists each | building F9 |
| G115 | **Telling people when results go out** (F20.3 "When you publish": tell the winning teams in app/WhatsApp/email, tell everyone who came) | Showing the winners only turns on the event page leaderboard; nobody is messaged | building F20 |
| G116 | **A "Winner" line on winners’ certificates** (F20.1 note, F20.3 toggle, F20.4 "17 certificates now say Winner") | Certificates carry no placing | building F20 |
| G117 | **Prizes not tied to a track** (F20.1 "Audience choice — guests vote in the Live room", several places per prize with rewards each, "₹50,000 in all", "Make a winners post", "Change order" for ties) | A prize is a hackathon track with one free-text reward; places are 1st–3rd per team; Live room polls aren’t linked to results | building F20 |
| G118 | **Payment fees, discount totals, settlement and the payout** (F9.6 "Taken off: discounts, payment fees", "To your account ₹87,862 · expected Tue 12 Jan", ledger Settled / On its way, "Payout to club account ••4521") | Finance knows sales, refunds and costs; gateway fees, discounts used and payouts aren’t recorded | building F9 |
| G119 | **Keep only guests who opted in** (F9.7 "Keep 189 of 389 guests — only people who ticked ‘Keep me posted by this club’") | There is no such tick on sign-up; keeping contacts copies every guest | building F9.7 — page says "Keep all N guests" |
| G120 | **A time limit on kept contacts** (F9.7 "For 12 months — then removed by themselves" / "Until I remove them") | Kept contacts stay until removed; nothing expires them | building F9.7 — choice left out |
| G121 | **Report recipients** for the clear-up email have no place in F9.7 | Live setting (the report is emailed before the list is cleared) | put in the Change date dialog |
| G122 | **Event templates** (F22.1 "Start from a template — meetup, workshop, hackathon or study jam") | No templates exist; copy a past event or start blank | building F22.1 — option left out |
| G123 | **Draft saved as you go** (F22 header "Saved as a draft as you go", "draft saved 10:42") | Nothing is saved until Create draft (a draft needs a kind, a date and a place) | header says "Saved when you create the draft" |
| G124 | **Co-host club picked while creating** (F22.2) | A co-host invite needs the event to exist; Setup › Team sends it | a line points there |
| G125 | **Choosing the event's link** (F22.2 "Event link … Use suggestion", taken-link error) | The server makes the slug; it can't be set on create | field left out |
| G126 | **"Both" in person and online** (F22.2 Where) | An event is online or in person | two choices |
| G127 | **Who can find it** on publish (F22.4 "Public — club page and search") | No visibility setting on an event | left out |
| G128 | **Tell the club's followers** on publish (F22.4 switch) and **Schedule…** | Publishing has no notify switch and can't be scheduled | left out |
| G129 | **Duplicate: tickets, "for next time" notes** (F22.6) | Price and places come along; separate ticket types and notes aren't copied | rows say what really comes |
| G130 | **Cancel (F22.5) redesign** — reason picker, message preview, money rows, type CANCEL | Waits for the owner: refund and cancel changes are confirmed before they're built | current dialog kept |
| G131 | **See status** (F23.4) and an error reference | No status page; the request id isn't shown to the page | Try again + error code and time |
| G132 | **Ask Rahul P. for access** (F23.5) and the owners' names | No access-request flow | the page says to ask an owner |
| G133 | **Edits kept on this device; retried on their own** (F23.2) and per-field "Not saved" tags | Unsaved edits live only in the open page; nothing retries by itself | banner says the edits are still here |
| G134 | **Co-host: contacts masked, exports and messages off** (F23.6) | Co-hosts can do everything but refunds, cancel, delete, duplicate, clearing data now and co-host management; nothing is masked | banner lists what really stays with the host |
| G135 | **Actions from search** (F30.3: check in, resend ticket from a result) and **message search** | Search finds guests, events, past guests and pages; acting on a guest happens on their row | results open the guest's drawer |
| G136 | **A Help button** (F30.4 draws the panel, not what opens it) | — | panel opens from search ("Help for this page") and the ? key |
| G137 | **Help "for this page"** (F30.4 per-page articles with read times) and **chat replies "in about 5 minutes"** | Answers carry only a topic, no page and no read time; a question becomes a help request answered by email and in Help | answers that mention the page come first; the panel says replies come by email |
| G138 | **Approve and let in at the door** (F24.3 "Sign-up not approved yet") | The door has no outcome for a sign-up still in review; the scan reads as not recognised. Leads approve from Guests › Review | door keeps its current card; approve from Review |
| G139 | **F24 door outcomes restyle** (red/amber cards, "Search by name", "Add as walk-up" under the card) | The /gate console already has every other outcome (wrong event, not recognised, walk-ups, search) with tested copy; it is the DevFest-proven door, so it is not restyled in this pass | deferred: restyle /gate after an owner OK and a real-door test |
| G140 | **Phone frames (F25)**: "Menu" sheet with the event's pages and "swipe left to check in" | Phones get the event switcher + page pills at the top of each event page; rows open the guest drawer, no swipe | pills + drawer; swipe not built |
| G141 | **Follower emails in the list** (F33.1) | The followers list carries name, org and username; email is only on the follower's own profile | org · @username under the name; contact in the drawer |
| G142 | **Add speaker; "Send her a link" to fill their own profile; "Invite her to" an event; auto-update upcoming events when they edit** (F33.2–F33.3) | Speakers join the book from an event's agenda; profiles are claimed by the speaker; copying onto upcoming events is a button | drawer: talks, contact + consent, notes, "Copy the profile onto upcoming events" |
| G143 | **Speaker topics** column (F33.2) | Speaker profiles have no topics | column left out |
| G144 | **Partner events, money given, paid/due and "logo asked by link"** (F33.4) | Club partners are name, role, since and logo; sponsor money lives on each event (Setup › Sponsors, Money) | Since + Logo in/missing; add, edit, logo, remove |
| G145 | **Past-guest groups with invite actions** (F33.5: came 2+, came once, signed up never came, gone quiet; "kept until") | Kept contacts are grouped by event; those four segments exist for followers, not kept contacts; nothing expires kept contacts | groups by event + recent list; invite actions not built |
| G146 | **Connect WhatsApp as a 4-step flow in Inbox** (F34.2: checks each key as pasted, warns on a 59-day token) | Keys are pasted and verified on WhatsApp settings in one form | Inbox links to it when nothing is connected |
| G147 | **"Mine" for email; assigning mail** (F34.1 assignee picker on any conversation) | Only WhatsApp chats have an assignee; mail has none | Mine lists WhatsApp only |
| G148 | **"Suggest a reply"** (F34.1) | No AI reply suggestion in the inbox | saved replies only |
| G149 | **F34.1 thread look** (yellow/grey bubbles, assignee dropdown in the head) | The open conversation reuses the product's WhatsApp and mail threads (window, templates, notes, attachments, forward) as they are | restyle of those two thread components is a follow-up |
| G150 | **Scheduled and draft posts** (F35.1 "Scheduled Tue 22 Dec", "Draft · edited 2 h ago"; F35.2 "Schedule") | A post goes out when it's posted | every card reads Posted; Post now only |
| G151 | **Post audience and attachments** (F35.2 "Who sees it": followers or past guests who agreed; "Event card"; "fix the text for 15 minutes"; editors' posts wait for approval) | Posts go to the club page and every follower's feed; text, a photo or a poll; no edit window, no approval for posts | Photo and Poll only; the push warning says deleting doesn't unsend |
| G152 | **F35.3 email editor in the new look** (field chips, live preview with a real guest, "uses its own copy" banner) | The email editor (blocks, attachments, audience, timer, test send) is the current one at /emails/{id} | Edit opens it |
| G153 | **Merch "How it's given" as Sold / Free for some / Both, "Top 3 poster sharers"** (F35.5) | Items have a price, on-sale switch, who can get it and roles that get it free; no poster-sharer rule | Add/Edit uses the catalogue's item sheet as it is |
| G154 | **Post comments in the card** | Comments, replies and insights stay on the Threads page | the card menu links there |
| G155 | **Grouped link rows** (F36.1/F36.2 "Guest posters · one link per guest", "Share buttons · made by each event · 14 links") | Club links are listed one by one; guest-poster and share-button links live on each event | one row per club link; Opened → signed up → the link's second step |
| G156 | **Make, edit and QR a club link inside /v2** | The v2 Links page is event-scoped; club links are made on /links | New link and rows open /links |
| G157 | **Free-ticket code check** (F36.4: seats at risk per event, "Only works for people I send it to") | A 100% code is made like any other; codes have no invite-only restriction | New code uses the product's code dialog |
| G158 | **Website sections, live preview and "Rewrite" advice in Grow** (F36.5) | The website editor (/website) has the templates, movable sections and photos; nothing judges the top line | Grow shows the site's address, template, short link and 30-day figures; Edit website opens the editor |
| G159 | **X and WhatsApp community on the club; per-account Shown switch** (F36.6) | The club keeps Instagram, YouTube, LinkedIn and a website; a link shows when it's filled | four rows, Add opens the club profile |
| G160 | **Design card usage** (F36.7 "6 events · edited 2 Dec", preview with a real guest's details) | Club layouts carry a version, not which events use them | name, Starter / Club design · vN, Edit |
| G161 | **"Who can see the club" switches** (F37.1: listed in club search, show past events, show follower count) | Club pages are always public with their past events and follower count; there is no club-level visibility setting | left out |
| G162 | **Edit the club name and handle in Settings** (F37.1) | PUT /clubs/update ignores the name; handles change through MyOtherApp's admin (with aliases) | both shown read-only, "Names change through support" |
| G163 | **Two named owners and "Hand over"** (F37.2 "Two owners, no shared login") | The owner is the club's own login; team members are admin, editor or door. No second owner, no hand-over | owner row = Club account; note says everyone else signs in as themselves |
| G164 | **"Only for one event" access** (F37.2 door volunteers / co-organiser, "ends by itself") | Volunteers and co-host clubs are managed per event (Team, Co-hosts); there is no club-level list of time-boxed access | left out; each event's Setup › Team keeps them |
| G165 | **Turn on two-factor inside Settings** (F37.3 switch) | 2FA setup needs the QR code, a code check and recovery codes — that flow is on /security; members have no 2FA | "Set up" / "Manage" open /security |
| G166 | **A member's name and email are editable** (F37.3) | The member's name and email come from the invite; there is no endpoint to change them | read-only |
| G167 | **App notifications row in message counts** (F37.4 "No limit") | Message usage counts email and WhatsApp only | two rows |
| G168 | **"Ask an owner to buy" request to the owners' notifications** (F37.4 footnote) | Nothing sends that request | a line telling non-owners to ask the owner |
| G169 | **Recent payouts** (F37.5: per-event settlements, refunds with dates) | Money goes straight to the club's own Razorpay; the dashboard has no settlement feed. Each event's Money page has its payments and refunds | "Payouts and refunds" card opens Money |
| G170 | **"Sign-ups from a key are labelled"** (F37.6 notice) and making/rotating keys inline | The API key's secret shows once, with scope and IP choices: that flow stays on /settings/integrations | New key and Manage open /settings/integrations |
| G171 | **Club-wide assistant permissions** (F37.7 "What assistants can do" switches) | Each connection carries the scopes ticked when it was connected; there is no club-wide switch | each assistant shows its scopes as tags |
| G172 | **"Top questions this week" and per-club MCP address** (F37.8; F37.7 mcp.myotherapp.in/c/{handle}) | Help answers are one list (no weekly ranking); the MCP address is one for every club (api.myotherapp.in/mcp), the club is picked at sign-in | "Common questions" (search filters them); the one address with Copy |
| G173 | **Email-first sign-in in two steps, "Email me a code instead"** (F38.1–F38.3) | Sign-in takes a username or email with the password on one form (with its two-factor step and Google); there is no emailed sign-in code | the product's LoginForm inside the new frame (DcAuthFrame) |
| G174 | **Pick a club after sign-in** (F38.5) | A login belongs to one club (the club account, or a member of one club) | not built |
| G175 | **Sign-up as a person first, then "What brings you here", email code, "Start a club" verify** (F39.1–F39.6) | A club applies in one flow (club, contact and login, interests and links, review) and waits for approval (AwaitingApproval) | the product's SignupFlow inside the new frame; F39.7 "first look while we check" stays the awaiting-approval screen |
| G176 | **Door pages swapped to the new frame** (/login, /forgot-password, /signup, /join) | The live door pages keep AuthFrame until cutover; DcAuthFrame takes the same props, so each page swaps one import | **owner decision:** swap with the /v2 cutover |
| G177 | **F10.2 editor drawn on the dc look** (blocks list with drag handles, preview card, inspector with Align and Space above/below) | The product's editor (blocks, live preview for a sample or real guest, Block / Theme / Subject inspector, send test, save, send-again offer) now opens inside the event shell at /v2/events/{id}/messages/automatic/{template} and …/review/{stage}; its panels keep the current look. Align and per-block spacing aren't block settings | editor reused in the v2 shell; restyle is a follow-up |
| G178 | **Motion still to wire** (M0 spec rows) | Tokens and classes are in dc.css; not yet used: the door's check-in flash and shake (`.dc-celebrate`/`.dc-shake` — the /gate restyle is G139), the sending bar on a live count (M8 uses `.dc-bar`, which only moves when a page shows real progress), the tab indicator sliding between tabs (it cross-fades), the event menu chevron turn, a 35% drawer backdrop (the overlay is @moa/ui's) | listed so the next pass picks them up |
| G179 | **Co-host club's own view of an event, and "Leave this event"** | The current dashboard has both (`features/cohosts`: `canLeaveEvent`, `leaveCohostedEvent`; MISSING_PAGES §8); /v2 has no frame and no route for them | needs a frame; until then co-hosts use the current pages |
| G180 | **Organisers shown on the event page** | Current Team page picks which organisers the public event page shows (MISSING_PAGES §7); no /v2 control | needs a frame in Setup › Team |
| G73 | **Search by answer** (F3.1 search "Name, email or answer") | The requests search matches name, email and phone | building F3 |
| G16 | Figma section **F31 is missing** (F30 → F32) | Something was removed — check it isn't one of the above | structure audit |

## 3. Data the design shows that the API does not have yet

| # | Where | What | Built as |
|---|---|---|---|
| D1 | Home KPI "Average rating" | A club-level average feedback rating | KPI shows **Page views** until the API returns it |
| D3 | Events subtitle "389 confirmed all-time" | All-time confirmed count; `/clubs/events/figures` has only upcoming registrations | Subtitle leaves it out |
| D4 | Live overview "Q&A to review" KPI | Pending questions count beside the door figures | 4th card shows the last check-in; the live room is one click away |
| D5 | Closed overview "Recommend score" and "What to change next time" themes | NPS-style score and grouped feedback themes | Shows No-shows and Rating instead; themes left out |
| D6 | Closeout checklist states for Certificates, Money, The report | Whether each step is done | Now worked out from real data for money, certificates, the report and close (`event-closeout.tsx`); other rows still say "Check" with a link |
| D7 | "How to find it" (e.g. "Gate 2, Yamuna building, 3rd floor") | No directions field on an event. v2 shows the map pin and map link there instead; a free-text directions field needs the backend | Shown as the pin editor |
| D8 | Turnout per ticket type (F8.5 "Came", "No-shows", "Show-up" per row) | Check-ins are counted per role, not per ticket type. v2 shows taken per type and came / no-shows only for all tickets | Shown as "—" per row |
| D9 | Check-in time on the guest list (F2.3 "In · 10:09") | The list says whether someone is in, not when; the time is on the guest panel (from their profile) | Shown as "In" |
| D10 | Decisions per day (F3.5 chart) | Analytics has registrations received per day, not decisions per day | The chart shows registrations per day |
| D12 | The provider's fee on a refund (F26.2 "The provider keeps ₹18") | Payments carry amount, refunded and refundable, not the gateway fee | Not shown |
| D13 | Sent / arrived figures per registration email (F10.1 "333 sent · 99% arrived" on Thanks for registering) | Review emails report only their last send-again; journey emails report their last send | Shows "Always on while you review registrations" or the last send-again |
| D14 | A door opening time of its own (F5.1 "opens itself Sun 08:30") | "Around the event" opens a day before the start; only the shut time (N min after the end) is set | Shows the day-before opening |
| D15 | When a volunteer was invited (F5.1 "Invited 2 days ago") | Volunteers carry approved or not, no invite date | Shows "Invited" |
| D16 | Mentor requests waiting and the oldest (F19.2 "3 waiting · Oldest 6 min · Room B") | Office hours are booked slots, not requests | Shows slots booked |
| D17 | Who last saw / when a judge was last active (F19.3 "last seen 16:10") | Judges carry a scored count only | Shows scored of all |
| D18 | Sizes asked for door swag from the sign-up form (F14.1 "T-shirt sizes asked") | Sizes asked come from store sales (summary.sizes); door swag shows its stock by size | Shows stock by size |
| D19 | Who earns a certificate, saved before the day (F9.1 "Who earns one" as a setting) | The audience is picked when issuing; nothing stores it ahead | Shows the usual rule, "chosen when you issue" |
| D20 | Sales per ticket type (F9.6 "By ticket type: Early bird 50 × ₹199") | The event finance summary has no per-type split | Shows how people paid and costs by kind instead |
| D21 | F9.7 says emails are removed after 30 days | Emails belong to the guests’ accounts and stay; phones, sign-up answers, delivery logs and walk-up records go | Page text says what really goes |
| D11 | "Approved, cancelled later" and "never reviewed" splits (F3.5 KPI sub-lines) | The counts are per final status only | Sub-lines show shares of received and the cancelled count |
| D2 | Home footer "6,518 emails and 785 WhatsApp sent" | Messages this month, in the overview | Generic line + link to Plan & usage |

## 4. Behaviour kept from the current dashboard

- Club-role gate, "awaiting approval" screen, plan-lock upgrade dialog.
- Notifications: same alerts, new bell (F30.1 full panel still to build).
- Role gating per route: `/v2` has its own rules in `blockedBy` (closeout money → money; new event,
  followers, posts, grow → edit_events; speakers, past guests (contacts), partners (club_profile);
  inbox → WhatsApp or Mail; settings people / integrations / AI → see_access / integrations /
  connected_apps). The shell (`DcRouteGate`) shows "You can’t open …" instead of the page.
- Motion (M0–M8): tokens `--dc-dur-*` / `--dc-ease-*` in dc.css. Buttons press to 0.97 (M6), switches slide on
  fast·enter (M2), the live badge's ring pulses every 1.6 s (M1), drawers slide 24 px + fade and dialogs
  scale 0.96→1 with shorter exits (M3), toasts rise 12 px on v2 pages (M4), new guests slide in with a lime
  tint fading over 1.2 s (M7, `useArrived`), data bars move on slow·move (M8), skeletons shimmer, the
  Settings save bar cross-fades and copy buttons read "Copied ✓" for 1.2 s. Reduce motion: 120 ms fades
  only, pulse stops. Unwired rows: G178.

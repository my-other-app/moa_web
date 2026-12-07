# Club dashboard: pages and features the redesign does not cover

**For:** the product designer drawing the remaining frames of "Club Dashboard — Redesign" (Figma `HWxdE3fIrxxKkVdZvjIqLF`).
**Source:** the live club dashboard as it is today (`apps/clubs`, not the `/v2` redesign build), read page by page. Every label, message and dialog quoted below comes from that code. Where the code didn't make something clear, the text says "Unclear from the code".
**Companion:** `docs/clubs-redesign/PARITY.md` maps each Figma frame to a current page. Its gap numbers (G1–G19) and data holes (D1–D6) were used here when this was written; PARITY.md now runs to G180 and D21.

## How to read this

- Draw every section as if the page did not exist yet. Where a frame already covers part of a feature, the section names that frame and describes **only what is missing**, plus enough of the surroundings to place it.
- "Suggested home" is always a **suggestion** for where the page sits in the new navigation:
  - **Club sidebar:** Home · Events · People · Inbox · Posts & templates · Grow · Settings.
  - **Event menu:** Overview · Setup (Details, Tickets & pricing, Sign-up form, Agenda, Sponsors, Team & roles, Designs & look, Features) · Promotion · Guests · Messages · Event day · Closeout.
- **Who can use what.** The dashboard has these roles:
  - **Owner:** the club's own account.
  - **Admin.**
  - **Editor.**
  - **Door staff.**
  - **Co-host club's team:** a co-host club's team works on another club's event. Its limits are noted section by section.

  Beyond the role, two more things hide or lock a section:
  - **Plan gating:** a section can carry a lock. It still opens, its content stays readable, and acting on it opens the upgrade dialog.
  - **Server gating:** a section stays hidden until the backend has that feature.
- Sections are in the order of the new navigation. The table below lists them all.
- The Figma export used for checking keeps layer names but not always the text inside components. So "covered" sometimes means "a frame has a panel of that name". Those cases are flagged.

## Summary

| # | Page / feature | Current route | Suggested new home | Gap / hole | What Figma has today |
|---|---|---|---|---|---|
| **Home and Events** | | | | | |
| 1 | WhatsApp card on the club Home | `/` | Home (D1/D2) | — | Nothing |
| 2 | Events season strip + "waiting on you" list | `/events` | Events (E1/E2), above the tabs | **G18** | One-line summary only |
| 3 | Invitation history (past co-host invites) | `/invitations` | Events, "Past invitations" from the invite banner | **G17** | Pending invites only (E1) |
| 4 | Test events | — (doesn't exist) | Overview (F1.6) | **G19** | F1.6 drawn, but there's no product feature behind it |
| **Event › Setup** | | | | | |
| 5 | Asking guests for missing answers after a form edit (8 surfaces) | `/events/[id]/edit`, `/messages`, `/attendees`, `/requests`, `/people/[ref]`, `/gate/[id]` | Sign-up form → Messages → Guests → Door | **G12** | Only F12.3's "N people answered this" note |
| 6 | "Give your ticket back" switch + "Given back" list | `/events/[id]/edit`, `/attendees` | Tickets & pricing (switch), Guests (list) | — | Only a count in F2.6 |
| 7 | Organisers shown on the event page | `/events/[id]/team` | Team & roles | — | Nothing |
| 8 | Co-hosts tab: host's co-host list, co-host's own view, "Leave this event" | `/events/[id]/cohosts` | Team & roles | — | Invite step only (F13.5) |
| 9 | Door links (per-door gate link, walk-ups, new link, expiry, link-opened console) | `/events/[id]/team`, `/events/[id]/check-ins`, `/gate/[id]?key=…` | Team & roles / Door set-up | **G5** | Doors and a door code (F5.1, F13); no links |
| 10 | Admission numbers format editor | `/events/[id]/idcards` | Designs & look | — | Numbers shown, not set (F11.1, F16.2) |
| 11 | Card printing rules: auto-print, reprint policy, pre-printed stock | `/events/[id]/idcards` | Designs & look (or Features) | **G6** | Read-only mentions (F11.1, F27.3, F18.1) |
| **Event › Promotion** | | | | | |
| 12 | Automatic social posting campaign (scheduled posts, statuses, reconnect) | `/events/[id]/promote` | Posts & share kit | — | Share kit only (F15) |
| **Event › Guests** | | | | | |
| 13 | Event payments list, partial refunds, cancellation panel | `/events/[id]/payments` | Closeout › Money / Guests (F26) | — | Refund flows partly (F22.5, F26, F9.6) |
| **Event › Event day** | | | | | |
| 14 | Check-ins log: undo a check-in, filters, export | `/events/[id]/check-ins` | Door (F5.2) | — | Panel and row icon only |
| 15 | Gate door picker for signed-in volunteers (incl. "Add a door") | `/gate/[id]` | Door phone console (F5.3) | — | Nothing |
| 16 | Kiosk and guest-phone set-up panels | `/events/[id]/team` | Devices (F18) | **G3** | Print-station list only |
| 17 | Self check-in kiosk (tablet, full screen) | `/kiosk` | Devices, new "Kiosk" kind | **G3** | Nothing |
| 18 | Print station screen (laptop, full screen) | `/print-station` | Devices / ID cards | **G3** | Dashboard list only (F11.1, F11.2) |
| 19 | Guest phone check-in page | `/s/[token]` | Devices (guest-facing phone frame) | **G15** | Nothing |
| 20 | ID cards print queue: Retry/Cancel, "Send one guest's card" | `/events/[id]/idcards` | ID cards (F11.2) | — | Partly, needs checking |
| 21 | Live room "The look" theme editor + big-screen controls | `/events/[id]/live` | Live room | — | Small preview only (F6.1) |
| 22 | Present mode (projector page) | `/present/[id]` | Launched from the Live room | **G10** | Nothing |
| 23 | Note: what `/screen/[id]` really shows | `/screen/[id]` | Devices (F18.3) | — | F18.3 draws a different screen |
| 24 | Networking figures, live variant | `/events/[id]/check-ins`, Overview | Overview Live (F1.3), Door (F5.2) | — | Mostly covered |
| 25 | Competition: rubric, rounds, tracks, team tools, mentor hours | `/events/[id]/competition` | Activities (F19) | — | Basic teams, judges, board |
| 26 | Quests (tasks → milestones → rewards, stations, door modes) | `/events/[id]/quests`, `/gate/[id]` | Activities | **G1** | One "Quest" row in F19.1 |
| 27 | Games (Hero Cards, Scavenger Hunt) | `/events/[id]/games` | Activities | **G2** | Nothing |
| 28 | Paid merch store (selling at registration, orders, hand-over) | `/events/[id]/store`, `/gate/[id]` | Event day, beside Swag & merch | **G4** | Free swag (F14) and catalogue (F35.4) only |
| **Club pages** | | | | | |
| 29 | Follower profile | `/followers/[userId]` | People › Followers › a follower | — | List only (F33.1) |
| 30 | WhatsApp inbox team tools (assign, notes, block, 24-hour window) | `/whatsapp` | Inbox (F34.1) | — | List, thread, reply only |
| 31 | WhatsApp broadcasts, templates and settings | `/whatsapp/broadcasts`, `/whatsapp/templates`, `/whatsapp/settings` | Inbox / Posts & templates / Settings | **G9** | Key pasting (F34.2), saved replies (F34.3) |
| 32 | Club mail address set-up | `/mail/settings` | Settings › Club mailbox | **G11** | Nothing (F34 reads mail only) |
| 33 | Threads (club posts, polls, comments, insights) | `/threads` | Posts & templates › Posts | **G7** | Composer only (F35.1, F35.2) |
| 34 | Announcements: history and insights | `/announcements` | Posts & templates or Grow | **G8** | Single send only (F4.3, F4.7) |
| 35 | Club email library | `/emails` | Posts & templates › Email templates | — | Editor only (F35.3) |
| 36 | Merch catalogue: card contents, missing edit fields, delete dialog | `/merchandise` | Posts & templates › Merch | — | Partly (F35.4, F35.5) |
| 37 | Club-wide Finance | `/finance` | New "Money" item, or Home | **G13** | Nothing |
| **Settings** | | | | | |
| 38 | Per-person WhatsApp and Mail permissions | `/access` | People & roles (F37.2) | — | Mentioned in F13.5 text only |
| 39 | Security: sessions, sign-in history, password, two-factor | `/security` | Settings › Your account / Security | **G14** | Panel names only (F37.3), sign-in code (F38.4) |
| 40 | Support request thread | `/help/requests/[id]` | Help › a request | — | List only (F37.8) |
| 41 | Notifications bell: alert kinds F30.1 doesn't show | shell | Notifications (F30.1) | — | Panel drawn |
| **Sign-in, shell and stand-alone pages** | | | | | |
| 42 | "Your club is awaiting approval" screen | shell (any route) | Sign-up flow (F39.7) | — | F39.7 assumes the dashboard opens |
| 43 | "You've been signed out" dialog | shell | Shell states (F23) | — | Landing page only (F38.8) |
| 44 | Platform notice (maintenance) banner | shell | Shell | — | Nothing |
| 45 | Approve an AI assistant's request | `/confirm/[token]` | Stand-alone page | — | Card inside Messages only (F4.6) |
| 46 | Connect a partner app (consent page) | `/integrations/connect` | Stand-alone page | — | Nothing |
| 47 | Admin "sign in as this club" hand-off | `/impersonate` | Stand-alone page | — | Nothing |

PARITY's **G16** (Figma section F31 is missing between F30 and F32) can't be checked from the code. It may have been one of the items above.


---

## Part 1 — Home and the Events list

### 1. WhatsApp card on the club Home

**Route:** `/` (club Home), between the "Messages this month" usage card and the retention line.
**Suggested home (suggestion):** Home (D1/D2), under the messages line that D1/D2 draw. Neither frame has a WhatsApp card.
**Shown only when:**
- the person has the WhatsApp permission;
- the server has WhatsApp;
- a number is connected.

Otherwise nothing renders. There is no empty or locked variant.

**Content:**
- **Header:** "WhatsApp", with a link on the right: "Open inbox →" for people the inbox is open to, else "WhatsApp settings →".
- **Number row:** green chat icon, the display number (or "Your number"), the verified name (or "No verified name yet"), and a **quality badge**: "Quality: High" (green) / "Medium" (amber) / "Low" (red) / "Not rated yet".
- **"Messaging limit"** line, with the small note "Your business portfolio's limit, shared by all its numbers". The value is "{n} people a day", "No daily limit" or "Not set yet".
- **Four figures** (last 7 days):
  - "Conversations" ({n} open)
  - "Unanswered" ({n} unread)
  - "Replies" (last 7 days)
  - "Reply time" (median, as "{n} s / min / h min", or "—")

The same figure block, with a status badge (Active / Not working / Disconnected) instead of the link, also heads `/whatsapp/settings` (see §31).

**Gap/data hole:** related to D2 (Home message line), but this card is separate.

### 2. Events page: season strip and "waiting on you" list (G18)

**Current route:** `/events` (the top of the page, above the event list).
**New home (suggestion):** top of club sidebar › **Events** (E1/E2), between the page title/summary and the status tabs. The strip could also live on **Home** (D1/D2), but D2 covers only the single next event, not the cross-event list below.

**What E1/E2 already have (do not redraw):**
- Title "Events" with a one-line summary (E1: "Nothing upcoming · 1 past event · 389 confirmed all-time"; E2: "1 past event · 389 confirmed · 288 checked in · 74% turnout").
- A pending co-host invitation banner with two buttons (see G17).
- Status tabs Upcoming · Live now · Drafts · Past · All, an ownership filter (hosted / co-hosted), search, sort, month-grouped rows. PARITY notes the row's one-line "signal" (see below) is kept.
- D2 (Home, event upcoming) has a countdown for the *next* event ("6 days until doors open") and a task list for that one event ("41 applications to review").

**What is missing:** the four-figure season strip, and the cross-event attention list. Both are described below in full, plus the row details E1 may want to check against.

#### Purpose and who sees it
- Everyone who can open Events sees the strip and the list (no role gating in the code for these parts). Money figures count only the club's **own** events; a co-hosted event's money goes to its host, so it is never in "Collected" or "owed".
- The figures refresh on their own every 60 seconds while the page is open.
- Loading: a single grey block (about 108 px tall) where the strip goes; the attention list is simply absent until figures arrive. If the figures fail to load, both the strip and the list are left out silently and the page falls back to the summary line "Everything your club runs, past and next."

#### Header line (already in E1, for reference)
- When figures are known: "{n} upcoming · {registered} registered · ₹{collected} collected · {n} past" (the "past" part only if there are past events).
- To the right: a plan limit meter for "events per month" and the **New event** button. When the club is at its monthly limit the button shows a lock icon and opens the upgrade prompt instead of the form.

#### Season strip — four tiles in a row
Layout: 4 across on wide screens, 2×2 on medium, stacked on narrow.

| Tile | Big number | Note under it | Extra |
|---|---|---|---|
| **Upcoming** | Count of upcoming events (published, not ended; includes co-hosted ones) | "next in 2d" / "next in 3h" / "next now" (relative time to the next event's start), or "nothing scheduled". If any upcoming events are co-hosted, appends " · {n} co-hosted" | A link under the note carrying the **next event's name**, opening that event. Missing when nothing is scheduled. |
| **Registered** | Total registrations across upcoming events | "of {capacity} places" when the upcoming events have capacity limits (sum of their caps), else "across {n} upcoming" | — |
| **Collected** | "₹{amount}" money taken for the club's own upcoming events (tickets + merch) | "₹{amount} still owed" when guests owe money (registered but unpaid), else "for upcoming events" | — |
| **Waiting on you** | Total count of all attention items (below) | "nothing right now" when 0, "see below" otherwise | When the count is above 0, this tile is drawn larger/emphasised ("hero" size); at 0 it is small/quiet. |

Relative time format used everywhere here: "now" (under an hour), "in 3h" / "3h ago", "in 2d" / "2d ago" (under a week), "in 3w" / "3w ago" (under 5 weeks), then "in 2mo" / "2mo ago".

#### Attention list ("waiting on you")
A vertical stack of notice bars directly under the strip. Each bar has a coloured tone, a short tag on the left, one sentence with the event name in bold, and one secondary button on the right. **At most 4 bars show**; the rest are only counted in the "Waiting on you" tile (there is no "see more"). If there is nothing, the whole list is absent.

Order and content (items appear in this order, one bar per event):

| # | Tone | Tag | Sentence (exact copy) | Button → destination | When the server lists it |
|---|---|---|---|---|---|
| 1 | Green (admit) | "Now" | "Doors are open at **{event}**." | "Open gate" → the gate/door screen for that event | Upcoming event whose doors are open right now |
| 2 | Amber (caution) | "Review" | "{n} registration(s) to review at **{event}**." (singular "registration" for 1) | "Open Review" → the event's review queue | Any event with registrations waiting for approval |
| 3 | Amber | "Closing" | "Sign-up for **{event}** closes {in 5h / in 1d}." | "Share links" → the event's tracking links page | Registration still open and it closes within the next **48 hours**; soonest first |
| 4 | Amber | "Attendance" | "Nobody was marked present at **{event}**, so certificates cannot go out." | "Mark attendance" → the event's attendee list | Event has ended, had registrations, but zero people checked in or marked attended (not drafts); most recent first |
| 5 | Red (refuse) | "Draft" | "**{event}** is {in 3d / 2d ago} and still a draft." | "Finish setup" → the event's edit form | Draft whose start date is within the next **7 days** or already past |

#### Event rows (for checking against E1's row)
Each row in the list carries:
- **Date block**: two-digit day over short month (e.g. "07 / DEC"); "TBD" when no date. Times are shown in India time.
- **Name** (link to the event), **status badge** (Draft, Published, Live, Closed, Archived, Cancelled), a "Co-host" badge naming the host when the club is a co-host, and an amber pill "{n} under review" linking to the review queue when registrations wait.
- "Hosted by {host} and {co-hosts}" line when co-hosted.
- Meta line: weekday + time · relative time ("Sat, 6:00 pm · in 3d"); place with a pin icon ("Online" for online events); price ("₹199 entry", "Paid" when the price is unknown, or "Free"); category name.
- **Signal line** (coloured, one of): "Draft — not public yet" (amber); "Cancelled — guests told" (red); "Doors open" (green); "Attendance not marked" (amber, ended with registrations and nobody in); "Full" (green); "Sign-up closes in 1d" / "Registration closes in 1d" (amber, within 2 days); "Sign-up open" or "Reviewing registrations" (grey); "Sign-up opens in 3d" (grey); "Sign-up closed" (red). Ended events with attendance show no signal.
- **Figures**: registrations ("{n} of {cap}" with a progress bar that turns green when full, or "{n} registered"); for review events "{received} received" with "{x} of {cap} in" / "{x} confirmed" under it. Then "views" with "{n}% sign up" (before the event) or "came" with "{n}%" (during/after). Then "collected ₹{n}" with "₹{n} owed" (only for paid events or ones that collected money).
- **One primary button** by state: Draft → "Finish setup"; Cancelled → "Open console"; Doors open → "Open gate" (primary style, with a door icon; the whole row gets a green border); Ended → "Closeout"; otherwise "Open console". Then a "⋯" menu (copy public link — toast "Public event link copied"; duplicate; cancel; delete with confirmation "This removes the event from the app. It cannot be undone from here." and a "Keep it" cancel button). Duplicate is covered by F22.6.
- Grouping: upcoming rows under "Happening now", "Today", "This week", "This month", "Later", "Undated"; past rows under month headings ("November 2026"). When sorted by "Most registered" or "Most viewed", no group headings.
- Tab counts: the scope chips show counts ("Upcoming 3", "Happening now 1", "Drafts 2", "Past 12"); the "Happening now" count is the number of events with doors open.
- Sort options: "Soonest first" (default except Past), "Latest first" (default on Past), "Most registered", "Most viewed". Search placeholder: "Search events". Pager at the bottom, 20 per page, noun "event/events".

#### Empty, loading, error
- List loading: three grey row placeholders.
- List error: "Events could not load" / "Try again in a moment."
- Empty states (title / description / button):
  - Search: "Nothing matches that search" / "Try another word, or widen the scope."
  - Co-hosted filter: "No co-hosted events here" / "When another club invites yours to co-host one of its events and you accept, it shows here." / button "See invitations" (→ `/invitations`).
  - Upcoming: "Nothing coming up" / "Create an event and it appears here with its sign-ups, money and a countdown." / "Create an event".
  - Happening now: "No doors open right now" / "An event shows here from a day before it starts while its gate is open."
  - Drafts: "No drafts". Past: "Nothing has run yet". All: "No events yet" (+ same description and "Create an event" as Upcoming).

#### Related pages
- Strip "next event" link → event Overview. Attention buttons → Door/gate, Guests › Review queue, Promotion › Links, Guests › attendee list, Setup › Details. Row buttons → event Overview, Door, Closeout, Setup.
- Co-hosted empty state → Invitations (G17).

**Gap:** G18.

### 3. Invitation history (G17)

**Current route:** `/invitations` (sidebar item "Invitations", with a handshake icon and a count badge of invitations waiting).
**New home (suggestion):** E1 already shows *pending* invitations as a banner on Events (its copy says "Invites used to live under Invitations"). The history needs a home: suggested as a "Past invitations" link/drawer from that banner on **Events**, or a section in **Settings › Club profile / People & roles**. Mark as suggestion.

**What E1 already has:** a banner per pending invitation ("Women Techmakers Kochi invited you to co-host IWD Kochi 2027" / "Sat 6 Mar · Infopark Kochi · you'd see guests and help at the door.") with two buttons (presumably Accept / Decline). Not drawn: the confirm dialogs, the read-only state for non-admins, the invite's note/sender/expiry line, and everything about past invitations.

#### Purpose and who uses it
- Lists other clubs' invitations to co-host one of *their* events. Waiting ones can be accepted or declined; the rest are history.
- **Only the owner or an admin** can accept or decline. Everyone else on the team can read the page. For them a grey notice shows at the top: "Only your club's owner or an admin can accept or decline invitations. You're signed in as {role}." and, on each waiting card, in place of the buttons: "Your owner or an admin answers this."
- **Server gating:** the sidebar item only appears when the server has co-hosting. If the page is opened on a server without it: grey notice "Co-hosting isn't available here yet."
- Waiting invitations are re-checked every 2 minutes (keeps the sidebar badge and the Home card current).

#### Page layout
- Title "Invitations". Sub-text: "Clubs that asked yours to co-host one of their events. Once you accept, your team manages the event with theirs and it shows on your club's page."
- Top right: a toggle chip **"Show past"**. Off (default) = only waiting invitations; on = waiting + every past one.
- Loading: two grey card placeholders (~140 px each). Error: red notice with the server's message, or "Your invitations could not be read."

#### Sections
1. **"Waiting for an answer · {n}"** — waiting invitations, soonest-to-expire first.
   - With "Show past" on and nothing waiting, a line: "Nothing is waiting for an answer."
2. **"Past"** (only with "Show past" on) — every invitation not waiting, in server order.

Empty (no invitations at all): handshake icon, title "No invitations waiting" (Show past off) or "No invitations yet" (Show past on), description "When another club invites yours to co-host one of its events, it shows here, and your owner and admins get an email."

#### Invitation card (same card for both sections)
- Left: the event's poster thumbnail (64 px wide), or a calendar icon placeholder.
- Line 1: host club's logo (small round) + "**{Host club}** invited you to co-host". On past cards, a status badge after it:

| Status | Badge label | Tone |
|---|---|---|
| accepted | "Co-hosting" | green |
| declined | "Declined" | red |
| left | "Left" | grey |
| removed | "Removed" | grey |
| cancelled (host withdrew the invite) | "Cancelled" | grey |
| expired | "Expired" | grey |

- Line 2: **event name** (larger). It is a link to the event only when the status is "Co-hosting"; otherwise plain text.
- Line 3: date and time (calendar icon), place (pin icon; "Online" for online events), and when the event already has other co-hosts, "Hosted by {host}, {co-host A} and {co-host B}".
- The host's note, if any, as an italic quote with a left rule: "“{note}”".
- Footer line (small, grey): "Sent {2 days ago} by {person}"; for waiting cards add " · expires in 5 hours" / " · expires in 2 days" / " · expires now"; for past cards add " · {status in lowercase} {relative time}" (e.g. "· declined 3 days ago", "· co-hosting 1 week ago", "· removed 2 days ago").
- Right side:
  - Waiting + owner/admin: **Decline** (secondary, X icon) and **Accept** (primary, check icon; shows a spinner while a reply is being sent; both disabled while busy).
  - Waiting + other roles: "Your owner or an admin answers this."
  - Co-hosting: **"Open the event"** button.
  - Other past statuses: no action.

#### Confirmation dialogs (exact wording)
- **Accept** — title "Co-host {event}?"; body "Your team can then manage {event} with {host}'s, each member with their own role. It shows on your club's page, and your followers hear about it once it's published. Refunds, cancelling and deleting stay with {host}." Buttons: "Not now" / **"Accept and co-host"** (primary).
- **Decline** — title "Decline {host}'s invitation?"; body "{host} is told. They can invite you again later." Buttons: "Not now" / **"Decline"** (destructive red).

#### Results
- Accepted: toast "You're co-hosting {event}" with "It's in your events now, with {host}."
- Declined: toast "Invitation from {host} declined".
- Failure: an error toast with the server's message; if the invite has meanwhile been withdrawn, expired or answered elsewhere, the list refreshes itself.

#### Related
- **Home** shows a card while invitations wait (title "A club invited you to co-host" or "{n} clubs invited you to co-host", up to 3 rows of "{host} · {event}" with date and expiry, "and {n} more on the Invitations page.", button "Review invitation(s)" → this page).
- Events page co-hosted filter empty state → "See invitations".
- The other side (a host inviting a club, cancelling an invite, removing a co-host) is F13.5 Team & roles.

**Gap:** G17.

### 4. Test events (G19)

**Finding: there is no test-event concept in the club dashboard.**
- Event schemas in the dashboard have no test flag; the events list, overview and status badge know only Draft / Published / Live / Closed / Archived / Cancelled.
- The only "test" concept is in **Settings › Integrations** (F37.6): an API key can be "Live: real events" or "Test: test events only", and a webhook endpoint can be "Live events" / "Test events". The help text there says: "Test keys only see and change test events, which nobody else sees and which send no emails." Webhook deliveries can carry a "Test" tag.
- On the backend, objects created with a test key are stored apart from real events ("test mode's objects, never in the real tables"), so they never reach the dashboard's event list, Overview or any event page.
- Therefore F1.6 "Overview — Test event" (an event "made by College ERP with a test key" shown in the dashboard) depicts something that does not exist. It needs a backend feature first (test events visible to the club, a test flag on the event, and rules for what they send). No section to draw from current code.

**Gap:** G19.


---

## Part 2 — Event › Setup

### 5. Asking guests for missing answers after a form edit

**Gap ID:** G12 ("F12.3 warns, but no 'ask them' flow").

**What the redesign already draws:** only **F12.3 · Sign-up form — Editing a question people answered**. It has an inline note on one question ("142 people answered this" / "Old answers are kept. The 9 who picked 'Freelancer' will show as 'Other'. New guests see the new choices."). Nothing else in this flow is drawn: no confirm-before-save summary, no "ask them now" step, no Ask panel, no progress list, no markers on guest lists, no door view. The only other hit for "ask" ("Ask them to fill in the sign-up form", in F26.4 Transfer a ticket) is a different feature.

**The idea in one paragraph (for the designer):** a club changes the sign-up questions of an event people have already signed up for. The platform keeps every answer anyone gave. It works out who is now **missing** an answer: a question that must be answered and applies to them, but is blank, or their chosen option no longer exists. It lets the club send exactly those people one message with a **personal link** where they add only those answers. No sign-in is needed and their ticket stays as it is. The club can track each "ask" (sent / opened / answered / still missing), send up to 2 reminders, and close it. Door volunteers see missing answers on a guest's card and can fill them in at check-in. This never blocks admission. A "person" is a confirmed registration **or** an open registration request (under review, or confirmed but unpaid).

**Who:** asking (opening the Ask panel, Remind, Close) needs the **edit_events** capability ("whoever can write to the guests", the same people who can use Messages). Without it, lists and markers are still shown, but buttons are hidden and the copy says "Someone who can write to the guests can ask them." **Moving answers from an old question** is only for **owner and admin**. At the door, filling answers needs the volunteer's **Check-in** permission. **Server gating:** if the backend lacks the feature, every surface is hidden. The Ask panel itself says "Asking for answers isn't available yet / It arrives with the next update of MyOtherApp. Nothing here needs you." **Plan:** the WhatsApp channel needs the plan's WhatsApp feature (see the channel row below). Nothing else here is plan-gated in the code.

**Suggested home (suggestion):** the whole flow starts in **Setup › Sign-up form** (after save). The ongoing list lives in **Messages**. Markers and filters live in **Guests** (guest list + review). The door part lives in **Event day › Door** (phone console). The Overview gets an attention item.

The guest-facing page behind the personal link is on the public website, not in the club dashboard. It is out of scope here.

#### G12.1 "Change the questions for N people?" — confirm before saving (Setup › Sign-up form)

- **When:** the club saves the event's settings (`/events/[id]/edit`, the questions step) on a **published or live** event, and the questions changed. The dashboard first asks the server what the change does. The dialog appears only if at least one person has already signed up **and** there is something to report. If the server has no preview route, the save goes ahead as before. For a draft, or with nobody signed up, there is no dialog.
- **Type:** a blocking alert dialog, max ~560 px wide, scrolls if long (max 85% of the viewport height).
- **Title:** "Change the questions for {N people}?" ("1 person" / "N people", Indian digit grouping).
- **Description:** "{X registered and Y under review} already answered this form. Every answer they gave is kept. Here is what changes for them." It shows only the parts that apply. With no breakdown it reads "People already answered this form." The first letter is capitalised.
- **Body:** up to six groups. Each has a small uppercase heading and a bullet list. Each group appears only if it has items. Question names are shown in curly quotes:
  - **Added**: "“{question}” must be answered / is optional — {N people} haven't answered it yet" (or "— nobody it applies to yet").
  - **Now required**: "“{question}” — {N people} left it blank" (or "— everyone it applies to has answered").
  - **Choices taken away**: "“{option}” from “{question}” — {N people} picked it; their answer is kept but no longer counts" (or "— nobody picked it").
  - **Reworded — answers kept**: "“{old wording}” → “{new wording}”".
  - **New answer type**: "“{question}”: {old type} → {new type} — {N} answers don't fit the new type" (the type words come from the shared question-type vocabulary, e.g. short text, choice).
  - **Removed**: "“{question}” — {N} answers stay on their records, no longer asked" (or "— nobody had answered it").
- **Actions:** "Back to editing" (cancel, closes the dialog, nothing saved) · primary "Save changes" (shows "Saving…" with a spinner, and both buttons are disabled while saving). If the save fails, the dialog closes and the error shows on the form under the questions (a 422 means the form's own rule errors).

#### G12.2 "Saved. Ask the people already signed up?" — after saving

- **When:** the save succeeded, the change **added** questions or made some **now required**, at least one person hasn't answered them, and the user has edit_events. Otherwise the editor leaves straight to the event's page.
- **Title:** "Saved. Ask the people already signed up?"
- **Description:** "Up to {N people} haven't answered the new questions yet. One message with a personal link lets them add just those answers; their ticket stays as it is." (With no count: "Some people haven't answered the new questions yet. …")
- **Actions:** "Not now" (closes and goes to the event's Overview; the copy notes they can be asked later from Attendees, Review or Messages) · primary "Ask them now" (clipboard icon). This opens the **Ask panel** (G12.3) with the new and now-required questions already ticked.
- After the Ask panel closes, the editor goes to **Messages** (`/events/[id]/messages`) if an ask was sent, or to the **Overview** if not.

#### G12.3 The Ask panel ("Ask for missing answers")

The same panel opens from: the after-save dialog (G12.2), the Overview attention item (G12.5), the Messages list (G12.4), the "Ask them" bar on the filtered guest list and review list (G12.6), and a person's "Ask again" / "Ask for missing answers" (G12.6, G12.7).

- **Type:** a right-side sheet, full width on mobile, max 560 px on desktop. Header and footer are fixed and the middle scrolls.
- **Title:** "Ask for missing answers". When opened for specific people it reads "Ask {name} again", or "Ask {N people} again" without a name.
- **Subtitle:** "One message with a personal link: they add only what you ask for, no sign-in needed, and their ticket stays as it is. The first send is free; a reminder counts as a message."
- **Loading:** three skeleton blocks. **Error:** "The questions could not load / Close this and try again in a moment." **Event has no questions:** "This event asks no questions / Add questions under Settings first, then ask the people already signed up to answer them."

**Sections, top to bottom:**

1. **What to ask** (eyebrow label). A bordered list of every current question, each with a checkbox:
   - Line 1 is the question as written.
   - Line 2 is the status: "{N people} missing", or "{N people} left it blank" (optional questions left blank or answers no longer valid), or "everyone has answered". This is followed by " · must be answered" or " · optional".
   - **Default ticks:** every question someone is missing, or the questions the opener passed in. **Maximum 20 ticked**: once 20 are ticked, the other boxes are disabled.
   - Note under the list: "Only people who haven't answered a ticked question are asked, and only for what they haven't answered."
2. **Who it reaches.**
   - A big line: "{N people}". While counting it shows "Counting…" with a small spinner. With nothing ticked it shows "Tick a question". On error it shows "Couldn't count who this reaches", plus the line "Nothing is sent until it's counted." and a "Try again" button.
   - The count re-runs about 250 ms after the ticks stop changing.
   - For everyone, if the event has open registration requests, there is a switch: "Include registrations under review ({n})". It defaults to on.
   - For specific people: "Only {name / N people}, if they still haven't answered."
   - If nobody is left, a neutral notice tagged "Nobody": "Everyone has answered this question / these questions. Tick another, or there's nothing to ask." Send is then disabled.
3. **How** (channels). Three rows, each with a checkbox, an icon, a name and a reach line. Push and Email default to on.
   - **App notification**: "{N} can get it".
   - **Email**: "{N} can get it".
   - **WhatsApp**: "{N} can get it · from your club's number" when available, defaulting to on. Otherwise the row is greyed and disabled with the reason:
     - not on plan: "WhatsApp messages aren't on your plan."
     - not connected: "Connect your club's WhatsApp number first, under WhatsApp → Settings." plus a link "Connect WhatsApp" to `/whatsapp/settings`
     - template not approved: "Your “details_needed” WhatsApp template isn't approved yet. Submit it under WhatsApp → Templates." plus a link "WhatsApp templates" to `/whatsapp/templates`
     - otherwise: "Your club's WhatsApp can't send this yet."
     - While checking: "Checking your club's WhatsApp…".
4. **Message.**
   - A multi-line plain-text box, about 4 rows. It is pre-filled with "We need {N more detail(s)} for your {event name} registration. It takes a minute, and your ticket stays as it is." The default follows the number of ticked questions until the user types.
   - Help line: "Plain text. The questions and the link are added under it."
   - A live counter "{n} / 300" on the right, shown in red when over. The limit is **300 characters**.
5. **Deadline — optional.**
   - A date-and-time picker. Help text: "The link closes then. Without one, it stays open until the event."
   - Validation, shown in red under the field: "Pick a day and a time." / "Pick a time that's still ahead." / "The deadline can't be after the event ends."
6. **Reminder.**
   - A switch "Remind them after 48 hours", on by default.
   - Help line: "Only those who still haven't answered. A reminder counts as a message."
   - Deadline and Reminder sit side by side on wider screens.
7. **Preview.**
   - A segmented control: Email · App · WhatsApp. Below it, a tinted box shows the sample.
   - **Email:**
     - Subject: "{Event} needs {N more details} from you".
     - Then the message, a bulleted list of the ticked questions, and "Please add them by {date}." if there is a deadline.
     - Then a button-like chip "Add my details".
   - **App:**
     - Title: "{Event} needs {N more details}".
     - Body: the message.
     - Note: "Opens their personal link in the app."
   - **WhatsApp:**
     - "Hi Haritha, {Event} needs {N} more details for your registration. Please add them by {date / the event}." plus a chip "Add my details".
     - Note: "Your approved “details_needed” template; your message isn't part of it." If WhatsApp can't send, it adds: " Not sent until your club's WhatsApp can send it."
     - "Haritha" is the sample first name.

**Footer:**
- A status line on the left. It shows the first problem in amber: "Tick at least one question." / "Pick at least one way to reach them." / "Write a message." / "Keep the message to 300 characters." / the deadline problem. Otherwise it summarises, e.g. "{N people} · app notification, email".
- Buttons: "Cancel" (ghost) · primary "Send to {N people}" (send icon). It reads "Send" while counting and "Sending…" with a spinner while sending.
- Send is disabled while there is any problem, nobody to reach, or the count isn't ready.
- A double click sends only one ask.

**Results:**
- **Success toast:** "Asked {N people}". Description: "The first send of an ask doesn't count against your messages. Track it under Messages." The panel closes.
- **Failure toasts** (the panel stays open):
  - "Nobody is missing these answers any more, so there's nobody to ask."
  - "This event has ended, so nobody can be asked for answers any more."
  - the server's message, or "The ask didn't go. Try again."

#### G12.4 "Asked for answers" — the asks list on Messages

- **Where:** the bottom of the event's **Messages** page (`/events/[id]/messages`), under all other messages, as its own panel. **Suggested home:** Messages.
- **Hidden** when the backend lacks the feature, while loading, or when nothing was ever asked **and** nobody is missing anything.
- **Header:** "Asked for answers". On the right, in amber: "{N people} missing answers" (when anyone is). If the user may ask and someone is missing answers, there is a secondary button "Ask for missing answers", which opens G12.3 for everyone.
- **Empty (nothing asked yet):** "Nobody has been asked yet. Ask the people who are missing answers: one message with a personal link to add them." Without permission the second sentence becomes "Someone who can write to the guests can ask them."
- **Error:** "Could not load the asks / Reload the page to try again."
- **Each ask (row):**
  - Title: the questions asked, comma-separated (or "Answers").
  - Meta line: "{who sent it} · {relative time, e.g. 3 h ago; full date on hover} · {channels, e.g. app notification, email} · until {deadline}".
  - Status pill: **Open** (info colour) or **Closed** (neutral).
  - Progress bar (green): answered out of people.
  - Figures row: **Sent** {n} (plus " · {n} failed" in amber if any) · **Opened** {n} · **Answered** {n} ({%}) · **Still missing** {n}.
  - **Open asks only:** a reminder line, then the actions.
    - The line reads one of: "Reminder {k} of 2 due {date}." / "{k} of 2 reminders sent." / "Both reminders have gone.", always followed by " A reminder counts as a message."
    - **"Remind now"** (secondary, bell icon). It is disabled when both reminders are used or nobody is still missing. Success toast: "Reminded {N people}" — "A reminder counts against your messages." Failure toasts:
      - "Both reminders for this ask have gone. Ask again to reach them once more."
      - "The last reminder went less than 12 hours ago. You can remind them again in {3 h / 40 min / less than a minute}." (or "… Try again later.")
      - "The reminder didn't go. Try again."
    - **"Close"** (ghost, x-circle icon). There is **no confirmation dialog**. Success toast: "Ask closed" — "No more reminders go out, and its links say it has closed."
    - Rules: at most 2 reminders per ask, including the automatic one, at least 12 hours apart.
  - Door staff can read the list but see no buttons.

#### G12.5 Overview attention items + "Move the answers" dialog

- **Where:** the event **Overview**'s attention list (amber items), next to other items such as unpaid registrations.
- **Item "missing answers"** (when anyone is missing an answer):
  - Title: "{N people} haven't answered every question".
  - Body: "Missing: {Q1} ({n}), {Q2} ({n}) and {k} more." Then one of:
    - "An ask is open; Messages has the progress." (or "{n} asks are open; …")
    - "Ask them: one message with a personal link to add just those."
    - (no permission) "Someone who can write to the guests can ask them."
  - Pressing it opens the Ask panel if the user may ask. Otherwise it links to the guest list filtered to missing answers (`/attendees?missing=1`).
- **Item "answers under an old question"** (owner/admin only, at most 2 shown):
  - Title: "Answers under an old question: {Old key in words} ({n})".
  - Body: "The form no longer asks it, so these answers count for nothing. Move them to the question that replaced it."
  - Pressing it opens the Move dialog. The fallback link is the settings questions step.
- **Move dialog:**
  - Title: "Move the answers under “{old key}”".
  - Text: "{n} people answered a question the form no longer has. Move their answers to the question that replaced it, and they count as answered there."
  - Field: "Move to", a select with the placeholder "Choose a question".
  - Help line, which changes once a question is picked:
    - before: "Only people who haven't answered the question you choose get the old answer."
    - after: "Anyone who has already answered “{Q}” keeps that answer; theirs under the old question stays too. Everyone else's moves."
  - Buttons: "Cancel" · primary "Move the answers" (disabled until a question is picked).
  - Success toast: "Moved {n} answers". If some were skipped, the description reads "{N people} had already answered the current question, so theirs were left as they were."
  - Failure toast: "The answers weren't moved. Try again."

#### G12.6 Markers, filter and "Ask them" on the guest list (Attendees) and Review

- **Row marker** (guest list rows and review rows): a small amber pill with a clipboard icon reading "{n} missing". Hovering shows "Missing: {Q1}, {Q2}". It sits under the guest's name. On Review it shows only while the registration is still open (a decided one is never asked).
- **Filter chip:** an amber "Missing answers ({n})" chip in the filter row. It appears once the server supports it and someone on that list is missing answers, or while it is on. It is a URL filter `missing=1` on Attendees and a local toggle on Review.
- **When the filter is on**, a thin bar appears under the toolbar:
  - Attendees: "Missing answers: a question they must answer is blank, or their choice is no longer one of its options. Nothing is blocked; the door sees it."
  - Review: same text, ending "Nothing is blocked; you can still confirm them."
  - With permission, the bar has a small "Ask them" button that opens the Ask panel for everyone.
- **Person detail note** (Review's expanded row, and the older attendee detail): an amber box reading "**Missing:** {Q1}, {Q2}". With permission it has an "Ask again" button. This opens the Ask panel for that one person, with their missing questions ticked and the title "Ask {name} again".
- **Attendees export** note: the Excel export's last column is "any answers they're missing". The missing-answers filter is not applied to the export (this is stated in the export button's tooltip).

#### G12.7 Guest profile (person sheet / page)

- In the **Answers** section, when some are missing: an amber line "1 answer is missing." / "{n} answers are missing.". Each missing question shows a warning pill "Missing" followed by "not answered".
- In the action row, if the server allows it for this person: a secondary button **"Ask for missing answers"**. It opens the Ask panel for this person only, with their missing questions ticked and the title "Ask {name} again".
- The redesign's guest panel (F2.6) shows answers and a timeline but no missing state and no ask button.

#### G12.8 At the door (phone gate console) — missing answers

**Suggested home:** Event day › Door, phone console (F5.3 / F24 have no missing-answers state).

- **On the scan result card** after a guest is admitted, if they are missing answers, a strip appears at the bottom of the card.
  - An amber headline with a clipboard icon: "1 answer missing: {Q}" / "{n} answers missing: {Q1}, {Q2} and {Q3}".
  - If the volunteer has Check-in permission: a full-width large button "Add it now" / "Add them now".
  - If not: the line "Nothing about their admission depends on it."
  - Opening the form stops the card's auto-dismiss (admission cards normally clear after 7 s).
- **In Find (search):** each result with missing answers shows an amber pill button "{n} answers missing". Tapping it expands the same strip under the row, already open on the form. The pill is disabled without Check-in permission.
- **The fill form:**
  - One field per missing question, using the question's own type and options where the door knows them (otherwise a plain text answer).
  - Buttons: large primary "Save" ("Saving…") · secondary "Skip".
  - Note: "Ask what you can; leave the rest blank. Nothing about their admission depends on it."
  - Nothing is required, and Save is disabled until at least one answer is filled.
  - Field errors show under each field.
- **Toasts:**
  - "Saved" — "Still missing: {…}." (when some remain listed; a newly revealed conditional question can add to the list)
  - "{name}'s answers are in" (all done; the strip disappears)
  - error: the server message, or "Could not save their answers"
- Saving counts as "answered" for any open ask.

### 6. Given-back tickets and the "give your ticket back" switch (ticket self-cancel) — not covered

**Current routes:**
1. The switch: event form, "places and money" step (`/events/{id}/edit` and `/events/new`).
2. The list: event attendee list `/events/{id}/attendees`, a "Given back" panel under the list (anchor `#given-back`). The bell notification "gave their ticket back" opens `/events/{id}/registrations`, which redirects to this anchor and scrolls to the panel.
**Covered in Figma:** only a count, in F2.6's summary line ("389 guests · 288 checked in · 101 no-shows · 33 gave their ticket back"). No switch, no list.
**New home (suggestion):** switch → Setup › Tickets & pricing (F8); list → Guests (F2), as a filter/tab or a panel under the guest list.

#### The switch
- A bordered card with a ticket-X icon, label **"Attendees can give their ticket back"**, help "Their ticket emails carry a link to give it back. Only free tickets, and only before the event starts.", and an on/off switch. When on, the card is tinted in the brand colour and the icon is brand-coloured.
- New events are created with it **on** by the server. Hidden entirely on a server that doesn't support it.

#### The "Given back" panel
- Appears only when at least one guest gave a ticket back (hidden while loading, on a server without it, and at zero).
- Header: ticket-X icon + "Given back · {n}". Text: "Guests who gave their free ticket back with the link in their email. They are off the list, and each place went to the next person waiting." When the switch is now off, adds: " Giving tickets back is now switched off for this event."
- Export menu (Excel or CSV) for roles allowed to export; title "Everyone who gave their ticket back, with their reasons". Columns exported: Name, Email, Ticket, Their reason, Given back. Toast "Exported {n} ticket(s) given back"; failure "Could not export who gave their ticket back".
- Table (newest first; scrolls sideways on narrow screens):

| Column | Content |
|---|---|
| Guest | Name ("Unknown" if none) over email in small mono ("no email on file") |
| Ticket | Ticket code (mono) or "—" |
| Their reason | Their words in quotes (max 300 characters, wraps), or "No reason given" in grey |
| Given back | Date and time, right-aligned |

- Shows the first 10; button "Show all {n}" / "Show fewer".

### 7. Organisers shown on the event page — not covered

**Current route:** `/events/{id}/team` (tab "Doors" in the event menu; page title "Team & doors"), a panel under the door-team section. Not to be confused with door volunteers (F13.1–F13.4 cover those) or "Who to ask" in F12.
**New home (suggestion):** Setup › Team & roles (F13), as a section "On the event page".

#### Purpose and who uses it
Chooses which people from the club's team (and, for a co-hosted event, each co-host club's team) the event's **public page** lists as its organising team, in what order and under what role. Editable by roles with the edit-events permission; others see it read-only with "Your role can see this, not change it." (checkboxes, role fields and arrows disabled/hidden).

#### Content
- Heading "On the event page"; at the right "{n} organiser(s) listed", or "whole club team" / "whole host club team" when nobody is picked.
- Help: "Who the event's public page lists as its organising team, and in what order. With nobody ticked, it shows the host club's whole team."
- A list of everyone who can be named — picked people first (in their page order), then a divider row "Not on the event page", then the rest. Each row:
  - Checkbox ("Show {name} on the event page"). Once 24 are picked, unpicked checkboxes are disabled (24 is the maximum).
  - Photo (or initials), name, their club role ("No club role" if none); when more than one club's team is listed, " · {club name}".
  - Text field "Role at this event" (max 80 characters; placeholder is their club role). Disabled until the person is ticked. Empty = use their club role. A role typed and then unticked is remembered if re-ticked.
  - Their position number (1, 2, 3…) and up/down arrow buttons to reorder (disabled at the ends and for unpicked people).
- Footer text: "The event page lists {n} of {total} people, in this order." (+ " That is the most it shows." at 24), or "Nobody ticked: the event page shows the whole club team ({n} people)." ("host club team" when co-hosted).
- Footer buttons: "Untick everyone" (when anyone is ticked), "Discard" (when changed), **Save** (labels "Save" / "Saving…" / "Saved"; disabled when nothing changed).

#### States and messages
- Loading: three grey row placeholders. Error: "Could not load the organising team" with the server message or "Check the connection, then try again." and a "Try again" button.
- Club has no team: "Your club has no team yet" / "Add the people who run the club on the club profile, then pick who runs this event here." / button "Add the team" (→ club profile team section).
- Save success toast: "The event page lists {n} organiser(s)" or "The event page shows the whole club team". Save failure: the server's message in red under the list (not a toast); if someone is no longer on a team the list refreshes.
- People removed from a team (or whose club stopped co-hosting) are dropped from the selection automatically.

### 8. Co-hosts tab: the co-host club's own view, "Leave this event", and the host's list of co-hosts

**Route:** `/events/[id]/cohosts` (event tab "Co-hosts", shown only when the server supports co-hosting).
**Suggested home (suggestion):** Setup › Team & roles, under the "Invite a club to co-host" block that **F13.5** draws.
**Already drawn:**
- F13.5 draws the invite step: club search results and the "As: Co-host / Partner" choice.
- F23.6 draws a co-host club's read-only guest list (masked phones).
- The pending-invite answer on the Events list appears in E1 / §3.

**Page layout:** two columns. On the left, the list "Host and co-hosts". On the right, one side card (it depends on who is looking) above "How co-hosting works".

#### 2a. Side card for a co-host club ("You co-host this event") — not drawn
- Heading "You co-host this event".
- Body: "{Host club} hosts it and chooses its co-hosts. Your team manages it with theirs; refunds, cancelling and deleting stay with {Host club}."
- Footer row, for the co-host club's **owner or admin**: "Your team loses this event when you leave." with a red secondary button **"Leave this event"** (log-out icon).
- Footer row for anyone else in the co-host club (editor, door): "Only your club's owner or an admin can leave this event."
- **Confirmation dialog:**
  - Title "Leave {event name}?"
  - Text: "Your team loses this event straight away, and it comes off your club's page. {Host} is told, and can invite you again."
  - Buttons: **"Stay"** / red **"Leave event"**.
- **On success:**
  - Toast **"You left the event"**, description "Your team no longer sees it. The host can invite you again."
  - The page moves to `/events`.
  - Errors come back as the standard error toast.

#### 2b. Side card for the host's editors and door staff — not drawn
"Invite a club" / "Only your club's owner or an admin can invite or remove co-hosts. You can see who co-hosts and who is invited."

#### 2c. Side card for the host's owner or admin: invite box (search drawn in F13.5). These states are missing
- When all places are taken: tag "Full", "All {limit} places are taken. Cancel an invite or remove a co-host to invite another club."
- Search help: "Type two letters or more of a club's name or handle. Only verified clubs show."
- No match: "No verified club matches "{term}"."
- A result that can't be invited shows "Invited", "Co-hosting" or "Host" in place of the Invite button.
- **Invite dialog:**
  - Title "Invite {club} to co-host".
  - The club card.
  - "A note with the invite · optional": textarea with placeholder "Want to run this together?" and a counter.
  - Buttons "Cancel" / "Send invite".
  - Toast: "Invite sent to {club}", description "Their owner and admins are told on their dashboard and by email."

#### 2d. The list "Host and co-hosts" — not drawn
- **Header:** "Host and co-hosts", and on the right a places count: "{n} of {limit} places left", or "All {limit} places taken" in amber.
- **First row:** the host club, with logo, name, @handle and an accent "Host" tag.
- **One row per live invite:**
  - Logo, name and a status badge. The badge reads Invited (amber), Co-hosting (green), Declined (red), or Left / Removed / Cancelled / Expired (quiet).
  - Sub-line: "@handle · Invited {when} by {name} · …". The ending depends on the status: the expiry for an invite, "accepted {when}" for a co-host.
  - The invite note, if any, in italic quotes.
- **Row actions** (host owner/admin only):
  - **"Cancel invite"** on a pending invite. Dialog "Cancel the invite to {club}?" / "They can no longer accept it. You can invite them again later." with buttons "Keep the invite" / "Cancel invite".
  - **"Remove"** on a co-host. Dialog "Remove {club} as a co-host?" / "Their team loses this event straight away, and they are told. You can invite them again later." with buttons "Keep them" / "Remove co-host".
  - Toasts: "Invite to {club} cancelled" / "{club} is no longer a co-host".
- **Empty:** handshake icon, "No co-hosts yet".
  - For the host's owner/admin: "Invite a club to run this event with you. It shows on both clubs' pages once they accept."
  - For everyone else: "Nobody co-hosts this event yet."
- **"Earlier" group:** past invites (declined, left, removed, cancelled, expired), with no actions.

#### 2e. "How co-hosting works" card — not drawn
Four bullets:
- "A co-host's team manages the event like the host's own: each member with their own role."
- "The event shows on every co-host's club page, and their followers hear about it."
- "Paid tickets go through {your / Host's} payments. Refunds, cancelling, deleting and duplicating stay with {you / Host}."
- "Up to five clubs at once, invited or co-hosting. An invite nobody answers expires after 14 days."

**States:**
- Loading: grey block.
- Error: red notice with the server's message, or "The co-hosts could not be read. Try again in a moment."
- Server without co-hosting: "Co-hosting isn't available here yet."

### 9. Door links (gate links): per-door link, walk-up switch, new link, expiry

**Gap ID:** G5 ("How volunteers without accounts run doors").

**What the redesign already draws:**
- **F5.1 · Door — Set-up** draws the doors list, the door-behaviour panel and the volunteer list:
  - doors list: Registration / Help desk / Stalls / Swag desk, with the volunteers on each, or "nobody yet" / "admits nobody"
  - door-behaviour panel: "Opens and shuts itself", "Always open", "Shut", the "A desk registration is admitted at once" and "Ask for a mobile number at the door" switches
  - volunteer list: name, door and duties such as "Check-in · walk-ups · swag"
- **F13.1–F13.4 (Team & roles)** draw people with a **Door role**, invited by email/phone, with access windows ("Only on the day … Ends by itself"). There is also an event-wide **4-digit "Door code"** panel ("panel · Walk-in volunteer": "Door code · works until 20:00 today. Anyone with it gets the Door role on their phone.") and "Lost a phone?" sign-out.
- F13 also has an "Event Link Row" component instance whose content isn't in the export. **Unclear from the Figma export:** what that row shows.

**What is missing:** the current product's mechanism is different from the drawn door code. Each **door** gets its own **gate link**, a secret URL plus QR code that opens the console on a phone **at that door, with no account**. A link has a **walk-up permission**, a **30-day expiry**, can be **replaced** ("New link") or **switched off**, and has a status on the door row. None of this is drawn, nor are the "link no longer works" / "Forget this link" states on the phone.

**Who:** the Doors page shows its controls to anyone who can open the event's Doors tab. The page itself does not hide controls by role; the server refuses what a role may not do. **Unclear from the code:** exactly which roles may make links. The tab is not plan-locked.

**Suggested home (suggestion):** event menu **Setup › Team & roles** (beside the door volunteers / door code) or **Event day › Door** set-up (F5.1), as a per-door action in the "Doors" panel. The link-opened console belongs with **F5.3 Door mode on a phone**.

#### G5.1 Context: the current Doors page (`/events/[id]/team`, tab label "Doors", browser title "Team & doors")

Enough context to place the link controls:
- **Heading:**
  - Title: "Doors".
  - Sub-line: "{n doors} · {n volunteers} · the door is {open/shut/auto}". Before loading it reads "The places guests are admitted, the people and devices that admit them, and how the door behaves."
  - Header button: "Open the gate" (door icon, opens `/gate/{eventId}` in a new tab).
- **Four figure tiles:**
  - **The door**: Open / Shut / Auto, with a note such as "anyone with a ticket, any time", "every scan is refused", "shuts {n} min after the end", "opens a day before the start", "shut since the end".
  - **Doors**: number of open doors. Note: "{k} with a gate link · {r} retired · {q} quest doors", or "none named yet".
  - **On check-in duty**: count. Note: "of {n volunteers} · {p} not approved", or "no volunteers yet".
  - **Admitted**: count. Note: "through {n doors}" or "nobody yet", with a link "Check-in log" to `/events/{id}/check-ins`.
- **One attention notice** (at most one at a time):
  - door shut: caution "Shut": "The door is shut: every scan is refused, even a valid ticket." with a button "Open around the event"
  - volunteers exist but none can check in **and no door has a live gate link**: caution "Duty": "Nobody can check guests in: no volunteer has Check-in switched on and no door has a gate link. Switch it on below for whoever will be at the door."
  - no volunteers **and no live gate link**: neutral "Staff": "Nobody can scan yet. Add a volunteer, or make a gate link for a door and open it on a phone there."
- **Layout:** the Doors panel (wider) beside "How the door behaves" (drawn in F5.1). Below them come Volunteers (drawn in F5.1/F13; duties Check-in / Walk-up / Merch as switches, "Expected at" door select, "Admitted" count, remove), Kiosks, and Print stations. Under the whole thing is the event-page organisers panel.
- Loading uses skeletons. Error: "Could not load the doors / Check the connection, then try again." with "Try again".

#### G5.2 Doors panel — what each door row shows about its link (missing in F5.1)

- **Panel intro:** "Every place guests are admitted. Volunteers pick one on the console and each scan is recorded against it; a gate link opens the console at one door on a phone, with no account." If quest doors exist, it adds: "Quest stations and swag desks are listed too: they admit nobody, and are made under Quests."
- **Header count:** "{n} open · {r} retired".
- **Each door row:**
  - A kind icon: Door / Desk / Kiosk station, or a map-pin for a Station or a gift for a Swag desk. It is greyed if retired.
  - The name, a kind tag, and a "Retired" badge if retired.
  - **Link badge:** green **"Gate link on"** when a live link exists, amber **"Link expired"** when it has expired.
  - **Sub-line:** "{names} on this door" or "Nobody assigned", then, if a live link exists, " · link …{first 6 chars of the key}, walk-ups allowed, until {date time}".
  - **Right side:** "{n} admitted" (for quest doors a link "On Quests" instead).
  - **Buttons** (active doors):
    - secondary **"Gate link"** (no live link) or **"New link"** (live link exists)
    - **"Switch off"** (ghost, red, only with a live link). There is **no confirmation dialog**. Toast: "Gate link switched off".
    - a pencil button to edit the row.
- **Edit area** (expands under the row):
  - Fields: Name (max 60), Kind (Door / Desk / Kiosk station; not for quest doors), Save / Cancel.
  - Kind notes:
    - Door: "Volunteers scan here. Walk-ups too, if switched on."
    - Desk: "Spot registrations are admitted here — no QR to scan."
    - Kiosk station: "Guests check themselves in. A paired kiosk stands here."
  - "Retire this door" / "Reopen this door", with the note "A retired door leaves the console's picker; its check-ins stay in the log." / "Reopened, it is back on the console's picker."
  - "Delete" appears only if nobody was admitted there. It confirms with "Delete {door}?" — "Nobody was admitted here, so nothing is lost. Volunteers assigned to it are unassigned." Buttons: "Keep it" / "Delete". Toast: "Door deleted".
  - A retired door has no link button.
- **Add a door** (foot of the panel):
  - Name field with placeholder "Gate A, Loading bay, Front desk", plus Kind select and "Add door".
  - Toast: "{name} added" — "It is on the console picker now."
- **Empty:** "No doors yet / Name them here first: Gate A, the front desk, the kiosk. Otherwise the first scan makes one from whatever the volunteer types."

#### G5.3 "A gate link for {door}" dialog — two steps (fully missing)

**Step 1 — choose what the link may do**
- Title: "A gate link for {door}".
- Description, by door purpose:
  - Entrance: "A phone that opens it runs the gate console at {door}, with no account."
  - Quest station: "A phone that opens it records visits at {door}, with no account: hand it to the staff there. It shows a guest’s name only."
  - Swag desk: "A phone that opens it runs the swag desk at {door}, with no account: it shows the quest rewards a guest unlocked and hands them over."
  - If a live link exists, it adds: " Making a new one switches the current link off."
- **Choice (two cards, radio)**, entrances only. Stations and swag desks never register walk-ups, so the choice is hidden there:
  - "Scan tickets" — "Guests with a ticket are checked in. Nothing else." (the default, unless the current link allows walk-ups)
  - "Scan tickets and register walk-ups" — "Someone without a ticket can be put on the list and let in here."
- Buttons: "Cancel" · primary "Make the link" or "Make a new link" (link icon).

**Step 2 — shown once**
- Title: "Gate link for {door}".
- Description:
  - Always: "Shown once: scan the code from the phone at the door, or copy the link."
  - Then one of: "It may register walk-ups." / "It scans tickets only." / for quest doors, "Nobody is checked in with it."
  - Then: " It stops working {date time}."
- A **QR code** (about 224 px, white tile, skeleton while drawing).
- A read-only text field holding the full URL (monospace; it selects all on focus) and a "Copy" button. Toast: "Link copied".
- Button: "Done".

**Expiry:** the link always gets the server default, **30 days**. The server accepts 1–365 days, but the dashboard offers **no expiry choice**. A designer may want to add one; mark it as new. Once expired, the row shows "Link expired" and the "Gate link" button makes a fresh one.

**Security behaviours worth showing:**
- The key is shown only once; afterwards the row shows only the first 6 characters.
- Making a new link kills the old one immediately.
- A link stops working when the door is retired, the link is switched off, or it expires.

#### G5.4 The gate console opened from a link — `/gate/{eventId}?key=…` (phone, no account)

The console is its own full-screen phone layout with no dashboard chrome. F5.3 draws a signed-in volunteer's console. The link-specific states below are missing.

- **Opening:** the key is read from the address, stored on the phone, and removed from the address bar (the URL becomes `/gate/{eventId}`). From then on the phone stays on that door's link until it is told to forget it.
- **Identity:** the console's footer shows the **door's name** as the "person", and the permission line "Check-in" or "Check-in · Walk-up" (walk-up only if the link allows it). A link never gets Merch or full access. There is **no "Team & doors" button** (that is for full-access users).
- **Door is fixed:** the header shows the door name as plain text with a door icon. There is no "change door" button, because the phone belongs to that door. A signed-in volunteer, by contrast, gets a door picker ("Which door is this phone on?" / "Set once per device. Every scan from here is attributed to it, so the check-in log shows who came through where.").
- **Tabs:** "Check-in" (or "Scan" at a station/swag desk), "Find", and "Walk-up" only if the link allows walk-ups and the door is an entrance.
- **Error screens** (centred card with an icon, title, text and buttons):
  - **Link no longer works** (refused key; broken-link icon): "This gate link no longer works" — "The organiser made a new link or switched this one off. Ask them for the current one." Button: secondary **"Forget this link"**. This clears the stored key and falls back to the signed-in path.
  - **Not signed in, no link** (lock icon): "Sign in to open this gate" — "Sign in with the account the organiser added as a volunteer, or open the gate link they sent you." Button: **"Sign in"** (to `/login?next=/gate/{id}`).
  - **Signed in but not on the team**: "You’re not on this event’s team" — "Ask the organiser to add you under Team & doors. Nothing is broken — your account simply has no door permissions here yet." Button: "Try again".
  - **Server down / no answer**: "The gate could not open" — "The server did not answer. It may be restarting or your connection dropped — nothing on this phone is lost. Try again in a moment." Button: "Try again" ("Trying…" with a spinning icon).
  - **Nothing switched on** (signed-in volunteer with every duty off): "Nothing switched on for you here" — "Ask the organiser to switch on check-in or walk-up for you under Team & doors."
- **Polling:** the console re-reads its context every 15 s. A failed re-read after it has opened keeps the console up on the last data (the camera keeps running and scans queue offline). Only a 401/403 refusal closes it. So switching off a link takes effect at the phone's next poll.
- **Banners on the phone:** "No signal" ("{n} waiting") and "Back online" ("{n} saved scans still to send. Syncing…"). These are already drawn in F24.2.

#### G5.5 Related: the Check-ins page (`/events/[id]/check-ins`)

Mostly covered by **F5.2 / F5.4** (live figures, arrivals, by door, every admission, who ran the door). Door-link-relevant details:
- The header has "Open the gate" and (if allowed) an Export menu (CSV/Excel). Export toasts: "{n} admissions exported", or "The first {n} admissions were exported" — "Narrow the filters to export the rest.".
- The "Every admission" log can be filtered by **Door** ("Every door"), **How they got in** ("Every way in"), **Admitted by** ("Anyone"), plus search ("Name, email or ticket") and order (Newest/Oldest). It re-reads every 15 s.
- "How they got in" values: "Scanned at a door", "Self check-in kiosk", "Walk-up at the door", "Scanned offline", "By hand at the desk", "From their phone", "Volunteer app". A check-in made through a gate link is attributed to the door. **Unclear from the code:** what the "By" column shows for a link-made check-in (it shows the server's name, or "—").
- Each row has an undo: an icon, then an inline "Undo?" confirm button. Toast: "Check-in undone". F5 frames do not show undo.
- The door-shut notice: "The door is shut, so the gate refuses every scan, even a valid ticket. When it opens is set under Doors." with the button "Door settings" (to the Doors page).
- Empty log: "Nobody checked in yet / Open the gate on a phone and scan the first ticket. Each admission lands here with its door, how it was made and who made it." (When shut: "The door is shut, so the gate refuses scans for now. …")

**Links between pages:**
- Doors → Check-in log
- Doors → gate (new tab)
- Check-ins → Doors (Door settings)
- Check-ins "Not in yet → See who" → Attendees `?in=no`
- Gate footer → Doors (full access only)
- Doors quest rows → Quests

### 10. Admission numbers (format editor) — partly covered

**Current route:** inside the event's **ID cards** page, `/events/{id}/idcards` (a panel titled "Admission numbers"). ID cards is plan-locked (feature "badges"); when locked the page shows the plan lock notice.
**Covered in Figma:** the *result* appears — F11.1 "Number on the card: GH-0001 · one per ticket" (with the note that these are set in Setup › Designs & look), F16.2 ticket design shows "GH-0001", F11.3 and F9.3 show numbers. **Not drawn:** the place where the number format is set.
**New home (suggestion):** Setup › Designs & look (F16), since F11.1 already says the number is set there.

#### Content
- Panel heading "Admission numbers"; at the right, "Next {next number}" (e.g. "Next MOA-0042").
- Help text: "The number a ticket and a card carry beside the scan code: a prefix, a padded sequence, and the event code that keeps two events apart. Numbers already given out are never rewritten; a new format applies to the next ticket."
- Fields (three in a row on wide screens):
  - **Prefix** — text, max 12 characters, forced to capitals, monospace, placeholder "MOA". Empty = default "MOA". Saves when the field loses focus.
  - **Digits** — number 1–8 (only digits accepted, clamped), how many digits the sequence is padded to. Saves on leaving the field.
  - Checkbox **"End with the event code ({CODE})"** — saves immediately.
- Footer: "Reads as [MOA-0001-DF26]" live preview (prefix-padded sequence, plus "-{event code}" when ticked), then a count "{n} numbered · {m} without a number".
- When some registrations have no number: button **"Number everyone registered so far ({m})"**.

#### Actions / messages
- Saving a field: no success toast; on failure an error toast with the server's message.
- Number everyone: toast "{n} numbered" with "{first} to {last}" (e.g. "MOA-0001 to MOA-0120"), or "Everyone already has a number". No confirmation dialog.
- The panel is simply absent until its settings load. Unclear from the code: no explicit role check in the panel itself (the ID cards page's own access applies).

### 11. Card printing rules: auto-print on check-in, reprint policy, pre-printed stock

**Gap ID:** G6 ("Was off on DevFest morning; no place to turn it on").

**What the redesign already draws:**
- **F11.1 · ID cards — Get cards ready** shows a **read-only** summary: "Second card — Organisers only", "Already on the blank — Club logo, role band", "Number on the card — GH-0001 · one per ticket". It also says "These are set once in Setup › Designs & look, so nothing changes by accident on the day." **However, no Designs & look frame (F16.x) draws these settings**, so the controls have no home.
- **F27.3 · Features** lists an "ID cards — Print a card at first check-in — Adds Event day › ID cards" feature toggle. **F18.1 Devices** labels the print station "ID cards at first check-in". The auto-print idea therefore appears only as a feature-toggle subtitle. There is no actual switch with its explanation and on/off consequences.
- **F11.2 / F11.3** draw printing at the door and "Reprint with a reason" (a reason picker the current code does **not** have). The current code has no reason. It has a rule-based refusal plus an override, described below.

**Who:** the rules are edited on the ID cards page (`/events/[id]/idcards`, tab "ID cards"). The UI doesn't hide the controls by role; the server decides. **Plan:** printing is the plan's **badges** feature. Without it, the page shows a plan lock notice and the print buttons open the upgrade prompt. The settings controls are **not** plan-locked in the UI. The tab label carries a lock icon when locked.

**Suggested home (suggestion):** as F11.1 says, **Setup › Designs & look** (an "ID card rules" block next to the card design), with a read-only echo on Event day › ID cards. Alternatively **Setup › Features** (where F27.3 already has the auto-print line).

#### G6.1 The rules panel (right-hand column of the ID cards page)

Three blocks in one panel. Every change saves immediately; there is no Save button. Controls are disabled while a save is in flight.

1. **"Who may print a second card"**: a radio group of three cards. The labels and notes come from the server:
   - **Anyone** — "A second card prints from any door, whenever a guest asks."
   - **The organiser only** — "A door prints each guest's first card; another needs someone running the event."
   - **Never** — "One card per guest. The organiser can still override for the one that was lost."
2. **"Print the card at check-in"** (switch, divider above):
   - Help text: "The gate opens the print dialog on a guest's first admission. A second scan never prints."
   - Accessible name: "Print the card when a guest is checked in".
   - Default: off.
3. **"Already on the blank cards"**: a checklist (shown when the server lists layers).
   - Intro: "Tick what the stock you bought already carries; those parts are left out at print time so nothing prints twice. Layers marked pre-printed in the designer are left out too."
   - Items (label — note), from the server:
     - **Card background** — "The base colour or full-bleed brand panel."
     - **Role band** — "The coloured band behind the role."
     - **Club logo** — "The logo block at the top of the card."
     - **Event name** — "The event line above the photo."
     - **Role** — "Only if you buy separate blanks per role — VIP cards with “VIP” already on them."
   - Ticking or unticking saves the list straight away.

**Feedback:** the code shows no success toast for these saves. Failures use the standard error toast. **Unclear from the code:** the exact success feedback (the settings hook is in idcards queries; no custom toast is set).

**Page-level notice linked to auto-print:** when auto-print is on (and there are guests and a design), an accent notice tagged "At the gate" reads: "Each guest's card prints at the gate on their first check-in, so a batch is only needed for the ones you want ready beforehand." Other notices take priority:
- "Nobody yet": "Nobody has a ticket yet, so there is nothing to print. Cards follow registrations."
- "Design": "Cards print on the starter design until you make your own: the club's look, the right size for your stock, the fields guests wear." with the button "Open the designer"

**Context on the same page** (mostly in F11.1/F11.4; listed for placement):
- Header: "ID cards", with "{printed} of {registered} printed · design v{n} / starter design · {n} print runs". Buttons: "Card design" and "Print {n} not yet printed".
- Four tiles: Printed, Still to print, Design, Print runs.
- "Print a batch" with a "Mark as printed / Preview only" switch and rows Not yet printed / Everyone / per role.
- Admission numbers panel; "Print stations & queue" panel; "Cards put out" log (filter chips by how: At check-in, By hand, Batch, Walk-up, Kiosk, Test; a "Rule overridden" badge; "v{n}" in amber when printed on an older design; 10 per page).

#### G6.2 What auto-print does at the door (behaviour the switch controls)

- On the phone console, when a scan returns a **first** admission ("Checked in") and the event has auto-print on:
  - **If a print station is online** (this door's, else any), the card is sent to it automatically. Toast: "{name}'s card is printing" — "At {station}." / "At the print station.". If sending fails, it falls back to printing on the phone or laptop.
  - **Otherwise** the device's own print dialog opens with the card PDF, recorded as printed "at check-in".
  - A second scan of the same guest never prints.
- The result card then offers **"Print the card again"** (instead of "Print their card") because the auto-printed card counts.
- **Self check-in kiosk** (`/kiosk`): if auto-print is on and the guest matched, the kiosk asks the print station for the card (remote printing) or opens the print dialog on the kiosk itself. The guest's button then reads "Print my card again".
- **Who sees "At check-in" in the log:** these runs show as source "At check-in" in "Cards put out", and in the guest timeline.

#### G6.3 Where the reprint policy bites (surfaces to draw states for)

- **Gate › Find:**
  - A checked-in guest shows "In · {time}" and a large **"Print"** button.
  - The button is hidden when they already have a card **and** the policy is "Never", or the policy is "The organiser only" and the user lacks full access.
  - With a station online, Print opens the "where to print" dialog. Otherwise it prints on this device.
- **Gate › scan result card:**
  - **"Print their card" / "Print the card again"**, shown only when the server says this guest may print.
- **"Print {name}'s ID card" dialog** (used by the gate, guest profile, guest list, print queue):
  - Description: "Choose where the card prints."
  - Two cards:
    - "Send to the print station" — "It prints on its own at the station; nobody has to click."
    - "Print on this computer" — "Opens the print dialog on this screen."
  - Buttons: "Cancel" · "Send to the print station" / "Print" ("Sending…").
  - **Refused by the reprint rule:** a red alert box with the server's reason. If this person may override (full access at the door; always on the dashboard), it adds "Print it again anyway? It will be recorded as a reprint." and the primary button becomes **"Print it again anyway"**. The run is then logged with a "Rule overridden" badge.
  - **No printer:** the alert adds "You can print on this computer instead."
  - Success toast: "{name}'s card was sent. {Printing at / Will print at / Printed at {station}}." or "{name}'s card was sent to the print station."
- **Guest profile:**
  - Action **"Print ID card"** / **"Print another card"**, shown when the server allows it. It opens the dialog above when a station is ready, otherwise it prints here.
  - Under the actions: the newest card's live status pill ("Waiting for the print station", "Printing", "Printed", "Did not print", …) "on {printer} · {time}" with Retry.
  - The note "This page updates every few seconds while a card is on its way to the printer."
  - The "Card printed" status chip.
  - Under Event: the list of prints with door / printer / by.
- **Kiosk:**
  - A refusal by rule ("REPRINT_NOT_ALLOWED") or "no printer" is shown as final, with no retry.
  - Other failures offer another tap.

#### G6.4 Related

- Print stations are paired on the **Doors** page ("Print stations" panel: name, "Prints for" door or "Prints for any door", online dot, token, expiry, remove). This is drawn in F18.1 / F11.1 as station status only.
- The print queue on the ID cards page:
  - Rows show status "In the queue · no. {n}" / Printing / Printed / Did not print / Cancelled, with source, tries, "Asked at {door}", and station.
  - Actions: Retry and Cancel.
  - A "Send one guest's card" search (min 3 characters).
  - Empty state: "Nothing in the queue / Cards sent from the kiosk, the door or the guest list show up here."
  - Offline note: "No print station is online, so a card is sent to the queue only when one connects."
  - It polls every 3 s. Partly drawn in F11.2.
- Duplicate-event dialog: doors are copied "Names and kinds; no gate links."


---

## Part 3 — Event › Promotion

### 12. Promote: the automatic posting campaign (connected accounts, scheduled posts, statuses)

**Route:** `/events/[id]/promote` (owners, admins and editors; door staff don't get the tab).
**Already drawn:**
- F15.1–F15.4 draw the share kit (Instagram / WhatsApp / LinkedIn texts and posters), an editor's post waiting for approval (F15.2), on-the-day stories and posts (F15.3), and the recap (F15.4).
- F36.6 draws the club's connected accounts list.

**Missing:**
- **Accounts strip at the top:**
  - With none connected: "Connect the club's Instagram, Facebook, LinkedIn or X once, and this event's posts go out by themselves." with "Connect accounts". People who can't connect see "Ask the club's owner or an admin to connect the club's accounts."
  - A broken account shows **"Reconnect {platform} — {n} posts waiting"** with a "Reconnect" button.
  - Otherwise there is a "See accounts" link.
- **"Campaign"** list: every post, newest first. Buttons "Add post" / "Another post", and a link "Edit posts". An announcement composer opens with `?compose=announcement`. Each post has:
  - Its name, "By {name}", "approved by {name}", and when it goes out (a trigger relative to the event, or "Your own name and time").
  - **A status per platform:**
    - Draft
    - Needs approval: "An editor wrote this. Approve it to send it at its time." for approvers, or "Waiting for an owner or admin to approve it."
    - Scheduled
    - Posting
    - Posted, with a link
    - **Failed**, with the reason and one of **Retry / Reconnect / Share manually / Fix image**
    - Cancelled
    - **Paused**: "The event changed — review this post. It mentions a detail that changed (the date, time, venue or fee), so it waits until someone looks." or "Paused: {reason}." with "Review".
  - Actions Edit / Delete.
  - Confirmations:
    - "Delete the draft "{name}"?" / "It hasn't gone anywhere; it's simply removed."
    - "Cancel "{name}"?" / "Nothing more goes out from this post. Anything already posted stays on the platform." with buttons "Keep it" / "Delete" / "Cancel post".
- **"Registrations by platform"** panel: "Each post carries its own tracking link. Registrations through them show here, per platform."
- **Co-host:** a co-host club sees and posts only its own posts, marked with a "Co-host" tag.
- **Share kit note** (for reference, drawn): "Publish the event to get its share kit." before publishing. Copy toasts "{Platform} text copied" / "Couldn't copy. Select the text and copy by hand."
- Load error: "We couldn't load this event's posts. Try reloading the page."

**Suggested home (suggestion):** Promotion › Posts & share kit, as a "Scheduled posts" list above the share kit in F15.1.
Unclear from the code (not read in depth): the post editor's full field set (post-editor.tsx, trigger-picker.tsx, phone-preview.tsx). A follow-up read is needed before drawing the composer.


---

## Part 4 — Event › Guests (and the money behind them)

### 13. Event payments ledger and refunds (event-level Payments tab) — partly covered

**Current route:** `/events/{id}/payments` (event menu tab "Payments"; on a cancelled event the header action "Refunds and notices" also opens it).
**Shown when:** the user has the money permission (owner/admin) **and** the server supports refunds **and** the event is paid or cancelled. Others opening the URL see "Payments are for the club's owner and admins." On a server without it: "Payments and refunds aren't available here yet."

**Covered elsewhere:**
- F22.5 — the cancel-event dialog itself.
- F1.5 — a cancelled event's overview with Refunded / Processing / Failed counts, "Try again, or refund by bank transfer and mark it done", and cancellation email / app notification tasks.
- F26.2/F26.3 — refunding one guest in full from the guest panel (with undo); F26.5 — refund requests after the event.
- F9.6 — money summary after a paid event (gross, fees, payout, ticket-type breakdown).

**Not drawn (describe these):** a per-payment list for one event, **partial** refunds with a required reason, per-refund retry, which Razorpay account took the money, the full cancellation aftermath panel (who/when/why, how guests were told, door-paid cash to return, per-guest failed refunds with attempt counts), and the co-host read-only view.
**New home (suggestion):** Closeout › Money (F9.6) as a "Payments" list, and/or Guests (F26) for the refund flow; the cancellation panel on F1.5.

#### Co-host notice (co-hosted event)
Grey notice tagged "Co-host": "{reason why only the host can refund} Paid tickets for this event go through {host}'s payments; you can see each one here." Refund and retry buttons are hidden for co-hosts. (Reason wording follows the pattern "Only {host} can refund — they host this event.")

#### Cancellation panel (only on a cancelled event, at the top)
- Heading "This event was cancelled", with a red "Cancelled" marker at right.
- "{date/time} by {person} — “{reason}”".
- "Guests told": "{n} guests by email, {n} in the app, {n} on WhatsApp ({n} WhatsApp held back or unreachable). Each email's delivery is under Messages."
- "Refunds": progress bar, "{done} of {total} refunded · ₹{refunded} of ₹{total} · {n} on the way" (with a spinner while any are on the way; the panel refreshes itself until none are pending). If no online payments: "No online payments to refund."
- Amber notice when guests paid in cash: "{n} guests paid at the door (₹{amount}). Give that back by hand."
- Failures: red "{n} refunds didn't go through" + "Try all again" button; a list, each "{name} · ₹{amount}" over "{error or 'Razorpay didn't take it.'} · tried {n}× · your Razorpay / MyOtherApp's Razorpay", with a per-row "Try again". Retry-all toasts: "Every refund was asked for again." or "{n} refund(s) still didn't go through."

#### Totals
Three tiles: "Payments" (count), "Taken" (₹), "Refunded" (₹).

#### Payments table
Columns: Guest · Amount · Method · Paid · Status · (Refund button).
- Guest: name ("Guest" if none) over email or ticket code; under it, each refund on this payment as a small line: "₹{amount} on the way / refunded / failed · {reason, or 'event cancelled'} · {by whom} · {date}" and, if failed, the error in red and a "Try again" button.
- Amount: ₹ amount; under it "−₹{refunded}" if any was refunded.
- Method: e.g. UPI/card (or "—"); under it which account: "Your Razorpay", "{host}'s Razorpay" (co-host view), or "MyOtherApp".
- Paid: date/time.
- Status badge: Paid (green), Part refunded (blue), Refunded (grey), Failed (red), Authorised (amber), Pending (amber), Started (grey), Disputed (red).
- Refund button ("Refund", undo icon) only when something is left to refund and the status is Paid or Part refunded.
- Empty: "No payments yet" / "Each online payment for this event shows here, with a way to refund it." Loading: one grey block. Error: red notice with the server message or "Could not read the payments."

#### Refund dialog
- Title "Refund {guest name or email}".
- Body: "Paid ₹{amount}{, ₹{x} already refunded}. It goes back through your own Razorpay account / MyOtherApp's Razorpay, to the card, UPI or bank it came from, usually in 5–7 working days. The guest is told."
- Two choice cards: "All of it · ₹{left}" ("Everything still on this payment") or "Part of it" ("An amount you choose").
- Part of it → field "Amount (₹)", placeholder = amount left. Errors: "Enter how much to give back", "Use rupees and paise, like 150.50", "At most ₹{left} is left to refund".
- "Reason" (required, 3–300 characters), placeholder "e.g. Couldn't attend, asked before the event"; error "Say why, in a few words. It's kept with the refund."
- Buttons: "Cancel" / red "Refund ₹{amount}" ("Refunding…" while sending). Double clicks are safe.
- Server refusals shown inside the dialog: "That is more than is left to refund on this payment.", "This payment can't be refunded any more.", "The Razorpay account this payment went to can't be reached right now.", or "Could not ask for the refund. Please try again."
- Result toasts: "Refunded ₹{x} to {guest}. They've been told." / "Refund of ₹{x} to {guest} asked for. It shows here once Razorpay confirms it." / error "Razorpay didn't take the refund of ₹{x}: {error}. It's listed under the payment to try again."


---

## Part 5 — Event › Event day

### 14. Check-ins log: undo a check-in, and the log's filters (Event day › Door)

**Route:** `/events/[id]/check-ins` (tab "Check-ins").
**Suggested home (suggestion):** Event day › Door, the "Every admission" panel that **F5.2 · Door — Doors open** already draws.
**Already drawn:** F5.2 has the four figures, the arrivals chart, "By door", and an "Every admission" panel. Its rows show time, guest, door, how, who, and a small icon button at the end. F5.4 draws the after-event report. §9 (G5.5) also lists these points in short.

**What is missing:**

- **Undo, two steps, inside the row.** The row's last cell holds an undo icon (tooltip "Undo check-in for {name}").
  - Tapping it turns that cell into a small red rounded button, **"Undo?"**. This is the confirm step. There is no dialog.
  - Tapping "Undo?" removes the admission. Toast: **"Check-in undone"**. The guest goes back to "not in yet" on the guest list and in the figures.
  - Only one row can be in the "Undo?" state at a time. While an undo is running, every row's undo control is disabled.
  - Errors come back as the standard error toast.
  - Every row has the control. The code has no role check, so the server decides. Door staff can open this page.
- **Panel header:** "Every admission" on the left, "Refreshes every 15 seconds" on the right. The list re-reads every 15 s.
- **Toolbar** (not visible in F5.2):
  - **Door** select: "Every door", then "{door} · {count}".
  - **How they got in** select: "Every way in", then "{way} · {count}". The ways are: Scanned at a door / Self check-in kiosk / Walk-up at the door / Scanned offline / By hand at the desk / From their phone / Volunteer app.
  - **Admitted by** select: "Anyone", then "{name} · {count}". It shows only when anyone has scanned.
  - Search box "Name, email or ticket", which waits 300 ms after typing stops.
  - **Order** toggle: Newest / Oldest.
- **Row details** the design should show:
  - The guest's name is a link that opens the guest profile side sheet.
  - The sub-line reads "{ticket} · {role}".
  - The time shows a date too when the log spans more than one day. Under it: "{relative time}", or "synced {time}" for a scan made offline.
  - "By" shows "Self check-in" for kiosk admissions.
- **Pager** under the list: "{n} admissions", page-size select (50 by default), page numbers.
- **Header actions:**
  - **Export** menu (CSV / Excel). It needs the exports permission and is disabled when the log is empty. Toasts: "{n} admissions exported", or "The first {n} admissions were exported" + "Narrow the filters to export the rest.". The error toast falls back to "Could not export the check-ins".
  - **"Open the gate"** opens `/gate/{id}` in a new tab.
- **States:**
  - Loading: five grey rows.
  - Error: "Could not load the check-ins" / "Check the connection, then try again." with a "Try again" button.
  - Filters match nothing: "Nobody matches" / "No admission matches these filters." with a "Clear the filters" button.
  - Empty, door open: scan icon, "Nobody checked in yet" / "Open the gate on a phone and scan the first ticket. Each admission lands here with its door, how it was made and who made it." with a "Set up the doors" button.
  - Empty, door shut: "The door is shut, so the gate refuses scans for now. Each admission will land here with its door, how it was made and who made it."
  - Door-shut notice (event published/live, before its end): tag "Door shut", "The door is shut, so the gate refuses every scan, even a valid ticket. When it opens is set under Doors.", button "Door settings".
  - The figures fail but the log loads: tag "Figures", "The door's figures could not load. The log below still works; reload the page to try the figures again."
- **Links:**
  - "Not in yet → See who" goes to the guest list filtered to not-in.
  - Each "Turnout by role" line has "{n} not in yet →", which goes to the guest list filtered by that role.
  - A networking card (live variant) sits under the charts. Covered elsewhere.

### 15. Gate console: the door picker for signed-in volunteers (incl. adding a door from the phone)

**Route:** `/gate/[eventId]` on a phone, signed in (not opened from a door link).
**Suggested home (suggestion):** Event day › Door, phone console (F5.3). It is a sheet over the scanner.
**Already drawn:**
- F5.3 draws the scanning console with a fixed context.
- §9 (G5.4) covers the door-link variant (door fixed, no picker).

**The door button in the console header** (signed-in users only):
- Under the event name, a large secondary button with a door icon, the current door's name (or "Pick a door") and a chevron. Tapping it opens the picker.
- A door-link phone shows the door name as plain text instead.

**Which door is pre-chosen:**
1. the door this phone used before for this event;
2. else the door the team assigned this volunteer;
3. else the only door;
4. else "Main door" when the event has no doors;
5. otherwise none, and the picker opens by itself.

**With no door chosen**, the tab area shows an empty state: door icon, "Pick the door this phone is on" / "Every scan from here is attributed to it, so the check-in log shows who came through where.", and a large "Pick a door" button.

**Picker dialog:**
- Title **"Which door is this phone on?"**. Text "Set once per device. Every scan from here is attributed to it, so the check-in log shows who came through where."
- Large touch-size choices, one per door (the current one is checked). A choice can carry tags: "Station" or "Swag desk" (grey) for quest doors, and **"Yours"** (accent) on the door the team assigned to this volunteer.
- **Full gate access only:** a row with a text field "Add a door, e.g. Loading bay" and an "Add" button (disabled while empty). Adding picks that name at once and closes the dialog.
  - Unclear from the code whether this creates a door on the server. The console stores the name on the phone and uses it for its scans.
- Everyone else sees "Missing a door? The organiser adds it under Team & doors."
- **"Done"** (full width) shows once a door is chosen.
- The choice is saved on the phone for this event.
- Picking a station or swag-desk door switches the console to that mode: the tab says "Scan" instead of "Check-in", "Walk-up" is hidden, and a blue banner reads "Station · {door}" or "Swag desk · {door}". That mode is described in §26, part G (Quests at the door console).

**Footer** (for reference):
- The volunteer's initials, name and permission line: "Full gate access", or e.g. "Check-in · Walk-up · Merch", or "No door permissions".
- A "Team & doors" button for full access.

> Shared look of all four full-screen pages below: they always render in the **dark** theme (browser bar colour #0b0e0d), whatever the device's own setting, and none has the dashboard sidebar/top bar. The kiosk and the guest phone page tint buttons, step bars and accents with the **event's brand colour** (default #1db9a0), but never the verdict colours (green admit / amber caution / red refuse / blue info stay fixed). Kiosk, print station and the guest phone page are hidden from search engines and need no login (the session guard skips `/kiosk`, `/print-station`, `/s/…`). `/present` and `/screen` do go through the normal login.

### 16. Kiosks & print stations set-up (dashboard panels) + guest-phone settings (G3)

**Route:** `/events/[eventId]/team` (event tab "Doors"; page title "Team & doors"), at the bottom of the page, after the doors, door settings and volunteers panels: two full-width panels "Self check-in kiosks" then "Print stations". Only doors that are entrances are offered (quest stations / swag desks are not).
**Where in the new nav:** *Event day › Devices* (F18.1 "Set up before the day"). F18.1's table has columns for name / kind / job / status with kinds "Phones", "Print station", "Screen" — **add "Kiosk" as a kind** and the pieces below.
**Who:** no extra role or plan gate in the client for these panels; whoever can open the event's Doors tab sees them (the server decides). Unclear from the code whether door-only staff can pair devices. No co-host restriction in the client.
**Refresh:** the device list re-reads every 30 s (online dots stay current).

#### Panel "Self check-in kiosks" — what is missing from Figma: all of it
- Header "Self check-in kiosks", right side "N of M online" (mono, only when there are kiosks). Intro: "A tablet on a stand: a guest scans their ticket, sees their name, and takes their card. It needs no account, only the link you pair it with."
- Loading: one skeleton row. Error: "Could not load the kiosks" + message + "Try again".
- Empty: icon, "No kiosk paired", "Name the tablet below and pair it: it opens a link and becomes a self check-in station at its door."
- **Row per kiosk:** tablet icon; name; status badge — green "Online" / amber "Pairing expired" / grey "Seen {date time}" / grey "Never opened"; sub-line "{Door} · token {first chars}… · until {date time}". Actions: "New link" (makes a fresh pairing link and new shift of 12 h, opens the pairing dialog) and a red bin icon "Unpair {name}".
  - Unpair confirmation: title "Unpair {name}?", text "The tablet stops working at once. Its check-ins stay in the log. Pair it again from here when you need it." Buttons "Keep" / "Unpair" (red). Toast "Unpaired".
- **Pair form** (tinted strip under the list, 4 columns on wide, stacked on narrow):
  - "Kiosk name" — text, max 60, placeholder "Lobby tablet", required.
  - "Door" — select: "Kiosk (its own door)" (default) or any entrance door.
  - "Shift" — select 4 / 8 / 12 (default) / 24 / 72 hours.
  - Button "Pair a kiosk" (disabled until a name is typed).
- **Pairing dialog** (shown once after Pair / New link): title "Open this on the kiosk"; text "Shown once. The tablet that opens it becomes **{name}** at {door}, with no account. The pairing lasts until {date time}; make a new link for the next shift." A QR of the link (224px, skeleton while drawing), a read-only link field (selects all on focus) + "Copy" (toast "Link copied"), button "Done".

#### "Guest's own phone" settings (inside the same panel, below the pair form)
- Switch **"Guests may check in from their own phone"** — help: "The kiosk shows a QR; a guest scans it, types their name, and is checked in at the kiosk's door. No app to install."
- When on:
  - Three choice cards (radio) "How a guest proves who they are":
    - "Name only" — "Anyone who knows a guest's name can check in as them. For free, low-stakes meet-ups."
    - "Code by email" — "A six-digit code goes to the email on the guest list."
    - "Code by SMS or WhatsApp" — **disabled** — "Needs an SMS or WhatsApp provider, which is not set up yet."
  - Switch **"One tap on the phone prints their card at the kiosk"** — "Needs a printer on the kiosk. Off: the desk prints cards."
- **Staff PIN** block: label "Staff PIN on the kiosk" + green "Set" badge when one exists. Numeric field (digits only, max 12), placeholder "4 to 12 digits" (or "New PIN" when set). Buttons "Set PIN" / "Change PIN" (disabled under 4 digits) and red ghost "Remove PIN" (no confirmation). Inline red error "A PIN of 4 digits or more." or the server's own reason. Help: "Volunteers tap the corner of the kiosk screen and type it to see counts, reload, or unpair. Five wrong tries lock it for fifteen minutes."
- Every change saves at once; toast "Kiosk settings saved".

#### Panel "Print stations" — partly in F11.1/F11.2; what is missing
Covered in Figma: the list of stations with online/offline and queue health. Missing:
- Intro text: "A laptop with a printer, left open on the print station page. The kiosk, the door and the guest list can send an ID card to it, and it prints with nobody clicking. Pick the door it prints for: cards asked for at that door come out there. If that laptop goes offline, another one prints them."
- **"Prints for" door picker** on each row ("Any door" or a specific entrance); sub-line "Prints for any door" / "Prints for {Door}" / "Prints for a door that was removed" · token prefix · until. Change saves at once, toast "Saved".
- Row badges as kiosks (Online / Pairing expired / Seen … / Never opened) plus a green/grey dot.
- "New link" and unpair with confirmation: "Unpair {name}?" — "The laptop stops printing at once. Cards waiting for it stay in the queue for another print station. Add it again from here when you need it." Keep / Unpair.
- Empty: "No print station yet" — "Name the laptop below: it gets a link to open in Chrome, and becomes a print station."
- Add form: "Print station name" (max 60, placeholder "Help desk laptop"), "Prints for" (Any door / door), "Shift" (4–72 h, default 12), button "Add a print station".
- Pairing dialog variant: "Open this on the print station" — "Shown once. The laptop that opens it becomes **{name}**, with no account, and prints the cards sent to it. The pairing lasts until {date time}; make a new link for the next shift." The link points to `/print-station`.

**Related:** A1, A2, B; the Check-ins page and the gate console link to "Team & doors".

### 17. Self check-in kiosk — full-screen tablet page (G3)

**Route:** `/kiosk` (opened once as `/kiosk?token=…` from the pairing link; the token is then stored on the tablet and the address bar is rewritten to plain `/kiosk`).
**Where in the new nav:** not in the nav — it is a stand-alone device page, launched from *Event day › Devices* (suggestion: a "Kiosk" device kind beside Phones / Print station / Screen in F18).
**Gap:** G3.

**Purpose & users.** A tablet on a stand at an entrance. A guest walks up, scans their own ticket QR (front camera) or types the ticket code, sees their name, and gets their ID card. Volunteers use a PIN-protected "Staff" corner. No account on the tablet: it is authenticated by a device token that lasts one shift (4–72 hours, chosen at pairing).

**Data refresh.** The kiosk re-reads its context (event, counts, door open, agenda, number of print stations online, self check-in settings) every **20 s**. If a refresh fails after the kiosk opened, it keeps running on the last data (camera stays on). The "phone check-in" QR panel re-reads every **15 s** (the server rotates the QR).

#### Whole-screen states (a centred card: round icon, big title, text, one button)
| State | Title | Text | Action |
|---|---|---|---|
| No token, or token ended (401) | "This kiosk is not paired" | "Pair it from the event's Team & doors page: a link opens here with the device token. A token lasts one shift; the organiser can make a new one." | "Forget this pairing" (secondary, only shown if a stale token is stored; clears it) |
| Loading | "Opening the kiosk…" (spinner icon) | — | — |
| First load failed | "The kiosk could not open" (red tone, server-crash icon) | the error message | "Try again" (spins, label "Trying…" while retrying) |

#### Header (always on top once open)
- Small dot in brand colour; **event name** (18px, truncates); below it "Club name · Door name" (e.g. "Google Developer Group · Kiosk").
- **Checked-in count**, large: eyebrow "Checked in", then "X / Y" (checked in / registered), with a thin full-width green **progress bar** under the header (aria "X of Y checked in").
- "Staff" button with a lock icon (quiet style) — opens the PIN dialog. (Note: the dashboard help text says volunteers "tap the corner of the kiosk screen"; in the code it is this visible "Staff" button at the right of the header.)

#### Banner: doors not open
When the event's door is shut, a full-width amber banner under the header: title "The doors are not open yet", text "Please wait, or see the desk." Scanning still works but returns the "Doors not open" verdict.

#### Screen 1 — "Attract" (waiting for a guest)
Layout: one column (max ~670px) when phone check-in is off; two columns (3 : 2) on wide screens when phone check-in is on.

Left column:
- Eyebrow in brand colour "Self check-in"; heading (40px) "Scan your ticket"; text "Hold the QR on your ticket up to the camera. Your name comes up, and your card prints here."
- **Camera well**, 4:3, with a scan frame (corner brackets).
  - Camera off: round camera icon, "The camera is off", big button "Start camera". (The camera does not start by itself; a person must tap once.)
  - Camera on: live front-camera video; a pill at the bottom "Hold the QR inside the frame"; while a scan is being checked the pill shows a spinner + "Checking your ticket…".
  - Camera error: red camera-off icon and one of: "Camera access is blocked for this site. Tap the lock beside the address → Permissions → Camera → Allow, then Start camera again. On an iPhone: Settings → Safari → Camera → Allow. You can always type the code instead." / "No camera was found on this device. Type the code under the QR instead." / "Another app is using the camera. Close it (or the other tab), then Start camera again." / "The camera could not start. You can always type the code instead." — with "Start camera" again.
- **Type-the-code row**: a large monospace upper-case field, placeholder "Or type your ticket code (MOA-XXXXX-XXXXX)", and button "Check in" (disabled when empty; "Checking…" while busy). A failed request shows a toast with the error, or "The scan failed".

Right column (only when the organiser allowed "check in from their own phone" — see A3/B):
- Card with brand-coloured border: heading "No ticket handy?"; text "Scan this with your phone and check in with your name." — or "…with your name and a code we email you." when verification is by email.
- A **QR code** (black on white, ~224px) — alt "QR code for checking in from your phone". It opens `/s/{token}` (section B) on the guest's phone; it is redrawn whenever the server rotates it.
- "Just checked in" list (eyebrow) — the last **4** people who checked in from their phone at this kiosk: name on the left, a pill on the right: blue "Printing…" if they asked for a card, else green "Checked in".

#### Screen 2 — Result (after a scan or typed code)
Centred, large: a 96px solid round icon in the verdict colour, a pill with the verdict word, a 44px title and an 18px detail line.

| Outcome | Tone | Pill | Title | Detail |
|---|---|---|---|---|
| Matched, first time | green | "Welcome" | "Welcome in, {first name}." | "{display name} · {role, e.g. Attendee} · {ticket id}" |
| Matched, already in | amber | "Already checked in" | "Welcome back, {first name}." | same detail line |
| Ticket for another event | red | "Wrong event" | "That ticket is for another event." | "It is a valid ticket for {other event}." (or the desk line) |
| Cancelled ticket | red | "Cancelled" | "This ticket was cancelled." | "A volunteer at the desk can sort it out in a moment." |
| Unpaid | red | "Not paid" | "This ticket has not been paid for." | desk line |
| Doors shut | amber | "Doors not open" | "The doors are not open yet." | desk line |
| Unknown code | red | "Not recognised" | "That code was not recognised." | "Type the ticket code printed under the QR (it looks like MOA-XXXXX-XXXXX), not the admission number. Or a volunteer at the desk can check you in." |

Below, for a **matched** guest only, the card part (one of three variants):

1. **A print station is online for this event** (cards print on a laptop elsewhere, see A2):
   - If the event prints at admission, the card is requested automatically; otherwise a big button "Print my ID card" (only if the guest may print — reprint rules).
   - Then a large status box that updates every 1.5 s: "Sending…" → "In the queue (N ahead)" / "You are next in the queue" → "Printing…" → green "Printed — collect your card at the desk" (tick icon) / red "{reason}. Ask at the desk." or "Your card did not print. Ask at the desk." / amber "This print was cancelled. Ask at the desk." (spinner icon while waiting).
   - If the request itself fails: red box with the error; if it is a rule refusal (reprint not allowed, no printer) " Ask at the desk." is appended and there is no retry; otherwise a "Try again" button.
   - While waiting, the **agenda carousel** (below) shows.
2. **No print station, the kiosk prints itself** (the tablet opens its own print dialog on a connected printer): when the event prints at admission the card prints at once — blue pill "Printing your card…" plus the agenda carousel. Otherwise a button "Print my card", or "Print my card again" if the guest already has a card.
3. Nothing (guest may not print).

- **"This isn't me (60s)"** ghost button with a live countdown, only for a first-time match, for 60 seconds: undoes the check-in. Success toast "That check-in was taken back." and back to the scanner; failure toast "Could not undo" (or the error). No confirmation dialog.
- **"Done · back in Ns"** (secondary) — returns to the attract screen. Auto-reset: 25 s after a match, 10 s otherwise; the countdown pauses while a remote card is on its way and drops to 8 s once it has printed/failed.

**Agenda carousel** (while a card prints): a 208px-high card cycling one item every 3.2 s, sliding in from below: time range in brand-coloured mono "09:30 – 10:25" (+ " · Parallel" for parallel sessions), session title (26px), "Speaker · Location"; dots under it, the active one in brand colour. Times are shown in India time. Shows what is still to come today, the running session first.

#### Staff PIN dialog (overlay with blurred backdrop)
- Title "Staff mode"; text "The event PIN opens the counts, a reload and unpairing."
- One masked numeric field, placeholder "Event PIN", large mono with wide letter spacing.
- Errors (red, under the field; field clears): "That PIN does not open staff mode on this kiosk." / "Too many tries, wait 15 minutes." (5 wrong PINs in 15 min lock it) / "Staff mode did not open. Try again."
- Buttons "Open" ("Checking…" while busy; disabled when empty) and "Cancel".

#### Staff mode panel (overlay)
- Eyebrow "Staff mode", title = the kiosk's name (e.g. "Lobby tablet").
- Three figure tiles: "Checked in here" (n), "Checked in, all doors" (n / total), "Cards printed today" (n).
- Buttons: "Reload the screen"; red "Unpair this kiosk" (forgets the token on the tablet at once — **no confirmation**; the kiosk drops to "This kiosk is not paired"); "Close".

#### Background behaviour worth showing
- When a phone guest taps "Print my card" (section B), the kiosk picks it up from the 15 s refresh: if a print station is online it forwards the job there, otherwise it prints on its own printer. A forwarded job that fails shows a toast on the kiosk "{Name}'s card did not print. Ask at the desk."; a failure to forward shows "{Name}'s card could not be sent to the print station."

**Related:** paired from A3 (Doors tab); sends cards to A2; its QR opens B. Same verdict styling as the door scanner (gate console).

### 18. Print station — full-screen laptop page (G3; F18/F11 cover only the dashboard list)

**Route:** `/print-station` (opened once as `/print-station?token=…`; token stored, address rewritten).
**Where in the new nav:** stand-alone device page launched from *Event day › Devices* / *ID cards* (F11.1 "panel · Print stations" already lists stations; this is the screen that the laptop itself shows). Suggestion: a frame "F11.x · Print station — the laptop screen".
**Gap:** G3 (PARITY: "`/print-station` in F18 (panel only)").

**Purpose & users.** A laptop with a wired card/label printer, left open in Chrome. It takes the next card from the event's print queue every 2 s, prints it with nobody clicking, reports the result, and loudly alerts staff when a card fails. Cards come from the kiosk, the door scanner and the guest list. No account; device token, one shift.

#### States
- **Not paired** (no token): centred card, title "This print station is not paired", text "Add a print station from the event's Team & doors page: a link opens here with the device token. A token lasts one shift; the organiser can make a new link."
- **Pairing ended** (token rejected while running): same card, title "This print station's pairing has ended".

#### Layout when paired (max ~900px column)
**Red alert bar** (sticky at top, only after a failure; also plays a three-beep sound): bell icon, "{Name}'s card did not print" (or "The test card did not print"), line "{reason, or "Check the printer."} Tell the desk." and a "Dismiss" button.

**Header:** printer icon, "Print station", "Cards print here on their own. Leave this screen open." Right side (hidden on narrow): screen-lock status — "Screen stays on" / "Screen lock off" / "Screen may sleep" (browser can't keep it awake).

**Status card** (big 32px line):
| State | Icon | Line | Sub-line |
|---|---|---|---|
| Connecting | grey pulsing dot | "Connecting…" | — |
| Ready | green dot | "Ready" | "N in the queue" or "Waiting for cards. The queue is empty." |
| Printing | blue printer | "Printing {Name}'s card" / "Printing a test card" | "N more in the queue" (if any) |
| Offline | red wifi-off | "Cannot reach the server" | "{error} Trying again every few seconds." |

Buttons (touch-size): "Print a test card" (disabled while printing, connecting or offline; a sample card, nothing recorded; waits for a gap so it never prints over a real card) and "Test the alert sound".

**"Last 20 cards"** list: tick (green) or alert (red) icon, guest name, small tag "Printed" / "Did not print" / "Test card", red error line under failures, time with seconds on the right. Empty: "Nothing printed yet on this screen." (List lives only on this screen; it resets on reload.)

**Collapsible "Setup for printing without clicks"** (gear icon): "Set this up once, on this laptop. After that, cards print without anyone touching the screen." then 5 numbered steps:
1. "Make the card printer the default printer in the laptop's system settings. Chrome prints to the default printer when it is started as below."
2. "Paper size: CR80 (54 × 86 mm) for a card printer, or 4 × 6 in for a label printer. Margins: none. Scale: 100%. Set these in the printer's own preferences, then print a test card to check."
3. "Start Chrome with these flags (close every Chrome window first):" + copyable code block `--kiosk --kiosk-printing --autoplay-policy=no-user-gesture-required` + explanation of each flag.
4. "Open this page:" + copyable `{site}/print-station`.
5. "Keep the laptop plugged in and the lid open. This page keeps the screen awake while it is open."

**"Forget this pairing"** (ghost, bottom) — clears the token immediately, no confirmation.

Timing a designer may want to show: a card that has not finished after 60 s fails with "Printing did not finish. Check the printer is on and has paper."

**Related:** listed/paired on the Doors tab (A3) and in F11.1/F11.2; receives jobs from A1, the door and the guest list.

### 19. Guest phone check-in page — `/s/[token]` (G15, part of G3)

**Route:** `/s/{token}` — opened by scanning the "No ticket handy?" QR on a kiosk. Public, no login; the scanned token is the only credential; it starts a short session.
**Where in the new nav:** none (guest-facing). Suggestion: draw it as a phone frame beside the kiosk frames under *Event day › Devices*.
**Who:** any guest on the list, when the organiser switched on "Guests may check in from their own phone" (A3).

**Look:** phone-first, single column (max ~450px), dark, event brand colour, big touch controls, respects the phone's notch area.

#### Opening states
- Loading: spinner + "Opening…".
- Bad/expired token: red outcome card, title "This link has expired", text = server's message (fallback "This link could not be opened.").

#### Header (once open)
Brand dot + club name (eyebrow); event name (24px); pin icon + "Checking in at {kiosk name}".

**Step bar** (thin segments, brand colour up to the current step): "Your name" · ("Code" — only when verification is not name-only) · "Check in". Hidden on final screens.

**Notices** (amber box with warning icon, above the form): used for "We could not find that name on the list. Type it as it is on your ticket, first and last name." / "Two guests share that name. The email or mobile on your ticket tells you apart." / "The doors are not open yet." / "That code is not right. N tries left." / "That code has expired. Start again from your name." / any server error ("Something went wrong. Please see the desk."). "The doors are not open yet." also shows permanently while the door is shut.

#### Steps
1. **Name** — label "Your name, as it is on your ticket", placeholder "First and last name", button "Continue" ("Looking…"; needs ≥2 characters). Hint under it: "We will email a six-digit code to the address on your ticket." (email mode) or "The name alone checks you in at this event." (name mode).
   - **Name clash** variant: a second field appears, "The email or mobile on your ticket", placeholder "you@example.com or mobile".
2. **Code** (email mode) — "We sent a six-digit code to **{masked email}**. It works for ten minutes." Big centred 6-digit field (placeholder "000000"), "Verify" ("Checking…"; needs 6 digits), ghost "Didn't get it? Send it again".
3. **Confirm** — "Hello, **{name}**. Ready to check in?" Button "Check me in" ("Checking you in…"; disabled while doors shut), ghost "Not you? Start again".

#### Final screens
- **Done** (green outcome card, tick): "Welcome, {first name}." + "**You're in** · {role} · {ticket id}". Then:
  - If the event lets phones print and this guest may: button "Print my card" ("Asking the kiosk…") + hint "Tap this standing at {kiosk name}: your card prints there." After tapping: blue status with spinner "Printing your card at the kiosk…", polling every 2 s, turning green "Your card is out. Collect it at {kiosk name}." If no printer is available: "You are checked in. The desk can print your card."
  - Otherwise: "You are all set."
- **Already in** (amber): "You're already checked in" — "Recorded at {hh:mm}{ at {door}}." (or "Your check-in is already recorded.") + " Need a card? A volunteer at the desk can print one."
- **See the desk** (red): "Please see the desk" — either "The door could not admit this ticket — it may have been cancelled or replaced. A volunteer can sort it out in seconds." or "We could not verify you from here — there is no usable email on your ticket, or the code was tried too often. A volunteer can check you in in seconds."

**Related:** A1 (shows the QR, lists "Just checked in", prints the card), A3 (settings).

### 20. ID cards: print queue rows (Retry / Cancel), "Send one guest's card", and their states

**Route:** `/events/[id]/idcards`, panel "Print stations & queue".
**Already drawn:** **F11.2 · ID cards — Printing at the door** has the stations ("Online · 3 in its queue" / "Offline since 09:42 — its cards go to desk 1"), a search with the hint "Goes to the first online station", a "Live" panel with three filter chips and "Print Log Row" rows. The row component's insides are not in the export, so these details must be confirmed or added to the row and panel. §11 (G6) covers the print dialog and the reprint rule.

- **Panel header:**
  - "Print stations & queue", with "{n} waiting" or "nothing waiting" on the right.
  - Intro: "A print station is a laptop with a printer that prints the cards sent to it, with nobody clicking. Add one under Team & doors."
  - Station pills, one per station: dot, name, "{door} · online/offline".
  - No stations: "No print station paired yet." If the read fails: "Could not read the print stations."
- **Queue row:**
  - The name is a link to the guest profile sheet.
  - Status badge: **"In the queue · no. {n}"** (blue), "Printing" (amber), "Printed" (green), "Did not print" (red), "Cancelled" (quiet).
  - Sub-line: "{Kiosk|Dashboard|Door} · {ticket} · {n} tries · Asked at {door} · {Will print at|Printing at|Printed at} {station} · {date time}".
  - The printer's error, when there is one, shows in red under the sub-line.
  - **"Retry"** (rotate icon) appears on Did not print and Cancelled rows. **"Cancel"** (red, x icon) appears on queued and printing rows. Neither asks first, and neither shows a success toast. Errors come back as a toast.
- **"Send one guest's card"** block, at the bottom of the panel:
  - Search "Name, email or ticket". It starts searching at 3 characters and shows up to 5 matches.
  - Each match shows the name (opens the profile) and a **"Print"** button, which opens the print-choice dialog from G6.
  - No match: "Nobody on the list matches."
  - With no station online: "No print station is online, so a card is sent to the queue only when one connects."
- **States:**
  - Queue loading: grey block.
  - Queue error: "Could not load the queue" / "It tries again every few seconds."
  - Empty: printer icon, "Nothing in the queue" / "Cards sent from the kiosk, the door or the guest list show up here."
  - The queue re-reads every 3 s and the stations every 15 s.

### 21. Live room: "The look" (theme editor) and "On the big screen now" (screen controls)

**Route:** `/events/[id]/live`, the sixth pill **"Look"** (`?view=look`), after Quiz / Q&A / Polls / Feedback / Live updates.
**Suggested home (suggestion):** Event day › Live room, as a "Look & big screen" tab. The editor could also live in Setup › Designs & look, with the screen controls staying in the Live room.
**Already drawn:**
- F6.1 has a small "Look on the big screen" preview (one quiz question, A–D tiles, the caption "Answer colours keep a letter for colour-blind players.").
- The projector output itself is in §22 (Present mode, G10).
- Nothing draws the controls.

**Who / gating:**
- The Look pill is not plan-locked. Quiz, Q&A and Polls are.
- The code has no role check, so the server decides.
- Server without the feature: notice "The room's look can be changed once this server has the update that brings it. Everything else in the live room works as before."
- Load error: "The look could not load. Try again in a moment."
- The screen-controls card is left out on a server without it.

**Layout:** on wide screens, the editor card (about 430 px) sits on the left. A sticky live preview sits on the right: the real big-screen stage beside a phone, with a state switch Lobby / Question / Answer / Final board / Poll, filled with sample content. The screen-controls card sits below.

#### 3a. "The look" editor card (saved with a button)
- **Title:** "The look". Sub-line: "This event has its own look on the big screen and every phone." or "This event uses the room's own look. Pick a preset to give it yours."
- **Ghost button** (only when customised): "Use the room's own look". Confirm "Back to the room's own look?" / "The big screen and every phone go back to how the live room always looked. Pictures you uploaded stay in the library." / "Use the room's own look". Toast "Back to the room's own look".
- **Start from:** 2×2 preset tiles, each with a colour swatch, name and hint. Picking one replaces every value.
  - Meridian light: "The dashboard's own, on a light ground"
  - Meridian dark: "The dashboard's own, for a dark hall"
  - High contrast: "Bright on black, larger type"
  - Club colours: "Your brand colour and logo"
- **Colours:**
  - Background and Accent: a colour picker plus a hex field each, with an "Aa" sample. The accent hint reads "{ratio}:1 on the background (at least {min}:1)".
  - Answers: six colours, A–F. Hint: "Each answer keeps its colour on the screen and the phones; a shape or letter goes with it for colour-blind players."
  - Under them, a live verdict. Either a green "Every colour reads: text is picked for each fill to meet WCAG AA.", or red error lines and amber warning lines, one per problem colour.
- **Background:**
  - Segmented choice: Colour / Gradient / Picture.
  - Gradient: from and to colours, plus a direction select (0°–315° in 45° steps).
  - Picture: a picture picker (thumbnails of uploads with a delete "×" on hover, plus "Upload") and the help "A wide photo (1920 × 1080 is ideal). It is resized for each screen and dimmed under the text." Then a slider "Dim the picture under the text: {n}%" (30–80%).
  - "Phones": Their own page / This background.
- **Logo:**
  - Picker with "The club's logo", uploaded logos and "Upload". Help: "A PNG with a clear background works best; it is resized for each screen."
  - Switches "On the big screen" and "On phones".
  - Deleting a picture shows the toast "Picture deleted".
- **Type:**
  - "Headings" font: DM Sans, Bebas Neue, Poppins or Space Grotesk. Bebas Neue adds the hint "Capitals only: used for headings, never body text.".
  - "Everything else" font: DM Sans, Inter, Poppins or Noto Sans.
  - Sliders "Big screen text: {n}%" (80–160%) and "Phone text: {n}%" (90–130%).
- **Answers and timer:**
  - "Answers look like": Colour + shape / Colour + letter / Plain list.
  - Answer layout "On the big screen" and "On phones": Grid / Column each.
  - "Timer": Bar / Ring / Number / Hidden.
- **Big screen:**
  - "Join code and QR": In a corner / Lobby, full screen / Hidden. The hint changes with the choice:
    - "Small in a corner, always — latecomers can still get in."
    - "Full screen while the quiz waits in its lobby, then gone."
    - "Never shown: you share the way in yourself."
  - Switch "Sponsor strip along the bottom" ("The event's sponsors, from the event's partners.").
  - "Leaderboard": Top 5 / Top 10.
  - Switches "Podium at the end" ("The top three on steps."), "Rows slide into place" ("Always still for anyone who asked their device for less motion."), and "Players see their own rank".
- **Sticky save bar:**
  - Status text: "Saving…" / "Fix the colours above to save." / "Unsaved changes" / "Saved" / "Not in use yet".
  - Buttons "Discard" and **"Save look"**, or **"Use this look"** when nothing custom is saved yet.
  - Save is disabled while any colour error stands.
  - Toast: "Look saved: the screen and every phone change now", or "Look saved — with a note on its colours" when warnings remain.

#### 3b. "On the big screen now" card (each change applies at once, with no Save)
- **Header:** "On the big screen now" with two small buttons, "Present" (opens `/present/{id}`) and "Big screen" (opens `/screen/{id}`). Sub-line "These change the screen at once, in any look."
- **"It shows"** (pill radio). Each choice has a hint:

  | Choice | Hint |
  |---|---|
  | Whatever is on | "A running quiz, else the poll up, else a pinned question, else your slides." |
  | The quiz | "The current round, even between questions." |
  | The poll | "The poll up now, or the last one closed." |
  | Q&A wall | "The pinned question and the most-voted ones." |
  | Slides | "The slides below, in turn." |
  | Leaderboard | "The board across the rounds, or the round's." |

  The same choice also appears as a compact select ("Screen: {mode}") in the Live room console bar above every tab. F6.2 does not draw it.
- **"While a question or poll is open"**: Show live results / Question only. Hints: "The answers' counts fill in as the room answers." / "Only the question; the counts wait for the answer or for the poll to close."
- **Switch "Updates as a running ticker"**: "Off: the latest update as one strip, as before."
- **Switch "Logos along the bottom"**: "The host club and co-hosts, then the event's partners and sponsors by their labels, as in the event's emails." When it is on, a **"Footer image"** field appears: "Optional. One wide picture (about 3000 x 300) shown along the bottom instead of the logos." It shows a preview strip with "Upload image" / "Replace image", and "Use the logos" to remove the picture.
- **"Slides between items"** checkboxes: What's on now and next / Sponsors / How to join. Hint: "Shown in turn when nothing else is up (and whenever the screen is set to Slides)."
- **"Each slide for"**: 5, 8, 10, 12, 15, 20, 30, 45 or 60 seconds.
- **"Q&A wall"**: 3, 4, 5, 6, 8, 10 or 12 questions.
- Errors come back as the standard error toast. There is no success toast.

### 22. Present mode — `/present/[eventId]` (G10)

**Route:** `/present/{eventId}`, opens in a new tab. Requires login (normal dashboard session). No dashboard chrome. Browser title "Present".
**Opened from:** the Live room console bar ("Present" primary button, next to "Big screen"), the "On the big screen now" look panel ("Present" next to "Big screen"), and the quiz host panel ("Put the code on the projector").
**Where in the new nav:** a launch button inside *Event day › Live room* (F6.2 Run / F6.3) — suggestion: "Present on the projector" next to the existing big-screen preview in F6.1 "Look on the big screen".
**Gap:** G10. Figma only shows a small preview of a question on the big screen (F6.1) and the join QR panel (F6.3); the projector page itself is not drawn.
**Who:** Unclear from the code which roles may open it beyond being signed in with access to the event's Live room.

**Purpose.** What the club casts to the projector: deliberately *not* the busy host "Big screen". It shows the one thing someone at the back of the hall must act on, in very large type: the way to join, the quiz code, the question, the top ten. It never writes anything. It re-reads every **3 s**, every **1.5 s** while a quiz is live.

**Only control:** a "Full screen" / "Leave full screen" button fixed top-right, invisible until hovered or focused by keyboard.

**Loading:** a large grey skeleton block.

#### Standard look (event has no custom theme and default screen settings)
Three rows filling the screen (all type scales with the window; QR size re-measured on resize, 240–560px when alone, 130–240px in the corner):
- **Header:** event name (left, large) and a green dot + "LIVE" (right, mono caps).
- **Body**, by state:
  1. **Nothing running** — big join QR (black on white card, address printed under it, label "Scan to join") beside "Join the room from your phone" and "Point your camera at the code — no app to install. Ask questions, vote in polls and play along from there."
  2. **Quiz in its lobby** — QR on the left; on the right "{Quiz title} — join with this code" (mono caps), the **join code** huge (up to 220px, brand colour, spaced digits), and "N players in".
  3. **Question open** — left: "QUESTION n OF m", the question (up to 84px), answers as a 2-column grid of tiles, each with its shape mark (▲ ◆ ● ■ ★ ✚) in brand colour. Right column: a big counter "{seconds}s" / "Left" (or "Paused" / "The clock is stopped"), "{answered}/{players}" / "Answered", and a smaller QR labelled "Late? Scan to join".
  4. **Time up on a question** — the counter shows "Time" / "Answers in"; each answer tile shows its count, the right answer(s) get a green ring and green tint.
  5. **Between questions / quiz ended** — QR + "{title} — join with this code" + code (or "That's the quiz" with no code once ended) + "N players in", and the **top 10** leaderboard: rank, name, score (ties share a rank).
- **Footer:** when the host has posted an update, a brand-tinted strip "UPDATE  {text}".

#### Themed look ("stage")
Used instead when the event has a custom theme, a logo footer, non-default screen controls (host-chosen layout, ticker, idle slides), team quizzes, or host-revealed answers. Same three rows but in the theme's colours/fonts/background image (with dim), text auto-shrinking to fit. Body shows whichever is "on air":
- **Quiz:** lobby with big code and QR; question with "Round n of m" when multi-round, answer tiles in the theme's style and layout, timer as number or other theme style, "Paused at N seconds"; question types say "True or false?", "Pick every right answer", "Put these in order on your phone", "Type your answer on your phone"; after time "Time is up", "Answers are in — the answer is next" (host-revealed), "Right answer"/"The answer", "What the room typed"; board beside a revealed question; "That's {quiz title}" at the end with a podium when the theme asks.
- **Poll:** question + live results (bars or "Results as a donut"), "Vote on your phone — the results show when the poll closes.", "Poll · closed", "No right answer — tell us what you think", word cloud "Words appear as they come in."
- **Leaderboard:** eyebrow "Across the rounds" or the quiz title; optional podium then "And the rest"; "Scores appear after the first question."
- **Q&A wall:** "Questions from the floor" / "From the floor", pinned question large, names or "Anonymous"; empty "Answers show here once the host approves them."
- **Idle slides** (rotating every N seconds, default 12): programme ("The programme" / "The programme shows here."), sponsors ("Sponsors", "Partners", "With thanks to", "Hosts and partners", "Hosted by"), join slide.
- **Nothing on air:** the same "Join the room from your phone" layout as the standard look.
- Join QR in a corner ("Scan to join" / "Late? Scan to join") unless the theme says lobby-only or never; hidden while a board needs the room.
- Footer: optional sponsor strip, updates (latest one, or a scrolling ticker when switched on), optional logo footer.

**Related:** Live room console (F6), "Big screen" `/screen/[eventId]`, look/theme panel.

### 23. What `/screen/[eventId]` really shows (a note, not a page)
PARITY maps it to **F18.3 "Devices — What the programme screen shows"**. F18.3 draws a programme display (NOW · MAIN HALL, current session, progress, UP NEXT list, Wi-Fi/join line). In the code `/screen/[eventId]` is the **Live room host "Big screen"**: pinned question, Q&A board, poll results, the quiz (lobby code / tally / board), the update strip, and — only when the host turns on idle slides — the programme/sponsor/join slides; empty text "Nothing on the screen yet. Pin a question, launch a poll or host the quiz from the console." So F18.3 covers only its idle "programme" slide; the live-room content on the big screen is shown in Figma only as the small preview in F6.1. Worth flagging to the designer, but not a separate page here.

### 24. Networking figures (live variant) — mostly covered

**Covered:** "V1 · Event overview — closed" (inside the F0 section) draws the Networking panel: Checked in, Networked ("96% of those in"), Saves ("profiles saved"), Mutual pairs ("saved each other"), and the hour bars with "busiest 10:00".
**Not drawn:**
- The same card also sits on the event's **check-ins page** (Event day › Door, under the arrivals figures) and on the Overview **while the event is live**: then the header shows "Live · every minute" and the figures refresh every 60 seconds (only while the browser tab is visible).
- Empty text when people are in but nobody saved anyone: "No saves yet. Guests save each other by scanning the personal QR on a badge or in the app."
- The card is hidden entirely when nobody is in and nothing is saved, when the server lacks the feature, or when access is refused. A failed refresh keeps the last numbers on screen.
- Suggested home: F1.3 Overview — Live and F5.2 Door — Doors open.

### 25. Competition: the rooms F19 does not draw (rubric and scoring, rounds, mentor hours, submission rules, team tools)

**Route:** `/events/[id]/competition`.
**Already drawn:**
- F19.1–F19.4 (Activities) draw a competition card in the plan.
- They also draw Teams, Projects, Judges and Leaderboard panels with scores and tracks, and a "Hackathon set-up" panel.

**Page frame (current):**
- A switch **"Run this event as a competition"** / "This event is a competition" (the plan's teams feature; locked, it opens the upgrade prompt). Intro: "Tracks, teams, submissions, judging, rounds, a leaderboard and mentor hours, for a hackathon or any build challenge."
- **Seven pills**, each carrying a number, in this order: tracks, teams, submissions, judging, rounds, board, mentor hours. A pill the plan lacks shows a lock and still opens, read-only.
- Load error: "The competition could not load" / "Try again in a moment."

**Missing:**
- **Tracks** ("Problem statements and tracks"):
  - Help: "Teams pick one when they register their project. Leave none for an open brief."
  - Cards edited in place: name, brief, sponsor, prize, and the number of teams that picked it.
  - Empty: "No tracks yet" / "A track is a problem statement teams choose: a name, a brief, a sponsor, a prize. Without one, every team is on an open brief." with "Add the first track".
  - Toasts "Track added" / "Track removed".
- **Teams, organiser tools:**
  - "New team" dialog ("A team made by hand. Add people to it from its card, or let them join it from their ticket."), with a Track select (placeholder "No track yet"). Toast "Team made".
  - Per team: an editable name, "Full" or "Open · {n} spots", the submission state, a track select, "Take {name} off {team}", and a find-a-guest field ("Type a name or email"; "Looking…" / "Nobody free matches."). "Dissolve" (toast "Team dissolved").
  - **"Lock teams"** switch (tickets go read-only), shown as "Locked". "Max" / "Largest team" number.
  - **"Looking for a team"** panel: "Solo attendees who ticked "find me teammates".", each with a "Pick a team" select. Empty: "Nobody right now."
- **Submissions, rules:**
  - Clock line: "Submissions close {date time}" / "Closed by hand {date time}" / "No close set — submissions stay open until you close them." A "Close at" date-time field, and a switch that closes submissions now.
  - **"What teams must submit"**: a list of requirements, each with a required switch and a remove button, plus an "Something else to hand in" field. Help: "Each is a link the team pastes from their ticket. A team is complete once every required one is in."
  - Team table Team | Track | Status: Complete / In progress / Nothing yet. Empty: "No teams yet, so nothing to hand in."
- **Judging:**
  - **"Scoring"** segmented: Mean / Z-score per judge. The explanation changes with the choice:
    - "Z-score puts each judge's marks on their own scale first, so a harsh judge and a generous one count the same; a team's score is 50 at a judge's average."
    - "Mean averages the judges' totals out of 100. …"
  - **"Rubric · {total}%"** (green at 100, amber otherwise). Rows have a criterion name (max 80) and a weight in %, saved when the field is left. There is a remove button per row and an add button. Warning: "Weights add to {n}%; scores still work, scaled to a hundred."
  - **"Judges"** list: initials, name, remove. Field "Add judge by name" and an add button. Empty: "No judges yet." Toasts "Judge added" / "Judge removed".
  - **"Score as"** a select of judges ("Add a judge first"). Then a card per team: the total "{n} / 100" or "Not scored", and a 0–10 slider per criterion that saves on release.
  - Empty states: "No teams to score yet." / "Scores need a judge and a rubric."
  - Judges score here, on the organiser's screen. There is no separate judges' link in the code.
- **Rounds:**
  - Three columns: "Round 1 · entered", "Shortlist" (with a size field), and "Final" (with a size field).
  - Buttons "Advance to shortlist" and "Advance to final", which move the top teams by score. They are disabled while no team in the column is scored.
  - Per-team arrows: "Shortlist", "Send back", "Make a finalist", "Send back to the shortlist". Empty column: "Not decided yet".
  - Help: "Advance uses the judging scores; unscored teams stay put. Move any team by hand with the arrows."
  - **Tie notice**, tag "Tie at the cut": "{A and B} are level on {score} for the last {n} places in {round}, so nobody was moved. Break the tie: move {n} of them by hand, then advance again." It has a button per tied team, and Dismiss.
- **Leaderboard visibility:** "Who sees the board": Private / Public. Texts: "Private — only your committee and judges can see scores." / "Public — every registered guest sees it on their ticket."
- **Mentor office hours** (only the hint "Byte Bandits asked for a mentor" exists in Figma):
  - Title "Mentor office hours". "{n}-minute slots. Teams book from their ticket; tap a slot to book or free it here. Right-click removes a slot."
  - "Slot length" select. "Booking for" a team select.
  - Add-mentor fields "Mentor's name" and "What they help with". Toasts "Mentor added" / "Mentor removed".
  - Per mentor: a "slots from" / "until" window that opens slots ("Slots opened").
  - A grid of mentors by times. Each cell is Free / {team}. Tooltip "Tap to book" or "{team} · tap to free".
  - Empty: "Add a mentor, then open a window of slots for them." / "No slots yet — open a window for a mentor."

**Suggested home (suggestion):** Event day › Activities, as sub-tabs of the competition card (F19), with the rubric and tracks under "Hackathon set-up".

### 26. Quests — the whole page (G1)

**Current route:** `/events/{eventId}/quests` (event console tab "Quests", between "Live" and "Games").
**Suggested home (suggestion):** Event menu › **Event day › Activities**. The redesign's frame "F19.1 · Activities — Plan before the day" already lists an activity row of type "Quest" ("All day", prize "Swag pack") in its "Planned" table, but nothing behind that row is drawn. The Quest row should open this page. The on/off switch could also appear in Setup › Features.

**Figma coverage:** none for the quest itself. Only partial pieces are drawn:
- "Quest" shows as one row in F19.1.
- F5.1 · Door — Set-up shows doors called "Stalls" and "Swag desk" marked "admits nobody", which are quest stations and swag desks.
- F2.6 · Guest panel has a timeline entry "Collected Food · Swag desk".

Everything below is missing.

**Purpose:** guests do tasks at the event. The platform proves each task (check-ins, ticket scans at booths, secret codes, the live room, or the organiser by hand); guests never tick their own. Doing tasks unlocks milestones. Each milestone unlocks rewards from the event's swag stock, which guests collect at a swag desk. At DevFest, food and swag were unlocked this way.

**Who uses it:**
- **Owner, admins, editors** (capability "edit events"), and a co-host's team: can change everything.
- **Roles without "edit events"** (for example door staff): read-only. A neutral notice tagged "Read only" says: "Your role can see the quest and its numbers; changing it, granting tasks and exporting are for the club's owner, admins and editors." All inputs are disabled, and add, edit and delete buttons are hidden.
- **Export** needs the "exports" capability (owner, admin, editor; never door staff).
- **Server gating:** the tab shows only when the backend has quests. The task-templates call answers "not found" on an older server, and the tab is hidden.
- **Plan gating:** none in the dashboard. Quests carries no plan lock. If the server ever refuses with a plan error, the standard upgrade dialog opens instead of a toast.
- **Co-hosts:** no special checks in the code. A co-host's team works the same as the host's editors.

#### Page layout (top to bottom)

1. **Header**
   - Title "Quests".
   - Sub-line, once loaded, built from the quest's state, for example: "On · 5 tasks · 2 milestones · 3 rewards · 2 stations". The first word is "On" or "Off". Stations are counted only when there is at least one active station, and swag desks are not counted.
   - Before load, the sub-line reads "Tasks guests do at the event, milestones they reach, and the swag each unlocks."
   - **"Count again" button** (secondary, with a refresh icon). It shows only to editors, and only once the quest is "running" (switched on, or any task already done by someone).
     - Tooltip: "Runs every task's rule again for every guest. Safe to repeat; ticks already given stay."
     - The icon spins while working.
     - Success toast: "Counting again", with description "Every guest's progress is being checked against every task. It takes a minute."
2. **States of the whole page**
   - Loading: two large rounded skeleton blocks.
   - Error: muted empty state "Could not load the quest", the server's message, and a "Try again" button.
   - Server without quests: empty state "Quests are not here yet" / "Tasks, milestones and swag rewards for guests come with the next update of MyOtherApp."
3. **Read-only notice** (non-editors), as above.
4. **Settings panel** (always shown).
5. **"Set up" checklist notice** (editors only, when anything is missing). Its tone is "caution" when the quest is on and "accent" when it is off. It is a bullet list, each line shown at most once:
   - "Add a task: nothing can be done yet."
   - "Add a milestone: tasks done unlock nothing yet."
   - "Give a milestone a reward from the event's swag." (milestones exist but none has a reward)
   - "Add a swag desk so guests know where to collect." (rewards exist but there is no active swag desk)
   - "A station task names a station that is retired or gone."
6. **Live numbers panel.** Shown only when "running" (see below).
7. **Tasks panel** (full width).
8. **Two columns on wide screens** (left column wider, about 1.3 : 1): **Milestones and rewards** on the left, **Stations and swag desks** on the right. They stack on narrow screens.
9. **Guests panel and "Changes by hand" log.** Shown only when "running".
10. When the quest is not running but has tasks, a small grey line: "Guests and the live numbers show here once the quest is on. {n} task(s) is/are ready."

**"Running"** means the quest is switched on, OR at least one task has been done by at least one guest (for example, after it was switched off again).

---

#### A. Settings panel

**Top row: the master switch**
- Heading "Quests", with a status badge "On" (green) or "Off" (grey). The switch sits on the right.
- Explanation when **on**: "Guests see the quest on the event page and their ticket: the tasks, their progress, the rewards and where to collect them. Tasks are proven by what happens (check-ins, scans, codes, staff), never ticked by the guest."
- Explanation when **off** (the default): "Off: guests see nothing and nothing is counted. Set up tasks and rewards first, then switch it on; check-in, payments and tickets work exactly as before either way."
- **Switching on** happens immediately, with no confirmation. Toast "Quests are on" / "Guests see the quest on the event page and their ticket. What they already did (checked in, followed, met people) is being counted now."
- **Switching off** asks first. Dialog:
  - Title: "Switch quests off?"
  - Body: "Guests stop seeing the quest and nothing more is counted. Everyone's progress, unlocks and rewards are kept: rewards already held stay held and can still be handed over at the swag desk. Switching it on again counts what guests did meanwhile."
  - Buttons: "Keep it on" (secondary) and "Switch off" (destructive).
  - Toast after: "Quests are off" / "Nothing is counted while it is off. Everyone's progress and rewards are kept, and rewards already held can still be handed over."
- Errors show as a toast with the server message.
- The switch is disabled for non-editors and while saving.

**Settings form** (two columns on medium and up). Fields:

| Field | Type | Limits / validation | Placeholder / help |
|---|---|---|---|
| "Name guests see" | text | max 80 chars ("At most 80 characters.") | placeholder "DevFest Quest" |
| "Scoring" | segmented: "Checkmarks" / "Points" (default Checkmarks) | — | Help when Points: "Each task is worth its points; milestones are points totals." Help when Checkmarks: "Every task counts one tick; milestones are a number of tasks done." When changed from the saved value it adds: " Changing it changes what the milestones count: check their thresholds." |
| "One line for guests" | 2-row text area, full width | max 400 chars | placeholder "Do five things around the venue and win a T-shirt." |
| "When it counts" | two date-time pickers, "to" between them | end must be after start: "It must end after it starts." | "Empty: no limit on that side. Nothing is credited outside these hours; station visits are still recorded." |
| "Wrong codes allowed per hour" | number, small | whole number 1–50 (default 10) | "Per ticket, so nobody can guess secret codes one after another." Error: "A whole number from 1 to 50." |
| "Leaderboard" | switch, with label and help | off by default | "Off by default. On: guests see their rank and the top of the board, and the live big screen can show it." |
| "Names on the board" | select; shown only when Leaderboard is on | — | options "First name and initial (Asha K.)" (default) and "Full names" |

**Footer bar** (top border):
- Left: an info line about required tasks.
  - With required tasks: "{n} required task(s): every one must be done before any reward unlocks."
  - With none: "No required tasks: any tasks count towards a milestone. Mark a task required to make it a must."
- Right (editors only): "Undo changes" (ghost; only when something changed) and "Save settings". The button reads "Saving…" while busy and is disabled when nothing changed or a field has an error.
- Only changed fields are sent. Toast "Quest settings saved". Errors show as a toast with the server message.
- If someone else saves meanwhile, the form reloads from the fresh values.

---

#### B. Live numbers panel ("Live numbers")

- Shown only when running.
- Re-read every **15 seconds**, and only while the browser tab is visible.
- Loading: one skeleton block. If it can't load, the panel is simply not shown.
- Counts only; no contact details.

**Row of 4 stat tiles** (1 / 2 / 4 columns as width allows). The first tile is larger ("hero" scale).

| Tile | Value | Note under it |
|---|---|---|
| "Taking part" | participants | "{n} guest(s) checked in at the event" |
| "Rewards unlocked" | held + collected + waiting list + sold out | "{collected} collected · {rest} still to collect" |
| "Stock left" | free units across rewards | "of {total} across the rewards", or "no rewards yet" |
| "Station visits" | visits at stations (not desks) | "{n} station(s)" |

**Below, two columns:**
- **"Tasks" card.** Right-hand caption "done · of those taking part". One bar per task:
  - task title, count done, and the percentage of participants;
  - a thin progress bar;
  - an optional grey line "{n} on their way" (started but not finished).
  - Empty: "No tasks yet."
- **"Milestones" card.** A bar per milestone labelled "{title} · at {3 tasks done | 40 points}", showing how many unlocked it. Empty: "No milestones yet."
- **"Rewards" card.** A small table with columns "Reward", "Unlocked", "Collected", "Left".
  - "Left" shows "{free} / {total}" and turns caution-coloured at 0.
  - Under the reward name, a grey sub-line such as "{n} to pick a size · {n} waiting · {n} sold out".
  - Empty: "No rewards yet."

**Second row, two columns:**
- **"Just now" card.**
  - Right caption "as of {relative time}".
  - Up to 10 recent events: relative time, then **name** and what happened.
  - Empty: "Unlocks and handovers show here as they happen."
  - Under a divider: a two-column list of every station and desk with its visit count. Desks show "—". A desk whose name lacks "desk" gets " · swag desk" after it.
- **"Leaderboard" card.** Only when the leaderboard setting is on.
  - Right caption "points" or "tasks".
  - Top 10, ranked. Ranks 1–3 use a brand-tinted circle; others are grey.
  - Shows name and score. Full names here, whatever guests see.
  - Empty: "Nobody has scored yet."
  - Footnote: "Ties go to whoever got there first. Full names here; guests see full names too" or "… guests see first names and an initial".
  - Also refreshed every 15 s.

---

#### C. Tasks panel

**Header**
- Label "Tasks", with a right-hand count "{n} task(s)".
- Help: "What guests do. Each is worth its points." (points mode) or "Each counts one tick." (checkmarks mode), followed by "Milestones below turn them into rewards."
- Buttons:
  - **"Print the code sheet"** (secondary, printer icon). Only when there is at least one secret-code task. Visible to everyone, including read-only.
  - **"Add a task"** (primary, plus icon). Editors only.

**Empty state**
- Icon: checklist.
- "No tasks yet" / "Start with what the event has anyway: checked in, met 3 people in Network, visited the sponsor booths, typed the code from the keynote."
- Button "Add the first task" (editors).

**Task list.** Rows are in the order guests see them. Each row has:
- A numbered square (1, 2, 3…).
- The title, plus tags:
  - a neutral tag with the kind label (for example "Visited a station");
  - an accent tag "Required" if required;
  - "{n} pts" in points mode.
- A grey **rule line** describing the rule. Examples per kind:
  - "Checked in, any time" / "Checked in before 10 Nov 2026, 9:00 am"
  - "3 people met either way by QR · at most 2 a minute" (variants: "people they saved", "people who saved them")
  - "Quiz score of 500 or more"
  - "Top 10 of the quiz"
  - "One poll answered" / "3 polls answered"
  - "One question asked" / "2 questions asked"
  - "5 clicks through their poster link" / "… registrations …"
  - "Scanned at {station}" / "Scanned at a station"
  - "Typed the secret code" (never the code itself)
  - otherwise the kind's label
  - If the task has its own time window, the line adds " · (clock icon) {window}", for example "10 Nov, 9:00 am → 6:00 pm", "From …" or "Until …".
- **Secret-code tasks only:** a code chip under the rule line.
  - Shows "••••••" until "Show" (eye icon) is pressed. The button then reads "Hide". Screens get shared, so the code stays masked by default.
  - Editors also get **"New code"** (refresh icon). Confirmation:
    - Title: "Make a new code for {title}?"
    - Body: "The current code stops working at once: reprint the code sheet and change the slide. Guests who already typed it keep their tick."
    - Buttons: "Keep this code" / "Make a new code".
    - Toast: "New code made" / "The old one no longer works. Guests who typed it keep their tick." The new code is then shown unmasked.
- Right side: a big "done" count (how many guests have it), labelled "done".
- Editor icon buttons: Move up, Move down (disabled at the ends), Edit (pencil), Delete (red bin).
- **Reorder:** moving a row up or down saves the new order immediately.
- **Delete** confirmation:
  - Title: "Delete {title}?"
  - Body when guests have it: "{n} guest has / guests have it. It stops counting towards milestones (a milestone a guest no longer reaches is withdrawn, and a reward not yet collected goes back to stock); it stays in the export for the record."
  - Body when nobody has it: "Nobody has done it yet, so nothing is lost."
  - Buttons: "Keep it" / "Delete" (destructive).
  - Toast: "{title} deleted".

**Printable code sheet.** Opens in a new tab and prints itself.
- A4 landscape, one page per secret-code task. Each page shows:
  - the event name (small caps at the top);
  - the task title (large);
  - the code itself in huge monospace letters, readable from the back of a hall;
  - a meta line with "{n} points" in points mode, and the window ("Open 10 Nov, 9:00 am to 6:00 pm", "Open from …", "Open until …" or "Open all through the quest");
  - the footer "Type it in the event's Quest card, on the website or in the app."
- If pop-ups are blocked, toast "The browser blocked the new tab" / "Allow pop-ups for this page, then try again."

##### C1. "Add a task" dialog. Step 1: pick a kind

- Title "Add a task".
- Description: "Every task is proven by what happens: a check-in, a scan, a code, the live room, or you. Guests never tick their own."
- Kinds appear as selectable cards (title plus a one-sentence hint), in groups with small headings. Two columns on wider screens.
- The server's template list decides which kinds appear and in what order. Without it, all 15 kinds below appear.
- Clicking a card goes to step 2.

| Group | Kind (card title) | What the card / form explains (proof) |
|---|---|---|
| **At the event** | "Checked in" | "Ticked when they are checked in at any entrance, any way in. Set a time to reward early arrivals." |
| | "Met people in Network" | "Ticked when they have met enough people by scanning personal QR codes in the app's Network section: distinct people who are checked-in guests of this event, met during it. Saves by name, link or search don't count, and only a few people a minute count, so friends can't farm it." |
| **Live room** | "Played the quiz" | "Ticked when they answered the live room's quiz while signed in, once the host ends it." |
| | "Quiz score" | "Ticked when their quiz score reaches the number you set, once the host ends the quiz." |
| | "Quiz top places" | "Ticked when they finish in the top places of the quiz (ties share a place)." |
| | "Answered polls" | "Ticked when they answered enough live polls while signed in." |
| | "Asked a question" | "Ticked when they asked enough questions in the live Q&A (a rejected one doesn't count)." |
| | "Gave feedback" | "Ticked when they send the event's feedback survey." |
| **Sharing and profile** | "Made a poster" | "Ticked when they make their "I'm attending" poster." |
| | "Poster link results" | "Ticked when their own poster link brings enough clicks or registrations." |
| | "Followed the club" | "Ticked when they follow your club (an earlier follow counts)." |
| | "Completed their profile" | "Ticked when their public profile is complete: a headline, a photo, a link and a project." |
| **Around the venue** | "Visited a station" | "Ticked when staff scan their ticket at the station (a booth, a workshop room). One visit counts; staff see their name only." |
| | "Secret code" | "Ticked when they type the code you show on stage, on slides or around the venue. Case and spaces don't matter; wrong guesses are limited." |
| **By you** | "Marked done by you" | "For what the platform can't see (a hackathon submission, a talk given): you tick it per guest, logged with who and when." |

##### C2. Task form. Step 2 (also the Edit dialog)

- **Title:** the kind label (for a new task) or "Edit {title}". The description is the kind's proof sentence.
- The dialog scrolls within 92% of screen height and is about 620 px wide.

**Fields:**
- **"Title guests see"**: text, max 80.
  - Required: "Give it a title guests understand."
  - For a new task, the title follows the rule until the organiser types their own. It starts from the kind's default title (for example "Meet 3 people") and numbers update as the rule changes ("Meet 5 people"). A station task suggests "Visit {station name}".
- **"Points"**: number 0–1000, default 10. Only in points mode. Error "A whole number from 0 to 1000." In checkmarks mode this cell instead says "Checkmarks: every task counts one."
- **"How to do it (optional)"**: 2-row text area, max 300. The placeholder is an example per kind:
  - Checked in: "Show your ticket's QR at the entrance before 10:00."
  - Network: "Scan the QR codes of people you meet, in the app's Network tab."
  - Played quiz: "Join the quiz in the live room after the keynote, signed in."
  - Quiz score: "Play the live quiz and score 500 or more."
  - Quiz top: "Finish in the top 10 of the live quiz."
  - Polls: "Answer the polls in the live room during the talks."
  - Q&A: "Ask the speakers a question in the live room's Q&A."
  - Feedback: "Fill in the feedback form we send near the end."
  - Made poster: "Make your "I'm attending" poster from your ticket."
  - Poster link: "Share your poster's link: every friend who opens it counts."
  - Follow: "Follow our club on MyOtherApp."
  - Profile: "Add a headline, a photo, a link and a project to your profile."
  - Station: "Get your ticket scanned at the booth."
  - Code: "Watch for the code on the closing talk's last slide."
  - Manual: "Submit your hackathon project at the help desk."
  - Unknown kind: "What guests do for it, in a line."
- **Rule box** (tinted, two columns). Fields depend on the kind:

  | Kind | Rule fields (label · type · limits · default) |
  |---|---|
  | Checked in | "Checked in before (optional)" · date-time · may be empty |
  | Met people in Network | "People to meet" · number 1–50 · 3; "Who counts" · select "Either way" / "They saved them (scanned their QR)" / "They were saved (their QR was scanned)" · Either way; "At most, per minute" · number 1–10 · 2. Extra help: "Counted: distinct people met by scanning a personal QR in the app's Network section, both checked in at this event, during it. Each person counts once; beyond the per-minute limit, extra people that minute don't count." |
  | Quiz score | "Score at least" · number 1–1,000,000 · 100 |
  | Quiz top places | "Top places" · number 1–100 · 10 |
  | Answered polls | "Polls answered" · number 1–50 · 1 |
  | Asked a question | "Questions asked" · number 1–20 · 1 |
  | Poster link results | "What counts" · select "Clicks" / "Registrations" · Clicks; "How many" · number 1–1000 · 5 |
  | Visited a station | "Station" · select from active stations, first option "Pick a station". If there are no stations: caution text "No station yet. Add one under Stations below: it can make its own task." |
  | Secret code | "The code" · monospace uppercase text, 3–40 chars, with a **"Generate"** button (wand icon). Generated codes are 6 characters with no look-alike letters (no 0/O, 1/I/L). Help: "Case and spaces don't matter when guests type it. It is never shown to guests." |
  | Played quiz, Feedback, Made poster, Followed club, Completed profile, Marked done by you | no rule fields |

  - Number fields show their range under them, for example "1 to 50".
  - Errors: "Fill this in.", "Pick the station.", "A whole number.", "At least {n}.", "At most {n}.", "At least 3 characters (spaces aside).", "At most 40 characters.", "Another code task already uses this code."
  - The server may also send per-field errors, which appear under the matching field. Known cases: "That station is gone: pick another." and "Another code task already uses this code."
- **"Open (optional)"**: two date-time pickers with "to" between them. Help: "Empty: the quest's own hours." Error: "It must end after it starts."
- **"Required"** checkbox. Help: "No reward unlocks until every required task is done."

**Footer**
- "Back" (ghost; only when adding, returns to the kind picker).
- "Add task" / "Save task", reading "Saving…" while busy. Disabled while any problem shows.

**Toasts**
- Added: "{title} added" / "What guests already did is counted for it now."
- Saved: "{title} saved" / "Guests who have it keep it."
- Any other error: a toast with the server message.

---

#### D. Milestones and rewards panel

**Header**
- Label "Milestones and rewards", with the count "{n} milestone(s)".
- Help: "Reaching one unlocks its rewards: one of each per ticket, from the event's swag, held from stock at once and handed over at a swag desk."

**No swag items yet**
- Accent notice tagged "Swag": "Rewards come from the event's swag, with its stock and sizes. Add the items there first (switch Swag on in the event's settings if the tab isn't there)."
- Button "Open Swag" goes to `/events/{id}/merch`.

**Empty state:** gift icon, "No milestones yet" / "For example: Tier 1 at 3 tasks gives a sticker pack, Tier 2 at 6 tasks a T-shirt."

**Milestone cards** are sorted by threshold. Each card has:
- **Card header** (tinted): trophy icon, the milestone title (bold), and "At 3 tasks done" or "At 40 points".
  - Editors get Edit (pencil) and Delete (bin) icons.
  - **Inline edit** turns the header into:
    - "Milestone" (text, max 80);
    - "Tasks done" or "Points" (number, min 1);
    - "Save" and "Cancel" buttons.
  - Threshold validation:
    - "A whole number, 1 or more."
    - In checkmarks mode, above the task count: "There are only {n} tasks: nobody could reach it."
    - In points mode, above the sum of all points: "All the tasks together are worth {n} points: nobody could reach it."
  - Save toast "{title} saved". When the threshold was raised, the description adds "Guests below the new threshold lose it, and rewards they had not collected go back to stock."
  - **Delete** confirmation:
    - Title: "Delete {title}?"
    - Body: "Its rewards go with it." then either "{n} guest(s) is/are waiting for one: their holds are released and the units go back to stock." or "Nobody is waiting for one." then "Rewards already collected stay collected."
    - Buttons: "Keep it" / "Delete".
    - Toast "{title} deleted".
- **Rewards list** (one row per reward):
  - The photo, or a shirt icon.
  - The name, plus a "Sizes" tag when the item has sizes.
  - **Stock bar**: held plus collected out of the total. It turns caution-coloured when nothing is free.
  - Mono line: "{n} in stock · {n} held · {n} collected · {n} free" (free turns caution at 0).
  - A "By size" / "Hide sizes" toggle opens a per-size table with columns Size, Stock, Held, Collected, Free.
  - A grey line when relevant: "{n} still to pick a size · {n} on the waiting list · {n} unlocked it sold out · {n} released".
  - Right side: a **"When it runs out"** select (disabled for read-only).
    - Options: "First come, first served" and "Unlocked — reserve your size".
    - Changing it saves at once, with toast "{name}: {mode label in lower case}".
  - **"Offer again"** (secondary, rotate icon; editors). Appears only when some guests unlocked it while it was sold out.
    - Disabled when nothing is free, with tooltip "Nothing is free to offer: add stock under Swag first".
    - Toast: "{n} guest(s) now has/have one held" or "Nothing was free to hold". Description: "{n} guest(s) still without one."
  - **Remove** (red bin; editors). Confirmation:
    - Title: "Remove {name} from this milestone?"
    - Body: "{n} guest is / guests are waiting for one. Their holds are released and the units go back to stock. Ones already collected stay collected." or "Nobody is waiting for one, so nothing is released."
    - Buttons: "Keep it" / "Remove".
    - Toast "{name} removed".
- **No reward yet:** "No reward yet: guests reaching it get a tick and nothing to collect."
- **"Add a reward" inline form** (editors; shown only when the event has swag items). Three columns:
  - "Add a reward": a select with first option "Pick a swag item". Each option reads "{name} · 12 free" / " · none free" / " · no stock yet", plus " · sizes" where relevant. Items already used as a reward anywhere in this quest are left out, since an item can be the reward of one milestone only.
  - "When it runs out": the same two options. Default "Unlocked — reserve your size", which is the waiting-list mode.
  - "Add" button.
  - Help under the form: the mode's hint, then "A unit is held the moment a guest unlocks the milestone, so the swag desk always has theirs."
    - First-come hint: "When none is left, the milestone shows it sold out."
    - Waiting-list hint: "When none is left, guests join a waiting list and get the next one freed, in order."
  - When every item is already a reward: "Every swag item is a reward already. An item can be the reward of one milestone."
  - **No-stock warning.** If the picked item has nothing free, a caution notice tagged "No stock" appears with an "Add stock" button linking to Swag:
    - Waiting-list mode: "No stock yet — everyone who unlocks this goes on the waiting list until you add stock."
    - First-come mode: "… finds it sold out (first come, first served: nobody is queued) until you add stock."
    - The wording starts "None of it is free" instead of "No stock yet" when stock exists but is all taken.
    - Pressing Add then asks: title "Add {name} with no stock?", body "{warning} You can add stock under Swag at any time; units are then held for guests in order.", buttons "Not yet" / "Add it anyway".
  - Success toast: "{name} added to {milestone}", with description "Guests who already reached it have one held now." (or, with no stock, "Add its stock under Swag: units are held for guests as soon as there are some.").
  - Error if the item is already a reward: "That item is already a reward of this quest".
- **"Add a milestone" form** (editors) at the panel foot, three columns:
  - "Add a milestone" (text, max 80, placeholder "Tier 1");
  - "At tasks done" or "At points" (number, min 1);
  - "Add milestone" button.
  - Uses the same threshold validation.
  - Toast "{title} added" / "Now add its reward."

---

#### E. Stations and swag desks panel

These are doors of the event that admit nobody.
- A **station** is a booth or room. A ticket scan there records a visit.
- A **swag desk** is where rewards are collected.

**Header**
- Label "Stations and swag desks", with the count "{n} door(s)".
- Help: "Doors that admit nobody. Give each one's door link (a QR) to the people running it; the entrances work exactly as before."
- Button "Add a station or desk" (secondary; editors).

**Warnings and empty state**
- When there are rewards but no swag desk, caution text: "There are rewards but no swag desk yet: add one so guests know where to collect them."
- Empty state: pin icon, "No stations yet" / "A station per sponsor booth or workshop room, and one swag desk where rewards are collected."

**Rows.** Active rows come first, stations before desks. Each row has:
- An icon tile: a pin for a station, a gift for a desk. Greyed when retired.
- The name, plus a tag "Station" or "Swag desk".
- Badges: "Retired"; "Link expired" (warning) or "Door link on" (green).
- A sub-line:
  - Desk: "Rewards are handed over here."
  - Station with a task: "Ticks "{task}"" (plus " · {n} pts" in points mode).
  - Station without a task: "No task names it yet: visits are recorded and count once one does."
  - With a live link, it adds " · link …{prefix}, until {date-time}".
- Right side:
  - Station: the visit count, labelled "visits · {relative time of last visit}".
  - Desk: the handover count, labelled "handed over".
- Editor actions (active rows only):
  - "Door link" (or "New link" when one is live).
  - "Switch off" (danger ghost) when a link is live. This revokes the link at once, with no confirmation.

**"Add a station or swag desk" dialog** (about 520 px wide)
- Description: "Both are doors of the event that admit nobody: booth staff scan tickets on the door console, with a door link and no account."
- Choice cards:
  - "Station": "A booth or a room (Google Cloud booth, Workshop A): a scan records the guest's visit for the quest." (default)
  - "Swag desk": "Where rewards are collected: a scan shows what the guest unlocked, with their size, and Handed over records it."
- "Name": text, max 40. Placeholder "Google Cloud booth" or "Swag desk". The name "Desk" is refused: "“Desk” is kept for check-ins by hand: pick another name."
- Station only, in a tinted box:
  - Checkbox "Make a task for it" (on by default).
  - "Task title": placeholder "Visit {name}", which is also used if left empty.
  - "Points": 0–1000, default 10, points mode only.
  - Checkbox "Required: no reward unlocks without it".
- Checkbox "Make its door link now" (on by default), with a select "The link works for" offering 1 day / 3 days (default) / 7 days / 30 days.
- Buttons: "Cancel" and "Add station" / "Add swag desk" (reads "Adding…" while busy).
- Success toast "{name} added". Errors show as a toast with the server message.

**Success screen** (same dialog)
- Title: "{name} is ready".
- Station description: "A scan here records a visit and ticks "{task}". Nobody is checked in at a station, and its staff see a guest's name only."
- Desk description: "Staff scan a ticket here to see the guest's rewards and hand them over. Nobody is checked in here."
- **Link reveal:**
  - a large QR code of the door link (about 224 px, white background);
  - a read-only address field with a "Copy" button (toast "Link copied");
  - the note "Shown once. The phone that opens it needs no account and it stops working {date-time}."
- With no link: "No door link yet: make one from the list when you know who will run it, or add volunteers to it under Doors."
- Button "Done".

**"Door link for {name}" dialog** (about 460 px wide)
- Description for a desk: "A phone that opens it runs the swag desk with no account: it shows a guest's rewards and hands them over."
- Description for a station: "A phone that opens it records visits here with no account. Hand it to the booth's staff: they see a guest's name only."
- When a link is already live, it adds: " Making a new one switches the current link off."
- Select "It works for" (1/3/7/30 days, default 3), then "Make the link".
- Shows the same once-only link reveal, then "Done".
- These links never allow walk-up registration.

---

#### F. Guests panel ("Guests")

Shown only when running.

**Header**
- Label "Guests", with the count "{n} guest(s)".
- Help: "Everyone with something done. Open a guest to grant a task the platform can't see, or take one back; both are logged with your reason."
- **Export menu** (needs the export capability): label "Export who earned what". Tooltip: "One row per guest: points, every task, milestones reached, every reward with its size and when it was collected." It offers the standard export formats (CSV / Excel).

**Toolbar**
- Search "Search guests", placeholder "Name, email or ticket". Debounced 300 ms.
- Filter selects:
  - Milestone: "Any milestone" / "Reached {title}".
  - Task: "Any task" / "Did {title}".
  - Reward: "Any reward" / "Held, to collect" / "Collected" / "On the waiting list" / "Sold out".
- At the right, an order select: "Most done first" (default), "Latest first", "By name".
- Any change returns to page 1.

**Table**
- Columns:
  - "Guest": the name as a link that opens the guest dialog. Under it, in mono: ticket id · email (masked for door staff) · "checked in" / "not checked in".
  - "Points" or "Tasks": a number. In points mode it also shows "{n} task(s)".
  - "Milestones": comma-separated titles, or "—". Hidden on narrow screens.
  - "Rewards": one line per claim, "{name} {status}{ · size}". Status labels: "Held", "Waiting list", "Sold out", "Collected", "Released". Collected is green, held is grey, the others are caution-coloured. Otherwise "—".
- Loading: skeleton.
- Empty: "Nobody matches" / "Try fewer filters." when filtered, otherwise "Nobody has done anything yet" / "Guests show here from their first task done."
- Pagination: 25 per page, with a pager "guest/guests".

**Guest dialog** (about 560 px wide)
- Title: the guest's name.
- Sub-line: "{n} tasks done · {points} points · {n} required tasks left", or "Their quest so far." while loading.
- **"Tasks" section.** One line per task:
  - a green tick circle (done) or an empty circle;
  - the title, with " · required" where it applies;
  - a status line, for example "Done 21 Nov, 10:05 · granted by hand · 10 pts", "Revoked: it stays off until granted again", "2 / 3" (progress), or "Not yet".
  - Editors get "Revoke" (danger ghost) on done tasks and "Grant" (secondary, tick) on undone ones.
- **"Milestones" section.** "✓ {title}" when unlocked (otherwise greyed), then " · {reward}: {status} ({size}) at {desk}" for each reward.
- **"Changes by hand" section.** This guest's audit lines.
- Loading: skeleton. Error: red text with the message.

**Grant / revoke step** (replaces the dialog body)
- Text: "Grant / Revoke "{task}" for {name}?" followed by either "It counts as done, logged as granted by you." or "It stops counting, and automatic checks won't tick it again until it is granted. A milestone they no longer reach is withdrawn."
- **"Why (kept in the log)"**: text area, max 300, **required**. Placeholder "Submitted the hackathon project at the desk" (grant) or "Scanned a friend's ticket" (revoke).
- Buttons: "Back" and "Grant" (primary) or "Revoke" (destructive), reading "Saving…" while busy.
- Toasts:
  - Grant: ""{task}" granted to {name}" / "Milestones they now reach unlock, and their rewards are held."
  - Revoke: ""{task}" revoked for {name}" / "A milestone they no longer reach is withdrawn; a reward not yet collected goes back to stock."

**"Changes by hand" panel** (below the Guests panel)
- Shown only when there is at least one entry.
- Header with a history icon and the count "{n} change(s)". Help: "Every grant and revoke, rewards released or offered again, and who did it."
- Each line has:
  - the action: "Granted", "Revoked", "Released", "Re-offered" or "Handed over";
  - the task title in quotes or the reward name;
  - " · {guest}";
  - a second line "{date-time} · at {desk} · by {person}" and, if a note exists, — "{note}". "by" is left out when the handover went through a desk's door link, because nobody was signed in.
- Paged.

---

#### G. Quests at the door console (station and swag-desk mode)

**Route:** `/gate/{eventId}`, the door console, opened by signed-in staff or from a door link.

**Suggested home (suggestion):** a variant of **Event day › Door → "F5.3 Door mode on a phone"**. F5.3 shows only an entrance; the station and swag-desk modes are not drawn.

**How the console knows which mode to use**
- Behaviour changes when the console's door is a station or a swag desk.
- From a door link, the server says what the door is for.
- Otherwise it uses the purpose of the door picked by name.
- In the **"Which door is this phone on?"** picker, station and desk doors carry a small tag "Station" or "Swag desk", next to "Yours" where applicable.

**Tabs**
- The first tab is labelled **"Scan"** instead of "Check-in".
- "Find" stays.
- **"Walk-up" is hidden**, because nobody is registered at a station or desk.
- "Merch" stays if the person has merch permission.

**Banner under the header**
- Station: title "Station · {door}". Body: "Scanning a ticket records the guest's visit here for the quest. Nobody is checked in at a station." When quests are off, it adds: " Quests are off right now: visits are recorded and count once the organiser turns them on."
- Desk: title "Swag desk · {door}" (or just the door name if it already contains "swag desk"). Body: "Scanning a ticket shows the quest rewards the guest unlocked, to hand over. Nobody is checked in here." When quests are off, it adds: " Quests are off right now: rewards already held can still be handed over."
- The "door closed" notice is not shown at stations or desks.

**Scan stage words**

| | Station | Swag desk |
|---|---|---|
| Submit button | "Record visit" ("Recording…") | "Look up" ("Looking up…") |
| Idle title | "Ready for the next visitor" | "Ready for the next guest" |
| Idle note | "Scan a guest's ticket and their visit here is recorded for the quest. Nobody is checked in at a station." | "Scan a guest's ticket to see the rewards they unlocked, then hand them over. Nobody is checked in here." |
| Offline strip | "Offline — visits are saved on this phone and sent later" | "Offline — rewards can't be looked up or handed over" |
| No-signal banner | "Visits are saved on this phone and sent when you're back." | "Rewards can't be looked up and nothing can be handed over until you're back." |

**Station outcome cards.** Every card has a tone, a tag, a title, a sub-line and a note.
- **Visit recorded** (green):
  - tag "Visit recorded" (or "Already recorded" when replayed);
  - title "{name} — visit recorded ✓";
  - sub "{STATION} · +10 POINTS" (points only in points mode);
  - note "Ticks "{task}" on their quest."
  - The card dismisses itself after 5 s.
- **Already visited** (caution):
  - title "{name} already visited {station}.";
  - sub "FIRST VISIT 10:42 · {STATION}";
  - note "One visit per guest counts here, so nothing changes. Wave them on."
- **Recorded but earns nothing** (accent): title "{name} — visit recorded." The note depends on the reason:
  - Quests off: "Quests are off for this event, so the visit earns nothing yet. It counts once the organiser turns them on."
  - Outside hours: "Outside the quest's hours, so the visit earns nothing for now. It counts if the organiser widens them."
  - No task: "No quest task names this station yet, so the visit earns nothing for now. It counts once one does."
  - Otherwise: "It doesn't count towards the quest right now."
- **Offline, saved:** "No signal — the visit is saved on this phone." / "NOT SENT YET · WILL SYNC" / "It is sent when the signal is back. Nobody is checked in at a station either way."
- **Offline repeat:** "Already scanned here at {time}." / "NO SIGNAL · NOT SAVED AGAIN" / "One visit per guest counts at a station, and the first one is waiting to sync."
- **After sync:** the report counts station visits separately, for example "(3 station visits recorded)".

**Swag-desk outcome cards**
- Sub-line: "{n} TASKS DONE · {n} POINTS".
- **Rewards to collect** (green): title "{name} — 1 reward / {n} rewards to hand over."
- **Already collected** (caution): title "{name} already collected their reward(s)." / note "Nothing more to hand over."
- **Nothing to hand over** (caution): title "Nothing is held for {name} right now." / note "What they unlocked is sold out or on the waiting list: it's listed below."
- **Nothing unlocked** (caution): title "{name} hasn't unlocked a reward yet." / note "Rewards show here once they reach a milestone."
- When quests are off, each note adds: "Quests are off for this event; rewards already held can still be handed over."
- **After every reward is handed over:** green, tag "Handed over", title "{name} has everything they unlocked."
- **Offline:** "No signal — their rewards can't be looked up." / "NOTHING HANDED OVER · NOT SAVED" / "Handing a reward over needs the server. Try again when the signal is back."
- **Old console scanning at a quest door** (refuse tone): tag "Station" or "Swag desk", title "This door is a station/swag desk, not an entrance.", sub "NOBODY IS CHECKED IN HERE", note "Reload this page to use it as one, or pick an entrance from the door menu to check guests in."

**Rewards list under a desk card.** One row per reward, with large touch targets:
- The photo, or a gift icon.
- The name, and the milestone name in grey.
- A status line:
  - "Held for them · size M"
  - "Held for them · no size picked yet"
  - "Collected · 10:42 · at Swag desk · by Asha" (green, with a tick)
  - "On the waiting list · number 4" (hourglass)
  - "Sold out when they unlocked it · not held"
- Right side:
  - **"Handed over"**: a large primary button ("Handing over…" while busy).
  - **"Pick size"**: when no size is chosen; becomes "Cancel" while picking.
  - Tags "Collected", "Waiting" or "Sold out".
- A small link "They want another size" opens the size picker.
- **Size picker** (tinted strip): "Tap the size they take: it is written to their record and handed over." One large button per size, each showing how many are free. Sizes with none free are disabled. When nothing is free: "No size has a free one left."
- **Handover results**
  - Success toast: "{reward} — {size} handed to {guest}" / "{n} left".
  - Already collected (warning): "Already collected" / "At 10:42, Swag desk."
  - Size needed (warning): "Pick their size first".
  - Size gone (warning): "That size just went" / "Pick another from what is left."
  - Not held (warning): "Nothing is held for them" / "It is sold out or on the waiting list."
  - Error: "Could not hand it over".
- **No rewards:** "No rewards unlocked yet."
- **People who may not hand over:** "Handing rewards over is for staff with the merch switch on, or a swag desk's own gate link."

**Find tab at a station or desk**
- Hint: "Three letters is enough. A visit recorded here is by hand at {door}." (station) or "Three letters is enough. Pick them to see the rewards they unlocked." (desk).
- Each result has a button "Record visit" (station) or "Rewards" (desk).
- No match: "Nobody on the list matches. Try fewer letters, or their email."
- **Desk guest view**, opened from Find:
  - header with avatar, name, "{n} tasks done · {n} points", and a "Change" button;
  - the same rewards list;
  - a line "Visited {station}, {station}";
  - loading: "Looking up their rewards…"; error: red message, or "Could not look them up".
- A failed station record shows the toast "Could not record the visit".

**Admission number scanned instead of a ticket**
- The hand button reads "Record {name}'s visit by hand" (station) or "Show {name}'s rewards" (desk).
- A second button: "Not them — ask for the ticket code".

#### H. Links with other pages

- **Doors page** (`/events/{id}/team`)
  - Quest doors are listed there. Instead of an "admitted" count they show a link **"On Quests"** that goes to this page.
  - The Doors help says: "Quest stations and swag desks are listed too: they admit nobody, and are made under Quests."
  - Making a station from Quests refreshes the Doors list.
- **Swag page** (`/events/{id}/merch`)
  - Rewards are swag items, so stock is shared.
  - Swag shows a "reserved" count: units held for quest rewards.
  - Quests links there through "Open Swag" and "Add stock".
- **Live room:** live-room tasks depend on the quiz, polls, Q&A and feedback there. The leaderboard "can show on the live big screen".
- **Posters, Network (app), club followers, profiles:** these are sources for the other task kinds.
- **Guest-facing:**
  - a Quest card on the event page and the ticket (website and app), where guests type secret codes;
  - the printed code sheet.
- **Gap IDs:** **G1** (Quests). Station and desk door links overlap **G5** (Door links).

### 27. Games — the whole page (G2)

**Current route:** `/events/{eventId}/games` (event console tab "Games", after "Quests").
**Suggested home (suggestion):** Event menu › **Event day › Activities**, as a second activity type next to Quest, or its own "Games" sub-item under Event day. The players' PIN reset could also be reached from Guests.

**Figma coverage:** none. "Hero Cards", "Scavenger Hunt", "Games" and the venue screen do not appear in any frame. The word "Games" appears only inside a feedback quote.

**Purpose:** two separate games that players (checked-in guests) play on their phones at the event. Each is switched on per event and named by the club. The games have nothing to do with Quests.
- **Hero Cards:** each checked-in player reveals one random hero card, with rarity tiers. They collect more by scanning each other's badge QR.
- **Scavenger Hunt:** players follow clues to QR codes placed around the venue and score points for each find.

A projector **venue screen** shows the leaderboards, a ticker and a "scan to join" box.

**Who uses it:**
- **Owner, admins, editors** ("edit events"): switch games on, change rules, cards, hunt and look, and reset PINs.
- **Others** (for example door staff): read-only. Notice "Read only": "Your role can watch the games run; switching them on, changing the rules and cards, and resetting PINs are for the club's owner and admins."
- **Exports** need the "exports" capability. Without it, the Players tab shows a notice "Read only" / "Exports are for the club's owner, admins and editors."
- **Plan gating:** two plan features, "Hero card game" (`game_cards`) and "Scavenger hunt" (`game_hunt`).
  - Without the feature, the game's sections show an accent **Plan notice** with a "See plans" button (to `/billing`): "**{Hero card game / Scavenger hunt} is available on {Plan} and up.** What is already set up stays here to look at; switching it on or changing it needs the plan." If the plan is unknown, it says "a bigger plan".
  - The game's switch, name field and editors become read-only. Everything stays visible.
  - If the server refuses a write for plan reasons, the upgrade dialog opens and no toast shows.
- **Server gating:** the tab shows only when the backend has games (a settings call that returns "not found" hides it). A club without the plan still sees the tab.

#### Page layout

- **Header**
  - Title "Games".
  - Sub-line: "On: Hero Cards and Scavenger Hunt" (using the club's own names), or "No game is on for this event".
  - Before load: "Hero Cards and the Scavenger Hunt: games players play on their phones at the event."
- **States**
  - Loading: two skeleton blocks.
  - Error: "Could not load the games" with the message and "Try again".
  - Server without games: "Games are not here yet" / "Hero Cards and the Scavenger Hunt come with the next update of MyOtherApp."
- **Five tabs** (they wrap on narrow screens):
  1. "Setup"
  2. "{Hero Cards name}"
  3. "Card designer"
  4. "{Scavenger Hunt name}"
  5. "Players"
- The tab labels use the names the club gave each game.

Error words used across the games (they replace the server's codes):
- "Someone has already revealed this hero, so its tier can't change and it can't be deleted. You can still edit its name, tagline and art."
- "A deck needs at least 4 heroes. Add more before removing this one."
- "A deck can have at most 20 heroes."
- "That picture is too small. Cards need at least 900 × 1200 pixels."
- "That picture is the wrong shape. Cards are 3:4 portrait, like 900 × 1200."
- "That picture is over 5 MB. Choose a smaller file."
- "That file can't be read as a picture."
- "Use a PNG, JPG or WebP picture."
- "The hunt has started, so QR points can't be added or removed now."
- "Players have already found codes, so the clue order can't change now."
- "Add at least one QR point before starting the hunt."
- "The four shares total {n}%. They must total 100%."
- "A tier with a share needs at least one hero. Add a hero for it first, or set its share to 0."
- Fallback: "That did not go through. Try again."

---

#### Tab 1 — Setup

**1a. Game switch cards.** There are two cards, one for "Hero Cards" and one for "Scavenger Hunt". Each card has:
- **Heading**: the default game name, a status badge "On" (green) or "Off", and a switch on the right.
  - The switch is disabled for read-only users, when the plan is locked, and while saving.
  - It toggles immediately, with no confirmation.
- **Blurb**:
  - Hero Cards off: "Off: players see no card game. Switch it on once the heroes are ready."
  - Hero Cards on: "Players who are checked in reveal one hero each, then collect more by scanning each other's badges."
  - Hunt off: "Off: players see no hunt. Switch it on once the QR points are placed."
  - Hunt on: "Players follow clues to the QR codes you have placed around the venue and score points for each find."
- **Toasts**: "{name} is on" / "Checked-in players can play it now." and "{name} is off" / "Players no longer see it. Scores and cards are kept."
- **"Name players see"**: text, max 40.
  - Errors: "Give it a name." and "At most 40 characters."
  - Help with a live count: "Shown on phones and venue screens. {n} of 40."
  - Button "Save name" (only when changed). Toast "Name saved".
- The **Plan notice** for that game, when locked.

**1b. "Look and screens" panel**
- Sub-line: "One look for both games, on phones and on the venue screen."
- Two columns on large screens: the controls on the left, a live **Preview** on the right (up to 420 px).

**Controls:**
- **"Theme"**: a 2×2 grid of choice buttons, each showing three colour dots and a name:
  - "Neon Arcade · default"
  - "Sunset Pop"
  - "Ocean Glow"
  - "Mono Night"

  Theme colours (background / panel / text / muted / accent / accent 2):
  - Neon Arcade: #0B0618 / #17102E / #F5F1FF / #A99BD6 / #2DF5C8 / #FF3DB8
  - Sunset Pop: #2A0F1F / #3D1830 / #FFF3E8 / #E8B7A0 / #FF9A3D / #FF4D7E
  - Ocean Glow: #06182B / #0C2842 / #EAF6FF / #8FB8D6 / #3DD6FF / #5B7CFF
  - Mono Night: #0A0A0A / #171717 / #F5F5F5 / #9A9A9A / #FFFFFF / #BDBDBD
- **"Logo"**:
  - a 56 px square preview (an image-plus icon when empty);
  - "Upload logo" or "Change logo" (shows a spinner while uploading); "Remove" when set.
  - Help: "Square works best. PNG, JPG or WebP, up to 2 MB."
  - Errors: "Use a PNG, JPG or WebP logo.", "The logo is over 2 MB."
  - Toast "Logo saved". The logo saves at once, apart from the Save look button.
- **"Footer image"**:
  - a wide thumbnail when set;
  - "Upload footer image" or "Change footer image"; "Use the logos" removes it.
  - Help: "Optional. One wide picture (about 3000 x 300) shown along the bottom of the venue screen instead of the host and partner logos."
  - Saves at once.
- **"Board layout"**: segmented "Podium" / "List". Help: "The top three on a podium, then the rest." or "One list from first place down."
- **"Rows on the board"**: select with options "Everyone (scrolls)", 5, 7, 10 (default), 25, 50.
- **"Screen colours"**: seven colour fields, each with a "use the theme's" × reset:
  - "Background"
  - "Rows and cards"
  - "Text"
  - "Accent"
  - "1st place" (default #FFC83D)
  - "2nd place" (default #C9D3E0)
  - "3rd place" (default #E08A4B)

  Behaviour:
  - A "Use the theme's colours" button resets all of them.
  - Help: "For the venue screen only, over the theme. Leave one as it is to keep the theme's."
  - Contrast warning (text against background or rows below 4.5:1): "The text colour is hard to read on the background or the rows. Pick a lighter or darker text colour." The Text field is then marked invalid.
- **Switches**:
  - "Ticker" (default on): "The latest three moments, like a Legendary pull."
  - "Join box" (default on): "A "scan to join" code on the screen."

**Preview:** a 16:9 mock of the venue screen in the chosen colours.
- The title is "LEADERBOARD" in the accent colour, with the logo top-right.
- Podium layout: three blocks with medal-coloured borders.
- Rows use sample names: "Kavya R.", "Arjun M.", "Nila S.", "Rahul P.", "Diya K.", "Farhan A.", "Ishita B.", "Joseph T.", "Meghna V." and "Player #247", with descending scores. Rows split into two columns when there are more than 5.
- "…and everyone else, scrolling" appears when rows is set to everyone.
- A ticker strip reads "Legendary pulled! Someone found Solar Warden."
- A white "SCAN" box appears when the join box is on.

**"Venue screen link"** (full width under the columns)
- A read-only address field (placeholder "Loading…" or "No address yet").
- "Copy link" changes to "Copied" with a tick for 1.5 s. Error toast: "Could not copy. Select the address and copy it by hand."
- Editors: **"Make a new link"**. Confirmation:
  - Title: "Make a new screen link?"
  - Body: "The current link stops working at once, so any screen already open on it goes blank. Open the new link on each screen."
  - Buttons: "Keep this link" / "Make a new link" (destructive).
  - Toast: "New screen link made".
- Help: "Open it on the projector. Nobody needs to sign in, and it only shows the boards."

**Footer** (editors): "Undo changes" (when changed) and "Save look" ("Saving…"). Toast "Look saved" / "Open venue screens and phones pick it up within a few seconds."

**1c. "Screen feed" panel**
- Sub-line: "The latest things the venue screen's ticker has said. Hide one that shouldn't be up there."
- The 12 newest items, newest first. Each shows its message and a time (HH:MM).
- A hidden item is struck through and carries a "Hidden" badge.
- Editors get a "Hide" (eye-off) or "Show" (eye) button per item.
- Toasts: "Hidden from the screen" and "Showing on the screen again".
- Loading: skeleton. Error: "Could not load the feed." Empty: "Nothing on the feed yet. It fills as players reveal heroes and find codes."
- Re-read every 15 s.

---

#### Tab 2 — Hero Cards ("{name}"): rules and live monitor

- The plan notice shows at the top when locked.
- **"Rules" panel**
  - Sub-line: "How rare each tier is. Shares are the part of attendees who get that tier, and each tier's share is split evenly between its heroes. Changing them affects only players who have not revealed yet."
  - **"Difficulty"**: segmented "Easy" / "Medium" / "Hard". It fills the four shares.
    - Easy: 40 / 30 / 20 / 10.
    - Medium (default): 52 / 30 / 13 / 5.
    - Hard: 60 / 28 / 10 / 2.
    - The side text reads "{Preset} fills the four shares below.", or "Custom shares" when the numbers match no preset (then no segment is selected).
  - **"Share of attendees per tier"**: four number fields with "%", labelled "Common", "Uncommon", "Rare", "Legendary". Each takes 0–100 with up to 2 decimals.
    - Status line: "Total {n}%.", or an error such as "{Tier} must be between 0 and 100." or "The four shares total {n}%. They must total 100%."
  - **"Legendary minimum"**: whole number ≥ 1, default 4.
    - Help: "At least this many Legendary heroes are pulled, even at a small event: the last reveals are forced Legendary if needed."
    - Error: "A whole number, at least 1."
  - **Four switches**, all on by default:
    - "Ask for the PIN after a badge scan" — "Players without a signed-in phone enter the 4 digits printed on their ID card."
    - "Collect by scanning badges" — "Players add heroes to their deck by scanning each other's badge QR."
    - "Two-way collect" — "One scan gives both people the other's hero."
    - "Show how many hold a hero" — "The reveal says roughly how many players share their hero."
  - **Caution notices "Heads up"**: the server's warnings about the saved rules. Also, when Hard is picked for fewer than 20 attendees: "Hard is built for bigger crowds: with fewer than 20 attendees, few people will pull a Rare or Legendary. Easy or Medium suits {n} attendees better."
  - Footer: "Undo changes" and "Save rules". Toast "Rules saved" / "Only players who reveal from now on are affected."
  - Loading: skeleton. Failure: caution notice "Could not load the rules."
- **"Live monitor" panel**
  - Sub-line: "Refreshes every 5 seconds while this page is open."
  - Four figure boxes:
    - "Revealed": "{n} of {checked in}", hint "of players checked in".
    - "Legendary revealed": "{n} of {target}", hint "minimum {floor}".
    - "Full decks": hint "players with every hero".
    - "Badge-to-badge scans".
  - A table captioned "Revealed per tier against what the shares expect so far", with columns Tier, Revealed, Expected (one decimal).

---

#### Tab 3 — Card designer

- The plan notice shows when locked.
- **Panel header**
  - "Card designer", with the sub-line "{n} hero(es) of 4 to 20. A hero someone has revealed can be renamed or get new art, but not deleted or moved to another tier."
  - Button "Add a hero" (editors; disabled at 20).
- **"Set up" caution list** (editors), for example:
  - "Add at least 4 heroes (you have 2)."
  - "At most 20 heroes (you have 21)."
  - "{Tier} has a share of {n}% but no hero: add one."
- **Hero grid**: cards wrap.
  - Each card is a medium-size **hero card**:
    - a tier-coloured gradient frame with a glow;
    - a top row "No. 07" and a tier pill ("COMMON" etc.);
    - a 3:4 picture, or one of six built-in emblems (Bolt, Shield, Star, Flame, Moon, Crown) drawn in the tier colour;
    - the name in a display font, and the tagline (up to 2 lines).
    - Tier colours: Common grey-blue #8FA3C7, Uncommon green #4ADE80, Rare purple #A78BFA, Legendary gold #FFC93D with a gold-to-pink frame.
    - The card is drawn in the chosen theme. A "locked" variant shows "?" and "Locked", as players see unrevealed cards.
  - Under each card (editors):
    - move earlier / move later arrows;
    - "Edit";
    - delete (bin). Delete is disabled with a tooltip when the hero is revealed ("Someone has revealed this hero, so it can't be deleted.") or when only 4 remain ("A deck needs at least 4 heroes.").
  - Revealed heroes show "Revealed by {n}: tier is locked".
  - Empty: "No heroes yet. Add at least four to start." Loading: skeleton.
- **Delete** confirmation:
  - Title: "Delete {name}?"
  - Body: "Nobody has revealed it. The card is removed from the deck and the others are renumbered."
  - Buttons: "Keep it" / "Delete hero".
- **Hero editor dialog** (about 760 px wide; the form on the left, a large live preview card on the right)
  - Title "Add a hero" or "Edit {name}". Description: "Players see this card when they reveal or collect it. The preview is what it will look like."
  - "Name": required, max 18, with a live count "{n} of 18". Error "Give the hero a name."
  - "Tagline": max 60, with a live count.
  - "Tier": select Common / Uncommon / Rare / Legendary. Help "Rarer tiers get fewer heroes."
    - Disabled once the hero is revealed: "Someone has revealed this hero, so its tier can't change."
  - "Picture":
    - "Upload picture" or "Change picture"; "Use an emblem" removes the picture.
    - Help: "PNG, JPG or WebP, portrait 3:4, at least 900 × 1200, up to 5 MB. Or pick an emblem."
    - The picture is checked in the browser. Errors: "Use a PNG, JPG or WebP picture.", "The picture is over 5 MB.", "That file can't be read as a picture.", "The picture is {w} × {h}. It needs to be at least 900 × 1200.", "The picture is {w} × {h}. Cards are 3:4 portrait, like 900 × 1200."
    - Without a picture: an emblem picker of six pills (default Bolt).
  - Buttons: "Cancel" and "Add hero" / "Save hero" ("Saving…").
  - Toasts: "Hero added" / "Hero saved".

---

#### Tab 4 — Scavenger Hunt ("{name}")

- The plan notice shows at the top when locked.
- **State bar**
  - "Scavenger Hunt" with a status badge:
    - "Not started" (grey)
    - "Scheduled" (info)
    - "Live" (green)
    - "Paused" (warning)
    - "Ended" (grey)
  - Sub-line by status:
    - Ended: "Over: the final board is locked. Extend to reopen it."
    - Paused: "Paused: scans are refused until you resume."
    - Live: "Live: players are scanning now."
    - Otherwise: "{n} QR point(s) placed. Starting needs at least one."
  - Buttons (editors) by status:
    - Not started / Scheduled: **"Start the hunt"** (primary; disabled with 0 points).
    - Live: "Pause", "Extend", "End the hunt".
    - Paused: **"Resume"** (primary), "Extend", "End the hunt".
    - Ended: "Extend".
  - Toasts: "The hunt has started", "The hunt is paused", "The hunt is back on", "The hunt has ended", "Added {n} minutes".
  - **End** confirmation:
    - Title: "End the hunt?"
    - Body: "Scans stop and the final board is locked. You can still extend it afterwards if you end it by mistake."
    - Buttons: "Keep it going" / "End the hunt" (destructive).
  - **"Extend the hunt" dialog**:
    - "Adds time to the end. On an ended hunt it opens it again."
    - Field "Minutes to add": default 10, 1–240. Help "Up to 240." Error "A whole number from 1 to 240."
    - Buttons "Cancel" / "Add time".
  - The hunt state is re-read every 15 s.
- **Settings form** (same panel, two columns)
  - "Length in minutes": 5–720, default 60. Help "Players have {1 h 30 min} once it starts." Error "A whole number of minutes, 5 to 720."
  - "Start time": date-time. Help "Empty: it starts when you press Start."
  - "Clue order": segmented "In order" / "Any order".
    - In order: "Each player follows their own chain of clues, starting at a different place so the crowd spreads out."
    - Any order: "Every clue is listed and players choose the order."
  - "Early bonus: first": default 10, help "players to find each code get the bonus."
  - "Early bonus: points": default 20, help "added to that code."
  - "Hint cost": default 10, help "points taken when a player buys a hint. Scores never go below 0."
  - The bonus and hint fields accept 0–100. Error: "A whole number of players/points, 0 to 100."
  - Footer: "Undo changes" and "Save settings". Toast "Hunt settings saved".
- **"QR points" panel**
  - Sub-line: "Clues are given in a chain, each player starting at a different point." (in order) or "Players see every clue." (any order), followed by " Select a row to change it."
  - Buttons:
    - **"Print QR codes"**: opens a PDF in a new tab with one QR per page, showing its label and number and never the clue. Disabled when there are no points. Visible to all.
    - **"Add a QR point"** (editors).
  - **Table** with columns "No.", "Placed at", "Zone" ("–" if empty), "Points", "Scans".
    - Clicking a row selects it (brand tint) and opens the editor below.
    - Scan counts update live, every 5 s.
  - Empty: "No QR points yet. Add the places you will stick codes, each with a clue."
  - **Point editor** (inline, below the table; form on the left, phone preview on the right):
    - "Placed at": required, max 80, placeholder "Registration desk pillar". Help "Where the code is stuck up. It is printed under the QR, never the clue." Error "Say where the code is placed."
    - "Clue": required, max 140, 3-row text area, with the count "{n} of 140. What the player reads to find this code." Error "Write the clue players see."
    - "Zone": optional, max 40, placeholder "Hall B". Help "Optional: a hall or area. Used to spot fast claims."
    - "Points": 30–100, default 30. Help "30 to 100."
    - "Hint": optional, max 100. Help "Optional, {n} of 100. A player pays points to read it."
    - Buttons: "Add QR point" / "Save QR point" ("Saving…"), plus "Delete" (red ghost) for an existing point. Delete has no confirmation.
    - Toasts: "QR point added" / "QR point saved".
    - Once the hunt has started, adding and removing points is refused with the words listed above.
    - **Phone preview**: a black-bezel phone about 210 px wide in theme colours:
      - "YOUR CLUE · FIND {n}";
      - the clue in a display font (placeholder "The clue you write shows here.");
      - an accent pill "+{points} pts";
      - "Scan the code".
- **"Live scans" panel**
  - "Refreshes every 5 seconds while this page is open."
  - Four figures: "Players", "Scans", "Finds", "Finished every point".
  - Two columns:
    - **"Flagged fast claims"** (flag icon). Help: "Players who found 3 or more points in different zones within a minute. A photographed code works, so look before you act." Each entry reads "{name} · {n} finds in {zones} · from {time}". Empty: "Nothing flagged."
    - **"Recent finds"**: "{name} found a code · {time}". Empty: "No finds yet."
- Load failure: caution notice "Could not load the hunt."

---

#### Tab 5 — Players

- **"Players" panel**
  - Sub-line: "Anyone checked in who has opened a game. Look someone up to reset a forgotten PIN: their old badge code stops working and the ID card needs reprinting."
  - Search box "Search by name or email", with a "Search" button. The search runs on submit, not while typing.
  - Checkbox "Only players who opted out".
  - List (up to 25):
    - the name (or "Unnamed");
    - "{email or 'No email'} · shown as {board name}". The board name is first name plus last initial, or "Player #{n}" for players who opted out of public boards;
    - "{n} heroes · {n} points".
    - Badges: "Opted out" (info) and "PIN locked" (warning).
    - Editors: a "Reset PIN" button (key icon).
  - Footer when more exist: "Showing 25 of {n}. Search to narrow it down."
  - Loading: skeleton. Error: "Could not load the players." Empty: "No players yet." or "No player matches."
  - **Reset PIN** confirmation:
    - Title: "Reset the PIN for {name}?"
    - Body: "They get a new PIN and a new badge code. Their old badge code and any open game session stop working, and their score and deck stay."
    - Buttons: "Cancel" / "Reset PIN".
    - Toast: "PIN reset", with description "New PIN for {name}: 1234. It is also on their ticket." (or "{name} can see the new PIN on their ticket.").
- **"Export the boards" panel** (export capability)
  - Sub-line: "Each game has its own board. Download the top 20 for prizes, or everyone who played. Names are the full names on the registrations."
  - One box per game (using its club name), each with two download buttons: "CSV, top 20" and "CSV, everyone".

#### What Games print or show to guests (outside the dashboard)

- **Venue screen:** a separate projector page at the address in "Venue screen link". It shows:
  - the leaderboard (podium or list, set number of rows);
  - the ticker (the latest three moments, filtered by the Screen feed);
  - a join QR box;
  - the logo or the footer image;
  - in the chosen theme and colours.
- **Printed QR points PDF:** one QR per page, with the label and number.
- **Players' phones:** the hero reveal, the deck, badge scanning, clues and hints, in the theme. Players without a signed-in phone enter a **4-digit PIN printed on their ID card**. The PIN is also on the ticket.
- Unclear from the code: the exact layout of the venue screen page and the player screens. They are not part of the club dashboard code.

#### Links with other pages

- **ID cards** (`/events/{id}/idcards`): the badge QR and the PIN live there. Resetting a PIN means the card must be reprinted.
- **Check-ins:** only checked-in players can play.
- **Billing** (`/billing`): reached from the plan notices.
- **Quests:** a separate feature with no shared data.
- **Gap ID:** **G2**.

### 28. Paid merch store: an event's "Merchandise" tab

**Current route:** `/events/[id]/store`. The browser tab title is "Merchandise" and the event tab label is "Merchandise".
**Gap ID:** G4. PARITY lists "Store (paid merch) — ⛔" with no frame.
**Suggested home (suggestion):** add a new item under Event menu › **Event day**, next to "Swag & merch", called something like "Merch sales". Another option is to fold it into "Swag & merch" as a second tab ("Free swag" | "For sale"). The on/off switch and item picking also belong in **Setup › Features**, or in **Setup › Tickets & pricing**, because the current event form puts them under "Places and money".

#### How it relates to the frames that do exist
| Frame | What it covers | What it does NOT cover |
|---|---|---|
| F35.4 "Posts & templates — Merch" | The **club's catalogue** of items (current `/merchandise`), shown as a table of items with status rows | Anything per event: sales, orders, revenue, handing over |
| F35.5 "Add a merch item" | A drawer to create an item. Its fields are a text field, "How it's given" (3 choice cards), "Free for" (4 role checkboxes), "Sizes" (chips) and a text field | Stock per size, price, photo, "On sale" switch. Unclear from Figma whether one of the 3 "How it's given" cards means "sold". Item editing is out of this assignment, so only the gap is noted here |
| F14.1–F14.3 "Swag & merch" | **Free swag** for one event: items for this event (bars such as "268 of 400"; one row reads "42 sold of 100"), a T-shirt sizes panel, handing out at the door, leftovers/final count | Paid orders, the order list, payment status, merch revenue, oversold orders and settling them, the "offer during registration" switch, choosing catalogue items for the event, the plan item cap |
| F8.6 "Tickets — Where the money goes" | A "Sales so far" ₹ figure for **tickets** only | Merch revenue |

**Bottom line:** the redesign has nothing for **selling** merch on an event. Nothing draws the shopping side of registration, the orders list, paid-order handover at the door, oversold orders or merch revenue.

#### What it is
The club makes items once on its Merchandise page: a tee with sizes, a kit, a sticker pack. Each item has a price, stock, a photo and rules for who may buy it. An event then **chooses which of those items it sells, in order**. When guests register they pick items and **pay once, together with the ticket**. They collect the items at the door. Stock is **shared**: every event offering an item sells from the same stock. Page subtitle: "The club's items this event sells with its tickets · paid once, handed over at the door".

#### Who can use it
- **Tab visibility:** the tab appears only when the event has merchandise switched on (the event's "merch_enabled" is not off). With merch off, the tab disappears from the event menu. It is switched on in the event form (see "Related") or by the switch on this page.
- **Roles:** this page has no role rule of its own. The catalogue page (`/merchandise`) needs "edit_events", meaning owner, admin and editor. Door staff never reach the catalogue. Unclear from the code: whether door-role members can open this event tab directly.
- **Co-hosts:** no co-host check exists on this page. Unclear from the code what a co-hosting club sees.
- **Plan gating:** the plan feature is "merch", labelled "The merchandise store" and needing **Pro and up**. The plan also caps how many items one event can offer ("merch_items_per_event", label "Merchandise items").
  - When locked, the tab label shows a lock. The page still opens and shows the standard plan notice: "**The merchandise store is part of Pro and up.** Anything already here stays for you to look at; adding to it or changing it needs an upgrade." It has a "See plans" button.
  - When locked, "Choose items" shows a lock icon and opens the upgrade dialog. Turning the switch **on** and "Remove from this event" also open the upgrade dialog.
  - A grandfathered event (one made before the plan changed) keeps the feature. Its meter shows the count without a lock.
- **Limit meter:** shown top right when not locked, for example "2 of 2 … · Free". The meter is a thin bar that turns amber at the cap.

#### Layout, top to bottom
1. **Header:** heading "Merchandise", the subtitle quoted above, and the item-limit meter on the right.
2. **Plan notice:** only when locked.
3. **Five stat tiles.** They sit in one row on wide screens, 3 per row on large, 2 on small.
   | Label | Value | Note |
   |---|---|---|
   | "Items on sale" | "{on sale} of {total}" | "{n} sold out" or "none sold out" |
   | "Units sold" | number | "Across {n} order(s)" |
   | "Merch revenue" | ₹ (whole rupees) | "On top of ₹{ticket revenue} in tickets" |
   | "To hand over" | number | "Collect at the door" |
   | "Oversold" | number | "Paid after the pieces ran out" when above 0, otherwise "Every order had its pieces" |
4. **Oversold warning** (amber, only when oversold is above 0). Tag "Oversold". Text: "**{n} order was / orders were paid after the pieces ran out.** Raise the stock under Merchandise and settle each one, or refund it." Button "Show them" filters the orders list to Oversold and scrolls down to it.
5. **Switch row**
   - Switch labelled "**Offer merchandise during registration**", help text "Buyers pick items when they register and pay once". Turning it on while the plan is locked opens the upgrade dialog. Toasts: "Merchandise is offered at registration" and "Merchandise is off for this event". (Swag has the same endpoint and its own toasts, "Swag is on for this event" and "Swag is off for this event", but this page only flips merch.)
   - On the right: "Manage merchandise" (ghost button that goes to `/merchandise`) and "**Choose items**" (secondary, with a checklist icon, or a lock when locked).
6. **Items on this event**, a list panel. Each row shows:
   - Photo (48 px rounded square). Without a photo it shows a shirt icon for sized items or a package icon otherwise.
   - Name. Below it, the sizes joined with " · " (for example "S · M · L") or "One size". Below that, a brand-coloured line saying who may buy it or who gets it free (role-based, such as attendees or speakers; exact wording comes from a shared helper).
   - Stock: "{n} sold here" on the left. On the right, "{n} left · shared" or "none left · shared" (red when sold out), with the tooltip "Shared by every event that offers it". Sized items show a mono line of stock left per size ("S 4 · M 0 · L 12"). Unsized items show a progress bar of sold against left, amber when sold out.
   - Price: "₹{price}" with "each" under it.
   - "₹{earned}" with "earned here" under it.
   - Status chip: "On sale" (green), "Sold out" (amber) or "Hidden" (neutral, when the item is not on sale).
   - "Edit" (pencil) link to `/merchandise?item={id}`, tooltip "Price, stock and photo are the club's: edit them on Merchandise".
   - "**Remove from this event**": a two-step button. The first click turns it red and reads "**Remove it?**", the second click removes. Success toast: "{name} is no longer offered on this event" with the description "It stays in your merchandise."
   - Empty state: "No items on this event yet. **Choose from your merchandise**: a tee with sizes, a kit, a sticker pack." The bold part opens the Choose dialog.
7. **Two panels side by side** (sizes on the narrow left, orders on the wide right):
   - **Sizes sold** panel. Title: "{best-selling sized item} · sizes sold", or "Sizes sold". Right-hand note: "plan your next print run". A vertical bar chart has one bar per size, with the count on top and the size label underneath. Empty: "No sized item has sold yet."
   - **Orders** panel (see below).

#### Orders panel
- **Title:** "Orders".
- **Sort** dropdown: "Newest first" (default), "Oldest first", "Name A–Z", "Largest total", "Latest handed over".
- **Search** box with placeholder "Name, email or ticket".
- **Filter chips:** "All", "Paid", "Oversold", "Refunded". The Oversold chip turns amber and shows a count when there are any.
- **Row:** guest name; a summary such as "1 × Club tee (M)"; total in ₹; and a status or action at the end:
  - Refunded: red chip "Refunded".
  - Oversold: amber chip "Oversold" plus a "**Settle**" button. Tooltip: "Once the stock is raised under Merchandise: takes the pieces and makes it a paid order to hand over". Success toast: "{guest}'s order is settled", description "It is paid and ready to hand over." The server refuses while the stock is still missing, and that refusal shows as an error toast.
  - Paid and not yet handed over: "**Hand over**" button. Toast: "Handed over to {guest}".
  - Handed over: green text button "✓ Handed over", tooltip "Take the handover back". Clicking it undoes the handover. Toast: "Handover taken back".
- **Pagination:** 10 per page. The pager appears above 10 orders and counts "order" / "orders".
- **Empty messages:** a search with no match shows "No order matches that.". Otherwise by filter: All/Paid "No paid orders yet.", Oversold "Nothing oversold. Every paid order had its pieces.", Refunded "No refunded orders."
- **Order statuses the data can hold:** pending, paid, cancelled, refunded, oversold.

#### "Choose items" dialog
- **Title:** "Choose items". **Description:** "Tick the club's items this event sells, in the order guests should see them. Every event that offers an item sells from its one stock."
- **List:** a checklist of every catalogue item. Each row has a checkbox, a photo or icon, the name with a "Hidden" pill if the item is not on sale, and a meta line with price and stock left. A ticked row gets a numbered brand circle showing **its place on the registration page** (tooltip "Its place on the registration page"). Tick order sets display order.
- **Under the list:** "Nothing chosen yet." or "{n} chosen · guests see them in the order you ticked them.", plus the item-limit meter.
- **At the plan cap:** unticked rows are disabled and faded. An amber "Plan" notice uses the plan's wording, for example "Merchandise items aren't included on {plan}" or "You've used X of Y items…", and has a "See plans" button.
- **States:** loading shows 2 skeleton rows; an error shows "Could not load your merchandise. Try again in a moment."; an empty catalogue shows "No merchandise yet. Add items under **Merchandise**" (a link).
- **Footer:** a "Manage merchandise" link on the left. "Cancel" and "**Save**" on the right; Save stays disabled until something changes. Toasts: "{n} item(s) offered on this event" or "Nothing is offered on this event now".

#### Page states
- **Loading:** 5 tile skeletons, then skeletons in the lists.
- **Error:** "Could not load the store", "Try reloading the page."
- **Refresh:** the summary refreshes on its own every **60 seconds**. Every action refreshes the store, the event and the catalogue.
- **Event stages:** this page has no special handling per stage (draft, live, closed). The event console's own stage notices still show above the tabs.

#### At the door: the gate's "Merch" tab and the walk-up shelf (part of G4)
The door console (gate) shows a "**Merch**" tab when the signed-in door person has the merch permission ("Merch" in their permission line) **and** the event has free swag or sells merchandise.
- **Merch tab** (free swag and paid orders together):
  - Search field labelled "Find the person", placeholder "Name, email or ticket". Help text: "Search them, and you'll be shown exactly what they're owed. Handovers are recorded at {door}." Button "Scan their ticket instead" opens the camera with "Hold their ticket inside the frame" and a "Stop" button.
  - Results list: name, then ticket · role · email. No match: "Nobody on the list matches. Try fewer letters, or their email."
  - The chosen guest card has a "Change" button. Paid orders appear under the eyebrow "**Bought with the ticket**". Each order shows its summary and either a green "Handed over" or "Paid · still to hand over" with a large "**Hand over**" button. Error toast: "Could not hand it over" (or the server's message).
  - Free swag appears below with its own states. That part is covered by F14.2.
  - Neither swag nor store: "No merchandise set up", "Nothing to hand out at this event yet. The organiser adds items under Merchandise."
- **Walk-up form shelf** (registering someone at the desk) appears when the event sells merch:
  - Section "**From the shelf**", help text "Take the money at the desk with the fee; the order is recorded as paid and handed over."
  - One row per item: name; "₹{price} each" or "Free with the ticket"; a "Size" dropdown for sized items (options add "· {n} left" when 5 or fewer remain); a − / count / + stepper, max 10 and never more than what is left. + stays disabled until a size is picked.
  - Footer bar shows "**Take for merchandise**" and the ₹ total once anything is picked.
- **Figma:** F14.2 "Handing out at the door" covers free swag only. Nothing in Figma shows paid orders at the door or the walk-up shelf.

#### On the guest profile (People › guest)
- The "At the event" section has a "**Merch**" row listing what was **collected**: "{item} — {size} · {date/time} · {by whom}". When empty it reads "nothing collected".
- The "Payment" section shows Amount, Status, Method, Paid and Receipt for the registration payment. **Paid orders are not listed separately on the profile.** Only collected pieces show. Unclear from the code: whether the payment amount includes merch.
- The timeline uses a shopping-bag icon for merch, swag and collect events.

#### Refunds
- This page has **no refund button**. It only shows refunded orders (filter and chip), and the oversold warning says "…settle each one, or refund it."
- Unclear from the code where a single merch order is refunded. Refunds in the dashboard happen per payment on the event's Payments tab (owner/admin, "money"), which does not mention merch.

#### Related pages
- `/merchandise` (club catalogue; F35.4/F35.5). It links to each event's `/events/{id}/store` from an item's "events offering it" list. This page links back through "Manage merchandise", "Edit" and the dialog links.
- **Event form, step "Places and money"** (Setup): a "**Merchandise for sale**" checkbox card with hint "Tick the club's items this event sells. People pick them when they sign up and pay once with the ticket. Adds a Merchandise tab." It carries a plan lock and contains the same item checklist, plus the "Manage merchandise" link (opens in a new tab). If the offers can't be read: "Could not read which items this event sells, so they stay as they are. Choose them on its Merchandise tab".
- **Finance:** merch revenue appears as a separate income line (see G13).
- **Gate Merch tab and walk-up shelf; guest profile:** as described above.


---

## Part 6 — Club pages: People, Inbox, Posts & templates, Money

### 29. Follower profile — not covered

**Current route:** `/followers/{userId}` (opened by clicking a row on the Followers page; sidebar "Followers" is for roles with edit-events).
**Covered in Figma:** F33.1 is the followers *list* only (rows, no detail view). F33.3 is a *speaker* profile; F2.6 is a per-event guest panel. A single-follower view is not designed.
**New home (suggestion):** People › Followers › a follower (a drawer like F2.6/F33.3, or a full page).

#### Content
- Back link "← All followers".
- **Header card:** large avatar (or initials), name (full name, else username, else "Someone"), then "@username · {college/organisation} · following since {date} ({relative time})", then their interests as chips.
- **Three tiles:**
  - "Registrations" — {n}, note "for your events".
  - "Came through the door" — {n}, note "{x}% of registrations" or "no registrations yet".
  - "Paid you" — "₹{amount}", note "in tickets, over time".
- **"Your events they signed up for"** (wider column): table with Event (name linking to the event, date/time under it), Registered (date), Paid (₹ amount or "—"), Attended (green chip "Came" or grey "Did not"). Empty: "None yet. They follow you, but have not registered for anything."
- **"Contact"** (narrow column): Email (a mail link) and Phone (mono). Empty: "Nothing yet. A contact appears here once they register for one of your events, where they give it to you."
- Wide screens: events table and contact side by side (about 3:2); narrow: stacked.

#### States
- Loading: three grey blocks. If the person no longer follows: "Not a follower of your club" / "They may have unfollowed, or the link is old." Other errors: "Could not load this follower" with the server message or "Try reloading the page."
- No actions on this page (read-only).

### 30. WhatsApp inbox: team tools (assign, notes, block, opt-out), filters, the 24-hour window

**Route:** `/whatsapp` (Inbox tab).
**Suggested home (suggestion):** club sidebar › Inbox (F34).
**Already drawn:** **F34.1** has the conversation list, a thread with bubbles, and "Reply on WhatsApp…". F34.3 has the empty inbox and saved replies. §31 (G9) covers gating, broadcasts, templates and settings.

**Who:**
- The owner, and members given the WhatsApp permission (see section 7).
- The team tools (assign, notes, block/opt-out, saved replies, attachments) appear only on a server that has the team update. Without it, the thread has just Close/Reopen and the reply box.

#### List column (missing parts)
- **Search:** "Name, @username or number".
- **Filter chips:** All · Mine · Unassigned · Unread {count} · Unanswered · Open · Closed · Blocked.
- **"Show whose"** select, shown when the team has more than one person: "Anyone's", then each person ("{name} (you)" for yourself).
- **Row:**
  - Initials avatar, name (bold when unread), time (a clock time today, else relative), delivery ticks on our last message, the preview ("No messages yet" when empty), and an unread count bubble.
  - Third line of small markers: red "Blocked", amber "Opted out", the assignee's name with a person icon, amber "Waiting for a reply", the first event "+{n}", and "Closed".
- **Empty texts:** "Nobody matches that." / "No conversations yet." / "Nothing assigned to you." / "Nothing assigned to them." / "No {filter} conversations."
- **Paging:** "Load more", also triggered on scroll. On failure: "Couldn't load more conversations." with "Try again".
- **Header mark:** green "Live", or grey "Refreshing every few seconds".
- **Other states:**
  - Nothing picked: "Pick a conversation."
  - On a phone the two panes stack, and the thread has a back arrow.

#### Thread header (missing parts)
- Name. Sub-line "{phone} · @{username} · on WhatsApp as {profile name}". Event tags, each linking to its event.
- **"Assigned to"** select: Unassigned / each person. Toasts "Assigned to {name}." / "Unassigned.".
- **Notes** toggle button, showing the note count.
- **"Close" / "Reopen"** button.
- **"⋯ More actions"** menu:
  - When not blocked: red "Block {name}" and "Block here only".
  - When blocked: "Unblock".
  - "Opt them out of WhatsApp", or "Opt them back in" when they are opted out.
  - When they stopped marketing themselves: "They stopped marketing in WhatsApp themselves: only they can undo that."
- **Confirmations:**

  | Action | Title | Text | Confirm button | Toast |
  |---|---|---|---|---|
  | Block | "Block {name}?" | "They won't be able to write to your number, and nothing is sent to them. WhatsApp allows this only within 24 hours of their last message." | red "Block" | "Blocked {name}." |
  | Block here only | "Block {name} here only?" | "WhatsApp isn't told: they can still write, but their messages go to Blocked with no alerts, and nothing can be sent to them." | red "Block here" | "Blocked {name} here." |
  | Opt out | "Opt {name} out of your WhatsApp?" | "Only on their word. No templates go to them, and their tickets and reminders skip WhatsApp (email still goes). You can still answer when they write." | "Opt out" | "Opted out." |
  | Opt in | "Opt {name} back in?" | "Only if they asked you to. Templates and their tickets on WhatsApp go to them again." | "Opt in" | "Opted back in." |

  - When WhatsApp refuses a block: amber notice tag "Not blocked" with the reason, and buttons "Block here instead" / "Not now".
- **Banners above the messages:**
  - Red, tag "Blocked": "Blocked by {who}, at WhatsApp too: they can't write to your number, and nothing is sent to them." or "Blocked here by {who}: their messages go to Blocked with no alerts, and nothing is sent to them." Button "Unblock" (toast "Unblocked.").
  - Opted out, tag "Opted out" or "No marketing", one of:
    - "They wrote STOP: no templates, and their tickets skip WhatsApp. You can still answer within 24 hours of a message they send. START opts them back in."
    - "Opted out of your WhatsApp by {who}, on their word: …"
    - "They stopped marketing messages from you in WhatsApp's settings. Utility templates and replies still reach them."
- **Notes panel** (tinted strip under the header):
  - Eyebrow "Notes for the team · never sent".
  - Each note: its text, "{author} · {date time}", and a delete icon (for its writer or the owner; no confirmation).
  - States: "Loading notes…" / "No notes yet.".
  - Textarea "A note for the team" (up to 2000 characters, with "{n} characters left" in the last 100) and the button "Add note".

#### Reply area: the 24-hour window and templates (missing)
- **Window line above the box:**
  - Green while open: "You can reply freely for {n h m min} more".
  - Amber when closed: "They haven't written yet: start with an approved template" or "More than 24 hours since they last wrote: only an approved template can reach them".
- **While the window is open:**
  - Text box "Write a reply, or / for a saved one" (or "Write a reply" without team tools). Up to 4096 characters. Ctrl/⌘+Enter sends.
  - A paperclip for attachments. Files can also be dropped on the thread ("Drop to send it to {name}"). A file shows a caption field "Add a caption (optional)" and a progress bar.
  - "Reply to this message" on a bubble shows a quote strip, with "Don't reply to it" to cancel.
  - A link "Send a template instead" / "Write a message instead".
- **When the window is closed:** the box becomes the **template form**.
  - "Pick an approved template" select. The template's header, body and button-link values appear as fields, with a filled preview.
  - "Send template" button.
  - Note: "A template starts a conversation Meta bills your club for."
  - No approved templates: "No approved templates yet. Templates" (link). Load failure: "Couldn't load your templates."
  - A typed reply that the window closed on is kept as "Your message, not sent", with "Copy" and "Discard".
- **Blocked:** the box is replaced by "You blocked them, so nothing can be sent. Unblock them to write again."
- **Failures:** red notice tag "Not sent", with WhatsApp's reason or "WhatsApp refused it.".
- **Bubble details:**
  - "Template · {name}" label on template messages.
  - The sender, "Sent automatically" or "Automatic reply".
  - Status ticks: Sending / Sent / Delivered / Read (blue) / Failed (red).
  - Day dividers, and "Load older" at the top.
  - Attachment failure texts, e.g. "This attachment is no longer available from WhatsApp.".

### 31. WhatsApp: broadcasts, templates and settings (the club's own number)

**Routes:**
- `/whatsapp` (the inbox, page title "WhatsApp")
- `/whatsapp/broadcasts` ("WhatsApp broadcasts")
- `/whatsapp/templates` ("WhatsApp templates")
- `/whatsapp/settings` ("WhatsApp settings")

**Suggested home (suggestion):** the inbox goes to club sidebar › **Inbox** (already F34). The connection and number go under **Settings** as a "WhatsApp" section, with the inbox-only preferences reachable from Inbox. **Templates** go under **Posts & templates**. **Broadcasts** go under **Grow** or **Posts & templates**.

#### Gating, all four pages
- **Plan:** Enterprise only ("Your own WhatsApp Business number"). The rail item carries a lock but still opens.
- **Server:** the rail item appears only once the backend has the routes. If someone opens an address on a server without the feature, every page shows the same panel: title "WhatsApp", subtitle "Your club's own WhatsApp Business number", a card "Not available yet" with "Connecting your club's own WhatsApp number isn't open yet. Tickets and reminders go out from MyOtherApp's number in the meantime.", and a button "Back to the dashboard". There are no tabs on that panel.
- **Roles:**
  - The connection (keys, routing, retention) is for **owner and admins**.
  - The inbox and templates are for **the owner and members given the "WhatsApp" permission** (given person by person on Access, whatever their role).
  - A platform admin acting as the club sees the connection and quality but never the messages: "A club's WhatsApp messages are for its own team. Acting as the club, you can see the connection and its quality, not the messages."
  - No permission: "You need the WhatsApp permission to see the club's WhatsApp. Ask the club's owner."
  - Refusal panels are a calm card with a lock icon, a title and a sentence.
- **Section tabs** under each page header: "Inbox · Broadcasts · Templates · Settings". "Broadcasts" appears only when the server has broadcasts.
- **Plan notice** (when the plan lacks it), tag "Plan", with a "See plans" button. Text: "**Your own WhatsApp number is part of Enterprise.** Reply to attendees from your club's own WhatsApp Business number, manage its templates and see its quality. Anything already here stays for you to look at; connecting or sending needs an upgrade."

#### What F34 already covers
- **F34.1** "WhatsApp and email together": the conversation list, a thread with bubbles, "Reply on WhatsApp…". This is the `/whatsapp` inbox.
- **F34.2** "Connect WhatsApp": a 4-step stepper, with "Step 2 of 4 · Phone number and token" showing a banner, 3 text fields and 2 buttons. That roughly matches pasting keys on the settings page.
- **F34.3** "All caught up": an empty inbox, plus a "Saved replies" panel and a "Where messages come from" panel with status rows.

Everything below that is not listed as covered here is missing.

---

#### G9a — `/whatsapp/broadcasts` (fully missing)
Header: title "Broadcasts", subtitle "Event updates and promotions from your own number". Right side: a **"New broadcast"** button, shown only when the number is connected and active, the plan allows it, and the viewer has inbox rights.

**Who:** message content is for the owner and members with the WhatsApp permission. Refusal panel: "Broadcasts aren't open to you" with the permission or private sentence.

**Page states, in order:**
- Server without broadcasts: a neutral notice "Broadcasts from your own number aren't available yet."
- Load error: "Could not load your broadcasts" / "Try reloading the page." Loading: a 220 px grey block.
- No plan: the plan notice above.
- Plan OK but not connected: notice "Connect your club's WhatsApp number first: broadcasts go from it." with a "Settings" button.
- Number failing: a red notice "Your number isn't working right now, so nothing can be broadcast. See WhatsApp settings."

**List of broadcasts** (cards stacked):
- **Tags:**
  - kind: "Event update" (blue) or "Promotion" (amber)
  - the template name in monospace, and "· {event name}"
  - status on the right: "Scheduled", "Sending", "Sent", "Cancelled" or "Stopped" (red)
- **Meta line:** "Goes {date and time}" when scheduled, otherwise a relative time. Then " · by {person}" and, if relevant, " · through Meta's Marketing Messages API".
- **Figures:** "{n} people · {sent} sent · {delivered} delivered · {read} read · {failed} failed · {queued} to go". The failed and to-go parts appear only when non-zero.
- When people are waiting: "{n} wait for a later moment: your messaging limit's next day, or Meta's retry time."
- When the broadcast stopped: a red notice tagged "Stopped" with the error.
- A folded section **"Why some didn't get it"**, listing:
  - "Failed: {reason} ({code}) × {n}". Reasons include "WhatsApp can't reach this number", "Meta's limit on marketing messages to one person (tried again a day later)", "They stopped your marketing messages in WhatsApp", "Part of an experiment Meta runs", "Meta didn't answer; it may have gone", "A value for them was empty", and a fallback "Meta refused it".
  - "Skipped: {reason} × {n}". Reasons: "asked you to stop", "never said yes", "no number WhatsApp reaches", "held to a later day by your messaging limit", "cancelled", "not sent (it stopped)".
- A **Cancel** button (red ghost) on scheduled or sending broadcasts. Its dialog:
  - title "Cancel this broadcast?"
  - body "Nobody gets it." when scheduled, or "Nobody more gets it; what was sent stays sent." when sending
  - buttons "Keep it" and "Cancel broadcast" (red)
  - toast "Cancelled."
- Real time: the list re-checks every 10 seconds while any broadcast is "Sending".
- Empty: megaphone icon, "No broadcasts yet" / "Send an event's registrants an update, or your followers a promotion -- only to people who asked for WhatsApp from your club."

**New broadcast panel** (inline, above the list; titled "New broadcast", with a "Close" link):
- **Template** dropdown.
  - It lists only approved Utility or Marketing templates without a media header, shown as "{name} ({lang}) · promotion" or "· event update".
  - The empty option reads "Loading templates…", "Pick an approved template" or "No approved UTILITY or MARKETING template yet".
  - Help: "Its category decides who gets it." Once a template is picked, the help explains the kind:
    - "Event update: A UTILITY template, to the people registered for one event who asked for WhatsApp."
    - "Promotion: A MARKETING template, to the people who ticked "Get updates from your club on WhatsApp"."
- The template's words appear in a grey box.
- **Event** dropdown. Its label is "Event", or "Event (optional, if a value names it)" for a promotion. The empty option is "Pick an event" or "No event". For updates the help says "Its registrants who asked for WhatsApp get the update." It lists the 50 latest events with their date and time.
- **"What fills each value"**: one row per template variable.
  - The row label is "{{1}}", "Header {{1}}" or Button "{text}".
  - A source dropdown offers "Their first name", "The event's name", "The event's date" or "Your own words". Buttons only allow "Your own words".
  - Choosing "Your own words" shows a text field (500 characters).
  - Otherwise a hint shows: "\"there\" when we don't know it" for the name, or "from the event you picked".
  - The first body value starts as "Their first name".
- **When**: radios "Send now" / "Schedule". Schedule shows a date-time picker.
- **Buttons:**
  - "Preview" (secondary)
  - Primary: "Send to {n}", or "Schedule" when scheduled. It is disabled until a preview exists and has more than 0 recipients.
  - Hint until previewed: "Preview first: who gets it, and what Meta charges."
  - Any change to the form clears the preview.
- **Preview box:**
  - "{n} people get it"
  - "Left out: {n} asked you to stop, {n} never said yes, {n} have no number WhatsApp reaches."
  - The cost: "About ₹{subtotal} (₹{rate} a message, Meta's list rate) + GST {x}% ₹{gst} = **₹{total}**". Under it, a small note, "An estimate: Meta bills what it delivers.", or the server's own label.
  - When the daily limit spreads the sending (amber): "Your number may reach {n} people a day: {today} go today, the rest over the next {d} days."
  - "What the first person reads" followed by a sample.
- **Field errors:**
  - "Pick an approved template."
  - "Pick the event whose registrants get this update."
  - "Pick when it goes."
  - Server refusals appear beside the field they are about. The rest appear in a red "Not sent" notice: "Connect your WhatsApp number first.", "Your WhatsApp number isn't working right now. Check it in WhatsApp settings.", "That template isn't approved on your WhatsApp account.", "Nobody would get it.", or "That did not go through. Try again."
- **Success toast:** "Scheduled for {date time}." or "Sending to {n} people."

---

#### G9b — `/whatsapp/templates` (fully missing)
Header: title "WhatsApp", subtitle "Message templates Meta approved for your number". The right side shows only when connected and the viewer has inbox rights:
- "Refresh" (secondary, spins while fetching)
- "New template" (primary). It is disabled when the plan doesn't allow it.

**States:**
- No access: "Templates aren't open to you".
- Platform admin acting as the club: "Templates are for the club's own team" with the private sentence.
- Without the WhatsApp permission: "Templates need the WhatsApp permission" / "The club's owner gives it person by person on the Access page."
- Account load error: "Could not load WhatsApp" / "Try reloading the page."
- Not connected: the plan notice if relevant, then the empty state "Connect your WhatsApp number first" / "Templates live on your WhatsApp Business Account." Owners and admins also get a "Connect a number" button that goes to settings.
- List error: "Could not load your templates", with "Connect your WhatsApp number first." or "Try again in a minute."
- Meta unreachable (amber, tag "Meta"): "Meta couldn't be reached, so this is the list as it was last read. Refresh in a minute."

**"Tickets from your number" card** (shown when some standard templates are missing and the plan allows it):
- Text: "Add MyOtherApp's ticket, reminder and certificate templates to your account. Once Meta approves them, your tickets, certificates and reminders go out from your own number. Missing: {Ticket confirmed, Event reminder, Certificate ready}."
- Button: "Add MyOtherApp's templates".
- Afterwards, one result line per template: "submitted for review" (green), "already there" (green), "already submitted, waiting for Meta's review" (blue), or Meta's words (red).
- Toast: "Sent to Meta for review."

**Template list** (one panel, rows):
- **Row header:**
  - the name in bold monospace
  - a language tag
  - the category ("Utility" or "Marketing")
  - an amber "Flagged by Meta: at risk" badge when flagged
  - a status badge: Approved (green), Pending / In appeal (blue), Rejected / Disabled / "Can't be used" (red), Paused / Limit exceeded (amber)
  - a red bin icon
- **Row body:**
  - the header text in bold, or "Header: {image/document/…}"
  - the message text
  - "Filled by name: {{x}}, …" for named variables
  - button tags
- **Notes on a row:**
  - Rejected: "Meta's reason: {reason}" (red).
  - Flagged: "People reacted badly to it, so Meta may pause it. Edit it in WhatsApp Manager or send it less."
  - A failed delete shows a red "Not deleted" notice on that row.
- **Delete dialog:**
  - title "Delete {name}?"
  - body "It goes from your WhatsApp account at Meta, in {language}. Meta won't let you use the same name again for 30 days."
  - buttons "Keep it" and "Delete" (red)
  - toast "Deleted {name} ({lang})."
- **Empty:** "No templates yet" / "Make one for the messages you send after the 24-hour window: event updates, follow-ups, thank-yous."

**New template form** (inline panel, "New template", × to close):
- **Name**: monospace. Help: "Lowercase letters, numbers and underscores, like event_update."
- **Language** dropdown (shown as "label (code)"): English (en, the default), English (US) en_US, English (UK) en_GB, Hindi, Malayalam, Tamil, Telugu, Kannada, Marathi, Bengali, Gujarati, Punjabi.
- **Category**: a two-way switch "Utility | Marketing", Utility by default. Help: "Utility: about something they signed up for. Marketing: anything promotional (Meta charges more)."
- **Header (optional)**. Help: "A short line in bold, at most 60 characters. One variable at most." If it contains a variable, an extra field appears: "Example for the header's {{1}}".
- **Message**: textarea, 1,024 characters. Help: "Use {{1}}, {{2}} for what changes each time, like a name or an event. Not at the very start or end." For each variable, an example field appears under the heading "Examples, for Meta's review".
- **Footer (optional)**. Help: "Small grey text under the message, at most 60 characters."
- **Buttons (optional)**:
  - Each button sits in a grey card with: a kind dropdown ("Quick reply", "Link", "Phone number"), its text (25 characters), and ×.
  - Link buttons add an address field ("https://… (may end in {{1}})"). If the address has a variable, an extra field asks for "https://… the whole address, filled in".
  - Phone buttons add a number field ("+91 98470 12345").
  - "+ Add a button" adds another, up to 10.
- **Validation messages:**
  - "Use lowercase letters, numbers and underscores only, like event_update."
  - "Pick a language, like en or en_US."
  - "The header is at most 60 characters."
  - "Write the message."
  - "The message is at most 1024 characters."
  - "The footer is at most 60 characters."
  - "The footer can't have variables."
  - "At most 10 buttons."
  - "A button's text is 1 to 25 characters."
  - "A link button needs an address starting https://."
  - "A link can have one variable, {{1}}, at its very end."
  - "Give an example of the whole address, starting https://."
  - "A phone button needs the number with its country code."
  - "At most two link buttons and one phone button."
  - Meta's own refusal goes on the field it names, or into a red "Not sent" notice ("Meta wouldn't take that.").
- **Buttons:** "Submit for review" (spinner while sending) and "Cancel". Toast: "{name} sent to Meta for review."

---

#### G9c — `/whatsapp/settings` (partly covered by F34.2 / F34.3)
Header: title "WhatsApp", subtitle "Your club's own WhatsApp Business number". It uses two columns: main panels on the left (wider) and Help on the right. They stack on narrow screens.

**Top notices, as they apply:**
- Feature off on this server: "Your own WhatsApp number isn't available yet — tickets and reminders go out from MyOtherApp's number."
- Plan lapsed while connected (red, tag "Plan lapsed"): "Your plan no longer includes your own WhatsApp number. Messages people send it still arrive and are kept in the inbox, but nothing is sent from it -- no replies, no templates -- and your tickets go from MyOtherApp's number. Upgrade to Enterprise to use it again."
- The plan notice, when the plan lacks it.
- One red "Meta restriction" notice per restriction. It names the restriction in words, for example "Can't start conversations: no templates to people who haven't written" or "Can't answer people who write". It adds "until {date}" and either Meta's advice or "Open WhatsApp Manager to see why and what to do."
- One amber "Meta" notice per Meta warning (for example a missing payment method).
- For WhatsApp-permission members who are not owner or admin (tag "Read only"): "Only the club's owner and its admins can connect or change the WhatsApp number. You can see how it's set up."
- Load states: two grey blocks while loading. Error: "Could not load your WhatsApp settings" / "Try reloading the page." No access: "WhatsApp isn't open to you".

**Not connected: "Your WhatsApp number" card.** F34.2 covers this in stepper form. Content:
- Badge "Not connected" or "Disconnected".
- Heading "Talk to attendees from your own number". Text: "Connect your club's WhatsApp Business number to answer attendees and followers from the dashboard, send your tickets and reminders from it, and see how Meta rates it. Your club pays Meta for what the number sends."
- A grey **"What you need"** list:
  - "A Meta app with WhatsApp added, and your number verified in it"
  - "A system user's permanent access token, the WhatsApp Business Account ID, the phone number ID and the app secret (see Help)"
- **"Connect with Meta"** one-click option. It appears only when the server turns it on, for owners and admins on a plan with the feature.
  - Primary button "Connect with Meta" ("Connecting with Meta…" while running). Beside it: "Sign in with Facebook, pick or create your WhatsApp Business account and number, and it's connected: no keys to copy." Under it: "Or paste your own Meta app's keys below."
  - Success toast: "Connected {number} with Meta."
  - Partial result: "Connected, but Meta isn't done with the number yet. See below."
  - Failures appear in a red "Not connected" notice:
    - "Meta's sign-up stopped: {message} (code …, session …, for Meta's support). Nothing was connected."
    - "Meta's sign-up was left while {picking the business portfolio / picking the WhatsApp account / creating the WhatsApp account / adding the phone number / verifying the phone number / reviewing the permissions}. Nothing was connected; start again whenever you like."
    - "Meta's sign-up was closed before it finished. Nothing was connected."
  - **F34.2 does not show this one-click path.**
- **Keys form** (owner and admins on a plan with the feature; others see "Only the club's owner and its admins can connect one."):
  - "WhatsApp Business Account ID": numeric. Errors "Paste the WhatsApp Business Account ID." / "It's a long number, under WhatsApp → API Setup."
  - "Phone number ID": errors "Paste the phone number ID." / "It's the long ID under your number in API Setup, not the phone number."
  - "Access token": a hidden field. Help "A system user's permanent token. Never shown again once saved." Error "Paste the whole permanent token of your system user."
  - "App secret": hidden. Help "Proves Meta's webhooks are from your app." Errors "Paste the app secret." / "It's 32 letters and digits, under App settings → Basic."
  - "App ID (optional)": help "Needed to submit templates with a document, like tickets." Error "It's the long number at the top of your app's dashboard."
  - Submit: "Connect WhatsApp", which reads "Checking with Meta…" while saving.
  - Success toast: "Connected {number}." or "Keys saved."
  - Meta's refusals land on the matching field. Others go in a red "Not saved" notice, for example "Check the keys and paste them again.", "Meta refused these keys.", "Only the club's owner and its admins can change the WhatsApp connection.", or "Connecting your own WhatsApp number isn't available right now. Your tickets still go out from MyOtherApp's number."

**Connected: "Your WhatsApp number" card** (not in Figma):
- **Top:** a status badge ("Active" green / "Not working" red / "Disconnected"), the phone number as the heading, and a quality badge "Quality: High / Medium / Low / Not rated yet".
- **Line under the heading:** "{verified name} · " followed by one of:
  - "Connected and working."
  - "Meta refused it on the last check: nothing goes out from it until it's fixed."
  - "Connected, but your plan no longer includes it: messages are kept, nothing is sent from it."
- **When connected through Meta's one-click:** "Connected with Meta{, a WhatsApp Business app number}. Meta's sign-in runs out {relative}: connect with Meta again before then.", or "Meta's sign-in doesn't run out."
- **Detail list:**
  - "Messaging limit": e.g. "1,000 people a day", "No daily limit" or "Not set yet", with the note "Your business portfolio's limit, shared by all its numbers"
  - "Business Account ID"
  - "Phone number ID"
  - "Access token": "ends …1234"
  - "App ID": the value, or "Not added: needed only for templates with a document, like tickets". An "Add" / "Change" link opens an inline field with "Save" ("Checking with Meta…") and "Cancel". Error "It's the long number at the top of your app's dashboard." Toast "App ID saved."
  - "Number at Meta": "Connected" or an amber warning such as "Flagged: its quality is low, and its limit may drop", "Restricted by Meta", "Rate limited: Meta is slowing what it sends", "Pending: not registered yet", "Disconnected at Meta", "Banned by Meta"
  - "Display name": "Approved", "Available without review", "Waiting for Meta's review", "Declined by Meta", "Expired", "Not set"
  - "Checked with Meta" and "Quality last read": relative times, or "Not yet"
- **Last error from Meta:** shown in a red or amber notice with its code. When the number has failed it adds "Fix it in Meta and click Check again, or paste new keys." for managers, or "The club's owner or an admin can fix it." for others.
- **Actions** (owner and admins):
  - "Check again". Toasts: "Checked. Meta accepts the keys." / "Meta refused the number. See what it said on the page." / "Meta couldn't check the number just now. Try again in a minute." / the error text.
  - "Replace keys" opens the keys form inline, with the line "Paste the new keys. The webhook address and verify token stay the same.", buttons "Save new keys" and "Keep current keys", and the IDs prefilled.
  - "Disconnect" (red). Its dialog:
    - title "Disconnect your WhatsApp number?"
    - body "The access token and app secret are wiped from MyOtherApp. Nothing more is sent from the number, and tickets go out from MyOtherApp's number again. The inbox keeps its messages until your retention period ends."
    - buttons "Keep connected" and "Disconnect"
    - toast "Disconnected. The keys are wiped; tickets go out from MyOtherApp's number."

**Overview figures** (when connected):
- A "WhatsApp" card with the number, verified name (or "No verified name yet"), quality badge and messaging limit.
- Four figures for the last 7 days:
  - "Conversations" ({n} open)
  - "Unanswered" ({n} unread)
  - "Replies" (last 7 days)
  - "Reply time" (median, e.g. "12 min")
- The same card also appears on the club dashboard home, with an "Open inbox" or "WhatsApp settings" link.

**"This month"** spend card (when connected and the server has it):
- Header note: "Meta's figure, read {relative}", or "Not read from Meta yet this month".
- A table with columns Category · Messages · About (₹). Categories: Marketing, "Marketing (Meta's MM API)", Utility, Authentication, "Authentication (international)", "Service (replies)", "Free entry point". A bold Total row closes the table.
- When there is no data: "Meta has nothing charged to your number this month.", or "Meta's figure is read once a day; it shows here then."
- Footnote: "Meta's own figure, which it calls approximate."
- "From your number: **{n}** · {n} tickets, certificates and reminders · {n} broadcast · {n} inbox replies".
- When something fell back: "{n} went from MyOtherApp's number instead, because:" followed by a list of reason × count. Otherwise: "Nothing fell back to MyOtherApp's number."

**"Step 2"** webhook card (when connected). It is highlighted with a brand ring until Meta's first delivery arrives:
- Badge "To do" (amber) or "Messages arriving" (green).
- Heading "Point your app's webhook here". Text: "So Meta passes on what people send your number, and whether your messages were delivered and read." It ends with "Last delivery from Meta: {relative}." or "Nothing has arrived from Meta yet."
- Numbered steps:
  1. "In your app, open WhatsApp → Configuration and click Edit beside Webhook."
  2. "Paste the callback URL and the verify token below, then Verify and save." This step has two copy rows, "Callback URL" and "Verify token", each with a "Copy" button (toast "Copied"). When missing they read "Not given yet — click Check again.". The verify token for non-managers reads "Only the club's owner and admins can see it.".
  3. "Under Webhook fields, subscribe to each field listed." The fields are shown as tags. Optionally, in amber: "New: tick user_preferences too, so someone stopping your marketing in WhatsApp itself reaches your inbox."
  4. "Send your number a message from your own phone: it should appear in the inbox within seconds."

**"What the number does"** (when connected; switches are disabled for non-managers):
- Switch **"Send tickets, certificates and reminders from this number"**.
  - Help: "Once your account has MyOtherApp's ticket, reminder and certificate templates approved (see Templates). Anything your number can't send goes from MyOtherApp's number instead."
  - Toasts: "Tickets will go from your number." / "Tickets will go from MyOtherApp's number."
- **"Which ones"**: three switches, "Tickets", "Certificates" and "Day-before reminders".
  - Help: "One switched off goes from MyOtherApp's number, as for any club." When the main switch is off: "Turn on sending from this number to choose which ones."
  - Toast: "{Kind} will go from your number / MyOtherApp's number."
- **"Keep messages for"**: dropdown of 3, 6, 12, 24 or 36 months. Help: "Older messages are deleted from the inbox for good." Toast: "Retention saved."

**Inbox preferences** (for the owner and WhatsApp-permission members, when the server has them). **F34.3 covers only "Saved replies"** (and a "Where messages come from" status panel). The rest is missing:
- **"Waiting too long"**:
  - Label "Tell the team when someone has waited".
  - Dropdown: 1, 2, 3, 4 (the default), 6, 8, 12, 24 or 48 hours.
  - Help: "A notice in the bell and a mail, once for each wait, when a message has had no answer this long."
  - Toast "Saved."
- **"Your notifications"**, a set of switches:
  - "Mail me about unread messages". Help: "When a message has waited unread 15 minutes (at most one mail an hour), and when someone has waited too long. Names and counts only."
  - "Mail me when a conversation is assigned to me". Help: "Who assigned it and the contact's name: nothing they wrote."
  - "Notify me in this browser". Help: "While the inbox is open in a tab you aren't looking at. This browser only; who wrote, never what." Alternatives: "This browser can't show notifications." / "The browser blocks notifications for this site: allow them in its settings first." Error toast: "The browser blocked notifications for this site. Allow them in its settings."
  - "With a sound". Help: "A short chime with each new message." It plays the chime when turned on.
- **"STOP and START"**:
  - Explainer: "Someone who writes STOP (or UNSUBSCRIBE, OPT OUT) gets no templates from your number, and their tickets skip WhatsApp. START opts them back in. Each is answered at once with these words; leave one empty for ours. {club} is your club's name."
  - Two textareas, "Answer to STOP" and "Answer to START" (1,000 characters each). The placeholder is the default wording.
  - "Save answers" is enabled once something has changed. Toast "Saved."
- **"Saved replies"** (covered by F34.3; listed for completeness):
  - Help: "Type / in the reply box to use one. {name} becomes the person's name."
  - "New" button. The form has Title (60 characters), "Shortcut (optional)" (placeholder "/parking", 32 characters) and Reply (4,096 characters), with Save / Cancel.
  - Errors: "Give it a title.", "Write the reply.", "One word: letters, digits, - and _ (like /parking).", "Another saved reply has that shortcut."
  - Each row: title, /shortcut, the reply cut to 2 lines, and edit and delete icons. Delete has no confirmation; toast "Deleted.". Loading reads "Loading…" and empty reads "None yet.".

**Help column** (always shown):
- "Setting up your Meta app": 6 numbered steps.
  1. "In Meta for Developers, create an app of type Business, and add the WhatsApp product to it."
  2. "Under WhatsApp → API Setup, add your club's phone number and verify it with the code Meta sends."
  3. Create a system user and a permanent token with whatsapp_business_management and whatsapp_business_messaging.
  4. Copy the WhatsApp Business Account ID and the phone number ID.
  5. Copy the app secret (and app ID).
  6. "In WhatsApp Manager, add a payment method: Meta bills your club for the messages your number sends."
- "Quality and limits": "Meta rates your number High, Medium or Low from how people react to it: blocks and reports bring it down. The messaging limit is how many people your business portfolio may start conversations with in a day, shared by all its numbers; it grows as you send good messages. We check both every few hours and tell you if they drop."
- "The 24-hour window": "After someone writes to you, you can reply with anything for 24 hours. After that, WhatsApp only delivers templates Meta approved."

#### Related (WhatsApp)
- Club alerts link to `/whatsapp/settings`: "WhatsApp number" (failed), "WhatsApp quality", "WhatsApp account" (restricted).
- An event's send panel links to "Connect WhatsApp" (`/whatsapp/settings`) or "WhatsApp templates" (`/whatsapp/templates`) when WhatsApp can't be used.
- The inbox composer links to `/whatsapp/templates`. The inbox's empty state "Connect your WhatsApp number to start" links to settings.
- The Access page grants the per-person "WhatsApp" permission.

**Gap:** G9.

### 32. Club mail address setup (`/mail/settings`)

**Route:** `/mail/settings`, page title "Mail settings". It is reached from the "Settings" tab beside "Mail" in the Mail section. The rail item is "Mail" (`/mail`).
**Suggested home (suggestion):** club sidebar › **Settings** › a "Club mailbox" section. Alternatively, a settings drawer opened from **Inbox**, because the inbox (F34.1) already reads the mail.

#### Who and gating
- **Plan:** "A club mailbox", Pro and Enterprise. The rail item carries a lock but opens.
- **Server:** shown only when the backend has the routes and the feature switch is on. Otherwise the page shows title "Mail", subtitle "The club's own mailbox", and a card "Not available yet": "Club mailboxes aren't open yet. Your emails to attendees still go out from MyOtherApp as before." with a "Back to the dashboard" button.
- **Roles:**
  - The address, sending name and retention are for **owner and admins**.
  - The signature and notifications are for **people with the Mail permission** (given person by person on Access).
  - Exporting or deleting all mail is for **the club's own account (owner) only**.
  - Someone with neither manage nor mail rights sees the lock card "Mail isn't open to you" / "Ask the club's owner for the Mail permission."
  - A platform admin acting as the club sees a neutral "Private" notice: "A club's mail is for its own team. Acting as the club, you can see whether its mailbox is set up, not its mail."

#### Layout
- **Header:** title "Mail settings". The subtitle is the address, or "The club's own mailbox". Tabs: "Mail · Settings".
- Loading: one tall grey block. Error: "Could not load Mail" with the error text or "Try reloading the page."
- **State notices at the top:**
  - **Reserved.** The address was given automatically from the club name, but the plan has no mailbox. Tag "Plan", with a button "Upgrade to {Pro}". Text: "**Your address {address} is ready.** Upgrade to {Pro} to receive mail here and answer it from the dashboard. Until then, mail sent to it isn't kept."
  - **No plan, mailbox open:** tag "Plan", with "See plans". Text: "**A club mailbox is part of {Pro} and Enterprise.** Get an address like yourclub@myotherapp.in, read what people send it here and answer from the dashboard."
  - **Lapsed** (amber, tag "Closed", with "See plans"): "**Your plan no longer includes the mailbox.** Mail to {address} isn't accepted and nothing can be sent. What's here stays readable until {date} (or for 30 days); after that it can be exported or deleted."
  - **Expired** (red, tag "Closed", with a "Mail settings" button): "**Your plan no longer includes the mailbox and its 30 days are over.** The mail can't be read here any more. The club's own account can export all of it, or delete it, from Mail settings. Upgrade to open it again, as it was."
- **Two columns:** the main column on the left, and a 320 px side column on the right. They stack on narrow screens.

#### Main column
1. **"The address"** card.
   - **When set:** the address in a grey box with a "Copy" button. Toasts: "Copied" / "Could not copy. Select it and copy by hand."
   - **When not set:** "Your club gets one address on {myotherapp.in}. Mail sent to it arrives in the dashboard; the team reads and answers it there."
   - **Earlier addresses:** one line each, "{old address} still forwards here until {date}".
   - **Automatic address:** "Given from the club's name." followed by one of:
     - " On a plan with the mailbox, it can be changed once straight away." (reserved)
     - " You can change it once straight away; after that, once a month." (manager, plan OK, no wait)
   - **The address form** (owner and admins, plan allows, mailbox open):
     - Label: "The club's address" the first time, "New address" when changing.
     - A text field (placeholder "yourclub", 30 characters, forced to lowercase) followed by a fixed "@{domain}" suffix.
     - Button: "Set up the mailbox" the first time, or "Change the address". It is disabled until the address is confirmed free, and spins while saving.
     - **Live check:** about 0.35 s after typing stops, the server is asked whether the address is free. The help line under the field changes:
       - default: "3 to 30 letters, numbers, dots and hyphens. It can change once a month."
       - "Checking…"
       - green-neutral: "{handle}@{domain} is free."
       - red, for local rule failures: "An address is 3 to 30 characters." / "Use letters, numbers, dots and hyphens, starting and ending with a letter or a number." / "No two dots or hyphens in a row."
       - red, from the server: "That address is kept for the platform. Pick another." / "That address is taken. Pick another." / the server's message / "That address can't be used."
     - When changing, it adds: "The old address keeps forwarding here for 90 days, so nobody's mail is lost while people catch up."
     - Toasts: "The club's mailbox is ready: {address}" (first time) or "The club's address is now {address}". A save error shows in red under the form, for example "The address can change once a month."
     - **When a change was made in the last month:** the form is replaced by "The address can change once a month. The next change can be made on {date}."
   - **Not set up and the viewer can't manage:** "The club's owner or an admin picks the address."
2. **"Sending and keeping"** (owner and admins, once set up, not reserved):
   - "The name mail is sent as": text, 80 characters, placeholder "The club's name".
   - "Keep mail for": dropdown of 1, 3, 6, 12, 18, 24 or 36 months. Help: "Older mail and its files are deleted for good."
   - "Save" is enabled only when something changed. Toast "Saved".
3. **"Signature"** (Mail-permission people, once set up):
   - A textarea (4 rows, 2,000 characters, placeholder "The Robotics Club\nIIT Madras").
   - Help: "Added under what the team writes (each mail can leave it off)."
   - "Save the signature" is enabled when changed. Toast "Signature saved".
4. **"All of the mail"** (owner only, once set up, not reserved):
   - Text: "Download all of the club's mail, received and sent, as one mbox file any mail program opens." When expired: "The mailbox's 30 days are over: download all of its mail to keep it, or delete it."
   - **"Export all mail"** downloads a file named club-mail.mbox.
   - **"Delete all mail"** (red) opens a dialog:
     - title "Delete all of the club's mail?"
     - body "Every conversation and file, received and sent, is deleted for good, for everyone on the team. The address stays. Export it first if you want to keep it."
     - a typed check: "Type DELETE to confirm" with a text field
     - buttons "Keep the mail" and "Delete all mail" (red). The delete button is enabled only once "DELETE" is typed.
     - toast "Deleted {n} conversations"

#### Side column
- **"How it works"**: a definition list.
  - "Sending": "Always from the club's address. Up to {60} mails an hour and {300} a day, each to at most {50} people."
  - "Files": "Up to {10} MB together on one mail."
  - "Credits": "Each mail sent is one email credit; {n} left." (or without the count)
  - "Spam": "Mail that looks like spam goes to Spam; mail with a virus is never kept."
  - "Kept": "{n} months, then deleted."
- **"Notifications"** (Mail-permission people):
  - A switch, "Notify me in this browser when mail comes while the tab is in the background".
  - Help: "Who wrote and how many, never what. Only this browser." Alternatives: "This browser can't show notifications." / "Notifications are blocked for this site in the browser's settings."
  - Error toast: "The browser didn't allow notifications."
- A small confirmation line with a check icon: "Receiving at {address}". It shows when the mailbox is set up, open and on a plan with the feature.

#### Related
- `/mail` (the inbox, covered by F34.1) shows "Pick the club's address to start" / "Your club gets one address, like yourclub@{domain}. Mail sent to it shows here, and the team answers from the dashboard." with a "Pick the address" button that links here. Its no-permission panel says "You can still set up the club's address in Mail settings." to managers.
- Club alerts "Club mailbox" (lapsed or expired) link here.
- The Access page grants the per-person "Mail" permission.
- Figma check: no frame sets the mail address. The "address" text in F37.7 is the AI-assistant address, and F36.5's is the website address.

**Gap:** G11.

### 33. Threads (the club's posts to followers)

**Route:** `/threads`, page title "Threads". In the current rail it is the "Threads" item, between Contacts and Announcements.
**Suggested home (suggestion):** club sidebar › **Posts & templates** › Posts. The F35.1 "Posts" tab and the F35.2 "New post" drawer look like the redesign's version of this page (see "What Figma already covers" below).

#### Who uses it
- People with the `edit_events` capability: owner, admins and editors. Door staff do not see it in the rail, and opening the address shows the access refusal ("this page").
- No plan lock and no server gating. Co-host rules do not apply because this is a club-level page.

#### Layout, top to bottom
1. **Header.** Title "Threads". Under it, one line: "{n} posts in 30 days · seen {reach} times · {all-time} all time". Before the figures load it reads "Posts on your club page and in followers' feeds."
2. **Four stat tiles** (grid of 4 on wide screens, 2 on small, 1 on phones). A grey block shows while they load.
   - "Posts, 30 days": value is the count. Note is "nothing posted this month" when zero, otherwise "on your page and in feeds". The change reads "+N vs prior 30" / "−N vs prior 30", with an up or down arrow.
   - "Seen, 30 days": value is the reach. Note is "{x}× your {followers} followers per post", or just "{followers} followers" when there is no ratio. Same change line as above.
   - "Reacted": a percentage, or "—" when unknown. Note: "likes, comments and votes per view". The change is shown in points ("+2.5 pts").
   - "Awaiting your reply": a count. Note is "every comment answered" at 0, otherwise "followers asked something". When the count is above 0 the tile is drawn larger and has a "See them" action, which switches the list to the "Awaiting a reply" scope.
3. **"Best this month" banner** (green, only when there is a best post). It reads: “{post text}” — seen {n} times, {n} reactions. It has a "Sort by engagement" button.
4. **Composer** card (details below).
5. **Two charts side by side.** The left one is wider. On narrow screens they stack.
   - **"The last twelve weeks"**, with the right-hand note "reach · reactions, by week". It is a 12-bar chart. Bar height is reach. The number of reactions sits above each bar. A week with posts but no reach gets a faint bar, and an empty week gets a grey stub. The axis is labelled with the first week's date and "this week". Hovering a bar shows "Week of {date}: {posts} posts, {seen} seen, {reactions} reactions".
   - **"What works"**: one row per kind of post (label · count). Each row shows "{avg seen} seen · {avg reactions} reactions" and a bar. Under the rows: "Telling followers: {n} seen on average against {n} when not." With no data it says "Post a few things and this says which kind your followers open."
6. **Filter row.**
   - Scope chips: "All posts", "Awaiting a reply", "Pinned", "Polls", "With a photo". Each chip carries its count. The "Awaiting a reply" chip turns amber when its count is above 0.
   - A sort dropdown on the right: "Newest first" (the default), "Most seen", "Most engaged".
   - Scope and sort are kept in the page address.
7. **Post list.** 10 per page. A pager shows "posts" when there are more than 10.

#### The composer
- The club logo sits beside a multi-line box. Placeholder: "Share an update with your {N} followers…" (singular "follower" when N is 1). Limit 500 characters.
- A counter "{n}/500" sits next to the Post button. It turns amber in the last 40 characters.
- **Photo** button opens a file picker. Allowed formats: "JPG, PNG, WebP, GIF, HEIC, AVIF, SVG, BMP or TIFF". A picture larger than 9 MB is shrunk automatically. The wrong type shows the toast "Choose a picture: {formats}". If shrinking fails, the toast is "The photo is too big to send". The picked photo appears as a 160 px preview with a small × button labelled "Remove photo".
- **Poll** button toggles a poll block.
  - Heading: "Poll · {n} options", with a "Remove poll" link.
  - It starts with 2 option fields ("Option 1", "Option 2"), 60 characters each. "+ Add option" adds more, up to 4.
  - Help text: "One vote per follower. The text above is the question."
- **"Notify followers"** switch, on by default.
- **Post** button. It is disabled while the text is empty and shows a spinner while sending.
- Validation messages appear in red under the box:
  - "Write something first"
  - "Keep it under 500 characters"
  - "Keep each option under 60 characters"
  - "A poll needs at least two options"
  - "Two options say the same thing"
- Success toast: "Posted, and your followers were told", or just "Posted" when the switch was off. The composer then clears.

#### A post card
- **Top line:** club logo, club name, and a relative time (hover shows the full date and time). Then any of these tags:
  - green "Pinned" (with a pin icon)
  - "POLL" in small capitals for a poll
  - amber "Awaiting your reply"
- Card border: a pinned card has a brand-coloured border. A card awaiting a reply has an amber border.
- **Actions, top right:**
  - Pin / unpin icon (tooltip "Pin to top" / "Unpin"). Toasts: "Pinned to the top of your page" / "Unpinned".
  - Remove (bin icon). It uses an in-place confirmation: the first click turns the icon into red text "Remove?", and the second click deletes. Toast: "Post removed". There is no dialog.
- **Body:** the text keeps its line breaks. A photo shows 240 px tall.
- **Poll results:** one bar per option with its percentage, then "{n} votes".
- **Footer stats:** seen (eye), likes (heart) and comments (speech bubble).
  - The comments count is a button that opens or closes the comments. It is amber when a reply is awaited.
  - "{n}% reacted" appears when the post has views.
  - "Followers were not notified" sits on the right when the switch was off.
- **Comments, opened inline:**
  - A grey block shows while they load. With none: "No comments yet."
  - Each comment shows avatar, name, a "Club" tag if the club wrote it, the date and time, the text, and a bin button labelled "Remove comment by {name}". There is no confirmation. Toast: "Comment removed".
  - Under the comments is a one-line box, "Reply as the club…" (500 characters), with a "Reply" button. No toast on success; the list refreshes.
  - In the "Awaiting a reply" scope, every card opens with its comments already showing.

#### Empty, error and loading states
- Loading: one 160 px grey block.
- Error: "Could not load your posts" / "Try reloading the page."
- Empty, by scope:
  - All posts: "Nothing posted yet" / "Your first post lands on your club page and in every follower's feed."
  - Awaiting a reply: "Nothing waits for a reply" / "Every comment from a follower has a reply from the club."
  - Other scopes: "Nothing here" / "Try another scope."
- Failure toasts use the server's message, or "That did not go through. Try again." Plan-lock errors open the upgrade dialog instead of showing a toast.

#### What Figma already covers (F35.1 / F35.2)
- **F35.1** has 3 tab chips, a row of 3 "post" cards, and an "Email templates" panel below.
- **F35.2** is a drawer with:
  - a text field
  - an "Add" row of three choice cards (probably post kinds)
  - a photo row taken "from the event's share kit"
  - "Who sees it" with two choice cards
  - a "Notify on the app" switch with the note "A push to 1,046 followers who have the app"
  - a banner
- So the redesign has followers' posts with photo and notify, which matches the Threads composer. Not drawn anywhere:
  - the four month figures and the "Best this month" banner
  - the 12-week chart and "What works"
  - the scope chips and their counts, and sort
  - pin / unpin
  - the remove confirmation
  - poll creation (unless one of the "Add" cards is a poll; unclear from the file) and poll results
  - per-post stats: seen, likes, comments, % reacted, "not notified"
  - **comments: reading, deleting, and "Reply as the club"**
  - the "Awaiting your reply" state
  - the empty states
- Unclear from the Figma file: what F35.2's "Who sees it" choices are. Threads has no audience choice today; every post goes to the club page and all followers' feeds.

#### Related
- Nothing in the current dashboard links to `/threads` except the rail.

**Gap:** G7.

### 34. Announcements (push notifications)

**Route:** `/announcements`, page title "Announcements". Rail item "Announcements".
**Suggested home (suggestion):** a club-wide history and insights page, either under club sidebar › **Posts & templates** as an "Announcements" tab, or under **Grow**. Sending a single push from inside an event is already designed in the event menu (**Messages › Send an update**, F4.3/F4.7).

#### Important: who it actually reaches
PARITY says "club → followers with push". In the code, an announcement is **a push to the phones of people registered for one event**, not to followers. The followers page and the dashboard's next-event card still link here, with "Send an announcement", "Announce something" and "Announce it". The page subtitle and help say "Push notifications to the phones of people registered for an event."

#### Who uses it
- `edit_events`: owner, admins and editors. Not door staff.
- **Plan limit:** "announcements per month". A meter in the header reads "{used} of {cap} announcements this month · {plan}", with a small bar. It turns amber with a lock at the cap; with no cap it is hidden. At the cap, the "New announcement" button shows a lock and opens the upgrade dialog instead of the composer. The dialog copy is "You've used 4 of 4 announcements this month" / "That's all {plan} includes this month. {Next plan} and up include more, or it starts again next month."
- No server gating.

#### Layout
1. **Header.** Title "Announcements". The line under it reads "{n} pushes in 30 days · {n} phones reached · {x}% opened · last {relative time}". It says "nothing opened yet" when there is no rate. Right side: the plan meter and a **"New announcement"** primary button with a megaphone icon.
2. **Four stat tiles:**
   - "Sent, 30 days": count. Note is "nothing pushed this month" or "announcements and live updates". Change "+N vs prior 30".
   - "Phones reached": note "people the push landed with". Change shown.
   - "Opened": a % or "—". Note is "{x}% within the hour", or "of the phones reached". Change in points.
   - "Reachable ahead": % of people registered for upcoming events who have the app. Note is "{a} of {b} registered have the app", or "nothing coming up". The tile is drawn larger when under 50%.
3. **Banner, one of two:**
   - When under half the people are reachable (amber, tag "Reach"): "Fewer than half the people registered for what is coming can be reached by push. An email reaches everyone; a push reaches the ones with the app." It has a button "Emails" that goes to `/emails`.
   - Otherwise, when there is a best push (green, tag "Most opened"): “{title}” — {x}% of {n} opened it.
4. **Two panels side by side:**
   - **"When a push lands"**: rows for time-of-day slots, each with "{x}% opened · {n} sends" or "—", and a bar. The best slot is in bold with a green bar, and the header says "best: {slot}". Footnote: "Open rate by the hour it was sent, in Indian time. A time counts once it has two sends." With no data: "Send a few and this says which time of day gets opened."
   - **"Who you can reach for what is coming"**: header note "{a} of {b} reachable". Each upcoming event shows name · date (a link to the event), "{reachable} of {registered}", and a bar, which is amber under 50%. Footnote: "Only people signed in to the app on a phone receive a push. The rest see it in the app and get the email you send." When nothing is upcoming: "Nothing scheduled. A push goes to the people registered for an event."
5. **History list** in one panel.
   - Toolbar: chips "Everything" / "Announcements" / "Live updates", each with its count. A search field on the right ("Title, message or event"). The scope is kept in the address.
   - One row per push:
     - a round icon: megaphone in brand colour for an announcement, radio in green for a live update
     - title in bold, and the message cut to one line
     - the event name, linking to the event, with the audience under it: "Everyone registered", "Checked in", "Not checked in" or "Picked guests"
     - "{read} of {sent} opened" with a bar (green at 50% or more), then "{n} within the hour", "none within the hour", "not opened yet" or "nobody to send to"
     - the relative time
   - On phones the event and open-rate columns are hidden.
   - 20 per page; the pager says "pushes".
   - Loading: 3 grey rows. Error: "Could not load what was sent" / "Try reloading the page."
   - Empty states:
     - when searching: "Nothing matches" / "Try another word."
     - Live updates scope: "No live updates yet" / "Push one from an event's Live tab on the night."
     - otherwise: "Nothing pushed yet" / "An announcement lands on the phones of people registered for an event. Send the first from the button above."

#### "New announcement" dialog (640 px wide, two columns)
- Title "New announcement". Description: "A push notification to the phones of people registered for one event. It cannot be unsent."
- **Event**: a dropdown of the club's events (up to 100), shown as "{name} · {date}". The first option reads "Loading events…", "No events yet" or "Choose an event". Error: "Pick the event".
- **"Who gets it"**: three choice cards.
  - "Everyone registered" (the default), "Only those who checked in", "Only those who have not checked in".
  - Once an event is picked, each card shows "{reachable} of {people} reachable" on the right ("…" while loading).
  - When the chosen audience has nobody with the app, an amber note says: "Nobody in this audience is signed in to the app on a phone, so the push would reach no one. An email would."
- **Title**: placeholder "Venue change", 120 characters max. Error (3 characters minimum): "Give the announcement a title".
- **Message**: placeholder "We've moved to Hall B — same time.", 1,000 characters max. Help: "The first line is what shows on a locked phone." Counter "{n} / 1,000". Error (5 characters minimum): "Write a message".
  - A "Write with AI" helper sits beside the label when AI is on for the club. It can fill the message and the title.
- **Right column, "On the phone"**: a lock-screen notification mock-up. It shows an "M" app icon with "MYOTHERAPP · NOW", the title (or "Title"), and the message cut to 3 lines (or "Your message, as it reads on a locked phone."). Under it: "Opens the page for {event}."
- **Buttons:**
  - "Cancel"
  - The primary button reads "Send to {n} phones" ("phone" for 1). It reads "Send" before an event is chosen, and "Sending…" while sending.
  - There is no separate confirmation step; the count on the button is the confirmation.
- **Results:**
  - Success toast: "Announcement sent to {n} phones", or "Announcement sent".
  - When the server declines (for example nobody registered, or nobody with the app), its reason appears as an error toast. The fallback is "The announcement could not be sent".

#### Differences from F35.1 / F35.2 (Posts)
| | Announcements (current) | F35 Posts (design) |
|---|---|---|
| Audience | People **registered for one chosen event**, narrowed to everyone / checked in / not checked in | Followers ("A push to 1,046 followers who have the app") |
| What it is | A phone push only: title + message, no photo, no feed post | A post in the feed with an optional photo; the push is an optional switch |
| Lifetime | Cannot be unsent; there is no list item to delete or pin | Posts live on the club page |
| Plan | Monthly cap with a meter and an upgrade lock | No cap shown |
| Analytics | Opens, opens within the hour, best time of day, reachable share for upcoming events | Not shown |
| History | Includes the **live updates** pushed from an event's Live tab | — |

The per-event send itself matches **F4.3 / F4.7** (event Messages › "Send an update"): the "WHO GETS IT" choices, "Reaches …", the "MYOTHERAPP · NOW" preview, and F4.7's "Time of day" panel ("Post announcements after 9 pm …"). F4.7 sends by app, WhatsApp and email together, while the current dialog sends a push only. Missing from the design: the **club-wide page**. That is the history across all events (including live updates) with search, scopes and per-row open rates; the 30-day tiles; the reachability panel for upcoming events; and the plan meter and lock.

#### Related
- Links into this page:
  - Followers page: "Send an announcement" (header button) and "Announce something" (when many followers have gone quiet)
  - the dashboard's next-event card: "Announce it"
  - an event's notify-guests panel: "Sent before →"
- Links out: rows and upcoming events link to `/events/{id}`; the low-reach banner links to `/emails`.

**Gap:** G8.

### 35. Club Email library (`/emails`), and one missing review-email row

**Route:** `/emails` (sidebar "Emails", needs edit_events; browser title "Email library"). The editor is `/emails/[templateId]`.
**Suggested home (suggestion):** Posts & templates › Email templates.
**Already drawn:**
- F35.1 has a small "Email templates" panel (3 rows).
- F35.3 draws the editor (the editor is covered).
- The library page itself, with its figures and groups, is not drawn.

#### Page, top to bottom
- **Title:** "Emails". Sub-line: "{n} messages in 30 days · {n} people · {n}% delivered · {n}% opened", or "Every event's emails start from this library.".
- **"New email"** button: creates a custom email and opens its editor. Toast "{name} made".
- **Four tiles**, each with a change "+{n} vs prior 30":
  - "Messages, 30 days" ("by hand and on their timers" / "nothing sent this month")
  - "People reached" ("{n} could not be sent" / "every guest it was addressed to")
  - "Delivered" ({n}% · "{n} bounced" / "none bounced" / "no results yet")
  - "Opened" ({n}% · "of those delivered" / "needs delivery reports")
- **One notice:**
  - Tag "Journey": "{Pre-event, Reminder} are switched off in the library, so new events start without them." with an "Open it" button.
  - Or, when bounces are 10% or more, tag "Bounces": "{n} of {n} addresses bounced this month. Guests typed them at sign-up; the attendees page shows who."
- **Two panels side by side:**
  - **"What goes out next"** ("by itself, on its timer"). Rows: clock icon, "{label} · {name}" (links to the event's copy), "{event} · to {audience}", and a date. Empty: "Nothing is timed to go out. A pre-event or reminder email on an upcoming event appears here with its moment."
  - **"Last sent"** ("{n} all time"). Rows: subject (links to the event's Messages), "{event} · {n} people · {n} delivered · {n} opened · {n} bounced · on its timer", and a relative time. Empty: "Nothing sent yet. The invite goes with every ticket once it is on; the rest go on their timers or by hand from an event."
- **"The journey":** cards for Invite / Pre-event / Reminder / Post-event. Each card has:
  - Eyebrow label, name, subject. An amber "Off" mark and an amber border when it is switched off.
  - "Goes out {trigger} · to {audience}", and a note (e.g. "The day before: venue, what to bring.").
  - Three mini figures:
    - events: "{n} changed it" / "as written here" / "none yet"
    - sent to: "{n} sends" / "nobody yet"
    - opened: % or delivered %
  - "{n} bounced across its sends" in amber, when there are bounces.
  - Footer "v{n} · edited {date} · last sent {when}", with **Preview** (expands a rendered email in place) and **Edit**.
- **"Registration review emails"** group, with the text "For events that review registrations. Each goes to the one person, by itself, as their registration moves. Edit the words; they go in your club's colours and logo."
  - Cards: Thanks for registering / Confirmed · ticket / Confirmed · pay for the ticket / Not confirmed / Expired · not paid in time / Closed before review.
  - Each card has "Goes out {when}", a note, "Each event can have its own words in its Emails page.", "Sent by itself · v{n} · edited {date}", Preview and Edit.
  - On an older server: read-only cards with an "Automatic" mark and "In your club's colours and logo, like the ticket email. Its words can't be changed here yet."
- **"Other emails"**, the custom list. Each row has:
  - Name (link), "{subject} · {trigger} · to {audience}", "{n} events · sent to {n}", and a preview eye.
  - A ⋯ menu: Edit / Duplicate / Delete….
  - Empty: "No custom emails in the library yet. Make one on an event and choose "Make this the club's default", or start one with New email."
- **Delete dialog:** "Delete "{name}" from the library?" / "Events that already copied it keep their copies." with buttons "Keep it" / "Delete". Toast "Email deleted".
- **States:** loading skeletons. Error: "Could not load the library".

#### Event review emails: one row missing from F10.1
F10.1 lists, under "When someone registers": Thanks for registering, Your ticket, Pay for your ticket, Not confirmed, Closed before review. F10.2 edits one, and F10.3 draws the send-again confirm.

The code has a sixth review email that F10.1 lacks: **"Expired · not paid in time"**. It goes out "when a confirmed paid ticket isn't paid in time", and its note is "Says their registration expired, with a link to register again." Add it as a row (paid events only, like "Pay for your ticket").

The send-again dialog's refusal texts may also be worth a state:
- "This email can't be sent again. It goes out once, by itself, at its moment."
- "Nobody would get it right now: no one is at this step any more."
- "This event doesn't review registrations, so its review emails don't go out."
- "The club's emails for this month are used up. Buy more on the Billing page, or send again next month."

### 36. Club Merchandise catalogue: item cards, the edit sheet's missing fields, and the delete dialog

**Route:** `/merchandise` (sidebar "Merchandise"). It needs edit_events. The plan feature is "merch".
**Suggested home (suggestion):** Posts & templates › Merch (F35.4 / F35.5).
**Already drawn:**
- F35.4 draws the catalogue as a table ("panel · Items", 3 chips, 4 status rows).
- F35.5 draws an "Add a merch item" drawer with "How it's given", "Free for" and "Sizes".
- §28 (G4) covers the per-event selling side.

**What is missing:**

#### Page
- **Title and sub-line:** "Merchandise" / "Your club's items, made once and offered on any event. Events that offer the same item sell from the same stock."
- **"Add item"** button. It shows a lock icon when the plan lacks merch; then it opens the upgrade prompt. A plan notice sits under the header.
- **Four tiles:**
  - Items ("{n} on sale")
  - Units sold ("Across every event")
  - Earned (₹, "From merchandise")
  - Events offering: "Tick items on an event to offer them" when 0, else "Share these items' stock"
- **Cards grid** (3 across on wide screens). Each card has:
  - A photo in 16:10, or a shirt/package icon.
  - A status chip: **On sale** (green) / **Sold out** (amber) / **Hidden**.
  - Name and price ("Free" when 0). A 2-line description.
  - An audience line in brand colour, e.g. "Everyone · free for Speakers & mentors" or "Only Attendees, Volunteers".
  - **Stock:** "{n} left of {stock}" (red "None left"), or for sized items a row of size chips "S 4 · M 0 · L 9" with sold-out sizes in red.
  - "Sold" and "Earned".
  - **Events offering it:** "On {n} events" / "On 1 event" / "Not on an event yet", then up to three event names, each linking to that event's Merchandise tab, "and {n} more".
  - Buttons "Edit" and red ghost "Delete".
- **Empty:** bag icon, "No merchandise yet" / "Add a tee, a kit or a sticker pack once, then offer it on any event: guests pick it when they register and pay with the ticket." with "Add item".
- **Other states:**
  - Loading: 4 tile skeletons and 3 card skeletons.
  - Error: "Could not load your merchandise" / "Try reloading the page."
- `?item={id}` opens that item's sheet. The event's Merchandise tab links here this way.

#### Edit sheet (right side, 520 px). Fields F35.5 lacks
- **Title:** "New item" or "Edit {name}". The description changes with the case:
  - New item: "Made once for the club. Offer it on any event; every event sells from the same stock."
  - Editing, on events: "Changes show on the {n} events offering it, which share its stock."
  - Editing, on no event: "Not on an event yet. Offer it from an event's form or its Merchandise tab."
- **Photo:**
  - A 96 px tile with "Add a photo" / "Replace photo" / "Remove photo" ("Uploading…" with a spinner while busy).
  - Help: "PNG, JPEG or WebP, up to 5 MB. Shown at registration and at the door."
  - Inline errors such as "Could not upload that image".
- **Name** (max 120, placeholder "e.g. Hack Night hoodie"; error "Name the item").
- **Description (optional):** max 300, with a counter. Placeholder "Heavyweight cotton, screen-printed. Collect it at the door.". Help "Shown under the name at registration."
- **Price (₹):** placeholder "450". Errors "Enter the price" / "A price like 450 or 450.50" / "That price is too high".
- **Stock**, when not sized: placeholder "100", error "How many are there?". When editing, the line "{n} sold across events, {n} held" shows under it.
- **"Comes in sizes"** switch: "Each size keeps its own stock, and guests pick one when they register."
  - When on, a table **Size | Stock | remove**. Size max 40, placeholder "e.g. M". Each existing size shows "{n} sold, {n} held".
  - "Add a size" (up to 20). The remove button is disabled on the last row.
  - Errors: "Add at least one size", "Name the size", "How many?", "Two sizes have the same label".
- **"Who can buy it":** chips Everyone / Attendees / Speakers & mentors / Volunteers.
- **"Who gets it free":** chips Nobody / the same three roles.
- **"On sale"** switch: "Off, it stays on its events but is not offered at registration."
- **Footer:** red ghost "Delete" (when editing), "Cancel", and **"Add item"** / **"Save changes"**. Save is disabled while uploading.
- **Toasts:**
  - "{name} is in your merchandise", with "Offer it on an event from the event's form or its Merchandise tab."
  - "{name} saved"

#### Delete dialog
- Title "Delete {name}?"
- Text, if offered on events: "It is still offered on {A, B and C}. Deleting it takes it off {that event | those {n} events} too. Orders already paid for it stay as they are." If not offered: "No event offers it. Orders already paid for it stay as they are."
- A bordered list labelled **"Events still offering it"**, one row per event with a calendar icon.
- Buttons **"Keep it"** / red **"Delete item"**. Toast "{name} deleted".

### 37. Club-wide Finance

**Current route:** `/finance` (title "Finance"). It sits in the club rail under "Manage", with a wallet icon.
**Gap ID:** G13. PARITY says "`/finance` — ⛔ club-wide money has no frame" and "No home; Settings › Payments is gateway set-up".
**Suggested home (suggestion):** a new club-sidebar item **"Money"** or **"Finance"** between Grow and Settings. Alternatively, a page under **Home**, as a "Money" card that opens the full page. Settings › Payments (F37.5) stays the gateway setup.

#### What it is
A treasurer's view: "did we come out ahead, and where did the money go" across every event in a period. It shows income (tickets online and at the door, merch, other income), refunds, **expenses and other income logged by hand in a ledger**, net surplus, money still owed, results by month, by event type and by event, and a downloadable statement.

**Payouts:** the current code has **no payouts** anywhere (no Razorpay settlements list). Payouts appear only in Figma F37.5 "Settings — Payments", in the "Recent payouts" panel (₹24,560 / ₹16,180 / −₹799 rows) with the line "Money from each sale lands in the account ending ••4421 two working days later. Each event's Money page shows where its money went." So F37.5 covers payouts as design only. Finance has nothing to show for them.

#### Who can use it
- **Role:** needs the "**money**" capability, which owner and admins have (the nav comment says "The owner and admins may read it (the server's `money`, as with Finance)"). Editors and door staff don't see the rail item. If they open the URL they get a lock card: "**Your role can't open Finance**", "You're signed in as {role}. Ask the club's owner if you need it.", button "Back to the dashboard". The same rule covers `/events/{id}/finance`. Figma F23.5 "States — No access (Editor opens Money)" already draws this no-access state.
- **Plan:** feature "finance", labelled "Finance and expenses", needing **Campus and up**. When locked, the rail item shows a lock but still opens, and **all figures stay readable**. Only writing to the ledger is locked: "Add to ledger" shows a lock icon, and it plus every add, edit or "Log expense" button opens the upgrade dialog. The notice reads "**Finance and expenses is part of Campus and up.** Anything already here stays for you to look at; adding to it or changing it needs an upgrade." with a "See plans" button. Finance is **club-wide**, so a grandfathered event doesn't lift the lock on its event tab.
- **Server gating:** none.

#### Header
- Heading "Finance" (page-title size).
- One-line summary: "₹{in} in · ₹{out} out · ₹{net} net · {period, e.g. "Jul to Nov 2026"} · {n} events held". Before data loads: "What the club's events brought and what they cost."
- **Period** dropdown with "Last 6 months" (default), "Last 3 months", "This month", "This year", "All time". Every window runs into the future, so events still selling show beside ones just held. "Last 3 months" means last month to next month.
- "**Export statement**": a dropdown with "Download Excel (.xlsx)" and "Download CSV". It downloads the statement for the chosen period.
- "**Add to ledger**" (primary, + icon, or a lock).

#### Four stat tiles
| Label | Value | Delta | Note |
|---|---|---|---|
| "Net surplus" (large hero tile) | ₹ net | "+{n}% vs prior" / "−{n}% vs prior", arrow up or down | "₹{in} in · ₹{out} out · {margin}% kept" |
| "Income" | ₹ gross | ± vs prior | parts joined by " · ": "₹x online", "₹x at the door", "₹x merch", "₹x besides tickets", "₹x refunded"; or "nothing in yet" |
| "Spent" | ₹ | ± vs prior, **neutral arrow** (more spending isn't good news) | "{n} entries · most on {category}, ₹x" or "nothing logged yet" |
| "Still owed" | ₹ | — | "{n} unpaid at {m} paid events" or "nobody owes anything", plus " · ₹x expected from held places" when there are held places. Link "See who" goes to the first owing event's Attendees |

Money format: whole rupees with no paise unless there are some; negative amounts as "−₹150"; short labels like ₹18.9k, ₹1.97L, ₹2.1Cr.

#### One "needs a look" notice (only the first that applies)
1. **At a loss** (amber): "{event} ran at a loss: ₹{spent} spent against ₹{in} in, and {n} more events did too." Button "Open" goes to that event's finance.
2. **Owed** (amber): "₹{x} is still owed by {n} guests at {event | n events already held}. It will not arrive by itself." Button "See who" goes to that event's Attendees.
3. **Ledger** (neutral): "{event} took ₹x and has no expense logged, so its net is just its income." or "{n} held paid events have no expense logged, so their net is just their income." Button "Log expense".
4. **Selling** (accent): "{n} paid events ahead have taken ₹x from {n} guests so far, with ₹x still to collect."
5. **Margin** (green or amber): "{n}% of what came in stayed with the club." or "The club spent ₹x more than came in."

#### Charts and breakdowns (two rows of panels)
- **"Money in and out, by month"** (wide). A legend shows "In" (brand green) and "Out" (amber). Bars go up for income and down for expenses from a centre line. Each month has its **net** printed above it (red when negative), and month labels add the year ("Jan '26") when the range spans years. Hovering a month shows: "{Mon}: ₹x in (₹x besides tickets), ₹x out, ₹x refunded · net ₹x". Caption: "Each event's money sits in the month it was held; an overhead in the month it was paid. The figure on each month is its net. Best month: {Mon}, ₹x." Empty: "Nothing came in or went out in this period. Paid events and logged expenses fill this in."
- **"Where it went"** (expenses by category). Total ₹ at top right. Each category row shows "· {count}", "₹x · {pct}%" and an amber bar. Categories: Venue, Food & drink, Prizes, Printing, Marketing, Equipment, Travel, Speakers, Other. Empty: "Nothing logged yet. Each expense you log lands in its category here."
- **"By event type"** (club only). One row per type with "· {n events}" and "₹x in · ₹x out · ₹x net" (red if negative), plus green and amber bars. A row for costs not tied to any event is called "**The club itself**". Empty: "No events in this period."
- **"Where it came from"** (income by channel, such as online, cash, merch, other). Top right shows "₹x held". Each row shows "· {n} guests" (or "entries" for other income), and other income lists its categories (Sponsorship, Grant, Donation, Sales, Fees, Other) with amounts. Bars are green, or brand-accent for cash and other. Merch and other only show when above 0. Footer: "₹x went back in {n} refunds; what is held is already net of it." or "₹x a ticket on average · ₹x spent a head." Empty: "Nothing in yet. A paid event fills this in, online and at the door; a sponsor or a grant goes in the ledger."

#### Events table (club only)
- **Filter chips:** "All {n}", "Held {n}", "Ahead {n}". Right note: "Each event's own page has its ledger and statement."
- **Columns:** "Event" (name; date · type · "₹x a ticket" or "free"), "Guests" (registrations; "{n} paid" or "free"), "In" (₹; sub-line "₹x besides tickets", "₹x at the door" or "₹x refunded"), "Out" (₹; "{n} entries" or "nothing logged"), "Net" (₹, red if negative; "{n}% kept"), "Owed" (₹ amber; "+₹x held"), "Status" chip ("Live" green, "Closed", "Held", "Upcoming" accent).
- Each whole row links to `/events/{id}/finance`.
- **Pagination:** 10, 25 or 50 per page (sizes are selectable; noun "event(s)").
- **Empty:** "No events in this period" with "Widen the period, or publish an event."; "Nothing held yet in this period"; "Nothing ahead in this period".
- **Narrow screens:** only the event name and status chip show. The numeric columns hide below the small breakpoint.

#### The ledger (hand-logged expenses and other income)
- **Chips:** "Ledger {n}", "Expenses {n}", "Income {n}". After picking Expenses or Income, category chips with counts appear (click again to clear).
- **Search** with placeholder "Title, note or event" (label "Search the ledger"). Buttons "+ Expense" and "+ Income".
- **Columns:** "Date", "Expense" (title, with the note below), "Against" (club only: event name linking to its finance, or "Club"), "Category", "Amount" (income shown green as "+₹x"), then actions.
- **Row actions:** an edit pencil, and a bin icon that turns into a red "**Remove?**" confirm button. Toast: "Expense removed".
- **Pagination:** 10 per page (noun "entry/entries").
- **Empty ledger:** receipt icon, "**Nothing in the ledger yet**", "What went out — the venue, the food, the prizes — and what came in besides tickets — a sponsor, a grant. Log each as it happens and the net surplus becomes a real figure." Buttons "Log an expense" and "Log an income". No match: "Nothing matches", "Try another word or category."
- **Narrow screens:** date and event move into the row's sub-line.

#### "Add to the ledger" dialog (also used to edit)
- **Title:** "Add to the ledger", or "Correct "{title}"" when editing.
- **Description:** "What the club paid for, or what came in besides tickets. The net is only as honest as this ledger." When editing: "The ledger keeps the corrected figure; the statement follows."
- **Kind:** two choice cards, "Expense" ("Money that went out", amber) and "Income" ("Sponsorship, a grant, a donation", green). Switching kind resets the category (to Other for an expense, Sponsorship for income).
- **Fields:**
  - "What it went on" / "Where it came from": text, required, max 120. Placeholders "Venue hire, pizza, prizes…" / "Acme sponsorship, alumni donation…". Errors: "Say what the money went on", "Keep the title under 120 characters".
  - "Amount · ₹": decimal, above 0, at most 99,999,999.99, placeholder "0". Errors: "Enter the amount", "The amount must be more than zero", "That is more than the ledger can hold".
  - "Category": select from the lists above.
  - "Date": date picker, default today. Error "Pick a date".
  - "Against" (club scope only): "The club itself (an overhead)" (or "The club itself" for income) or any event in the period. Help text: "Against an event, it comes off that event's net. Against the club, off the season's." For income: "Against an event, it adds to that event's net. Against the club, to the season's." On an event's tab the event is fixed and this field is hidden.
  - "Note (optional)": max 500. Placeholders "Receipt number, who paid, what it covered" / "Who gave it, what it was for, invoice number". Error "Keep the note under 500 characters".
- **Buttons:** "Cancel" and "Save entry" (or "Save changes"). A spinner shows while saving.
- **Toasts:** "Expense logged", "Expense updated" (the same wording is used for income entries).

#### States
- **Loading:** skeletons. **Error:** "Could not load the finances", "Try reloading the page."
- **Refresh:** data is cached for 15 seconds, and any ledger change refreshes every finance view. There is no live polling.

#### The event-level Finance tab (`/events/[id]/finance`): how it relates
- It is the **same page** limited to one event. Differences from the club view:
  - The heading is section-size.
  - The summary line reads "₹{in} in · ₹{out} out · ₹{net} net · {paid} of {regs} guests paid".
  - There is **no period picker**.
  - "**Where it stands**" replaces "By event type", with these rows: Tickets held, Merch, Besides ({n} entries), Refunded, Expenses, **Net**, Still owed, From holds ("₹x expected"), A ticket, A head.
  - There is no events table and no "Against" column or field. Entries go to the club's ledger tagged to this event.
  - Empty texts read "Nothing has moved for this event yet." and "Nothing in yet for this event. Tickets land here by themselves; a sponsor goes in the ledger."
- The tab is hidden without "money" and shows a lock when the club plan lacks "finance".
- **F8.6 "Where the money goes"** shows ticket types, discount codes, the waitlist and one "Sales so far" figure ("214 tickets · before discounts and fees. The full ledger lives in Closeout › Money."). **F9.6 "Money — After a paid event"** shows 3 KPIs, a "Ledger" of sales, fees, refunds and payout ("To your account ₹87,862") with date ranges, and "By ticket type".
- **The event tab's content missing from F8.6 and F9.6:**
  - Hand-logged **expenses and other income**: add, edit, remove, categories, notes, and the whole "Add to the ledger" dialog. F9.6's ledger looks like gateway movements, not hand entries.
  - Net surplus with margin "% kept", "Still owed" and "From holds".
  - Merch revenue as its own line.
  - Online versus at-the-door split.
  - The "Money in and out, by month" chart, "Where it went" by category and "Where it came from" by channel.
  - The attention notices.
  - The plan lock on writing.
  - "Export statement" (Excel/CSV).
- **Links into the event tab:**
  - The event's registration stat card "Collected", via "Open finance".
  - The Closeout checklist "Money" step: "Money", "₹x is still owed by n guests. It will not arrive by itself." → "See who"; "₹x came in and nothing spent is logged, so the net is just the income." → "Log expenses"; "Money is settled", "₹x in · ₹x out · ₹x net · nobody owes anything" / "No money moved for this event." → "Finance".
  - The Closeout "Net" tile → "Open finance".

#### Related pages
- `/payments` (Settings › Payments, F37.5): gateway setup, also "money".
- The event's Payments tab: per-payment refunds.
- Attendees: the "See who" links.
- Each event's Finance tab: from table rows, ledger "Against" links and the notices.
- The Merchandise store (G4): merch revenue.
- Plan & billing: "See plans".


---

## Part 7 — Settings

### 38. Per-person WhatsApp and Mail permissions on Access

**Route:** `/access` (club sidebar "Access", needs see_access).
**Suggested home (suggestion):** Settings › People & roles (F37.2), on each member row.
**Already drawn:**
- F13.5's role legend says "Extra permissions — Inbox (WhatsApp) and Mail are given person by person, on top of a role."
- F37.2 has "Team Member Row" rows, but the export doesn't show whether they carry these switches.

**What to draw on each member row** (after the name, before the role select; they wrap under the name on a phone):
- **"WhatsApp"** switch with a chat icon. Tooltip "Reads and answers the club's WhatsApp messages".
  - Shown only when the server has clubs' own WhatsApp.
  - Toasts: "{name} can now read and answer WhatsApp" / "{name} no longer sees WhatsApp".
- **"Mail"** switch with an inbox icon. Tooltip "Reads, answers and sends the club's mail".
  - Shown only when the server has club mailboxes switched on.
  - Toasts: "{name} can now read and send the club's mail" / "{name} no longer sees the club's mail".
- People who can't manage access see a plain "WhatsApp" / "Mail" tag on members who have it, and nothing otherwise.
- The switches apply at once. While one is saving it is disabled. Errors come back as the standard error toast.
- **The "What each role can do" card** adds two lines under the roles:
  - "WhatsApp — Given person by person, whatever the role: reads and answers the club's WhatsApp messages."
  - "Mail — Given person by person, whatever the role: reads, answers and sends the club's mail."
- **Related:** the inbox's no-permission panel ("The inbox needs the WhatsApp permission" / "The club's owner gives it person by person on the Access page. You can still see the number's settings.") points here.

### 39. Security: sessions, sign-in history, password, two-factor (G14)

**Current route:** `/security` (sidebar item "Security", in the "manage" group, shield icon). Browser title "Security".

**Suggested home (suggestion):** Settings → a "Security" item beside "Your account" (F37.3), or make F37.3 two
tabs: "Your account" (the person) and "Club login security" (the shared club login). The current page mixes both
ideas. See "Which version you see" below.

**What the design already has.** F37.3 "Settings — Your account" (header "Your account", sub-line "Only you see this
page") has three blocks:
- a panel named "Sign-in" with two text fields side by side, one "name + action" row and one toggle row;
- a panel named "Signed in on" with one "name + status" row and two "name + action" rows (three devices);
- a footer with a single button.

The structure file does not hold the text inside those rows and fields. *Unclear from the design file: what the
two fields, the action row and the toggle are labelled.* They are probably email + password, a two-factor row and
a notification toggle, but the designer should confirm. F38.4 "Sign in — Two-factor code" draws only the
6-digit code step at sign-in ("Enter the code from your phone", "Open your authenticator app — the code changes
every 30 seconds.").

**Not drawn anywhere:** four KPI tiles, the full active-sessions list with a person tag on each and "Revoke",
"Sign out all other sessions", the password form with its rules, the whole two-factor setup (QR, manual key,
confirm code), turning two-factor off, recovery codes (shown once, copy, download, make new), "Where sign-ins
come from" by place, "Email me about new devices", the sign-in history table with its "Failed only" filter, and the
team-member version of the page. The "Connected apps" block on this page is covered by F37.7 "AI assistants"
(see the note at the end of this section).

#### Who uses it, and which version you see
- **Everyone can open it.** The nav item has no permission, plan or server gate.
- **Club account version** (signed in with the club's own shared login, i.e. the owner login): the full page
  described below. Sub-heading under "Security": "Club account · {account email}" (while loading: "Who is signed
  in, and what happened at the door").
- **Team member version** (a person on the team, signed in with their own login): a different, smaller page — see
  "Team member version" below. The club login's devices, history and two-factor are not shown to them.
- **Admin impersonating a club** (MyOtherApp staff, see /impersonate): sees the club version; making new recovery
  codes is refused with the message "You're signed in as this club from MyOtherApp's admin. Only the club's own
  sign-in can make new recovery codes."
- Co-host clubs: no special handling on this page.

#### Layout (club account version), top to bottom
Desktop: header row; a row of 4 tiles (2 columns on small screens, 4 on extra-wide); then two columns (wide left
≈ 1.45 : 1 right) — left: Active sessions; right, stacked: Change password, Two-factor sign-in, Where sign-ins come
from; then full width: Connected apps; then full width: Sign-in history. On narrow screens everything stacks in that
order.

**Header**
- Title "Security", sub-line as above.
- Button at the right: "Sign out all other sessions" (log-out icon). Disabled while loading, when there are no other
  sessions, or while working.
  - Two-step confirm in the same button (no dialog): first click turns it into a filled primary button reading
    "Sign out {n} other session(s)?"; second click does it.
  - Success toast: "Signed out {n} other session(s)" or, if none were open, "No other sessions were open".
  - Failure: the standard error toast with the server's message.

**Loading / error**
- Loading: four grey tile skeletons only.
- Error: empty state "Could not load security" / "Try reloading the page."
- The page refreshes itself every 60 seconds.

**The 4 tiles** (each: label, big number, optional % change vs the previous 30 days with up/down arrow, a note)
| Tile | Value | Note |
|---|---|---|
| "Active sessions" | devices signed in now | "Devices signed in right now" |
| "Sessions created · 30 days" | count, % change | "{n} most recent below" (n = history rows, max 60) |
| "Places" | cities in 30 days, % change | "Cities sign-ins came from" |
| "Failed attempts" | failed sign-ins in 30 days, % change shown with no up/down colouring | If a place was blocked: "{place} was blocked after {max} tries"; otherwise "A door locks after {max} wrong passwords" (max comes from the server's lockout rule) |

**Active sessions panel**
- Label "Active sessions", right-hand note "The club account and its team, on every device".
- One row per signed-in device (club login and every team member's login):
  - icon by device type: phone, tablet, computer (unknown also shows a computer);
  - device name (e.g. browser + OS, from the server);
  - a small tag: the team member's name, or "Club account" for the shared login;
  - green chip "This device" on the current session;
  - second line: place ("Unknown place" if none) · IP address in monospace ("—" if none) · "signed in {date and time}";
  - right side: last seen — "Active now" (green, for the current device, or anything seen under 2 minutes ago),
    otherwise relative time ("5 min ago"…), "—" if never.
  - "Revoke" link-button on every row except the current device. Two-step: first click turns it red and reads
    "Sign out?"; second click signs that device out. Toast "Session signed out". No dialog.
- No empty state (the current device is always listed). No pagination, sort or search.

**Change password card**
- Label "Change password". Help text: "Everyone on the committee signs in with this password. Changing it signs out
  every device, this one too."
- Fields (all password inputs): "Current password", "New password", "Repeat new password".
- Validation (shown under each field in red):
  - current empty → "Enter your current password"
  - new under 6 characters → "Use at least 6 characters"
  - repeat empty → "Repeat the new password"
  - repeat differs → "Passwords do not match"
  - new same as current → "Choose a password you have not used here before"
- Button "Update password" (key icon; spinner while working; fields disabled while working).
- Success: toast "Password changed. Sign in again with the new one." and the person is sent to the sign-in page.
- Failure: error toast; the page stays for another try.

**Two-factor sign-in card**
- Label "Two-factor sign-in" with a chip on the right: "On" (green) or "Off".
- Help text: "Ask for a 6-digit code from an authenticator app at sign-in. It protects the club account's own login;
  team members sign in with their own passwords from Access."
- The card has five states, one at a time:
  1. **Off (resting):** button "Turn on".
  2. **Setting up** (after "Turn on"):
     - a QR code (always black on white, also in dark mode, about 200 px);
     - text "Scan this with Google Authenticator, Microsoft Authenticator, 1Password or any authenticator app,
       then enter the 6-digit code it shows.";
     - a grey box "Can't scan?" — "Type this key into the app instead. The spaces are only there to make it easier
       to read." — the key in groups of four, monospace, with a "Copy key" button (turns to "Copied" with a tick for
       2 seconds; failure toast "Couldn't copy the key. Select it and copy it instead.") — and "Setting up on this
       phone? Open in authenticator app" (a link that opens the authenticator app directly);
     - if the QR cannot be drawn: "This code could not be drawn. Use the key below instead.";
     - a short code input (numeric, placeholder "123456", up to 8 characters, wide letter spacing), primary button
       "Turn on" (enabled at 6+ characters) and "Cancel".
     - Success: toast "Two-factor sign-in is on", then state 5 (recovery codes). Wrong code: error toast.
  3. **On (resting):** buttons "Turn off" and "New recovery codes" (key icon), and the note
     "{n} recovery codes left".
  4. **Turning off:** code input + red "Turn off" (enabled at 6+ characters) + "Cancel". Success toast
     "Two-factor sign-in is off". No confirmation dialog beyond typing a current code.
  5. **Making new recovery codes:** text "Enter a code from the authenticator app. You get eight new recovery codes,
     and every code you had before stops working." + code input + primary "Make new codes" (spinner while working) +
     "Cancel". Success toast "New recovery codes made. The old ones no longer work." Failure: error toast (or the
     impersonation message above); the field stays.
  - **Recovery codes shown** (after turning on, or after making new ones): grey box, bold line "Recovery codes —
    shown once. Keep them somewhere safe."; when they replaced older ones, also "The codes you had before no longer
    work. Each of these works once."; the codes in a 2-column monospace grid (eight codes); buttons "Copy all" (toast
    "Copied" / "Could not copy"), "Download" (a text file "recovery-codes.txt" headed "Recovery codes for {account}"
    and ending "Each code works once.") and "Done" (closes the box; the codes are never shown again).

**Where sign-ins come from card**
- Label "Where sign-ins come from".
- One row per place in the last 30 days: place name, count, and in red " · {n} failed" when any failed; under it a
  thin bar scaled to the busiest place; the bar is red when every sign-in from that place failed.
- Empty: "No sign-ins in the last 30 days."
- Below a divider, a switch: "Email me about new devices" — "Sent to the account's email the first time a device
  signs in". Saves at once on toggle (no toast on success; error toast on failure).

**Sign-in history panel (full width)**
- Label "Sign-in history"; two filter chips at the right: "All" (default) and "Failed only".
- Table columns: "When" (date and time) · "Location" ("Unknown" if none) · "Device" · "IP address" (monospace, "—")
  · "Method" · "Result".
  - Method words: "Password", "Google", "Apple", "Connected an AI assistant"; anything else shown as sent.
  - Result chips: "Signed in" (green), "Wrong password" (amber, counts as failed), "Code asked for" (neutral),
    "Wrong code" (amber, failed), "Blocked" (red, failed); anything else shown with underscores turned to spaces.
- Up to the most recent 60 rows (the server decides); no pagination or sort. The table scrolls sideways on narrow
  screens.
- Empty (or no failed rows with the filter on): "Nothing to show."

**Connected apps block** (between the cards and the history) — covered by F37.7 "Settings — AI assistants". It lists
connected AI assistants with "Disconnect" (dialog "Disconnect {app}?" … "Keep it" / "Disconnect"). If the redesign
moves this to F37.7, the Security page simply loses it. Not described further here.

#### Team member version
- Title "Your account". Sub-line: "You sign in to {club name} as yourself, with the {role} role."
- Two cards side by side (stacked on narrow screens):
  - **"Signed in as"**: rows Name ("—" if none), Email, Role ("{role} · {role description}"), Joined (date accepted,
    or "—"). Under it a neutral note: "The club account's devices, sign-in history and two-factor are managed by the
    club's owner."
  - **"Change your password"**: "Current password", "New password", "New password again"; button "Change password"
    ("Changing…" while working; disabled until current and new are filled).
    Errors shown in a red note above the button: "Use at least 8 characters." / "The two new passwords don't match."
    / the server's message, or "Could not change the password." Success toast "Password changed"; fields clear. The
    member is not signed out.
- Below: the Connected apps block, showing only the assistants that member connected.
- No sessions list, no two-factor, no history for members. *Note for the designer: F37.3 "Your account · Only you
  see this page" fits this member version well; the club-login sections above have no frame.*

#### Related pages
- Access / team page ("team members sign in with their own passwords from Access").
- Sign-in page (after a password change; F38.4 is the code step that two-factor turns on).
- AI assistants settings (F37.7) for the connected-apps block.
- The "Email me about new devices" email itself is not part of the dashboard.

**Gap ID:** G14.

### 40. Support request thread (/help/requests/[requestId])

**Coverage check:** F37.8 "Settings — Help" draws the ask box, "Top questions this week" and a "Your requests"
list, but **no frame for opening one request**. So this page is missing.

**Current route:** `/help/requests/{id}` inside the dashboard frame. Browser title "Help request". Reached by
clicking a row in Help's "Our requests" list (rows show a blue dot for a new reply; the tab shows "{n} new").

**Suggested home (suggestion):** Settings → Help → a request (a detail view opened from F37.8's "Your requests"
rows).

**Who:** everyone on the team; every plan. **Server gate:** if the API has no help desk, the page shows "Help isn't
available yet" — "Write to support@myotherapp.in for now. Help arrives here with the next update." Invalid ids give
the not-found page.

**Content, top to bottom** (max width ≈ 3xl):
- Back link "← Help".
- Header: "#{number}" in grey monospace, then the subject (or "Your request"); line "Sent {date time}. Replies come
  here and by email."; status badge on the right: "Sent" / "Being looked at" (blue) · "Waiting on you" (amber) ·
  "Solved" (green) · "Closed" (grey).
- When "Waiting on you": accent note tagged "Your turn" — "We've answered and are waiting to hear back. If we don't
  hear from you in a week, the request closes."
- **Conversation**: chat-like cards, oldest first. MyOtherApp's replies are tinted brand and pushed left (indent on
  the right); the club's own messages are white and pushed right. Each: author name in bold (fallback "MyOtherApp"
  or "You") · date time; the message as plain text with line breaks; attachments as paperclip links (open in new
  tab).
- **"Did we solve it?"** box (only once the team marks it solved/closed and it hasn't been answered): optional text
  box "Anything to add (optional)" (500 chars), buttons "Yes" (thumbs up) / "No" (thumbs down). Toasts "Thanks for
  telling us" / "Thanks: the team will look again". Once answered, replaced by "You said it's solved. Thank you." or
  "You said it isn't solved. Thank you."
- **Reply box**: label "Reply" (or, when closed, "Write again (it opens a new request)"); text area, 4 rows, max
  5,000 characters, placeholder "Never send passwords, OTPs or card numbers."; attachments: "Add a screenshot" button,
  picked files as removable chips, help line "Up to 3 pictures (PNG, JPG, WebP) or PDFs, 5 MB each." Errors in red:
  "{file} isn't a picture or a PDF.", "{file} is over 5 MB.", "Three files at most: the first {n} were added."
  Button "Send" (disabled when empty). Toast "Sent", or "Sent as a new request, #{n}" and the page moves to the new
  request.
- If the request can no longer be answered: "This request is too old to answer. Send a new one from Help." instead
  of the reply box.
- Loading: one tall skeleton. Error: "This request could not be opened" with the error message.
- Refreshes every 60 seconds.

**Gap ID:** none in PARITY (PARITY maps it to F37.8, which has no detail view).

### 41. Notifications bell — what the current bell holds that F30.1 does not show

**Coverage check:** F30.1 "Notifications — grouped by event" covers the bell panel and even shows one platform alert
("80% of this month's messages used · Plan & messages · resets 1 Jan") under a "CLUB" group. So the panel is
covered; only the details below are not drawn.

- **Kinds the current bell shows** (each with a small coloured label and a link): Messages 80% / 100% of the plan
  (→ Plan & billing credits), Credits low / expiring / added, WhatsApp number failing / quality dropped / account
  restricted (→ WhatsApp settings), WhatsApp unread message / "WhatsApp: waiting for an answer" (→ WhatsApp inbox),
  Mail unread (→ Mail), Club mailbox lapsed / expired (→ Mail settings), Social account disconnected / expiring /
  post failed (→ social settings), "Ticket given back" (a guest cancelled a free ticket, → Events). Unknown kinds show
  the title only.
- Each item: label (amber / red / blue), title (bold when unread, light tint behind unread rows), body, optional
  call to action "{label} →" (e.g. "Buy credits"), time ("just now", "5 min ago", "3 h ago", "2 d ago").
- Link hidden if the person's role can't open that page (the item is then a plain button that only marks it read).
- Header "Notifications" with "Mark all read" (marks read for everyone at the club). Opening an item marks it read.
- Badge on the bell: unread count, "99+" cap. Empty: "Nothing yet. Warnings about your plan's monthly messages,
  your message credits and your own WhatsApp number show up here."
- Checked every 2 minutes; the bell disappears entirely if it can't be read or the server lacks it.
- F30.1's footer mentions choosing "what pings your phone in Settings › Your account" — no such setting exists today.

No separate section needed beyond this note.


---

## Part 8 — Sign-in, shell states and stand-alone pages

### 42. "Your club is awaiting approval" screen

**Coverage check:** F39.7 "Start a club — First look while we check" shows a *different behaviour*: the normal
dashboard (sidebar, banner, "GETTING STARTED · 2 OF 6 DONE" checklist, "YOUR PLAN — Pro, free for 14 days —
Starts the day you're approved…") while the club is under review. The current product cannot do that: the server
refuses every call from an unapproved club, so the club sees a blocking screen. Until the backend allows a
"first look", the blocking screen below is what the redesign needs; please draw it, or confirm F39.7 replaces it
(that needs a backend change).

**When it shows:** on any dashboard page, /confirm and /integrations/connect when the club is not approved yet, and
also mid-session if approval is taken back (any call refused this way swaps the whole dashboard for this screen).

**Content** (uses the sign-in page's two-sided layout with the brand panel):
- Brand panel: headline "Bring your club to MyOtherApp."; points "Apply in a few minutes" · "We review it, usually
  within a day" · "Then 14 days of Pro free, no card needed"; foot "Your 14 days of Pro start when you're approved,
  so none are spent waiting."
- Form side: amber round hourglass icon; title "Your club is awaiting approval"; text "Your club is still under
  review — we'll email you when it's approved."; buttons "Check again" (refresh icon; reloads) and secondary
  "Sign out" ("Signing out…" while working; goes to sign-in).

**Gap ID:** none in PARITY (listed under "behaviour kept").

### 43. Signed out while working ("You've been signed out" dialog)

**Coverage check:** F38.8 "Sign in — Signed out, work saved" draws the sign-in page you land on ("Sign in to carry
on", a banner, "signing in as" + avatar + email, buttons). That covers the redirect. **Not drawn:** the dialog shown
first when the page holds unsaved changes.

**Behaviour today**
- When a session can't be renewed and nothing is unsaved: straight to sign-in, then back to the same page.
- When the page has unsaved work (an email, a design, the website, an event form): a modal dialog, nothing
  navigates away:
  - title "You've been signed out";
  - text "Your session on this dashboard ended, and this page has changes that aren't saved yet. To keep them, sign
    in again in a new tab, then come back to this tab and save.";
  - buttons: red ghost "Sign in here (lose the changes)" and primary "Sign in in a new tab" (opens sign-in in a new
    tab). After that, the primary button becomes "I've signed in, back to my changes"; if still signed out, a red
    line: "This tab is still signed out. Finish signing in in the other tab, then try again."
- Not shown on pages that need no session (forgot password, sign-up, join, impersonate, door gate, kiosk, guest
  share link).
- Also: leaving a tab with unsaved work triggers the browser's own "leave site?" question.

**Suggested home (suggestion):** a global dialog in the shell states set (F23).

### 44. Platform notice banner (maintenance)

**Coverage check:** no frame shows a platform-wide notice. F23.4 "Something went wrong on our side" is an error
page, not a banner.

**Behaviour:** a single amber notice tagged "Notice" at the top of every dashboard page's content, carrying the
free text MyOtherApp's staff set in the admin portal (e.g. planned maintenance, an outage being fixed). Nothing is
shown when there is no message, when the server lacks the feature, or when it can't be read. Checked every 5 minutes.
Not dismissible. **Suggested home (suggestion):** top of the content area under the top bar, in the shell.

### 45. Approve an AI assistant's request (/confirm/[token])

**Current route:** `/confirm/{token}` — full screen, outside the dashboard frame (no sidebar). Browser title
"Approve a request"; hidden from search engines. Built for phones first.

**Suggested home (suggestion):** stays a stand-alone page reached from a link. F4.6 "Messages — Draft from an AI
assistant" already draws an in-list "NEEDS YOUR OK · DRAFTED BY AN AI ASSISTANT" card ("Assistants can draft. A
person always approves before anything goes."), but not this page, which is where the assistant's "Confirm in
dashboard" link lands.

**Purpose.** An AI assistant connected to the club (Claude, ChatGPT…) may draft but never publish, send, issue
certificates or mail guests. For those it creates a request and gives its person a link. This page shows plainly
what will happen, to what, who asked and until when, and lets someone whose role may decide press Approve or Turn
down.

**Request kinds:** publish an event · send an announcement · issue certificates for an event · send a registration
review email again. Any other kind is never offered for approval.

#### Getting in
- Signed out, or session ended → sent to sign-in, then straight back to this page.
- Club still awaiting approval → the "awaiting approval" screen instead.
- Signed in with an account that is not a club (an admin account) → the "This link is for a club's team" message.

#### Frame
- Single centred column, max ≈ 620 px, page background, generous bottom padding on phones.
- Top bar: logo + "MyOtherApp" / "CLUBS" (links to the dashboard home) and on the right a ghost button
  "Open the dashboard".

#### Loading
Skeletons: a pill, a title line, a tall card, a shorter card. Screen readers hear "Loading the request…".

#### Cannot load — full "stop" cards (round icon, title, text, optional button)
| Case | Title | Text | Button |
|---|---|---|---|
| Assistants switched off on the platform | "AI connections are turned off" | "MyOtherApp has connected assistants switched off right now, so nothing they ask for can be approved. Nothing has been done." | — |
| Unknown kind / unreadable | "This page can't show this request" (amber) | "It's a kind of request the dashboard doesn't know yet, so it can't be approved here. Nothing has been done." | — |
| Link not found | "This link doesn't work" (amber) | "It may be cut short, or it's for another club. If you're on more than one club's team, sign in to the club the assistant works for, then open the link again." | — |
| Not a club account | "This link is for a club's team" (amber) | "You're signed in with an account that doesn't belong to a club. Sign in with the club's login, or your own team login, to approve it." | — |
| Too many tries | "Too many tries" | "Wait a minute, then try again." | "Try again" |
| Anything else | "Couldn't load this request" (red) | the server's message, or "Check your connection and try again." | "Try again" |

#### The request, top to bottom
1. **Pill + status.** Brand pill with a bot icon: "{App} is asking" (while waiting) or "From {App}". Beside it a status
   badge: "Waiting for approval" (amber) · "Approved" (green) · "Turned down" · "Expired" · "Replaced" ·
   "Couldn't be done" (red).
2. **Title** (large, the request's own title).
3. While waiting, the ask line: "{App} wants to publish this event. Check it, then approve." (or "…send this
   announcement…", "…issue certificates for this event…", "…send this email again…").
4. **Outcome card** (only once it is no longer waiting; shown before the details):
   - round icon + title: "Approved" (green) · "Turned down" · "This couldn't be done" (red) · "This request expired"
     (amber) · "A newer request replaced this one".
   - result line, e.g. "The event is published: on the club's page, the website and the app." / "Sent to {n} people,
     {m} by push on their phones." / "Issued {n} certificates. {m} people already had one. They aren't emailed yet:
     send them from the Certificates page." / "No new certificates: everyone in this group already had one." /
     "It's going out again to {n} people, by email." / turned down: "Nothing was published. The event is still a
     draft." (or "Nothing was sent. The announcement is still a draft.", "Nothing was issued.", "Nothing was sent.")
     / failed: "It couldn't be done: the event changed while this was waiting." (variants per kind) / expired:
     "Nothing was done. Ask the assistant again; it will send you a new link." / replaced: "Nothing was done with
     this one. Open the newest link the assistant gave you." / app disconnected: "The app was disconnected, so its
     request was turned down."
   - small line: "Approved by {person} · {date time}" ("Turned down by…", "Tried by…"). Person reads like
     "Eddie Editor (editor)" or "the club account".
   - when approved, buttons: "See the public page" (opens new tab, publish only) and one of "Open the certificates",
     "See it going out" (emails page) or "Open the event".
5. **What it is about** (cards):
   - **Certificates card** (certificates only): eyebrow "Certificates"; two big figures "To issue" (brand colour) and
     "Already have one" ("—" if unknown); line "To: {Everyone who checked in | Everyone registered | Only speakers and
     staff…}, if they have none yet". Notes: "This event was deleted, so nothing can be issued." or, while waiting
     with 0 to issue, "Everyone in this group already has one, so approving issues none." Footer link "Open the
     event's certificates".
   - **Review email card** (resend only): eyebrow "Registration review email"; the email's name in quotes (e.g.
     "“Not confirmed”"); "To: {Everyone you declined}"; while waiting "Reaches {n} people now, by email only". Notes:
     deleted event "This event was deleted, so nothing can be sent." / nobody "Nobody is at this step right now, so
     there's no one to send it to." Footer link "Read the email as it is now".
   - **Event card** (all event kinds): poster thumbnail (calendar icon if none), eyebrow "Event" + badge (Draft /
     Published… / "Deleted" red), event name, then facts with icons: date window or "No date yet"; "Online", venue or
     "No venue yet"; "₹{fee} entry" or "Free entry" · "{n} places" or "No limit on places". Footer link "Check the
     whole event in the dashboard".
   - **Announcement card**: eyebrow "Announcement · {event name}"; a phone-notification style preview (title in bold,
     body as plain text); facts "To: {Everyone registered | Only those who checked in | Only those who registered but
     haven't checked in} of “{event}”" and "Reaches {n} people, {m} with the app".
   - **Gone card** when the target no longer exists: "The event this was about no longer exists." (or "The
     announcement draft this was about no longer exists.", "The event or the email this was about no longer
     exists.").
6. **"If you approve"** panel (waiting only): eyebrow "If you approve", then a ticked list of effects sent by the
   server.
7. **Facts**: "Asked by" — "{App}, for {person} · {date time}"; "Expires" (waiting only) — "in {time left} ·
   {date time}".
8. If the person's role cannot decide: neutral note tagged "Can't decide" — the server's reason or "You can't
   approve this one. Ask an admin or the club's owner."
9. **Buttons** (waiting + allowed): "Turn down" (secondary, x icon) and "Approve" (primary, wider). On phones they sit
   in a bar pinned to the bottom of the screen (blurred background, safe-area padding); on larger screens they sit
   inline, right-aligned. While working the pressed one shows a spinner ("Approving…"). No confirmation dialog —
   the page itself is the confirmation. After a decision the outcome card replaces the buttons and takes focus.

#### When a decision is refused (note above the buttons, or in place of them)
| Case | Tag | Text | Button |
|---|---|---|---|
| Role not allowed | "Not done" | "Your role can't approve this. Ask an admin or the club's owner." | — |
| Plan limit | "Plan" | announcements: "Your plan's announcements for this month are used up. Upgrade, then come back and approve: the request is still waiting." others: "Your plan doesn't cover this right now. Upgrade, then come back and approve: the request is still waiting." | "See plans" |
| Out of emails | "Emails" | "This sends {n} emails and the club has {m} left this month. Buy credits, then come back and approve: the request is still waiting." (or "The club's emails for this month are used up. …") | "Buy credits" |
| Already decided | "Not done" | "Someone has already decided this one. Here is what happened." (page reloads the request) | — |
| Expired | "Not done" | "This request expired before it was approved." | — |
| Target changed | "Not done" | "{server reason}. It changed while this was waiting, so nothing was done." | — |
| Assistants switched off | "Not done" | "AI connections are turned off right now, so this can't be approved. Nothing has been done." (buttons hidden) | — |
| Unreadable answer | "Not done" | "This page couldn't read the answer, so it may have gone through. Reload the page to see where it stands." | — |
| Too many tries / network | "Not done" | "Too many tries. Wait a minute, then try again." / "That didn't go through. Check your connection and try again." | — |

**Related:** AI assistants settings (F37.7) and the Security page's connected apps (each app shows "{n} requests
waiting"); Messages (F4.6) for in-list drafts; event certificates, event emails, Plan & billing (`/billing`,
`/billing#credits`).

**Gap ID:** none (PARITY marks it a functional page with no frame).

### 46. Connect a partner app (/integrations/connect) — OAuth consent

**Current route:** `/integrations/connect?client_id=…&redirect_uri=…&scope=…&state=…&code_challenge=…&mode=…` —
full screen, no frame. Browser title "Connect an app"; hidden from search engines.

**Suggested home (suggestion):** stand-alone consent page (like /confirm), visually related to Settings →
Integrations (F37.6), which lists connected partner apps after the fact.

**Purpose.** Yes, it is an OAuth-style consent screen. A partner app (e.g. a college ERP) has a "Connect
MyOtherApp" button; MyOtherApp checks the request and sends the browser here. The page says which app wants which
club and what it may do, lets the person untick permissions, and on Allow or Cancel sends the browser back to the
app (with a code, or a refusal).

**Who:** only the club's owner (club login) or an admin. Other roles get a stop card. Signed out → sign-in, then
back here with the whole request. Club awaiting approval → the awaiting-approval screen.

#### Frame
Same as /confirm: centred column ≈ 620 px, logo + "MyOtherApp" / "CLUBS" at top (no "Open the dashboard" button).
Loading: skeletons, "Loading the request…" for screen readers.

#### Stop cards (cannot load)
| Case | Title | Text | Button |
|---|---|---|---|
| Feature not on the server | "Connecting apps isn't available yet" | "MyOtherApp can't connect partner apps to clubs yet. Nothing was connected." | — |
| Bad or expired request | "This link doesn't work" (amber) | "{server reason}. Go back to the app and choose Connect MyOtherApp again." | "Go back to the app" (if the server gives a return address) |
| Club has no API access | "API access isn't on for your club" (amber) | "No app can connect to your club until the MyOtherApp team turns API access on. Ask them through Help, and say which app you'd like to connect." | "Go back to the app" |
| Role not allowed | "Only the club's owner or an admin can connect an app" (amber) | "You're signed in with a role that can't. Ask the club's owner or an admin to open this link, or sign in with the club's own login." | — |
| Not a club account | "This is for a club's team" (amber) | "You're signed in with an account that doesn't belong to a club. Sign in with the club's login, or your own team login, to connect the app." | — |
| App paused | "This app can't connect right now" (red) | "MyOtherApp has paused this app. Nothing was connected." | — |
| Too many tries | "Too many tries" | "Wait a minute, then try again." | "Try again" |
| Other | "Couldn't load this request" (red) | server message or "Check your connection and try again." | "Try again" |

#### The consent screen, top to bottom
1. Brand pill "Connect an app" (blocks icon).
2. Title: "{App} wants to connect to {Club}".
3. Text: "It will work for your club on MyOtherApp, within what you allow below. You can disconnect it any time from
   Settings → Integrations."
4. **App card**: the app's logo (or initials avatar, 44 px) · two-way arrow icon · app name and its website host as a
   link (or "Approved by MyOtherApp" if none). Divider, then "For **{Club}**, the club you're signed in to" with a
   small ghost button "Use another club" (signs out and goes to sign-in, coming back here).
5. Notes when relevant:
   - test mode (amber, tag "Test"): "A test connection: it sees and changes only test events, which nobody else sees
     and which send no emails."
   - already connected (neutral, tag "Connected"): "{App} is already connected to your club. Allowing replaces what it
     may do with what you tick here."
6. **"What it may do"** (eyebrow) with a "Tick all" / "Clear all" text button. Only the permissions the app asked
   for are shown, all ticked to start, in bordered groups:
   - **The club:** "See the club" — "Its name, tagline, about, links and logo." · "Change the club's profile" — "Its
     name, tagline, about, links and logo. Never who owns it or its plan."
   - **Events:** "See events" — "Every event of the club, drafts included." · "Create and edit events" — "New events
     start as drafts. Changes to a published event show at once." · "Publish events" — "Put a draft live on
     MyOtherApp, the website and the app."
   - **Registrations and people:** "See registrations" — "Each registration's status, ticket and check-in. No names or
     contact details." · "Register people" — "Add registrations, change their answers, cancel free ones. Never a
     payment." · "See people's details" (amber "Personal data" tag) — "Names, emails, phone numbers and form answers
     of everyone who registered."
   - **At the door:** "Check people in" — "Mark someone as arrived, and undo it."
   - **Certificates:** "See certificates" — "Certificates issued, and whether one is genuine." · "Issue certificates"
     — "Send certificates to the people chosen, or everyone checked in."
   - **Webhooks:** "Manage webhooks" — "Add and change the addresses told about changes."
   - Each row: checkbox, bold label, grey description, and the technical scope name in tiny monospace
     (e.g. "events:read").
   - When "See people's details" is ticked, a required **consent tick box** appears below (amber until ticked):
     "Our registration form tells people their details are shared with {App}.", with the explanation "Required by India's DPDP Act before people's
     names, emails, phones and answers leave MyOtherApp. Your club decides who gets them and answers for it. Every
     read is counted in your club's log."
   - If the app asked for nothing the club can give: amber note tagged "Nothing to allow" — "The app asked for
     nothing your club can give. Cancel, and tell the app." (no Allow button).
7. **Validation on Allow:** nothing ticked → "Leave at least one ticked, or choose Cancel."; people's details ticked
   without the consent tick → "Tick this to give it people's details, or untick See people's details."
8. **Buttons:** primary "Allow" (shield-check icon) and secondary "Cancel" (spinner on the pressed one). Under them a
   grey line: "Either way, you go back to {host}." (or "…to {App}."); after success "Taking you back to {App}…".
   No confirmation dialog. Both buttons leave the site (back to the app).
9. **Refused decision**: red note tagged "Not connected" — expired: "This link has run out. Go back to the app and
   choose Connect MyOtherApp again."; otherwise the server message or "That didn't go through. Check your connection
   and try again." — with "Go back to the app" when the server gives an address.

**Related:** Settings → Integrations (F37.6: connected apps, keys, webhooks, developer docs); Help (to ask for API
access).

**Gap ID:** none (functional page).

### 47. Admin "sign in as this club" hand-off (/impersonate)

**Current route:** `/impersonate?token=…` — full screen, no frame. Browser title "Signing in…".

**Suggested home (suggestion):** stays a stand-alone, near-empty transition page; it may reuse the auth layout.

**Purpose and users.** Only MyOtherApp staff. From the admin dashboard they start "act as this club"; the admin
dashboard sends the browser here with a one-time token valid for **two minutes**. This page swaps the token for a
club session on the club dashboard's own address (it must happen here, because the two dashboards are different
addresses), then opens the dashboard home. Club users never see it normally.

**States**
- **Working** (the default, very short): a small spinner and "Signing you in…" centred on an empty page. (While
  the page itself loads: a grey placeholder block.)
- **Success**: replaces itself with the dashboard home (`/`) so Back does not return to the link.
- **Error** (centred, narrow, text-centred):
  - red shield-alert icon;
  - message: "No hand-off token in the link." (token missing) or "This link has expired or is invalid." (refused) or
    "Could not start the session.";
  - small grey line: "Hand-off links last two minutes. Start a new one from the admin dashboard.";
  - outline button "Go to sign in".
- No inputs, no confirmation.
- A session that ends on this page does not trigger the "signed out" handling.

**While impersonating, elsewhere:** the dashboard looks like the club's own. The only special message found in the
club dashboard is on Security (making recovery codes): "You're signed in as this club from MyOtherApp's admin. Only
the club's own sign-in can make new recovery codes." *Unclear from the code: no "you are viewing as this club"
banner exists in the club dashboard; the designer may want to add one.*

**Gap ID:** none.


---

## Appendix A — checked and found covered (no section)

| Current feature | Covered by | Small leftovers |
|---|---|---|
| Event review-stage emails per event, editing, resending to people already at that step (`/events/[id]/emails/review/[stage]`) | F10.1, F10.2, F10.3 | The "Expired · not paid in time" row is missing (see §35) |
| Club email template editor (`/emails/[templateId]`) | F35.3 | — |
| Results (`/events/[id]/results`) | F20.1–F20.4 | — |
| Delivery log (`/events/[id]/deliveries`) | F29.1–F29.3 | — |
| Certificates (`/events/[id]/certificates`) | F9.1, F9.3, F9.4 | — |
| Guest posters (`/events/[id]/posters`) | F28.1–F28.2 | — |
| Competition basics: teams, projects, judges, leaderboard | F19.2–F19.4 | The rest is in §25 |
| Guest feedback ("What attendees said", `features/reviews`) | F9.5, F1.4 | "Load 20 more" paging and the "Rated without a comment." row text aren't drawn |
| Club payment gateway (`/payments`) | F37.5 | — |
| Programme slides on the venue screen | F18.3 | See §23: the rest of `/screen` isn't drawn |

## Appendix B — where the design and the product disagree

These need a decision, not only a drawing:

1. **Test events (F1.6).**
   - **Product:** no test-event feature exists (§4).
   - **Decision needed:** a backend feature first, or drop the frame.
2. **Announcements audience.**
   - **PARITY:** says announcements go to followers.
   - **Product:**
     - they go by push to the people registered for **one event** (§34);
     - posts to followers are Threads (§33).
3. **Reprint with a reason (F11.3).**
   - **Design:** asks for a reason.
   - **Product:**
     - refuses a reprint by rule;
     - lets an organiser override with "Print it again anyway";
     - asks for no reason (§11).
4. **Payouts.**
   - **Design:** F37.5 draws "Recent payouts".
   - **Product:** no payouts list anywhere, so G13's "payouts" doesn't exist in the code (§37).
5. **F39.7 "First look while we check".**
   - **Design:** shows the dashboard while a club is under review.
   - **Product:** today the server refuses an unapproved club, so the product shows a blocking screen instead (§42).
6. **F30.1 footer.**
   - **Design:** sends people to "Settings › Your account" to choose what pings their phone.
   - **Product:** that setting doesn't exist yet.
7. **F18.3 vs `/screen/[id]`.**
   - **Design:** F18.3 is a programme screen.
   - **Product:** `/screen` is the Live room's big screen (§23).
8. **Door code (F13/F5.1).**
   - **Design:** an event-wide 4-digit door code.
   - **Product:** uses per-door links instead (§9).

## Appendix C — open questions the code could not answer

- **Roles not checked in the dashboard.** The server decides these, so the right role for each is unknown:
  - who may pair kiosks and print stations;
  - who may open Present mode;
  - who may change the Live room look;
  - who may change door and card-printing settings.
- **Co-hosts.** Quests, Games, the store and the event Finance tab have no co-host rules in the dashboard. What a co-host club's team sees there is unclear.
- **Quests plan lock.** Quests has no plan lock in the dashboard. Only a server refusal would open the upgrade dialog.
- **Merch refunds.** Where a single paid merch order is refunded is unclear. The store page has no refund action.
- **Door links.** A gate link always gets the server's default expiry (30 days). The dashboard offers no choice, though the server accepts 1–365 days.
- **"Add a door" on the gate phone.** Whether it creates a door on the server or only on that phone is unclear.
- **Promote post editor.** The composer's full field set was not read in depth. Read it again before drawing the composer.
- **Opaque rows in the Figma export.** Text inside some component rows isn't in the export, so these need a visual check in Figma:
  - F11.2 print log rows;
  - F37.2 member rows;
  - F35.1 post cards;
  - F35.2 "Add" choices;
  - F37.3 rows.

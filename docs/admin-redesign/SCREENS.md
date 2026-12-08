# Admin redesign — screens

One row per Figma screen (64 + MO1). "built": the v2 screen exists under `/v2` (or its piece, as noted). "working": on real endpoints. "scale": what proves it today (code-only so far: typecheck, lint, unit tests; no browser yet). Pixel columns stay "not checked yet" until the screenshot pass (`npm run e2e -w @moa/admin`, frames in `apps/admin/e2e/frames.ts`). Preview states: `/dc-preview/{sec1, sec1-error, a0-1, a0-2, a0-2-backup, a0-3, a0-4, a0-5, x1, shell}` (dev only).

| Screen | Figma | built | working | pixel light | pixel dark | scale | waits on backend | done |
|---|---|---|---|---|---|---|---|---|
| A0.1 Sign in | 713:12057 | yes | yes | not checked yet | not checked yet | code + unit tests | waits on deploy: trust_device (batch 2); gateway re-roots the cookie path (tested) | no |
| A0.2 Two-factor code | 713:12092 | yes | yes | not checked yet | not checked yet | code + unit tests | waits on deploy: trust_device (box now drawn; older server ignores it) | no |
| A0.3 Set up two-factor | 713:12119 | yes | yes | not checked yet | not checked yet | code | waits on deploy: 10 backup codes (batch 2; copy already says 10) | no |
| A0.4 Accept invite | 713:12153 | yes | yes | not checked yet | not checked yet | code + unit tests | waits on deploy: invited_by_name, full_name, 12-char rule (batch 2) | no |
| A0.5 Can't sign in | 713:12183 | yes | yes (forgot link + reset page; Lost both copy) | not checked yet | not checked yet | code + unit tests | waits on deploy: /admin/password/forgot, /reset/check, /reset; owner-side reset on old Admins page | no |
| H1 Home — what needs you | 693:3642 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| K1 ⌘K | 699:3940 | slot only | old palette | not checked yet | not checked yet | — | Actions group + payments search: later wave | no |
| NT1 Bell panel | 718:18746 | slot only | old bell link | not checked yet | not checked yet | — | later wave | no |
| NT2 Notifications — all | 718:19026 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| N1 Support cases — reading a case | 694:2669 | yes (`/v2/support`, `/v2/support/[id]`) | yes (views with counts, list + reader split, search, topic, server paging; reply/note/files/saved replies, status/assignee/tags, merge, to lead) | not checked yet | not checked yet | code + unit tests | Any channel filter; 'N past their reply time' count; thread → case (batch 3, not committed yet); composer + side panel keep today's controls until the pixel pass | no |
| N2 My day | 703:6935 | yes (`/v2/my-day`) | yes (overdue / due today with Done + Open, my open cases, availability, add a follow-up) | not checked yet | not checked yet | code + unit tests | waits on deploy: This week (GET /admin/my-week, batch 3; says 'not on this server yet' on 404) | no |
| N3 Mail — shared inbox | 703:7933 | yes (`/v2/mail`) | yes (All / each address / Sent with unread counts, search, server-paged list + reader, reply / forward / new email; owners + support only) | not checked yet | not checked yet | code + unit tests | Turn into a case (thread → case, batch 3), Turn into a lead, 'already a lead' panel; thread reader + composer are @moa/mail-ui's (restyle in the pixel pass) | no |
| N4 WhatsApp | 704:7565 | yes (`/v2/whatsapp`) | yes (Waiting / All chats, search, club, server paging 30; today's reader: 24-hour window, templates, mark read) | not checked yet | not checked yet | code + unit tests | Wrote STOP view (no opted-out filter); event picker; thread → case and 'also case #' (batch 3) | no |
| N5 Flagged content | 703:7518 | in part (`/v2/flagged`) | yes (Open / Resolved with count, type filter, server paging; today's report card: Dismiss / Remove / Suspend author with note, profile items) | not checked yet | not checked yet | code + unit tests | O6 not built: Hide while we check, club pushes reportable, warn/pause pushes (G7); reason filter; author's earlier reports + moderators' action (D11) | no |
| CL1 Clubs — Applications | 700:4221 | yes (`/v2/clubs?view=waiting`) | yes | not checked yet | not checked yet | code + unit tests | Checks column + bulk-approve-when-checks-clear (G8); Blocked clubs (D13); Paying view; bulk approve is a loop of single approves | no |
| C1 Club page — application waiting | 696:3170 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| P1 Person page | 695:2902 | yes (`/v2/people/[userId]`; People rows open it) | yes (KPIs followed / signed up / came / paid; Overview, Clubs & events, Badges, Payments, Support cases, History tabs, each server-paged; suspend, sign in as, role, edit/delete via today's dialogs; Export data with reason) | not checked yet | not checked yet | code + unit tests | waits on deploy: per-person export `GET /admin/users/{id}/data-export` (batch 3); cases matched by email only (D14); History only for roles that reach System | no |
| E1 Events | 704:7979 | yes (`/v2/events`) | yes | not checked yet | not checked yet | code + unit tests | Today / Live now / Closed without attendance / With games / Drafts views (D15); Capacity column; search across join (§11.1) | no |
| E2 Event page | 704:8436 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| OR1 Organisations | 715:17215 | yes (`/v2/organisations`) | yes (on `/orgs/admin/list`, never `/orgs/list`) | not checked yet | not checked yet | code + unit tests | clubs / events / followers per org (D16); sort param | no |
| PL1 People | 723:19624 | yes | yes | not checked yet | not checked yet | code + unit tests | waits on deploy: /user/admin/counts + joined_since (batch 2; falls back to per-view counts, week view hidden) | no |
| CLL1 Clubs — all | 723:20106 | yes (`/v2/clubs`) | yes | not checked yet | not checked yet | code + unit tests | Paying view and current-plan column (list has no plan; waiting rows show the plan picked); "Warned 7 Dec" (D13); follower GROUP BY (§11.1) | no |
| OR2 Organisation page | 723:20572 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| CD1 Club web addresses | 723:21076 | yes (`/v2/clubs?view=domains`) | yes | not checked yet | not checked yet | code | "Check all now" loops re-check over the page (G11 one call) | no |
| GM1 Games at events | 723:21528 | yes (`/v2/games`, linked from E1) | yes (date range, KPIs, per event table, export) | not checked yet | not checked yet | code | overview returns every game event in the range (no offset/search): defaults to last 90 days, searched and paged in the browser | no |
| M1 Money — Overview | 697:3414 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| M2 Payments — refund a ticket | 698:3655 | list part (`/v2/payments`) | yes (refund confirm, part refunds) | not checked yet | not checked yet | code + unit tests | refund drawer is W5, platform plan payments only, no "next payout" line (O13); Tickets / Store / Plan charges views + "goes back to UPI" (D19) | no |
| M3 Plans & subscribers | 705:8196 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| M4 Payouts — record a payout | 705:8701 | yes (`/v2/payouts`) | yes (record dialog with over-balance 'Record anyway', fetch fees, server search/sort/paging) | not checked yet | not checked yet | code + unit tests | next payout run (D20); paid-out / fees 'this month' (tiles say all time); club isn't emailed the UTR; overview sums all clubs in Python before paging | no |
| M5 Disputes | 705:9196 | yes (`/v2/disputes`) | yes (list + reader, notes, Open in Razorpay, server search/sort/paging) | not checked yet | not checked yet | code + unit tests | Waiting on bank / Won / Lost views need a per-status filter (server: open/closed/all); 'who signed up the card', 'earlier disputes' | no |
| RV1 Revenue | 724:20704 | yes (`/v2/revenue`; Money › Overview opens it until M1) | yes (6/12/24 months, KPIs, chart, by plan, charges paged by the server with month filter, Refund… with reason) | not checked yet | not checked yet | code + unit tests | 'Renewing in the next 14 days' as a list (server: 30-day count + sum); past-due ₹ at risk; year-on-year change | no |
| MS1 Payout statement | 724:21293 | yes (`/v2/payouts/[clubId]`) | yes (date range, Void… with reason, CSV/Excel, record payout) | not checked yet | not checked yet | code + unit tests | statement payments: newest 500, no offset (paged 25 in the browser); 'due {next run}' (D20) | no |
| GW1 Club gateways | 724:21754 | yes (`/v2/payments?view=gateways`) | yes | not checked yet | not checked yet | code | — | no |
| S1 Admins & roles | 700:4717 | old page; Reset two-factor… added | partly | not checked yet | not checked yet | — | W4 rebuild; Lost-both reset waits on deploy (batch 2); Finance/Content roles waits on deploy | no |
| S2 Activity log | 709:10133 | yes (`/v2/activity`) | yes | not checked yet | not checked yet | code + unit tests | "last N days" (no days param); server-side export (G14) | no |
| S3 Jobs | 709:10566 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| S4 Settings — Platform | 709:11085 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| S5 Trash | 709:11591 | yes (`/v2/trash`) | yes | not checked yet | not checked yet | code | Badges / Speakers tabs, Delete now, deleted by / on (D23) | no |
| S6 Developers | 711:10995 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| S7 Backups + account menu | 711:11425 | yes (`/v2/backups` + account menu) | yes (take snapshot confirm, download, delete with typed DELETE) | not checked yet | not checked yet | code + unit tests | nightly-backup banner and pinned snapshots (D24) | no |
| SEC1 My security | 726:23729 | yes | yes | not checked yet | not checked yet | code + unit tests | waits on deploy: two_factor_enabled_at, password_changed_at, trusted computers (batch 2) | no |
| T1 Topics | 706:8831 | yes (`/v2/topics`) | yes (reorder by buttons, edit, delete, new) | not checked yet | not checked yet | code + unit tests | followers per topic (D26); drag to reorder; interest editing stays on /interests until W4 | no |
| B1 Badge — award by hand | 706:9472 | old page; revoke now confirms | yes | not checked yet | not checked yet | code | W4 rebuild; revoke takes no reason on the server, so the confirm has none; 4th tile Trials ending this week (O8) waits on batch 3 | no |
| SP1 Speakers — duplicates | 706:9947 | yes (`/v2/speakers/duplicates`, from SPL1's Merge queue) | yes (one pair at a time, Different people, Skip, Keep left/right with merge confirm) | not checked yet | not checked yet | code + unit tests | queue returned whole (small review queue); KPI chips (All / Hidden / Not claimed counts) on SPL1 | no |
| AV1 Avatars | 715:17676 | yes, existing parts (`/v2/avatars`) | yes (add, edit/replace, delete) | not checked yet | not checked yet | code + unit tests | Hidden tab, Hide, order, usage KPIs (G16) | no |
| BL1 Badges | 724:22165 | yes (`/v2/badges`) | yes | not checked yet | not checked yet | code + unit tests | "last 7 days" per badge (D27); whole catalogue fetched (small table, paged in the browser) | no |
| SPL1 Speakers | 724:22551 | yes (`/v2/speakers`) | yes | not checked yet | not checked yet | code + unit tests | — (audit defect fixed: error state, not "No speakers match") | no |
| SPD1 Speaker page | 724:22986 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| O1 Push to everyone | 707:9538 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| O2 Delivery health | 707:10037 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| CA1 Club announcements | 715:18094 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| BA1 Blocked addresses | 726:21906 | yes (`/v2/delivery`) | yes | not checked yet | not checked yet | code | — | no |
| WT1 WhatsApp templates | 726:22302 | yes (`/v2/delivery?view=templates`) | yes (Check with Meta now) | not checked yet | not checked yet | code | per-template resubmit (G18) | no |
| L1 Leads — board | 707:10541 | yes (`/v2/leads`) | yes (board + table + Mine + Follow-up due, stage moves via today's mover, Import, New lead; lead contact remove now confirms) | not checked yet | not checked yet | code + unit tests | ₹ per stage column and pipeline total (by_stage is counts only); board shows the first 100 by stage, rest in Table | no |
| TR1 Team reports | 715:18518 | yes (`/v2/team-reports`) | yes (3 periods, KPIs, by person/topic/stage, lost reasons, Excel; Teamwork settings deletes now confirm) | not checked yet | not checked yet | code + unit tests | — | no |
| LD1 Lead page | 726:22702 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| TS1 Team settings | 726:23296 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| X1 Person page as Support | 711:11835 | yes | yes (owner actions disabled with the reason; owner picker "Ask … · Write to …", O16) | not checked yet | not checked yet | code + unit tests | owners' names for Support need `owners` on `/admin/ops/me` (not built; Support sees "Ask an owner." until then); waits on deploy: Finance/Content roles (batch 2) | no |
| X2 Home — a section couldn't load | 711:12307 | yes | yes | not checked yet | not checked yet | code + unit tests | — | no |
| X3 My day — nothing due | 711:12624 | yes (`/v2/my-day` empty state) | yes | not checked yet | not checked yet | code + unit tests | — | no |
| RS1 Home at 1280 | 727:22839 | shell only | yes | not checked yet | not checked yet | code | — (Home itself is W6) | no |
| RS2 Home at 1024 | 727:22909 | shell only | yes | not checked yet | not checked yet | code | — (Home itself is W6) | no |
| RS3 Home at 390 | 727:23169 | shell only | yes | not checked yet | not checked yet | code | — (Home itself is W6) | no |
| RS4 Phone — menu open | 727:23251 | yes | yes | not checked yet | not checked yet | code | — | no |
| MO1 Motion & transitions | 727:23529 | no | — | not checked yet | not checked yet | — | see PARITY | no |

Counts (W0–W3 so far): 38 built, 7 in part, 2 old pages patched, 18 not started, 0 pixel-checked, 0 done (of 65). "waits on deploy" = built in backend batch 2 (feat/scale-clubs-v2, not deployed).

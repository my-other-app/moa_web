# Admin redesign — screens

One row per Figma screen (64 + MO1). "built": the v2 screen exists under `/v2` (or its piece, as noted). "working": on real endpoints. "scale": what proves it today (code-only so far: typecheck, lint, unit tests; no browser yet). Pixel columns stay "not checked yet" until the screenshot pass (`npm run e2e -w @moa/admin`, frames in `apps/admin/e2e/frames.ts`). Preview states: `/dc-preview/{sec1, sec1-error, a0-1, a0-2, a0-2-backup, a0-3, a0-4, a0-5, x1, shell}` (dev only).

| Screen | Figma | built | working | pixel light | pixel dark | scale | waits on backend | done |
|---|---|---|---|---|---|---|---|---|
| A0.1 Sign in | 713:12057 | yes | yes | not checked yet | not checked yet | code + unit tests | G20 trust device (O4 yes; box hidden until /auth/token takes it) | no |
| A0.2 Two-factor code | 713:12092 | yes | yes | not checked yet | not checked yet | code + unit tests | G20 trust device | no |
| A0.3 Set up two-factor | 713:12119 | yes | yes | not checked yet | not checked yet | code | — (8 backup codes, not Figma's 10: owner question) | no |
| A0.4 Accept invite | 713:12153 | yes | yes | not checked yet | not checked yet | code + unit tests | inviter name in /admin/invites/check; name field in accept body; 10 vs 12 chars (owner question) | no |
| A0.5 Can't sign in | 713:12183 | yes | partly | not checked yet | not checked yet | code | admin password reset (forgot only serves app accounts; code, not link); Lost both = O5 + G21 | no |
| H1 Home — what needs you | 693:3642 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| K1 ⌘K | 699:3940 | slot only | old palette | not checked yet | not checked yet | — | Actions group + payments search: later wave | no |
| NT1 Bell panel | 718:18746 | slot only | old bell link | not checked yet | not checked yet | — | later wave | no |
| NT2 Notifications — all | 718:19026 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| N1 Support cases — reading a case | 694:2669 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| N2 My day | 703:6935 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| N3 Mail — shared inbox | 703:7933 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| N4 WhatsApp | 704:7565 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| N5 Flagged content | 703:7518 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| CL1 Clubs — Applications | 700:4221 | yes (`/v2/clubs?view=waiting`) | yes | not checked yet | not checked yet | code + unit tests | Checks column + bulk-approve-when-checks-clear (G8); Blocked clubs (D13); Paying view; bulk approve is a loop of single approves | no |
| C1 Club page — application waiting | 696:3170 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| P1 Person page | 695:2902 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| E1 Events | 704:7979 | yes (`/v2/events`) | yes | not checked yet | not checked yet | code + unit tests | Today / Live now / Closed without attendance / With games / Drafts views (D15); Capacity column; search across join (§11.1) | no |
| E2 Event page | 704:8436 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| OR1 Organisations | 715:17215 | yes (`/v2/organisations`) | yes (on `/orgs/admin/list`, never `/orgs/list`) | not checked yet | not checked yet | code + unit tests | clubs / events / followers per org (D16); sort param | no |
| PL1 People | 723:19624 | yes | yes | not checked yet | not checked yet | code + unit tests | 'Signed up this week' view (no joined-since filter); one counts call (D17) | no |
| CLL1 Clubs — all | 723:20106 | yes (`/v2/clubs`) | yes | not checked yet | not checked yet | code + unit tests | Paying view and current-plan column (list has no plan; waiting rows show the plan picked); "Warned 7 Dec" (D13); follower GROUP BY (§11.1) | no |
| OR2 Organisation page | 723:20572 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| CD1 Club web addresses | 723:21076 | yes (`/v2/clubs?view=domains`) | yes | not checked yet | not checked yet | code | "Check all now" loops re-check over the page (G11 one call) | no |
| GM1 Games at events | 723:21528 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| M1 Money — Overview | 697:3414 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| M2 Payments — refund a ticket | 698:3655 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| M3 Plans & subscribers | 705:8196 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| M4 Payouts — record a payout | 705:8701 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| M5 Disputes | 705:9196 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| RV1 Revenue | 724:20704 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| MS1 Payout statement | 724:21293 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| GW1 Club gateways | 724:21754 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| S1 Admins & roles | 700:4717 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| S2 Activity log | 709:10133 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| S3 Jobs | 709:10566 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| S4 Settings — Platform | 709:11085 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| S5 Trash | 709:11591 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| S6 Developers | 711:10995 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| S7 Backups + account menu | 711:11425 | account menu only | yes | not checked yet | not checked yet | code | Backups page is a later wave | no |
| SEC1 My security | 726:23729 | yes | yes | not checked yet | not checked yet | code + unit tests | two-factor-on date and password-changed date not stored | no |
| T1 Topics | 706:8831 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| B1 Badge — award by hand | 706:9472 | old page; revoke now confirms | yes | not checked yet | not checked yet | code | W4 rebuild; revoke takes no reason on the server, so the confirm has none | no |
| SP1 Speakers — duplicates | 706:9947 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| AV1 Avatars | 715:17676 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| BL1 Badges | 724:22165 | yes (`/v2/badges`) | yes | not checked yet | not checked yet | code + unit tests | "last 7 days" per badge (D27); whole catalogue fetched (small table, paged in the browser) | no |
| SPL1 Speakers | 724:22551 | yes (`/v2/speakers`) | yes | not checked yet | not checked yet | code + unit tests | — (audit defect fixed: error state, not "No speakers match") | no |
| SPD1 Speaker page | 724:22986 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| O1 Push to everyone | 707:9538 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| O2 Delivery health | 707:10037 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| CA1 Club announcements | 715:18094 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| BA1 Blocked addresses | 726:21906 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| WT1 WhatsApp templates | 726:22302 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| L1 Leads — board | 707:10541 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| TR1 Team reports | 715:18518 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| LD1 Lead page | 726:22702 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| TS1 Team settings | 726:23296 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| X1 Person page as Support | 711:11835 | yes | yes | not checked yet | not checked yet | code | G13 Finance/Content roles + no-role (O1 yes) | no |
| X2 Home — a section couldn't load | 711:12307 | yes | yes | not checked yet | not checked yet | code + unit tests | — | no |
| X3 My day — nothing due | 711:12624 | no | — | not checked yet | not checked yet | — | see PARITY | no |
| RS1 Home at 1280 | 727:22839 | shell only | yes | not checked yet | not checked yet | code | — (Home itself is W6) | no |
| RS2 Home at 1024 | 727:22909 | shell only | yes | not checked yet | not checked yet | code | — (Home itself is W6) | no |
| RS3 Home at 390 | 727:23169 | shell only | yes | not checked yet | not checked yet | code | — (Home itself is W6) | no |
| RS4 Phone — menu open | 727:23251 | yes | yes | not checked yet | not checked yet | code | — | no |
| MO1 Motion & transitions | 727:23529 | no | — | not checked yet | not checked yet | — | see PARITY | no |

Counts (W0+W1+W2 so far): 18 built in full, 7 in part, 0 pixel-checked, 0 done.

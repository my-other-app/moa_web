# Admin dashboard redesign — parity log

The gap list for the admin redesign, written before any building. It maps every Figma
screen to today's admin code, lists what the design adds, what it leaves out, and
what the backend still has to give. Nothing here is built yet.

Figma: "Admin Dashboard — Redesign" (`HWxdE3fIrxxKkVdZvjIqLF`, page `651:2426`,
Index `734:27203`). 64 screens plus a motion board, each with a "· Dark" twin.
Code: `apps/admin` on `feat/admin-redesign` (from `origin/main` a9b5f25).
Backend: read at `origin/master` d74236f. The on-disk `moa_backend` checkout is
stale (it sits at #67), so every "exists" below was checked with `git show origin/master`.

The bar the owner set: pixel-for-pixel with Figma in light and dark, every screen
fully working (no stubs, no fake data), fast, and built to hold 1 crore users.

Key: **Change** R = restyle only (same data and actions) · L = new layout (same feature,
new arrangement or new sections from data we have) · F = new feature.
**Backend** ✓ = everything the screen shows and does exists · B = needs backend work (see G# / D#).

---

## 1. Screen map

### A0 · Sign in & two-factor (full-screen, outside the shell)

| ID | Node | Today | Change | Backend | What changes · states shown | Actions → API |
|---|---|---|---|---|---|---|
| A0.1 Sign in | 713:12057 | `/login` → `LoginForm` (packages/app-kit) | R | ✓ | Card on grey; Google + email/password; "Forgot password or lost your phone? Get back in" → A0.5; footer "everything you do here is logged" | Google sign-in ✓ · `POST /auth/token` ✓ |
| A0.2 Two-factor code | 713:12092 | `/login` 2FA step (same form) | L | B | Six digit boxes; **"Trust this computer for 30 days"** (G20); backup-code link | `POST /auth/token` with `totp_code` ✓ (backup codes go in the same field ✓) · trust device ✗ |
| A0.3 Set up two-factor | 713:12119 | `/setup-2fa` → `features/ops` `SetupTwoFactor` | R | ✓ | 3 steps, QR, manual key, code, 10 backup codes | `POST /auth/2fa/setup`, `/enable` ✓ |
| A0.4 Accept invite | 713:12153 | `/accept-invite` → `features/admins` `AcceptInvite` | R | ✓ | Role described in words; email locked; name; password "at least 12 characters"; expiry; "next you'll turn on two-factor" | `GET /admin/invites/check`, `POST /admin/invites/accept` ✓ (check the 12-char rule matches the backend) |
| A0.5 Can't sign in | 713:12183 | none | F | B | Three cases: forgot password (Send link), lost phone (backup code), lost both (**Ask an owner**) | `/auth/password/forgot` ✓ · backup code ✓ · ask an owner ✗ (G21) |

### A1 · Shell, Home, ⌘K, notifications

| ID | Node | Today | Change | Backend | What changes · states shown | Actions → API |
|---|---|---|---|---|---|---|
| H1 Home — what needs you | 693:3642 | `/` → `features/analytics` `AdminOverviewV2` (a KPI/analytics page) | F | B | Greeting; 4 KPIs (events today + doors open, check-ins today vs last week, new people today + week, collected today split tickets/plans); **Waiting on the team** list (disputes due, support late, club applications oldest, flagged content, mail + WhatsApp unread, stuck jobs, duplicate speakers) each with its action; **Health** (payments, email delivery %, WhatsApp, app push, club webhooks); **Money this month**; "Platform in numbers" button (today's overview) | `GET /admin/overview` gives events_today, check_ins, new_users, collected (one number) ✓ · waiting-list counts: no single call (G1) · health: none (G2) · split collected ✗ (D1) |
| K1 ⌘K | 699:3940 | `components/command-palette.tsx` (users, clubs, events, orgs, badges via list endpoints) | L | B | Groups Clubs / People / Payments / **Actions** / Go to; ">" for actions only; ⌘Enter opens in a new tab | per-list search ✓ · payments search ✓ (`/payments/admin/list?search`) · one search call ✗ (G3) |
| NT1 Bell panel | 718:18746 | `features/notifications` `NotificationBell` | L | ✓ | Unread / All, kind chips, Mark all read, "See all" | `GET /admin/alerts`, `/unread-count`, `POST /read-all`, `/{id}/read` ✓ |
| NT2 Notifications — all | 718:19026 | `/notifications` → `NotificationsPage` | L | B | Today / Yesterday groups, one action per row (Respond, View job, Review, Open), kind filter, **"Choose what I get"**, "only changes your own bell" | list/read ✓ · per-admin prefs ✗ and per-admin read state ✗ (read state is shared today) (G4) |

### A2 · Needs you

| ID | Node | Today | Change | Backend | What changes · states shown | Actions → API |
|---|---|---|---|---|---|---|
| N1 Support cases — reading a case | 694:2669 | `/teamwork/support` `CasesPage` + `/teamwork/support/[caseId]` `CasePage` | L | B | List and reading pane side by side; tabs Mine / Unassigned / Waiting on them / All open / Resolved; channel + topic filters; reply-due chips; priority/topic/assignee tags; internal note in the thread; **linked payment card**; Reply / Internal note; saved replies; Merge; Turn into a lead; Log a case | `/admin/support/cases` list/get/patch/take/messages/merge/to-lead ✓ · saved replies ✓ · linked payment ✗ (D7) |
| N2 My day | 703:6935 | `/teamwork/my-day` `MyDayPage` | L | B | Overdue / Due today / My open cases; Availability (taking new cases, Go away); **This week** (cases solved, first reply median, follow-ups done, leads moved); Add a follow-up | `GET /admin/teamwork/my-day` ✓ · `PATCH /admin/teams/me` ✓ · `POST/PATCH /admin/follow-ups` ✓ · week stats ✗ (D8) |
| N3 Mail — shared inbox | 703:7933 | `/mail` `PlatformMailPage` (packages/mail-ui) | L | B | Tabs All / admin@ / info@ / developers@ / Sent; **Turn into a case / a lead**; "already a lead" card; Forward / Reply; New email | `/admin/mail/threads…` ✓ · `POST /admin/mail/messages` (new, reply, forward) ✓ · to case / to lead ✗ (G6) · lead match ✗ (D9) |
| N4 WhatsApp | 704:7565 | `/whatsapp` `WhatsAppInboxPage` | L | B | Waiting / All chats / **Wrote STOP**; club + event filters; 24-hour window note; template picker; Open her page; Turn into a case | `/admin/whatsapp/inbox` list/get/read/messages/templates ✓ (OPTED_OUT and WINDOW_CLOSED errors exist) · STOP list filter ✗ (D10) · to case ✗ (G6) |
| N5 Flagged content | 703:7518 | `/reports` `ReportsPage` | L | B | Open / Resolved; type + reason filters; the reported item, reasons, author's history, club moderators' action; Dismiss / **Hide while we check** / Suspend author / Remove | `GET /admin/reports`, `POST /{id}/resolve` with dismiss / remove_content / suspend_author ✓ · hide while checking ✗ · earlier reports, moderator action ✗ (G7, D11) |

### A3 · Platform

| ID | Node | Today | Change | Backend | What changes · states shown | Actions → API |
|---|---|---|---|---|---|---|
| CL1 Clubs — Applications | 700:4221 | `/clubs` `ClubsV2` pending queue | L | B | Tabs Applications / All / Paying / Custom domain problems / Blocked; org filter; **Checks** column; bulk approve only when all checks clear; Create a club | `POST /clubs/{id}/approve`, `/reject` ✓ · bulk approve (client loop today) ✓ · checks ✗ (G8) · Blocked clubs ✗ (D13) |
| C1 Club page — application waiting | 696:3170 | `/clubs/[clubId]` `ClubDetail` | L | B | Approve / Reject…; waiting banner; tabs Overview / Events / Followers / Plan & money / Messaging / Web address / Developer access / Edit / History; application details incl. "why they want a club"; **Checks**; **Similar club** + Compare; "After you approve" | approve/reject ✓ · checks + similar club ✗ (G8) · "why" text: check the sign-up stores it (D12) |
| P1 Person page | 695:2902 | `/users/[userId]` `UserDetail` | L | B | Tabs Overview / Clubs & events / Badges / Payments / Support cases / History; KPIs followed / signed up / came / paid; events with status; their support cases; details; Admin access (Give a role); Owner actions Sign in as / Set password / **Export his data** / Delete; Suspend | `GET /user/admin/{id}` stats ✓ · impersonate ✓ · reset password ✓ · suspend ✓ · delete ✓ · role ✓ · per-person data export ✗ (G9) · cases by person: check `cases?q=` (D14) |
| E1 Events | 704:7979 | `/events` `EventsV2` | L | B | Tabs Coming up / Today / **Live now** / Past / **Closed without attendance** / **With games** / **Drafts**; club, type, paid filters; Export | `/events/admin/list` (search, club, org, category, is_ended, has_fee, sort) ✓ · live / today / drafts / games / no-attendance filters ✗ (D15) |
| E2 Event page | 704:8436 | `/events/[eventId]` `EventDetail` | L | B | Tabs Overview / Guests / Door / Money / Games / Edit / History; KPIs signed up (confirmed, waitlist), ticket money, refunds, page views; **sign-ups per day**; hosts and co-hosts; **guests who need a fix** (bounced email, unknown college, duplicate); Correct / **Hide from discovery** / Delete (disabled with reason); Open in club dashboard | detail, cohosts, registrations ✓ · under-review section ✓ (correct a person) · page views ✓ · hide from discovery ✗ (G10) · sign-ups per day: check `/registration/{id}/analytics` (D15) |
| OR1 Organisations | 715:17215 | `/organizations` `OrgsTable` | R | B | All / Colleges / Companies / Communities / Blocked; type + sort; clubs, events, followers, contact, status; Export; New organisation; Load more | `GET /orgs/list` returns **every row with no auth** (S1) · counts per org ✗ (D16) |
| PL1 People | 723:19624 | `/users` `UsersV2` | R | ✓ | All / Suspended / Club logins / Admins / Signed up this week with counts; type, sign-in filters; Export | `/user/admin/list` ✓ · tab counts: one count call each (D17) |
| CLL1 Clubs — all | 723:20106 | `/clubs` `ClubsV2` | R | ✓ | All / Waiting for checks / Verified / Paying / Web addresses; "Warned 7 Dec" status | `/clubs/admin/list` ✓ · "Warned" status ✗ (D13) |
| OR2 Organisation page | 723:20572 | `/organizations/[orgId]` `OrgDetail` | L | B | Block… / Edit; KPIs clubs (paying), events (this term), followers, **students signed in with a college email**; Clubs / Events tabs; details; Delete → Trash 30 days | `PUT /orgs/block/{id}` ✓ · `/orgs/admin/{id}/analytics` ✓ · college-email count ✗ (D16) |
| CD1 Club web addresses | 723:21076 | `/club-domains` `ClubDomainsList` | R | ✓ | Shown as a tab of Clubs; status + certificate expiry; Re-check, Remove…; **Check all now** | `GET /admin/club-domains`, `POST /{id}/recheck`, `DELETE /{id}` ✓ · check all = loop over recheck or one new call (G11) |
| GM1 Games at events | 723:21528 | `/games` `GamesPage` | R | ✓ | Shown as a tab of Events; date range; KPIs; Hero Cards and Scavenger Hunt stats; per club table; Export | `GET /admin/games/overview` ✓ |

### A4 · Money

| ID | Node | Today | Change | Backend | What changes · states shown | Actions → API |
|---|---|---|---|---|---|---|
| M1 Money — Overview | 697:3414 | none (pieces on `/revenue`, `/subscriptions`, `/payouts`) | F | B | This month / 3 / 12 months; MRR, collected (plans vs credits), owed to clubs + payout run, paying clubs; plan revenue per month; by plan; **Needs action** (disputes, failed charges Retry, clubs in grace, payouts to record); **Where the money is** (held, paid out, Razorpay fees, refunded, disputed) | `/admin/revenue`, `/admin/subscriptions/totals`, `/admin/payouts`, `/admin/disputes` ✓ · Razorpay fees total, disputed held, next payout run ✗ (D18, D20) |
| M2 Payments — refund a ticket | 698:3655 | `/payments` `PaymentsTable` (refund confirm) | L | B | Tabs All / Tickets / Store / Plan charges / Failed / Refunded / Club gateways; refund **drawer** (platform plan payments only, O13): all or part, why, goes back to, reaches in, they're told; the "taken from the club's next payout" line is an approved copy difference (dropped) | `POST /admin/refunds/payments/{id}` with amount + reason ✓ · `GET` preview ✓ · source tabs (ticket/store/plan) ✗ (D19) · "goes back to UPI ••21" ✗ (D19) |
| M3 Plans & subscribers | 705:8196 | `/subscriptions` `SubscriptionsV2` | L | B | Subscribers / Plans / Compare plans / Credit packs; KPIs; **Needs attention** (Retry charge, Email owner, Extend trial); table; Give a plan | `/admin/subscriptions…/retry`, `/extend-grace`, `/cancel`, `PUT …/plan` ✓ · credit packs ✓ (`message_quota`) · extend **trial** ✗, email owner ✗ (G12) |
| M4 Payouts — record a payout | 705:8701 | `/payouts` `PayoutsOverview` | R | B | Owed money / All clubs / Club accounts; Fetch fees from Razorpay; next payout run; record dialog (amount, date, UTR, told by email) | `GET /admin/payouts`, `POST /clubs/{id}`, `/fees/fetch` ✓ · next payout run ✗ (D20) |
| M5 Disputes | 705:9196 | `/disputes` `DisputesPage` | L | ✓ | Need an answer / Waiting on bank / Won / Lost; list + detail side by side; notes; Open in Razorpay | `/admin/disputes`, `/{id}`, `/{id}/notes` ✓ |
| RV1 Revenue | 724:20704 | `/revenue` `RevenuePage` | R | ✓ | 6 / 12 / 24 months; MRR, run rate, collected this year, past due; chart; by plan; renewing in 14 days; charges with Refund… | `/admin/revenue`, `/revenue/charges` ✓ · `POST /admin/refunds/subscription-charges/{id}` ✓ |
| MS1 Payout statement | 724:21293 | `/payouts/[clubId]` `ClubStatement` | R | ✓ | KPIs net / fees-refunds-chargebacks / paid out / owed; payments gross/fee/refunded/net; payouts with Void…; Export CSV | `/admin/payouts/clubs/{id}`, `statement.csv`, `/{id}/void` ✓ |
| GW1 Club gateways | 724:21754 | `/payment-gateways` `GatewaysList` | R | ✓ | Shown as a tab of Payments; status, key, last webhook; Turn off / on | `/admin/payment-gateways`, `/{club}/disable`, `/enable` ✓ |

### A5 · System

| ID | Node | Today | Change | Backend | What changes · states shown | Actions → API |
|---|---|---|---|---|---|---|
| S1 Admins & roles | 700:4717 | `/admins` `AdminsPage` | L | B | Role cards **Owner / Support / Finance / Content / Viewer** with counts; table with two-factor (On / Due by / Invite sent), last active, role select, Remove, Resend; "You can't remove yourself" | `/admin/admins`, `/invite`, `/{id}/resend-invite`, `DELETE` ✓ · role change ✓ · `totp_enabled` ✓ · **Finance and Content roles ✗** (G13) · last active, grace date ✗ (D21) |
| S2 Activity log | 709:10133 | `/activity` `AuditLogTable` | R | B | Search; last N days; anyone; any record; Export | `/admin/audit-log` (days, q, actor, entity, sort) ✓ · export ✗ server-side (G14) |
| S3 Jobs | 709:10566 | `/jobs` `JobsPage` | L | B | KPIs waiting (oldest), running, **stuck**, failed today; Need a look (state, last error, tries x of 5, Retry, Cancel); **Queues** table | `/admin/jobs/items`, retry, cancel ✓ · queue stats and stuck detection ✗ (D22) |
| S4 Settings — Platform | 709:11085 | `/settings` `SettingsPage` | L | B | Side sections Platform / Sign-in & security / Email & WhatsApp / Money / Support desk / Secrets & keys / What's coming; switches; limits with Change; Recent changes | `GET/PUT/DELETE /admin/settings/{key}` ✓ · recent changes from audit `platform_setting.update` ✓ · each switch/limit needs a key that exists (G15) |
| S5 Trash | 709:11591 | `/trash` `TrashTabs` | L | B | Clubs / Events / Organisations / **Badges / Speakers**; deleted by, when, removed-for-good date; Restore / **Delete now…**; "people aren't kept in Trash" | clubs/events/orgs deleted lists + restore ✓ · badges/speakers in trash ✗, purge now ✗, deleted-by ✗ (D23) |
| S6 Developers | 711:10995 | `/integrations`, `/partner-apps`, `/webhooks`, `/docs-links` | L | ✓ | One page with tabs Clubs with access / Partner apps / Webhook health / Docs links; KPIs requests 30 d, errors, live keys, connected apps; Give a club access; Open the docs | `/admin/integrations/clubs`, `/partner-apps…`, `/usage`, `/docs-links`, `/admin/integrations/webhooks` ✓ |
| S7 Backups + account menu | 711:11425 | `BackupsPanel` inside `/security` | L | B | Own page; nightly-backup banner; snapshots with Download / Delete…, pinned; **account menu** (role in words, My security, Appearance, Taking new cases, Sign out) | `/admin/backups` ✓ · nightly status, pin ✗ (D24) · availability `PATCH /admin/teams/me` ✓ |
| SEC1 My security | 726:23729 | `/security` `TwoFactorPanel`, `SessionsPanel` | L | ✓ | Two-factor (on, backup codes left + Make new codes, Turn off); Password (Change); Signed in on (this device, Sign out, Sign out everywhere) | `/auth/2fa…` ✓ · recovery codes remaining + regenerate ✓ · `/auth/sessions` ✓ · `/auth/security/sign-out-others` ✓ · city per session: check (D25) |

### A6 · Catalogue

| ID | Node | Today | Change | Backend | What changes · states shown | Actions → API |
|---|---|---|---|---|---|---|
| T1 Topics | 706:8831 | `/interests` `TopicsManager` | L | B | Drag to reorder; topic rows with emoji, interest chips, followers; side edit panel (name, web address that keeps the old link, emoji); Delete topic…; "where topics show" | `/interests/topics`, `/category/create`, `PUT/DELETE /category/{id}`, `POST /reorder` ✓ · followers per topic ✗, old-slug redirect: check (D26) |
| B1 Badge — award by hand | 706:9472 | `/badges/[badgeId]` `BadgeDetail` | L | ✓ | KPIs total / 7 days / 30 days + 4th tile **Trials ending this week** (O8; links to the list); recently given with Take back; Give by hand (person search with "already has it", Why) | `/badges/admin/{id}/stats`, `/recipients`, `/award`, `DELETE /revoke/{id}` ✓ · trials ending in 7 days count + list ✗ (batch 3, O8) · "why" shown to the person: check award body (D27) |
| SP1 Speakers — duplicates | 706:9947 | `/speakers/duplicates` `DuplicatesPage` | L | ✓ | Side-by-side compare, reason chip, Different people / Skip / Keep right / Keep left, undo for 30 days | `/admin/speakers/duplicates`, `/merge`, `/duplicates/{id}/dismiss`, `/{id}/unmerge` ✓ |
| AV1 Avatars | 715:17676 | `/avatars` `AvatarGrid` | L | B | Shown / Hidden; KPIs using an avatar, most picked, hidden; drag to reorder (first 12 at sign-up); Replace image / Hide | `/user/avatar/list`, `/create`, `/update/{id}`, `/delete/{id}` ✓ · hide, order, usage counts ✗ (G16) |
| BL1 Badges | 724:22165 | `/badges` `BadgesTable` | R | ✓ | All / Automatic / By hand; search; given, last 7 days; New badge | `/badges/admin` ✓ (whole list; small table) · last 7 days: check (D27) |
| SPL1 Speakers | 724:22551 | `/speakers` `SpeakersPage` | R | ✓ | Active / Not claimed / Hidden / Merged; topic, club, city; Export; Merge queue | `/admin/speakers` ✓ |
| SPD1 Speaker page | 724:22986 | `/speakers/[speakerId]` `SpeakerPage` | L | B | KPIs talks, clubs, people reached, rating; talks; history; about; contact per club; Hide / Unmerge / Remove on request; **Make a lead**; Edit profile | `/admin/speakers/{id}`, hide, unmerge, remove-on-request ✓ · make a lead = `POST /admin/leads` prefilled ✓ · people reached, rating ✗ (D29) |

### A7 · Outreach

| ID | Node | Today | Change | Backend | What changes · states shown | Actions → API |
|---|---|---|---|---|---|---|
| O1 Push to everyone | 707:9538 | `/push` `PushPage` | L | B | Title (50), message (150), **opens** (deep link), **send to** with phone count; Send a test to my phone; Review and send; preview; push health (reachable, opened last push, turned off); pushes left today; can't be taken back | `POST /notifications/test/send-all` (a test endpoint) ✓ · firebase status, topic adoption ✓ · audience, deep link, daily limit, opened % ✗ (G17, D30) |
| O2 Delivery health | 707:10037 | none (pieces: `/mail-suppressions`, `/integrations/webhooks`, `/whatsapp-templates`) | F | B | KPIs email delivered % (7 d), blocked addresses, WhatsApp templates approved, club webhooks failing; blocked list with Unblock + Export; templates with Ask Meta again; failing webhooks with Turn off / Tell the club | suppressions list + delete ✓ · webhooks health ✓ · templates list ✓ · delivered % ✗, ask Meta again ✗, tell the club ✗ (G18, D31) |
| CA1 Club announcements | 715:18094 | `/announcements` `NotificationLog` | L | B | Last 7 days / Reported / Big sends; club + range; KPIs sent, reached, opened, clubs at their limit; reported marker; "Open in Flagged content" | `GET /admin/notifications` ✓ (heavy GROUP BY, S2) · opened %, reported, at-limit ✗ (D32) |
| BA1 Blocked addresses | 726:21906 | `/mail-suppressions` `SuppressionsPage` | R | ✓ | Tab of Delivery health; reason filter; provider's words; Unblock… | `/admin/mail/suppressions`, `DELETE /{email}` ✓ · provider text: check (D31) |
| WT1 WhatsApp templates | 726:22302 | `/whatsapp-templates` `TemplatesPage` | R | B | Tab of Delivery health; category, language, Meta status, quality; Ask Meta again | `GET /admin/whatsapp/templates` ✓ · refresh from Meta ✗ (G18) |

### A8 · Sales

| ID | Node | Today | Change | Backend | What changes · states shown | Actions → API |
|---|---|---|---|---|---|---|
| L1 Leads — board | 707:10541 | `/teamwork/leads` `LeadsPage` (board + table) | R | ✓ | Board / Table / Mine / Follow-up due; stage columns with ₹ totals; Import; New lead | `/admin/leads`, `/leads/import` ✓ |
| TR1 Team reports | 715:18518 | `/teamwork/reports` | R | ✓ | This / last / 3 months; first reply, solved, leads won, pipeline; by person, by topic, by stage, lost reasons; Export to Excel; Team settings | `/admin/teamwork/reports` ✓ |
| LD1 Lead page | 726:22702 | `/teamwork/leads/[leadId]` `LeadPage` | L | B | Stage chips; Merge…; Log a call; next follow-up Done; timeline; files; details; contacts Add; **"Already an organisation" Open** | `/admin/leads/{id}`, merge, contacts, activities, files, follow-ups ✓ · org match ✗ (D35) |
| TS1 Team settings | 726:23296 | `/teamwork/settings` | L | B | Side sections Teams / Topics and rules / Saved replies / Help answers / Lost reasons / Desk settings; saved-reply usage counts | `/admin/teams…`, `/support/topics…`, `/saved-replies…`, `/help-answers…`, `/leads/lost-reasons…`, `/support/settings` ✓ · usage counts ✗ (D33) |

### A9 · Roles, errors, empty states

| ID | Node | Today | Change | Backend | What changes · states shown | Actions → API |
|---|---|---|---|---|---|---|
| X1 Person page as Support | 711:11835 | `useCan()` hides controls | F | B | Sales and System groups **hidden** for Support; owner actions shown **disabled** with "Ask an owner — names. Your role, Support, can …" | `GET /admin/ops/me` ✓ · role names from `/admin/admins` ✓ · roles beyond viewer/support/owner ✗ (G13) |
| X2 Home — a section couldn't load | 711:12307 | `(dashboard)/error.tsx` (whole page) | F | ✓ | One panel fails, the rest stays; "Couldn't load", reference code, Try again | frontend only (reference = Sentry event id) |
| X3 My day — nothing due | 711:12624 | `MyDayPage` empty | R | ✓ | "Nothing due today" + Unassigned cases chip | frontend only |

### A10 · Responsive & motion

| ID | Node | Today | Change | Backend | What changes |
|---|---|---|---|---|---|
| RS1 Home at 1280 | 727:22839 | none | F | ✓ | Same layout, narrower |
| RS2 Home at 1024 | 727:22909 | none | F | ✓ | Sidebar folds to an icon rail (with a dot for Needs you) |
| RS3 Home at 390 | 727:23169 | none | F | ✓ | Phone Home: menu, search, bell; KPIs 2×2; waiting list without actions; Health and Money dropped |
| RS4 Phone — menu open | 727:23251 | none | F | ✓ | Sidebar as a left drawer over a scrim |
| MO1 Motion & transitions | 727:23529 | none | F | ✓ | See §8.3 |

The Index frame (734:27203) is navigation only.

---

## 2. Current routes and pages with no frame

Each keeps working at its old route until it has a frame or a decision.

| # | Current route / page | What it does | Where it should live |
|---|---|---|---|
| G40 | `/` `AdminOverviewV2` (platform KPIs, doors, networking, export) | Today's home | Behind H1's **"Platform in numbers"** button → `/platform`. Needs a frame (owner decision O2) |
| G41 | `/integrations/partner-apps`, `/integrations/webhooks`, `/integrations/docs-links` | Partner apps, webhook health, docs links | Tabs of **System › Developers** (S6 draws only "Clubs with access"); webhook failures also on Delivery health (O2). Restyle with S6's table look |
| G42 | `/mail-suppressions` | Blocked addresses | **Outreach › Delivery health › Blocked addresses** (BA1) |
| G43 | `/whatsapp-templates` | Platform WA templates | **Outreach › Delivery health › WhatsApp templates** (WT1) |
| G44 | `/interests` | Topics and interests | **Catalogue › Topics** (T1). Interest edit dialogs (inside a topic) have no frame — keep today's dialogs restyled |
| G45 | `/reports` | Reports users filed | **Needs you › Flagged content** (N5) |
| G46 | `/announcements` | Sent-notification log | **Outreach › Club announcements** (CA1) |
| G47 | `/club-domains`, `/payment-gateways`, `/games` | — | Tabs: Clubs › Web addresses (CD1), Payments › Club gateways (GW1), Events › Games (GM1) |
| G48 | `/clubs` WhatsApp fallbacks card, club-detail mailbox, WhatsApp, messages and credits panels (`club-messages-panel`) | Club messaging admin | **Club page › Messaging** tab — no frame. Keep as is, restyled |
| G49 | Club page tabs Events, Followers, Plan & money, Web address, Developer access, Edit, History | — | Only Overview is drawn (C1). Build from C1's panel pattern; needs frames for Plan & money and Edit |
| G50 | Person tabs Clubs & events, Badges, Payments, Support cases, History; `user-drawer` | — | Only Overview drawn (P1). Lists in the E1 table style |
| G51 | Event tabs Guests, Door, Money, Games, Edit, History; winner, cohosts | — | Only Overview drawn (E2) |
| G52 | Create-club wizard (`create-club`) | Makes a club for someone | Opened by "Create a club" (CL1); no frame. Keep the wizard restyled |
| G53 | New badge, new org, new lead, give a plan, give club access, add admin dialogs | Create forms | Buttons are drawn, forms are not. Use the record-payout dialog (M4) as the pattern |
| G54 | Plans tab, Compare tab, Credit packs tab, plan editor (`plans-tab`) | Plan catalogue | Tabs on M3; only Subscribers drawn |
| G55 | Payouts "All clubs" and "Club accounts" tabs | — | Tabs on M4; not drawn |
| G56 | Revenue backfill | Maintenance action | Keep under Revenue's ⋯ menu; owner-only |
| G57 | Leads table view, lead import | — | L1 draws Board only; Table uses the shared table |
| G58 | Team settings other sections (Teams, Topics and rules, Help answers, Lost reasons) | — | Only Saved replies + Desk drawn |
| G59 | Settings sections other than Platform | — | Only Platform drawn; G15 |
| G60 | Ops banners (two-factor grace, maintenance) | `ops-banners.tsx` | No frame. Put in the top bar's slot, same style as X2's banner |
| G61 | Saved views and view chips (`saved-views.tsx`) | Users, payments… | Not in the design. Keep as chips after the tab row, or drop (owner O9) |
| G62 | Discover admin (`/admin/discover`), slugs admin, guest merge (`/admin/users/merge-guests`), profiles admin | Backend admin tools | Not surfaced in today's UI either; no action |
| G63 | `not-found` page | none today | Needs a page; use X2's card |
| G64 | Loading skeletons, offline banner, whole-page error | partly today | Not drawn; reuse clubs `DcSkeletonPage`, `DcOfflineBanner`, `DcErrorState` |

---

## 3. Gaps — features the design shows that the product lacks

| # | Feature | Screens | Backend today (origin/master) | Work |
|---|---|---|---|---|
| G1 | **"What needs you" home**: one call returning every waiting count with its due/oldest | H1, RS3, sidebar "Needs you 26" | `GET /admin/moderation-queue` (clubs pending + unreconciled events), `/teamwork/badge`, `/admin/alerts/unread-count`, disputes, reports, jobs lists exist separately | **needs backend**: `GET /admin/needs-you` (cached 30 s) |
| G2 | **Platform health** panel (payments, email delivered today, WhatsApp, push sent, webhooks failing) | H1, O2 | pieces: `/payments/admin/totals`, firebase status, webhook health, WA templates | **needs backend**: `GET /admin/health` |
| G3 | **Global search** (clubs, people, payments, actions) | K1 | per-list search only | frontend can fan out today; **needs backend** `GET /admin/search` for speed at scale |
| G4 | **Per-admin notifications** (own read state, "Choose what I get") | NT1, NT2 | alerts read state is shared; delivery set in env | **needs backend** |
| G5 | **My day weekly stats** | N2 | my-day returns items, not weekly figures | **needs backend** (D8) |
| G6 | **Turn mail / WhatsApp into a case or lead** | N3, N4 | cases have `to-lead`; mail and WA have no link to cases | **needs backend** |
| G7 | **Hide while we check**, announcements as reportable items, warn / pause a club's pushes | N5, CA1 | actions are dismiss / remove_content / suspend_author; targets thread/comment/user/club/profile | **needs backend** |
| G8 | **Club application checks** (email confirmed, known organisation, web address free, similar name) + "similar club" | CL1, C1 | approve/reject only | **needs backend** |
| G9 | **Export one person's data** (everything we hold) | P1 | list CSV only | **needs backend** (stream export, Part E #3) |
| G10 | **Hide an event from discovery** | E2 | no flag | **needs backend** |
| G11 | **Check all web addresses now** | CD1 | per-domain recheck | frontend loop is fine for 23 rows; backend job later |
| G12 | **Extend trial**, **Email owner** from Needs attention | M3 | extend-grace, retry, cancel | **needs backend** |
| G13 | **Finance and Content roles**; role-based nav (hide whole groups) | S1, X1, A0.4 | roles viewer/support/owner; capabilities `manage_money`, `manage_content` already exist | **needs backend** (enum + map + migration) + frontend nav rules |
| G14 | **Activity log export** | S2 | none | **needs backend** (stream export) |
| G15 | **Settings switches and limits** as drawn (new clubs need approval, paid events, waitlists, pushes per day, free event size, refund window) | S4 | generic key store | check each key exists; **needs backend** for missing ones |
| G16 | **Avatar hide + order + usage** | AV1 | CRUD only | **needs backend** |
| G17 | **Push composer**: audience with count, deep link, daily limit, test to me, opened % | O1 | test send-all endpoint | **needs backend** (a real broadcast endpoint, rate-limited and logged) |
| G18 | **Delivery health**: delivered %, ask Meta again, tell the club | O2, WT1 | suppressions, webhook health, template list | **needs backend** |
| G19 | **Money overview** page | M1 | pieces exist | frontend first; fees/held/next run need backend (D18, D20) |
| G20 | **Trust this computer 30 days** | A0.2 | none | **needs backend**; owner decision O4 |
| G21 | **"Lost both" → ask an owner** to turn off someone's two-factor | A0.5 | no admin-reset of another admin's 2FA | **needs backend** |
| G22 | **Section-level errors** with a reference | X2 | — | frontend only |
| G23 | **Role-limit display** (disabled + reason + who can) | X1 | — | frontend only (uses `/admin/ops/me` + admins list) |
| G24 | **Bell panel** redesign | NT1 | exists | frontend only |
| G25 | **⌘K actions** ("Give a plan to…", "Open … support cases") | K1 | actions call existing endpoints | frontend only |
| G26 | **Phone layout** (390) and **icon rail** (1024) | RS2–RS4 | — | frontend only; only Home is drawn at 390 (O7) |
| G27 | **Account menu** with availability toggle | S7 | `PATCH /admin/teams/me` | frontend only |
| G28 | **Trash for badges and speakers**, Delete now, deleted-by | S5 | clubs/events/orgs only | **needs backend** |
| G29 | **Jobs queue stats and stuck detection** | S3, H1 | items list, retry, cancel | **needs backend** |
| G30 | Design fix: B1's 4th KPI "Collected today · Tickets ₹39,700 · plans ₹8,500" is copied from Home | B1 | — | O8 decided: tile = Trials ending this week (count, links to the list); waits on batch 3 |
| G31 | Design fix: TS1 highlights "Team reports" in the sidebar while on Team settings; Team settings has no nav item | TS1 | — | ask design |

---

## 4. Data the design shows that no API returns

| # | Where | What |
|---|---|---|
| D1 | H1, B1 | Collected today split into tickets vs plans |
| D2 | H1 | Check-ins today vs the same weekday last week |
| D3 | H1 | Health states (G2) |
| D4 | H1 | Waiting counts with "due" / "oldest" (G1) |
| D5 | Sidebar | "Needs you 26" total and per-item counts |
| D6 | NT2 | Per-admin unread state |
| D7 | N1 | The payment linked to a case |
| D8 | N2 | This week: cases solved, first reply median, follow-ups done x of y, leads moved |
| D9 | N3 | "Already a lead" match for the sender |
| D10 | N4 | Wrote STOP list; window end time per chat |
| D11 | N5 | Author's earlier reports; club moderators' action and when told |
| D12 | C1 | "Why they want a club" text; team invited at sign-up |
| D13 | CL1, CLL1 | Club "Warned" and "Blocked" states; custom-domain-problem count |
| D14 | P1 | Support cases for one person (check `cases?q=` by email) |
| D15 | E1, E2 | Live now / today / drafts / with games / closed without attendance filters; sign-ups per day; refunds count this week |
| D16 | OR1, OR2 | Events and followers per organisation; students signed in with a college email |
| D17 | PL1 | Counts per tab (suspended, club logins, admins, this week) |
| D18 | M1 | Razorpay fees total, disputed money held back, paid out this month — un-skipped (PAYOUTS REVERSED, 8 Dec): backend batch 7; frontend wired optional (`held`, `next_run`, statement `next_run_on`), waits on deploy |
| D19 | M2 | Payment source (ticket / store / plan / credits); refund method ("UPI ••21"); clawback from next payout: BACK for platform-gateway clubs (PAYOUTS REVERSED, 8 Dec; ticket Refund… on `gateway: "platform"` rows, drawer line wired) |
| D20 | M1, M4 | Next payout run date — un-skipped (PAYOUTS REVERSED, 8 Dec): backend batch 7; frontend wired optional (`held`, `next_run`, statement `next_run_on`), waits on deploy |
| D21 | S1 | Last active per admin; two-factor grace date per admin |
| D22 | S3, H1 | Waiting / running / stuck / failed-today counts; per-queue table; tries x of 5 |
| D23 | S5 | Deleted by; removed-for-good date |
| D24 | S7 | Nightly backup status and size; pinned snapshots |
| D25 | SEC1 | City per session |
| D26 | T1 | Followers per topic; old web address kept working |
| D27 | B1, BL1 | Given in the last 7 / 30 days; the "why" shown to the person |
| D28 | AV1 | People using each avatar; hidden flag; order |
| D29 | SPD1 | People reached (checked in to their talks); rating |
| D30 | O1 | Phones reachable, opened last push %, turned off this month, pushes left today |
| D31 | O2, BA1, WT1 | Email delivered % (7 days); provider's message per blocked address; template quality |
| D32 | CA1 | Opened % per send; reported count per send; clubs at their daily limit |
| D33 | TS1 | Saved-reply usage this month |
| D34 | S6 | Requests per minute per club (usage gives requests per day) |
| D35 | LD1 | Lead ↔ existing organisation match |

Rule: a tile with no data is not shipped with a placeholder. Until its D# lands it is
left out or replaced by a figure we do have, and this table says which.

---

### 4.1 P1 data (asked of the backend, 9 Dec; wired optional)
- `GET /user/admin/{id}` `stats`: `events_upcoming` ("2 coming up"), `events_past` ("73% of past events" = came / past), `payments_count` + `payments_refunded` ("3 payments · 1 refunded", Payments tab count), `latest_follow {name, at}` ("Latest: Kayal Labs, 2 Dec").
- `GET /user/admin/{id}/events` rows: `is_attended` (Came / No-show) and `is_refunded` (Cancelled · refunded), plus the event's `status` (cancelled).
- Without them the captions are left out and the tags fall back to Signed up / Came.
- Product calls (P1): the phone shows masked ("+91 98••• ••210"); "Sign in as…" opens a dialog that says only club accounts can be opened (the hand-off lands on the clubs dashboard); "More actions" holds Copy person ID / Copy email / See history; "Give a role" opens Admins & roles with the email.

### 4.2 E2 data (asked of the backend, 9 Dec; wired optional, names are PROPOSED: adjust to the real contract)
- `GET /events/info/{id}` gains `confirmed_count`, `waitlist_count` ("389 confirmed · 23 on waitlist"), `refunds {count, amount, this_week}` (the Refunds KPI; D15's refunds-this-week is platform-wide), `payments_to` (platform → "Held for the club"), `hosts [{club_id, name, role host|cohost, plan, verified, can_see_guests}]`.
- `GET /events/admin/{id}/guest-fixes` → `{items: [{kind: bounced_email|unknown_college|duplicate, registration_id, name, email, college, guests}], total}` ("Guests who need a fix"; the panel stays away on a server without it).
- D15 `signups-by-day?days=14` drives the chart (bars all in the chart colour, as Figma).
- Product calls (E2): "Open in club dashboard" opens the clubs dashboard's event page in a new tab (the admin signs in there or uses Sign in as); Delete is off while guests hold tickets ("Cancel it from the club dashboard…"); Money / Games tabs link to the payout statement and Games at events (G51 has no frame); Correct / Fix buttons open the Guests tab's review list.

## 5. Behaviour to keep (the frames leave these out)

- **Confirm dialogs**: the shared `ConfirmAction` with a reason box of at least 3 characters
  (`features/ops/components/confirm-action.tsx`), used for admins, backups, badge delete, domains,
  club detail, create-club, event detail, docs links, partner apps, topics/interests, jobs, org
  detail, gateways, refunds, statements, push, speaker merge/remove, plan withdraw, suppressions,
  impersonate, suspend, delete user, set password.
- **Reasons required** for club reject, refunds, give plan, partner apps, disputes, report resolve,
  lead lost, payouts, credits, speaker duplicates. Every one lands in the audit log.
- **Exports** (CSV + xlsx): overview, users, user detail, events, under-review guests, orgs, payments,
  integrations clubs, partner apps, webhooks, speakers, support cases, leads (+ import), team
  reports, payout statement, backups.
- **Two-factor**: the dashboard layout sends an admin with no 2FA past grace to `/setup-2fa`;
  `two-factor-watch.tsx` does the same on any 403 `ADMIN_2FA_REQUIRED`; the grace and maintenance
  banners (`ops-banners.tsx`).
- **Server role check** in `(dashboard)/layout.tsx` (admins only); `useCan()` hides controls; the
  server enforces with `requires(cap)` and answers 403 `INSUFFICIENT_ADMIN_ROLE`. An admin with no
  role set counts as owner (backend `role_of`) — keep, or migrate them (O1).
- **Feature probes**: nav items appear only when `/admin/ops/me` lists the feature or the endpoint
  answers (`nav-items.ts`, `OpsGate`, `TeamworkGate`, `SpeakersGate`, `IntegrationsGate`).
- **Undo toasts** (payments, credits, speakers, subscriptions, docs links, notifications) and Trash restore.
- **Bulk approve** on clubs; selection on users and disputes; saved views.
- **Impersonation** with confirm and audit; **reset password** gives a one-time password.
- **Theme**: Light / Dark / System (MO1 says the switch is instant, no fade).
- **Bell polling** for the unread count (move to SSE, Part E #7).
- **Gateway proxy** `/api/gateway/[...path]` and the CSP report route.

### Known defects to fix during the rebuild

| Defect | Where today | Fix |
|---|---|---|
| Two-factor shows "Off" when its status fails to load | `features/security/components/two-factor-panel.tsx:38, 48, 63` | error state, never a default |
| Subscriptions shows ₹0 or "Nothing is gated yet" on error | `subscriptions-v2.tsx:105, 152–198` | per-tile error |
| Plans and Compare show empty on error | `compare-tab.tsx:27/32`, `plans-tab.tsx:98, 630` | error state |
| Speakers shows "No speakers match" on error | `speakers-page.tsx:51, 153` | error state |
| No confirm: Teamwork settings deletes | `features/teamwork/components/settings-page.tsx:313, 391, 482, 522` | confirm |
| No confirm: lead contact remove | `lead-page.tsx` ~230 | confirm |
| No confirm: badge revoke | `badge-detail.tsx:145` | confirm with reason |
| No confirm: admin role change | `user-admin-controls.tsx:189` | confirm |
| No confirm: club message limits reset | `club-messages-panel.tsx:188` | confirm |
| Tag remove race — it is on **support cases**, not leads (lead tags are a text field) | `case-page.tsx:33, 43` (builds the new list from the cached case) | server add/remove-one or optimistic update + disable while pending |
| One spinner for every session's Revoke | `sessions-panel.tsx:104, 107` | per-row pending |
| `global-error` is light only | `app/global-error.tsx` (hard-coded `#f6f7f9`, `#1e1e2e`) | read the theme class; tokens |

Rule from the clubs bar: **a failed query never renders as empty or zero.**

---

## 6. Navigation — old vs new

| New group › item | Today | Note |
|---|---|---|
| **Home** | Platform › Overview | New content (H1); old overview → "Platform in numbers" (G40) |
| **Needs you** (total badge) › My day | Team work › My day | moved |
| › Support cases | Team work › Support | moved |
| › Mail | Comms › Mail | moved |
| › WhatsApp | Comms › WhatsApp | moved |
| › Flagged content | Comms › Reports | renamed |
| **Platform** › People | Platform › Users | renamed |
| › Clubs (tabs: Applications, All, Paying, Web addresses, Blocked) | Platform › Clubs + Club domains | domains become a tab |
| › Organisations | Platform › Organisations | — |
| › Events (tab: Games) | Platform › Events + Games | games become a tab |
| — | Platform › Integrations | → System › Developers |
| **Money** › Overview (Revenue inside) | Money › Revenue | new overview page; Revenue opened from it (RV1 breadcrumb Money › Overview › Revenue) |
| › Payments (tab: Club gateways) | Money › Payments + Club gateways | gateways become a tab |
| › Plans & subscribers | Money › Subscriptions | renamed |
| › Payouts | Money › Payouts | — |
| › Disputes | Money › Disputes | — |
| **Catalogue** › Topics | Catalogue › Topics (`/interests`) | — |
| › Badges | Catalogue › Badges | — |
| › Speakers | Catalogue › Speakers | — |
| › Avatars | Catalogue › Avatars | — |
| **Outreach** › Push to everyone | Comms › Push | moved |
| › Club announcements | Comms › Announcements | renamed |
| › Delivery health (tabs: Blocked addresses, WhatsApp templates) | Comms › Mail suppressions + WhatsApp templates | merged |
| — | Comms › Notifications | → the bell + `/notifications` (NT2), no nav item |
| — | Comms › Activity | → System › Activity log |
| **Sales** › Leads | Team work › Leads | moved |
| › Team reports (Team settings from its button) | Team work › Team reports + Team settings | settings lose their item (G31) |
| **System** › Admins & roles | System › Admins | — |
| › Activity log | Comms › Activity | moved |
| › Jobs | System › Jobs | — |
| › Developers | Platform › Integrations | moved |
| › Backups | inside System › Security | own page |
| › Trash | System › Trash | — |
| › Settings | System › Settings | — |
| Account menu › My security | System › Security | out of the nav into the account menu |

Today 6 groups / 37 items, always expanded, gated by feature. New: Home + 7 groups / 31 items,
one group open at a time, groups hidden by role (X1: Support sees no Sales or System) **and**
still gated by feature probes.

---

## 7. Size and order

### 7.1 Counts (64 screens + motion board)

| | Screens | IDs |
|---|---|---|
| Restyle only (R) | 20 | A0.1, A0.3, A0.4, PL1, CLL1, CD1, GM1, RV1, MS1, GW1, BL1, SPL1, BA1, L1, TR1, X3 · plus OR1, M4, S2, WT1, which look the same but need backend |
| New layout (L) | 34 | A0.2, K1, NT1, NT2, N1–N5, CL1, C1, P1, E1, E2, OR2, M2, M3, M5, S1, S3–S7, SEC1, T1, B1, SP1, AV1, SPD1, O1, CA1, LD1, TS1 |
| New feature (F) | 10 | A0.5, H1, M1, O2, X1, X2, RS1–RS4 (+ the MO1 motion board) |
| **Needs backend (any part)** | 37 | A0.2, A0.5, H1, K1, NT2, N1–N5, CL1, C1, P1, E1, E2, OR1, OR2, M1–M4, S1–S5, S7, T1, AV1, SPD1, O1, O2, CA1, WT1, LD1, TS1, X1 |
| Frontend only | 27 | the rest |

### 7.2 Brand-new features

Frontend only: section errors (G22), role-limit display (G23), bell panel (G24), ⌘K actions
(G25), icon rail + phone layout (G26), account menu (G27), Money overview from existing data (G19 part).
Need backend: needs-you aggregate (G1), health (G2), search (G3), per-admin notifications (G4),
my-day week stats (G5), mail/WA → case (G6), moderation extras (G7), application checks (G8),
person export (G9), hide event (G10), extend trial + email owner (G12), Finance/Content roles
(G13), audit export (G14), settings keys (G15), avatar hide/order (G16), real push broadcast
(G17), delivery health (G18), trust device (G20), owner resets 2FA (G21), trash for badges and
speakers (G28), job queue stats (G29).

### 7.3 Waves

| Wave | What | Why first |
|---|---|---|
| W0 Foundations | Move clubs `dc` tokens + generic primitives into a shared package (§9); reconcile tokens (§8.1); load DM Sans; admin `/v2` route group, shell (sidebar groups, icon rail, phone drawer), top bar, account menu, bell shell, ⌘K shell; states; confirm; toasts; Part E data layer + server table; preview route + fixtures + screenshot harness | Everything else stands on it (same as clubs) |
| W1 Access | A0.1–A0.4, SEC1, S1 (as far as today's roles allow), X1 rules | Security first; small |
| W2 Restyle lists | PL1, CLL1, CD1, E1 (existing filters), OR1 (after S1 fix), GM1, BL1, SPL1, SP1, AV1 (existing parts), S2, S5, S7, BA1, WT1, GW1, MS1, RV1, M4, M5, L1, TR1 | Cheap, shows progress; proves the table + pixel loop |
| W3 Needs you | N1–N5, N2/X3, NT1, NT2 (frontend parts) | The team's daily work |
| W4 Detail pages | P1, C1/CL1, E2, OR2, SPD1, LD1, B1, T1, TS1, S4, S3, S6 | Use the panel patterns from W3 |
| W5 Money + Outreach | M1, M2, M3, O1, O2, CA1 | Most backend-dependent |
| W6 Home + switch | H1, RS1–RS4, K1 search, motion pass, dark pass, remove old routes | Home needs G1/G2 |

Backend runs beside W1–W5 in this order: S1/S2 scale fixes → G13 roles → G1/G2 → G4 → G6/G7 → G8 → G12/G17/G18 → the rest.

### 7.4 What can be shared with the clubs redesign

From `apps/clubs/src/dc` (worktree `clubs-redesign`):
- **Tokens** (`dc.css`): same Figma variable collection — share (with the additions in §8.1).
- **Generic primitives** (only depend on `@moa/ui` and `next/link`): `ui/primitives.tsx` (Button,
  IconButton, Select, Avatar, StatusBadge, Tag, Panel, PanelHeader, KpiCard, DataBar, FunnelStep,
  AllClear, Eyebrow, PageHeader), `ui/controls.tsx` (Tabs, Segmented, SearchField, EmptyState,
  DateTile, Pager), `ui/blocks.tsx` (Bars, Axis, BarRow, CheckRow, List), `ui/form.tsx`,
  `ui/motion.tsx`, `ui/states.tsx`, `shell/offline-banner.tsx` — share as is.
- **Shell** (`dc-shell.tsx`, `dc-bell.tsx`, `dc-search.tsx`, `dc-help.tsx`): imports club features —
  reuse the layout and motion, take the nav config, bell source and search source as props.
- **Preview + fixtures** (`dc/preview/dc-preview.tsx`, `fixtures.ts`): copy the pattern.
- **Part E of `docs/clubs-redesign/QUALITY_BAR_SCALE.md`** (commit 28e5f21): paged-list data layer,
  server table, streamed export, bulk job runner, confirm dialog, states, SSE hook, query-key rules —
  build once, use in admin from W0.

### 7.5 Decisions only the owner can make

| # | Decision |
|---|---|
| O1 | Add **Finance** and **Content** roles (backend change), and what happens to admins with no role (today they count as owner) |
| O2 | **Decided 8 Dec:** drop the old analytics overview (no frame needed). (was: Keep today's analytics overview as "Platform in numbers" (needs a frame) or drop it) |
| O3 | **Decided 8 Dec:** Team settings under Sales, as drawn. (was: Team settings: under Sales (as drawn) or Settings › Support desk (S4 has both)) |
| O4 | "Trust this computer for 30 days" — weakens two-factor; yes / no |
| O5 | "Lost both" → another owner turns off two-factor: who may, and what proof |
| O6 | **Decided 8 Dec:** add 'Hide while we check' and warn/pause a club's pushes for a set time; NO user reporting of club pushes. (was: Moderation: add "Hide while we check", make club pushes reportable, warn/pause a club's pushes) |
| O7 | **Decided 8 Dec:** phone = Home + Needs you only. (was: Phone: only Home is drawn at 390. Phone versions of every page, or Home + Needs you only) |
| O8 | **Decided 8 Dec:** B1's 4th tile = **Trials ending this week**: count of club trials ending in the next 7 days, linking to that list. Count + list come in backend batch 3 |
| O9 | **Decided 8 Dec:** keep saved views. (was: Saved views (today on lists) — keep or drop) |
| O10 | **Decided 8 Dec:** both in scope: per-person export (DPDP) + hide event from discovery. (was: Per-person data export (DPDP) and hide-event-from-discovery: in scope?) |
| O11 | **Decided 8 Dec:** new 'Extend trial' action, separate from extend grace. (was: Extend **trial** as a new action, or reuse extend **grace**) |
| O12 | **Decided 8 Dec:** add Warned (visible note, club still works) and Blocked (pages hidden, no new events, reversible, audited). (was: Club "Warned" / "Blocked" states — new moderation states or not) |
| O13 | **Decided 8 Dec:** no clawback. Ticket refunds go through the club's own Razorpay; admin refunds cover only platform plan payments. The "taken from the club's next payout" line is dropped (approved copy difference) **Reversed 8 Dec (owner):** platform-gateway clubs are paid out by the platform, so ticket refunds on those payments come back with the "taken from the club's next payout" line. |
| O14 | Font: the design uses **DM Sans**; admin uses Inter today and clubs v2 never loads DM Sans (falls back to the system font). Load DM Sans in both? |
| O15 | Switch-over: new admin at `/v2` beside the old one and switch per section, or all at once |
| O16 | **Decided 8 Dec (later):** in "Ask an owner", Support-role admins **see the owners' names and pick whom to ask** (X1). Built: `RoleReason` names the owners and an "Ask [owner] · Write to …" picker under it. Support can't read `/admin/admins` (System), so the names need `owners: [{id, name, email}]` on `GET /admin/ops/me` for every role (**backend, not built**); until then Support sees "Ask an owner." with no names |

| O17 | **Decided 8 Dec (later):** Payments **Tickets vs Store: split each payment**. The ticket part shows under Tickets and the merch part under Store, as two amounts from one payment (one row in All). **Needs backend** (proposed contract: `/payments/admin/list?source=tickets\|store\|plan` and each row `parts: {tickets, store}` in rupees); FE waits on backend |
| O18 | **Decided 8 Dec (later):** S4 settings: **"free event size"** = the most places a free-plan club may open per event; **"refund window"** = how many days after an event a club may still refund. Both **need backend** (proposed keys `free_event_max_places` int, `refund_window_days` int on `/admin/settings`); S4 shows them as "waits on backend" until the keys exist |

### 7.6 Owner questions raised while building W4/W5 (safest default in use)

| # | Question | Default built |
|---|---|---|
| Q-ask | **Decided 9 Dec:** "Ask an owner" goes to the chosen owner's **admin bell plus an email, linked to the case** (backend batch 4 item A: `POST /admin/support/cases/{id}/ask-owner`, owners on `/admin/ops/me`). | Built: on a case page the picker posts ask-owner; elsewhere (no case) and on an older server, a `mailto:` to the picked owner |
| Q-refund | **Decided 9 Dec:** **no admin ticket refunds**; clubs refund their own (batch 4 item H: setting `admin_ticket_refunds` default off, 403 CLUBS_REFUND). | Built: admins refund plan charges and credit packs only |
| Q-push | **Decided 9 Dec:** a real push to everyone needs the **typed word SEND**; the server requires `confirm: "SEND"` (batch 4 item B, 422 CONFIRM_REQUIRED). | Built: typed SEND confirm after the dry run |

**Owner decisions of 9 Dec (recorded here):**
- No admin ticket refunds; clubs refund their own (Q-refund, batch 4 H).
- Push to everyone needs a typed SEND; the backend requires `confirm: "SEND"` (Q-push, batch 4 B).
- "Ask an owner" = the chosen owner's admin bell + email, linked to the case (Q-ask, batch 4 A).
- ~~**Approved difference:** drop the **Fees held**, **Payouts** and **Next payout run** tiles~~ — **withdrawn 8 Dec (PAYOUTS REVERSED)**: the platform pays out clubs without their own keys (per event, 7 days after it ends), so the tiles are back (M1, M4, MS1), wired to batch 7.
- Tickets vs Store: **split each payment** (O17; batch 4 item 2: `source=ticket|store`, `sums`, `ticket_amount` / `merch_amount`).
- Settings: **free event size** and **refund window** (O18; batch 4 item 3: `free_event_size`, `refund_window_days`).

### 7.7 Owner questions raised while finishing (safest default in use)

| # | Question | Default built |
|---|---|---|
| Q-tiles | The approved difference drops "Fees held", "Payouts" and "Next payout run". On M1 I read that as: drop **Held for clubs**, **Paid out** and **Next payout run** in "Where the money is", and replace the **Owed to clubs** KPI with **Credit packs this month**. M4 Payouts keeps Owed / Paid out / Fees (it is the page for old platform-account ticket money) and loses only Next payout run. Right? | As described; "Payouts to record" on M1 shows only when a club is still owed |
| Q-ask-elsewhere | "Ask an owner" off a support case (e.g. a disabled button on a person page): the backend's ask is tied to a case. Should there be a general ask (bell + email, not linked to a case)? | Owners' names shown; on a case → in-app ask; elsewhere a mail only when the owner's address is known (owners on `/admin/ops/me` carry no address) |
| Q-paging | GM1 Games and MS1 Payout statement still page in the browser (the server sends the range whole / newest 500). Add server paging (backend) now, or after the switch? | Browser paging as today, with the panel saying when the range holds more |
| Q-badge-why | Giving a badge by hand now asks "why" (shown with the badge, batch 4 D). Required, or optional? | Required (3+ characters), as it lands in the audit log and on their profile |

**Owner answers, 9 Dec (pixel lane):**
- **Q-pronoun — approved copy difference.** Keep "them". Figma's "her" / "his" is sample text about real people whose pronouns we don't know. Pixel masks cover only those words, each with this reason (`e2e/tools/pixel_masks.txt`).
- **Text width — settled.** Body-text letter-spacing in `@moa/dc` will be tuned so browser text matches Figma's width, as a separate calibration task after both visual lanes stop. Neither lane changes shared letter-spacing. Until then, a right-aligned value that sits 2–4px left only because the text is narrower is noted per screen as "text-width drift" (with the px offsets, for the calibration) and does not fail the screen alone. The list is kept in SCREENS.md.
- **Batch 7 contracts (BATCH7.md item 5) replace the guessed fields.** `held` / `next_run` / `next_run_on` are gone; M1 and M4 read `GET /admin/payouts/summary` (`held`, `available`, `owed`, `paid_out_this_month`, `owed_payouts`, `owed_clubs`, `next_payout_run_at`, `runs_on`, `hold_days`), MS1 reads `GET /admin/payouts/clubs/{id}/balance` (`next_payout {on, amount}`, lines), and `/records(/{id})`, `…/sent`, `…/failed` are in `v2/data/batch7.ts`. Payout runs start OFF after deploy: the tiles then say "Runs off". Batch 8 adds a "first run review" and a commission % per plan (BATCH8.md); wire them when written.
- **Batch 8 data (optional when wired):** owner name, email-confirmed time, org short name / city, similar clubs' org and followers, plan trial length.
- **Small product calls** made by the lanes so far: accepted.

---

## 8. Design spec

Pulled with `get_variable_defs` on H1 light (693:3642) and dark (701:4843).

### 8.1 Tokens

The admin file uses **the same variable collection as the club redesign** (`--dc-*`, `--vf-*`,
`--border-primary`, `--bg-primary-soft`, `--indicator-selected`). Values match `apps/clubs/src/dc/dc.css`
except:

| Token | Admin Figma light / dark | dc.css today | Action |
|---|---|---|---|
| `--dc-space-2 … 48` (2, 4, 6, 8, 10, 12, 14, 16, 20, 24, 28, 48) | same both | missing | add |
| `--dc-radius-full` | 999 | missing | add |
| `--dc-warn` | #d97706 / #e3b86a | `--vf-warn` #d97706 / #e3a33b | add alias; check dark |
| `--dc-link` | #0284c7 / #7fbbe8 | missing (only `--dc-link-text`) | add |
| `--dc-save-ink` | #075985 / #7fbbe8 | missing | add |
| `--vf-warn-ink` dark | #e3b86a | #e8b45a | reconcile |
| `--vf-warn-bg` dark | #2b2112 | #2a2212 | reconcile |
| `--vf-warn-line` dark | #574521 | #5a4a1f | reconcile |
| `--vf-bad-bg` dark | #2d1613 | #2c1614 | reconcile |
| `--vf-bad-line` dark | #5b2b25 | #5a2620 | reconcile |
| `--dc-link-soft` dark | #11253a | #12262e | reconcile |

The 1-step dark differences are sampling drift; ask design which file is right, then fix one
place. **Verdict: admin shares the dc tokens; it does not need its own set.** Meridian
(`packages/ui/src/styles/meridian.css`: canvas #f4f5f2, ink #15181a, brand #0c7a66, radii 12/16/20)
is a different palette and stays only for the old screens until the switch.

Core values (light / dark): bg #ffffff / #151918 · subtle (page) #f9fafb / #0b0e0d · sunken #f3f4f6 /
#1b201e · line #e5e7eb / #2a302d · ink #111827 / #eef1ee · text #4b5563 / #a4aba6 · muted #636b78 /
#8a918d · accent (lime) #f9ffa1 both · accent line #c5cf3a / #6d7236 · accent soft #fdffd6 / #262a1b ·
link text #0c7360 / #4fcdb0 · live #dc2626 / #f08b7d · good #16a34a / #5fcf90 · bad ink #991b1b / #f08b7d.
Radii 4, 6, 8, 10, 12, 16, 18, 20, 24, full.

### 8.2 Type

| Style | Font | Size / line | Weight | Letter-spacing |
|---|---|---|---|---|
| Title L | DM Sans | 22 / 28 | 600 | −0.5 % (−0.11 px) |
| Title M | DM Sans | 16 / 22 | 600 | 0 |
| Body | DM Sans | 14 / 20 | 400 | 0 |
| Body Medium | DM Sans | 14 / 20 | 500 | 0 |
| Small | DM Sans | 13 / 18 | 400 | 0 |
| Small Medium | DM Sans | 13 / 18 | 500 | 0 |
| Caption | DM Sans | 12 / 16 | 400 | 0 |
| Eyebrow | IBM Plex Mono | 11 / 14 | 500 | +8 % (0.88 px), upper case |
| Mono | IBM Plex Mono | 12 / 16 | 400 | 0 |

KPI numbers are DM Sans ~22/28 600 in the frames (not the clubs' Plex Mono metric styles) — check
per tile in the build. Fonts: **DM Sans + IBM Plex Mono**, both on Google Fonts (`next/font/google`).
Admin loads Inter + Plex Mono today; clubs v2 references `--font-dm-sans` but never loads it.
Icons: outline icons matching **lucide** (`lucide-react`, already used in both apps) — confirm each
glyph while building.

### 8.3 Layout, breakpoints, motion

- Frames 1440 × 1024. Shell: 16 px outer margin, sidebar 264 wide (radius 16, white on subtle),
  main card 1128 wide with a 56 high top bar, content padding 16/28, 4 KPI tiles 104 high, two
  columns 686 + 360 with 16 gaps.
- Breakpoints from A10: **1440** (design), **1280** (RS1, same layout narrower), **1024** (RS2, sidebar
  → 56 px icon rail), **390** (RS3/RS4, phone top bar, 2×2 KPIs, drawer menu).
- Motion (MO1); reduced motion → 120 ms fade for everything:

| What | How | Time | Easing |
|---|---|---|---|
| Change page | content cross-fades; shell still | 200 ms | ease out |
| Drawer (refund, person) | slides from right over 45 % scrim | 240 ms in / 180 ms out | ease out / ease in |
| Dialog | fade + 96 → 100 % | 180 ms | ease out |
| Dropdowns, bell, account menu | fade + drop 4 px | 140 ms | ease out |
| ⌘K | fade + 98 → 100 %; results not animated | 160 ms | ease out |
| Toast | rises 8 px bottom right, 5 s, Undo pauses | 200 ms | ease out |
| Row saved | background flashes accent-soft once | 600 ms | ease in-out |
| Bulk / long job | progress bar; no spinner over 1 s without words | — | linear |
| Light ↔ dark | instant, no fade | 0 | — |
| Phone menu | drawer from left, scrim fades | 240 ms | ease out |

Differences from clubs dc motion: toast rise 8 px (clubs 12 px), drawer 240 ms (clubs `--dc-dur-base`
220 ms). Add admin values as overrides, not new tokens, unless design aligns both (ask).

---

## 9. Architecture

- **Shared package** `packages/dc` (name to agree): tokens CSS (scoped `.dc`, dark via `.dark` from
  next-themes), generic primitives (§7.4), states, confirm dialog (plain + typed-name, pending guard,
  focus trap), toast with undo, motion helpers. Clubs then imports from the package instead of
  `apps/clubs/src/dc`.
- **Shared shell**: `DcShell` takes `nav` (groups, items, badges, role/feature rules), `bell`
  (source hook), `search` (source hook), account menu items. Admin and clubs pass their own.
- **Data layer**: Part E #1, #2, #8 — `usePagedList` + server table + `qk.<area>.list/detail/counts`;
  every mutation invalidates only its entity and the audit log. SSE (`useLiveInvalidate`) for the
  bell, needs-you counts, jobs.
- **States**: loading skeleton per page, section error with reference (X2), no access (X1), empty
  (X3), offline banner. A failed query is never empty or zero.
- **Run beside the old admin**: new routes under `apps/admin/src/app/v2/(shell)`, a `/v2` role
  gate, each old page links to its v2 page and back; switch section by section once its pixel and
  action checks pass; then remove the old route and redirect.
- **Tests**: unit (vitest, already set up) for every data hook, role rule and formatter; contract
  tests on zod schemas against the backend's OpenAPI; one screenshot test per screen and state (§10).

## 10. Pixel-perfect method

1. Export each light and dark frame from Figma at 1× (`get_screenshot`, exact frame size) into
   `docs/admin-redesign/figma/<ID>-{light,dark}.png` (CI-only artefacts, not on this Mac).
2. A **preview route** `/v2/__preview/<ID>?theme=light|dark&state=default|error|empty|role-support`
   renders the real page component with **fixtures** whose text and numbers copy the frame exactly
   (pattern: clubs `dc/preview/fixtures.ts`), served through the same query hooks via a fixture
   provider — no production data, no network. Disabled in production builds.
3. **Playwright** (to add as a dev dependency; runs in CI, not on this Mac) opens each preview at the
   frame's exact viewport (1440 × 1024, 1280, 1024, 390 × 844; frame height for long pages), waits for
   fonts, disables motion, screenshots.
4. Compare with `pixelmatch`: threshold 0.1 per pixel, **≤ 0.5 % differing pixels** per frame, and
   landmark boxes (sidebar, top bar, page title, each panel) **within 1 px** of the frame's
   positions from `get_metadata`. Text anti-aliasing is the only accepted difference.
5. Every screen ships with both themes and every state the frame implies (role limits X1, error X2,
   empty X3) plus the states the design system implies (loading, offline).
6. A human side-by-side review in the PR for each wave.

## 11. Scale and performance

### 11.1 Lists

| List | Server paging / search / sort / filter today | At 1 crore users | Fix |
|---|---|---|---|
| People (`/user/admin/list`) | offset ≤ 100, search, filters, sort | trigram indexes on name/email/username exist; **`COUNT(*)` on users every page**; no index on `created_at` sort; deep offsets slow | keyset cursor; estimated count (`pg_class.reltuples`) or cached count; index `created_at` |
| Clubs (`/clubs/admin/list`) | offset, search (trigram), org, verified, sort | GROUP BY over the follower link table on every page | stored follower count column |
| Events (`/events/admin/list`) | offset, search, filters | `OR` across a join defeats the trigram index; COUNT per page | search name only or union; cursor |
| **Organisations (`/orgs/list`)** | **none — returns every row, and has no auth** | breaks; also a data leak | **S1**: admin paged endpoint + auth (backend first) |
| Payments (`/payments/admin/list`) | offset, filters, search | `ILIKE '%x%'` on payment id without trigram; no `created_at` index | exact-match id search; index; cursor |
| Subscriptions, revenue charges, gateways, payouts, disputes, domains | offset ≤ 100 | small tables | fine |
| Audit log | offset, filters, days | indexed on action, type, created_at; not actor | add actor index; cursor |
| **Club announcements (`/admin/notifications`)** | offset | **GROUP BY over notification_logs (one row per recipient) every page** | **S2**: read from `notification_broadcasts` rollup |
| Alerts | offset ≤ 200 + two counts | indexed | fine |
| Support cases, leads, speakers, mail threads, WA inbox, reports, suppressions, jobs | page/offset, server search | moderate tables | fine; cursor later |
| Badges, topics, avatars, plans, admins, WA templates, docs links, partner apps, integrations clubs, backups, speaker duplicates, teamwork settings | fetched whole, filtered in the browser | small tables — fine, except badge claimed-count aggregate grows with users | cache badge counts |
| **Home / overview (`/admin/overview`, `/admin/analytics`)** | ~15 unbounded aggregates per load, no cache | full scans per page view | **S3**: rollup table or 60 s cache; the new `/admin/needs-you` and `/admin/health` must be cached |
| `/admin/moderation-queue` | correlated counts per past event | grows with events | rewrite with one grouped query |

**Lists still paged in the browser (9 Dec audit; every other v2 list pages and searches on the server):**
the server sends these whole or capped, with no offset or search, so the page slices them. Each needs a
backend change to page on the server:
- GM1 Games: `GET /games/admin/overview?from&to` returns every game event in the range (defaults to 90 days). Needs `offset`, `limit`, `q`.
- MS1 Payout statement: newest 500 payments in the range. Needs `offset` (or keyset) on the statement's payments.
- BL1 Badges: `GET /badges/admin` returns the whole catalogue (tens of rows; bounded by admins making badges).
- WT1 WhatsApp templates: Meta's list for the platform (a handful; cached by the server).
- S1 Admins: `GET /admin/admins` returns every admin (a handful).
- SP1 Speaker duplicates: the review queue whole (small).
BL1, WT1, S1 and SP1 are bounded lists (tens of rows at most); GM1 and MS1 grow with use and are the
two that matter (Q-paging, §7.7).

**Screens whose backend cannot yet handle large numbers:** OR1/OR2 (orgs list), CA1 (announcements),
H1 and "Platform in numbers" (overview aggregates), PL1 (count + deep offset), E1 (search across join),
M2 (payments search), CLL1/CL1 (follower GROUP BY), BL1/B1 (badge counts as users grow).

### 11.2 Frontend

- Query caching: TanStack Query with today's stale times (30 s volatile, 60 s analytics, 10 min
  reference), `keepPreviousData` on lists, URL-synced params, scoped invalidation (Part E #8).
- Virtualise any table that can show more than 100 rows (`@tanstack/react-virtual`); selection by id.
- Bundle: one route per page (App Router splits by default); `dynamic()` for charts, mail editor
  (`mail-ui`), drag-and-drop (topics, avatars), ⌘K results; no chart library on list pages.
- Targets: LCP < 2.0 s and INP < 200 ms on a mid laptop over 4G; ≤ 180 KB gzipped JS per route
  (shared chunks excluded); list API p95 < 300 ms at 1 crore users.
- Accessibility: WCAG 2.2 AA in both themes. Keyboard for everything (⌘K, arrow keys in lists,
  Esc closes, focus returns to the opener, visible focus ring); `aria-current` in the nav; tables
  with real headers; contrast checked per token pair (lime `#f9ffa1` is only a fill under ink text;
  muted `#636b78` on `#f9fafb` ≈ 5:1).

## 12. Status

Research complete for all 64 screens and the motion board. No UI built. Next: owner decisions
(§7.5), then W0.

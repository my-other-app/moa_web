# Club dashboard /v2 — quality bar: "fully working" + "scales to 1 crore"

Audit of `feat/clubs-redesign` @ c0fb31a (worktree `moa_web_wt/clubs-redesign`) against backend `moa_backend` (main checkout).
Code reading only — no builds, dev servers or browsers. Gap numbers G1–G180 / D1–D21 refer to `PARITY.md`; this file adds **Q-** (correctness), **S-** (scale), **R-** (robustness) numbers and does not repeat parity gaps.

Scale target: 1 crore (10M) app users; realistic per-club worst case ≈ 50k–200k followers/contacts, a large event ≈ 10k–50k registrations, a club's message log ≈ 1M+ delivery rows, platform-wide tables (registrations, deliveries, notifications) in the 10⁸ range.

Backend references (`be:`) are to `moa_backend/backend/app/` at the newest ref (read via `git show`, the on-disk checkout is an old master). Frontend paths are under `apps/clubs/src`.

---

## Part A — Club-level pages and shell (folded in from a parallel audit)

### A1. Fully working (club level)

| Screen | Wired | Not fully working |
|---|---|---|
| Shell | nav, logout, theme, ⌘K, event-jump (`GET /clubs/events/list?search&limit=8`), bell (`/clubs/alerts` + read), help | **Q1** club switcher is a dead div (`dc/shell/dc-shell.tsx:120-124`). **Q2** Search "Past guests" → old `/contacts?q=`; Help "All answers" → old `/help`. **Q3** `dc/auth/dc-auth-frame.tsx` is used only by the preview — no real login uses the redesigned auth frame. |
| Home | `/clubs/overview?days`, pulse | Export = `window.print()`. **Q4** hard-coded copy that looks like data: "Last event" always shows Closed (`home.tsx:152,156`, date-based only), "12 weeks" (`:221`), "Mon → Sun" (`:228`). |
| Events | server-paged list, figures, co-host accept/decline, duplicate, row menu | **Q5** Past `summary()` (`events.tsx:110`) sums only the current 20 rows next to the overall total — misleading. |
| New event | create, copy, categories | **Q6 (bug)** copy source fetched with `limit: 6` (`event-new.tsx:78`); `?from=<older id>` leaves source undefined (`:86`) and the copy silently fails. Poster fill → `/events/new` (`:207`). |
| People | followers, insights, speaker contact, apply-to-upcoming, partners CRUD, xlsx, follow link | **Q7** followers hard-wired `segment=all&sort=newest`, no search (`people.tsx:247`) though backend supports all three; speakers search box empty (`:362`); past guests have no search; past guests "Open" → old `/contacts?event_id=` (`:696`). |
| Inbox | WA conversations (unanswered/mine/closed), mail inbox/archive, reply, forward, composer | **Q8** wrong counts: "Waiting" computed from the first 30 mail threads (`inbox.tsx:89,97`), "Done" = first page length (`:99`). Saved replies / WA source → `/whatsapp/settings` (`:218,232,271`); email setup → `/mail/settings` (`:233,283`). |
| Posts | new post (text/photo/poll, push), pin, delete, merch CRUD | **Q9** no pager — `limit: 12` (`posts.tsx:68`). Comments → `/threads` (`:184`); template Edit → `/emails/{id}` (`:350`). |
| Grow | links overview, codes CRUD, site analytics, socials, design thumbs | **Q10** all editing goes to old pages: `/website` (`grow.tsx:68,339,343`), `/profile` (`:73,430`), `/templates` (`:77,490`), `/links` (`:81,239`). |
| Settings | profile save, team CRUD, password, sessions, plan usage, Razorpay save/verify/disconnect, API keys/webhooks (read-only), AI apps, help | **Q11** old-page links: `/profile` 328, `/security` 616/638/647, `/billing` 764/765/1121, `/finance` 874, `/settings/integrations` 996/1029/1073, `/help` 1288/1296. |

### A2. Scale (club level)

- **S1 Followers — fake server paging (breaks first).** `list_followers` loads every follower then filters/sorts/slices in Python (`be:api/clubs/followers_insights.py:130-149`); insights do the same full scan (`:156`). Slow at 10k, OOM at 100k+. People calls insights twice (`people.tsx:92,246`); Posts and Grow call it too. Export `limit 100_000` (`:206`), built in memory, not streamed.
- **S2 Home overview** loads every club event as ORM objects (`be:api/clubs/overview.py:242-250`) — needs SQL `LIMIT` + aggregates.
- **S3 Events search** `ilike '%x%'` (`be:api/clubs/events_list.py:105`) — pg_trgm GIN index now, Meilisearch later.
- **S4 Past guests** `groups()` unbounded on every page (`be:api/contacts/service.py:47`).
- **S5 Inbox** WA conversations: first 50 only, `fetchNextPage` never called. Mail: first 30; "waiting" is a client filter — needs a `waiting` filter server-side (`be:api/club_mailbox/router.py:161`).
- **S6** Posts 12 with no pager; merch whole catalogue (`be:api/store/router.py:152`, low priority); links whole set with client sort/slice (`grow.tsx:155`); bell top 30 with no "see all" (needs `offset` in `be:api/club_alerts/router.py`).
- Fine as is (small, bounded): speakers (server-paged), partners, templates, codes, team, help.
- **S7 Polling.** Bell 120 s on every route; figures 60 s; pulse 15 s live / 60 s; security 60 s; help 60 s. **Inbox polls 5 queries every 15 s** (`inbox.tsx:81-85`) although SSE exists (`/clubs/mailbox/stream`, `/clubs/whatsapp/stream`) and the old inbox uses it (`features/whatsapp/components/inbox-page.tsx:13`).
- **S8 Cache keys.** Home key `["club-overview", days]` sits outside `qk.clubs.all` and `qk.events.all`, so create/duplicate/delete never invalidate it. Event mutations invalidate the whole of `qk.events.all` (over-broad). Posts fetches posts + library + store on every sub-tab (`posts.tsx:68-70`).
- **S9 Bundle.** No `next/dynamic` anywhere in `dc/` or `app/v2`. `DcShell` statically imports search, bell, help, event-jump and `PlanLockHost`. Barrels `@/features/designer`, `@/features/whatsapp`, `@/features/club` re-export whole old pages; tree-shaking unverified → deep imports + bundle analyzer.
- Re-renders (minor): `ProfileForm` uses one state object; inbox re-sorts on every poll.

### A3. Accessibility (club level)

- **R1** no skip link; breadcrumb not in `<nav aria-label>` (`dc-shell.tsx:260`).
- **R2** `DcTabs` uses `role=tab` with no `tabpanel` and no arrow keys (`dc/ui/controls.tsx:35-53`); `DcSegmented` has no roving focus.
- **R3** Grow codes row (`grow.tsx:292`) has no keyboard route; event-new Radio (`:385`) has no `radiogroup` and nests a `<select>` (`:185`).
- **R4** Help panel `role=dialog` with no focus trap/return; its global Escape also closes other dialogs (`dc-help.tsx:86`).
- Good: tags aren't colour-only, icon buttons are labelled, fields use `htmlFor` (32/32).
- Not checked in the club pass: `dc/ui/blocks`, `motion`, `states`; inner thread views; Settings › Integrations and Plan in detail.

---

## Part B — Event-level pages (/v2/events/[id]/…)

(Folded in from a parallel event-level audit; then extended below with line-by-line handler checks, backend checks and the fix plan.) Backend for this part = `moa_backend` **origin/master (2026-11-27)** read via `git show` — the on-disk checkout lacks the requests, waitlist, payments and print-queue routes.

Global checks, all event pages: no preview/fixture imports, no TODOs, no toast-only stubs, no fake numbers outside `/dc-preview`. Two deliberately locked "always on" switches (`event-automatic-emails.tsx:230,254`) — by design. Route files are thin wrappers, none uses `next/dynamic`. **Q12** `app/v2/events/[eventId]/guests/page.tsx` passes only `open`; the `picked`/`refund` props are never read from the URL, so deep links to a picked guest or a refund don't restore.

### Part B.1 — Fully working (event level) — all files in `dc/pages`

| Screen | Wired | Not fully working / old links |
|---|---|---|
| event-guests | list, attend, role, remove, add, walk-up, message, edit, message-many (500 cap), refund, export | **Q13** bulk role + bulk remove = N sequential requests (`:690`, `:1072`) — no bulk endpoint. **Q14** "Export picked" = client CSV of the current page only (`:713`). Old links: `/attendees` (`:296,:795,:835`), `/check-ins` (`:516`), `/deliveries` (`:535,:839`), `/idcards` (`:842`), `/people/{reg}` (`:656,:870`). |
| event-review | cursor list, confirm, decline, reopen, bulk, all-pending in chunks, CSV, one-by-one | **Q15** sort UI never reaches the hook: `useRequestList(eventId, tab, q)` (`:138`). |
| event-guests-money | waitlist offer/remove/settings, refund + undo | see S-waitlist below |
| event-door | doors, gate links, gate settings, undo, CSV | "Open door mode" → old `/gate/{id}` (`:157`) — acceptable (full-screen tool). |
| event-devices | kiosks pair/rotate/unpair | — |
| event-idcards | batch PDF, settings, retry, station | CSV covers `/jobs` (newest 50) only — see S below. |
| event-delivery-log | list, tallies, resend one, fix contact | — |
| event-messages | email, push, template, live push | — |
| event-automatic-emails / email-edit | wired | old `/certificates` (`:239,:243`). |
| event-certificates | fully wired | — |
| event-feedback | wired | "Edit survey" → old `/live?view=feedback` (`:40`). |
| event-live | Q&A + poll status | quiz, polls and look editors → old `/live?view=` (`:61`, used `:133,:163,:182`). |
| event-activities | read-only hub | 20+ old links via `old()` (`:51`) to competition views, `/quests`, `/games`, `/results` (`:483`). "New activity" — see B2. |
| event-results | wired | — |
| event-money | read-only + statement CSV | old `/finance` (`:59`). |
| event-promotion-links | wired | — |
| event-promotion-posts | share kit, approve | old `/promote`, `/settings/social`, `/website` (`:288,:294,:330,:335,:360`). |
| event-promotion-posters | settings, token | old `/design?kind=poster` (`:93`), `/posters` (`:216`). |
| event-swag | read-only summary | old `/merch`, `/store` (`:71,:88,:143,:146,:214,:304,:372`). "Add" — see B2. |
| setup-features | toggles | **Q16** links to OLD team, idcards, live, games, quests, certificates (`:86–:94`) though door, idcards, live and certificates already have /v2 pages — repoint. |
| setup-designs / setup-agenda | wired | design editor is old `/design?kind=` (`designs:83`, `agenda:210`). |
| setup-team | cohosts, volunteers, access | old `/team` (`:461`). |
| event-new, event-frame (publish, cancel), flow-dialogs | wired | — |

### Part B.3 — Scale, frontend (event level)

| List | Paging / search / sort / filter | Verdict |
|---|---|---|
| Guests | all server-side (search, role, filters, sort, offset/limit ≤100) | OK if indexed (see Part C). **S10** 4 extra `limit=1` count queries per view (`event-guests.tsx:215–217`) — needs `total` + one counts endpoint. |
| Refunded / refund lookup | **whole payments list** loads on every guests view (`event-guests-money.tsx:62`); `be:…/club_ops/refunds.py:155 event_payments` loads every row | **S11** page it, add `status=refunded` + count; load only on the Refunded tab. |
| Waitlist | FE `limit:1000`, no offset (`features/ticketing/api.ts:105`), client grouping (`guests-money:91`) | **S12** rows past 1000 silently vanish; backend (`ticketing/router.py:270`) already pages — FE fix. |
| Review queue | cursor 50 + "Load more" accumulating, not virtualised | **S13** sluggish past ~5k rows; sort not sent (Q15). |
| Check-ins (door) | newest 20 only, no search, no pager (`event-door.tsx:461`); export walks every page (`fetchAllPages :449`) | **S14** add pager + server `/check-ins/export` (streamed). |
| Delivery log | server-side; export walks pages of 200 (`event-delivery-log.tsx:137`) | **S15** server streamed export. |
| Print queue | FE asks `all`, filters chips on client (`event-idcards.tsx:276–278`), limit 50 | **S16** failed/queued past 50 hidden — pass `status`, add `offset` (`idcards/router.py:64`). |
| Card jobs | server returns newest 50 (`idcards/service.py recent_jobs limit=50`); client stats + CSV from those 50 (`:468–481`) | **S17** wrong past 50 — page + server stats (`idcards/router.py:35`). |
| Messages sent | page 1 × 20, TEST rows filtered client-side (`event-messages.tsx:81`), no pager | **S18** kind filter server-side (`emails/router.py list_messages`) + pager. |
| Feedback | last 12 texts/question; ratings from first 20 only (`event-feedback.tsx:43`) | **S19** backend `live/service.py ~2153` loads EVERY FeedbackResponses row per GET — SQL aggregates + paged texts. |
| Live Q&A / polls / rounds | whole board, client sort (`event-live.tsx:438`), 5 s poll | **S20** breaks ~5k questions (`live/router.py:153,:194`); page + SSE. |
| Money ledger | client filter on expenses (`event-money.tsx:42`) | page expenses at `finance/router.py:76` (low). |
| Small and fine | links (client sort `:121`), posts, volunteers (`events/volunteer/router.py:60` unpaged), agenda, sponsors, cohosts, kiosks, merch, competition, quests; store orders + merch collections already server-paged | — |

- **S21 Polling** (no SSE on any dashboard list): print queue 3 s, printers 15 s, check-ins 15 s, kiosks 30 s, competition 30 s, store 60 s, Q&A 5 s, polls 3 s while live, quiz 1.5–3 s; messages, review emails, delivery log 3 s while sending. On door day with 20 staff tabs the 3 s/5 s ones dominate API load → SSE for print queue, check-ins, Q&A/polls/quiz (a live stream already exists for the public room).
- **S22 Over-broad invalidation:** each request confirm invalidates `qk.events.all` (`features/requests/queries.ts:81,:135`), as do guest remove and walk-up (`event-guests.tsx:1080,:1125`) → refetches every event query + the 4 counts. Bulk confirm of 500 in chunks = 500/chunk-size full refetches.
- **S23 Bundle:** `fflate` dynamic (good); QR, `PosterThumb` (`@moa/layout`) and `EmailEditor` are static imports — move behind `next/dynamic`.
- **S24 Re-render:** event-guests `Body` holds all list + selection state; each checkbox toggle re-renders the whole table; rows not memoised. setup-form and setup-tickets are ~1000 lines on one form context.
- **R5 A11y:** `<tr onClick>` with no keyboard route (`event-guests.tsx:619`, `event-promotion-links.tsx:228`); the "arrived" highlight is colour/motion only. Icon menu triggers are labelled; chips use `aria-pressed`.

### Part B.2 — Line-by-line handler checks (this pass)

- **Every button has a handler.** A scripted sweep of all 388 `<DcButton>`/`<button>` openings in `dc/pages/*` and `dc/event/*` found none without `onClick`/`href`/`type=submit`/`asChild`, or a dropdown trigger directly above. No `onClick={() => {}}`, `href="#"`, `console.log` or `alert(` stubs.
- **"Add activity"** (`event-activities.tsx:164`) is a `DropdownMenuTrigger asChild` — works; 3 of its 4 items go to old pages (Hackathon → `old(…,"competition")`, Quest → `old(…,"quests")`, Hero Cards/Scavenger → `old(…,"games")`); only "Quiz or poll" lands on /v2 (`day/live`). Not dead, but **Q17**: creating any activity except a quiz leaves /v2.
- **"Add an item"** (`event-swag.tsx:137`) is also a dropdown trigger; both items go to old `/events/{id}/store` and `/merch`. **Q18**: Swag has no /v2 create path at all (the page is read-only).
- Setup save path (`dc/event/event-form-host.tsx`): one shared react-hook-form across Details/Form/Tickets/Agenda/Features, `useUnsavedWork(isDirty)` guard (`:99`), Save disabled while `update.isPending || isSubmitting` (`:108,:184,:237`), impact dialog before risky edits (`:193`), invalid fields on another Setup tab are named in the toast (`:168`). Solid.

### Part B.4 — Robustness (event + club pages)

- **Loading:** every page renders `DcSkeletonPage` or inline skeletons. OK.
- **R6 Error states missing → errors look like "empty":** `event-certificates` (`rows = list.data?.items ?? []` `:249`), `event-results` (`:45,:176`), `inbox` (`:51,:75-76,:206`), `event-email-edit` and `event-new` (categories `:226`) never render `DcErrorState`; a failed fetch shows "no certificates / no winners / no conversations". Dangerous on certificates (a host may re-issue).
- **Empty states:** only `events`, `event-promotion-links`, `event-guests` use a dedicated empty component; other lists use inline copy (acceptable) — no blank tables found.
- **Double-submit:** mutations are disabled on `isPending` across the board (counts: door 15, people 15, posts 16, settings 22, guest-data 10). Bulk loops (Q13, review "all pending" in chunks) are guarded by a single pending flag but **R7** are not resumable — a tab close mid-loop leaves a half-applied bulk with no report of which rows succeeded.
- **Optimistic updates:** none in the redesign (only `features/gate/queries.ts` and `features/site/queries.ts` use `onMutate`). Everything waits for the server, then invalidates — correct but, combined with S22, each click refetches the event family. Refund uses an undo window (`useUndoableRefund`) instead — good pattern. Candidates for optimistic + rollback: mark attended, role change, pin post, Q&A status, request confirm/decline.
- **Offline:** `dc/shell/offline-banner.tsx` shows "what's on screen is what loaded last; nothing can save" + Retry (refetch all). Mutations are not queued; app-kit query client uses `retry: false` for mutations and `refetchOnWindowFocus: false` (`packages/app-kit/src/query-client.ts:31,41`). **R8** door/check-in has no offline queue — a flaky venue Wi-Fi drops check-ins; the kiosk/gate pages (old) are the real door tools, so acceptable for the dashboard, but note it.
- **A11y (in addition to R1–R5):** `aria-*` attributes are thin on `event-setup-features` (0), `event-results` (0), `event-money` (0), `event-feedback` (0), `closeout-frame` (0) — mostly toggles/switches whose labels need checking; `<tr onClick>` / clickable `<div>` also in `people` (2), `posts`, `grow` with no keyboard route (R5 pattern). Focus-visible ring comes from `DcButton`; custom row targets don't have one.

---

## Part C — Backend checks for the endpoints the /v2 event screens use

Ref: `moa_backend` origin/master d74236f (2026-12-07). Paths are under `backend/app/`.

**What is already good (don't redo):**
- Default page cap: `core/response/pagination.py:20` `limit ≤ 100`. Delivery log `page_size ≤ 200`, messages `≤ 100`, certificates `≤ 200`, approvals list `≤ 200` (`api/approvals/router.py:67`).
- Guest list (`api/events/registration/service.py:760-860`): filters are built once for the page and the count; ticket-delivery and ticket-type names come in one batched query per page (no N+1); default sort walks `ix_registrations_event_name (event_id, lower(full_name), id) WHERE NOT is_deleted` (`api/events/models.py:569`). Other indexes: `ix_registrations_event_created` (with `is_paid` included), `ix_registrations_event_email`, ticket type, discount code, tracking link.
- Review queue: keyset cursor on `ix_registration_requests_queue (event_id, status, submitted_at, id)` plus name/email expression indexes (`api/approvals/models.py:97,132-133`).
- Check-in log: `ix_check_ins_event_checked_in_at` (`api/checkins/models.py:106`). Print queue: `ix_card_print_requests_event_status` (`api/kiosk/models.py:111`).
- Event analytics (`registration/service.py:1278+`): one `count() FILTER (…)` aggregate plus GROUP BYs, with no row loading.
- Guest export (`registration/export.py:123-165`): a server-side cursor (`yield_per`), written to a temp file and streamed with a `FileResponse`. This is the model for every other export. The certificate `bundle.zip` is a `StreamingResponse` of chunks (`api/certificates/router.py:115`).

**Findings (B- numbers):**

| # | Where | Problem | Fix | Migration |
|---|---|---|---|---|
| B1 | `api/clubs/followers_insights.py:130-149,156` | Followers list and insights load every follower, then filter, sort and page in Python (S1) | SQL WHERE/ORDER/LIMIT with keyset on `(club_id, followed_at, id)`; insights as aggregates or a nightly rollup table | index on followers `(club_id, created_at, id)`; rollup table |
| B2 | `api/clubs/followers_insights.py:206,217` | Export `limit 100_000` built in a `StringIO` | stream from a cursor to a temp file, like `registration/export.py` | — |
| B3 | `api/clubs/overview.py:242-250` | Home loads every club event as ORM objects (S2) | aggregates + `LIMIT` | — |
| B4 | `api/club_ops/refunds.py:155-156` | `event_payments` runs `.all()` on every payment row of the event, and every guests view calls it (S11) | page it, add `status=refunded`, return a count | partial index on payment_logs `(event_id, created_at)` if absent |
| B5 | `api/deliveries/service.py:1364-1405` + `:1420-1450` | Delivery log = `UNION ALL` of `deliveries` and `message_deliveries ⋈ messages`, ordered by `created_at` with OFFSET, plus `COUNT(*)` over the whole union. Only `deliveries(event_id)` is indexed (`:94`); there is no `(event_id, created_at)`, and message_deliveries is reached through messages. An event with 50k guests × 4 kinds × 2 channels gives ~400k+ rows sorted for every page. Search is `ILIKE '%x%'` on the joined registration (`:1444-1446`) | keyset on `(created_at, id)`; index deliveries `(event_id, created_at, id)` and message_deliveries `(message_id, created_at)`; cached or estimated count (a `hot_reads` cache exists, so keep it); a server export (S15) | **yes**, 2 indexes |
| B6 | `api/deliveries/service.py:1271-1290` | Ticket `bundle.zip` renders every ticket PDF inside the request into one `BytesIO`. At 10k tickets that is minutes and GBs: the request times out or the box runs out of memory. Not linked from /v2 today; the certificates bundle already streams | stream chunks like certificates, or a background job + download link | — |
| B7 | `api/approvals/service.py:2014` | Requests CSV reads from a streaming cursor (`:1984-1988`) but writes into a `StringIO` and returns bytes | write to a temp file and stream, like the guest export | — |
| B8 | `api/missing_answers/service.py:281-284` | `missing_registration_ids` loads every registration of the event (`people_mod.load`) and checks answers in Python, then the guest list does `id IN (…ids…)`. Runs for the Missing filter and for `useMissingCount` on every guests view | keep a `missing_keys` column (or a bool) on the registration, updated on answer and form edits, and index it | **yes**, column + backfill |
| B9 | `api/live/service.py:2152-2170` | Feedback `_results` loads every `FeedbackResponses` row on each GET and aggregates in Python (S19) | SQL aggregates over JSON (`answers->>key`), paged texts | expression index optional |
| B10 | `api/live/router.py:405,466` | `/questions` and `/polls` have no paging, and Q&A is polled every 5 s (S20) | page by status + an SSE stream (`api/live/stream.py` already exists for the room) | — |
| B11 | `api/idcards/service.py:400-405` | `recent_jobs` fixed at `limit=50` with no offset; stats are left to the client (S17) | offset/keyset + a `/jobs/summary` aggregate | — |
| B12 | `api/idcards/router.py:64-65` | Print queue: the server has a `status` filter but the FE sends `all`; no offset (S16) | add offset; FE sends status | — |
| B13 | `api/emails/router.py:253-260` | Messages list has no kind filter, so the FE filters TEST rows out on the client (S18); offset paging | add `kind` (`exclude_test`); messages need an `(event_id, created_at)` index (only `event_id` today, `api/emails/models.py:102`) | small index |
| B14 | `api/checkins/router.py:260-267` | Check-in log is offset-paged with no export; the FE walks every page (S14) | streamed `/check-ins/export` | — |
| B15 | `api/events/registration/service.py:804-810` | Guest search is `ILIKE '%x%'` on name, email, phone and ticket_id. It is scoped by `event_id` and so bounded by the event's size (fine up to ~50k), but it can't use the name index. Same pattern in checkins `service.py:530-532,707`, deliveries `:1444`, emails `service.py:1188`, waitlist `ticketing/waitlist.py:625-628`, approvals `service.py:651-652` | pg_trgm GIN on `event_registrations_link (full_name, email)`, or a composite `(event_id) + trgm`; Meilisearch for the cross-event and club-wide search (people, past guests, events search S3) | **yes**, `CREATE EXTENSION pg_trgm` + GIN indexes (build CONCURRENTLY) |
| B16 | `registration/service.py:840-848` | An exact `COUNT(*)` with filters on every guest-list page, and the FE adds 4 more `limit=1` list calls for its counts (S10) | one `/counts` endpoint with `count() FILTER` (as analytics does), cached ~10 s | — |
| B17 | `api/contacts/service.py:32,47` | Past guests: `groups()` unbounded; ILIKE over archived contacts across the club (S4) | page `groups`; Meilisearch index for contacts | index on archived_contacts `(club_id, event_id)` if absent |
| B18 | `api/clubs/events_list.py:105`, `api/club_mailbox/router.py:161`, `api/club_alerts/router.py` | Events ILIKE (S3); no `waiting` filter (S5); alerts have no offset (S6) | trgm/Meili; add filter; add offset | trgm index |
| B19 | `api/events/volunteer/router.py:60`, `finance/router.py:76` | unpaged (small lists: volunteers, expenses) | low priority | — |

**Count:** 19 backend changes (B1–B19). **6 need migrations:** B1 (followers index + insights rollup), B5 (2 delivery indexes), B8 (missing-answers column + backfill), B13 (messages index), B15/B18 (pg_trgm + GIN indexes, together as one migration), B17 (contacts index, if absent). All index migrations should use `CREATE INDEX CONCURRENTLY` (alembic `postgresql_concurrently=True` inside an autocommit block). Per `migration_validation`, prove each one on a scratch DB first.

---

## Part D — Fix plan in waves

Effort: S ≈ ≤½ day, M ≈ 1–2 days, L ≈ 3–5 days. Owner: FE = frontend, BE = backend, MIG = migration.

### Wave 1 — Correctness (things that aren't fully working) · ~12 items, ≈ 6–8 dev-days

| Item | Owner | Effort |
|---|---|---|
| Q6 copy-from-older-event bug: fetch the source by id instead of the latest 6 | FE | S |
| Q8 Inbox "Waiting" and "Done" counts from the server (needs B18 waiting filter) | FE+BE | S |
| Q5 Past summary over all rows (server figure) | FE+BE | S |
| Q4 hard-coded Home copy ("Closed", "12 weeks", "Mon → Sun") | FE | S |
| Q15 send the review sort to `useRequestList` | FE | S |
| Q12 guests route reads `picked`/`refund` from the URL | FE | S |
| Q16 setup-features links → existing /v2 pages | FE | S |
| R6 add `DcErrorState` on certificates, results, inbox, email-edit, event-new | FE | S |
| Q7 followers segment/sort/search + speakers and past-guests search wired to the server | FE | M |
| Q14 "Export picked" exports the selection on the server (`ids[]`), not one page | FE+BE | S |
| Q1 club switcher; Q3 real login on the redesigned auth frame | FE | M |
| Q2/Q9–Q11/Q17/Q18 old links: build the /v2 screens still missing (swag add, activity create, grow editors, posts comments/pager, settings sub-pages, live editors) or accept them as a deliberate hand-off. Tracked as G-gaps in PARITY.md; this wave only decides which ship before /v2 goes default | FE | L (per PARITY) |

### Wave 2 — Scale blockers (break first as numbers grow) · 10 items, ≈ 10–14 dev-days

Order = what breaks first.
1. **B1/S1 followers SQL paging + insights aggregates** — slow at 10k, OOM at 100k+. BE+MIG, **L**.
2. **B5 delivery log keyset + indexes** — sorts ~400k rows per page on a big event. BE+MIG, **M**.
3. **B4/S11 payments list paged; load only on the Refunded tab**. BE+FE, **M**.
4. **B8 missing answers column** — loads the whole event on every guests view. BE+MIG, **M**.
5. **S12 waitlist pages past 1000** (backend already pages). FE, **S**.
6. **B2/B3/B6/B7 streamed exports + Home aggregates** (followers export, ticket zip, requests CSV, overview). BE, **M**.
7. **S14/S15/B14 server exports for check-ins and delivery log** (stop walking pages in the browser). BE+FE, **M**.
8. **S16/S17/B11/B12 print queue and card jobs: status + offset + server stats**. BE+FE, **S**.
9. **B9/B10 feedback aggregates; live questions/polls paged**. BE, **M**.
10. **S5/S6 inbox pagination (`fetchNextPage`), posts pager, alerts offset**. FE+BE, **S**.

### Wave 3 — Performance tuning · 9 items, ≈ 7–9 dev-days

| Item | Owner | Effort |
|---|---|---|
| B15/B18 pg_trgm GIN on registration name/email + events; Meilisearch for club-wide search (people, past guests, events, ⌘K) | MIG+BE | M (trgm) / L (Meili) |
| B16/S10 one `/counts` endpoint replaces 4 `limit=1` calls + the exact COUNT per page | BE+FE | S |
| S7/S21 SSE instead of polling: inbox (stream exists), print queue, check-ins, Q&A/polls/quiz; slow the bell to on-focus | FE+BE | M |
| S8/S22 query keys: Home key under `qk.clubs`; scope invalidation to `qk.events.detail(id)` + the affected list, not `qk.events.all` | FE | S |
| Q13 bulk role / bulk remove endpoints (one request, not N) | BE+FE | S |
| S9/S23 `next/dynamic` for shell extras (search, help, bell panel), QR, PosterThumb, EmailEditor; deep imports instead of barrels; add a bundle analyzer | FE | M |
| S13/S24 virtualise the review queue and the guests table; memoise rows; move selection into a store | FE | M |
| B13 messages kind filter + `(event_id, created_at)` index | BE+MIG | S |
| B17/B19 contacts and volunteers paged | BE | S |

### Wave 4 — Robustness and accessibility · 8 items, ≈ 4–6 dev-days

| Item | Owner | Effort |
|---|---|---|
| R7 resumable bulk jobs (server-side job with progress + a per-row result report) for confirm-all, message-many, bulk role/remove | BE+FE | M |
| Optimistic updates with rollback for attend, role, pin, Q&A status, confirm/decline | FE | S |
| R8 offline: queue check-ins/attend marks (the gate already has `scan-batch`) or block those actions while offline | FE | S |
| R1 skip link + breadcrumb `<nav aria-label>` | FE | S |
| R2 tabs: `tabpanel`, arrow keys, roving focus on DcTabs/DcSegmented | FE | S |
| R3/R5 keyboard routes for clickable rows (`<tr onClick>`, grow codes, people, posts); a non-colour "arrived" marker | FE | S |
| R4 help panel focus trap + return; scoped Escape | FE | S |
| aria pass on setup-features, results, money, feedback, closeout toggles | FE | S |

**Totals:** Wave 1 ≈ 12 items (plus the PARITY old-link screens), Wave 2 = 10, Wave 3 = 9, Wave 4 = 8. About 27–37 dev-days excluding the missing /v2 screens.

## Part E — What the coming admin redesign can share

Build these once in `packages/app-kit` / `@moa/ui` during Waves 2–4 and use them in admin from day one:

1. **Paged-list data layer** — `usePagedList({ key, fetch, params })` with URL-synced params (extends the existing `useListParams`), server search/sort/filter, keyset cursor or offset, `keepPreviousData`, and a matching backend helper (`keyset_page(query, order_cols, cursor, limit≤100)` + `count() FILTER` counts endpoint). Removes the fetch-all, `limit:1000` and `limit=1` count patterns at the source.
2. **Server table** — header sort → server, virtualised body (`@tanstack/react-virtual`), selection held as ids ("all N matching" as a filter, not rows), keyboard-navigable rows, sticky header, empty/error/loading slots.
3. **Streamed export** — backend helper `stream_export(query, columns, fmt)` (temp file + `FileResponse`, from `registration/export.py`) + an FE `ExportButton` that is a plain link.
4. **Bulk job runner** — server job + progress SSE + result report (R7), for admin bulk actions too.
5. **Confirm dialog** — typed-slug and plain variants with pending/double-submit guard and focus trap (the help panel and flow dialogs both need it).
6. **States** — `DcSkeletonPage`, `DcErrorState`, `DcNoAccess`, the offline banner, and a list empty state; one rule: a failed query never renders as empty.
7. **SSE hook** — `useLiveInvalidate(streamUrl, keyMap)` that turns server events into scoped query invalidations, replacing 3–15 s polling.
8. **Query-key factory rules** — `qk.<area>.list(params)` / `.detail(id)` / `.counts(id)`, with invalidation helpers scoped to one entity.


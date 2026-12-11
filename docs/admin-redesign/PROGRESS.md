# Admin redesign — progress (P7)

Branch `feat/admin-redesign`. New admin is built beside the old one under `/v2` (O15: switch all at once). Code-only so far: typecheck, lint, unit tests; no dev server or browser yet.

## W0 foundations — done
- `@moa/dc` in admin (tokens, DM Sans per O14, muted #6b7280 from dc).
- Shell: sidebar groups (Home, Needs you, Platform, Money, Catalogue, Outreach, Sales, System), top bar with ⌘K slot and bell, account menu (S7 part), icon rail at 1024, phone drawer (RS1–RS4). Nav items not yet rebuilt link to the old screens.
- Paged-list layer (`v2/data/paged-list.ts`), per-section errors with a Sentry reference (X2), role-limited rendering (X1: disabled + "Ask an owner — names"), confirm dialog (reason / typed / extra field, no double submit).
- `/dc-preview/[screen]` with fixtures; Playwright harness (`apps/admin/e2e`), not run yet.

## W1 sign-in and security — done (code)
- A0.1 + A0.2 `/v2/login`, A0.3 `/v2/setup-2fa`, A0.4 `/v2/accept-invite`, A0.5 `/v2/get-back-in`, SEC1 `/v2/security`.
- Audit defects fixed: a two-factor status that fails to load shows "Couldn't load", never "Off"; each session's Sign out has its own spinner.

## W2 restyled lists — most done (code)
- Shared: list table (`v2/ui/table.tsx`), `ListScreen` (`v2/ui/list-screen.tsx`: header, view chips, filters, panel, loading / X2 error / empty, pager), `ListExport` (CSV / Excel through the same server list, export_data only), `localPage` for the few small whole tables; `AdminConfirm` takes caller fields (`content`, `valid`).
- Built: PL1 `/v2/people`; CLL1 + CL1 + CD1 `/v2/clubs` (All / Waiting for checks / Verified / Web addresses; approve, reject with reason, bulk approve, create-club wizard; re-check / remove / check all); E1 `/v2/events` (Coming up / Past / All, club picker, type, fee, sort); OR1 `/v2/organisations` (`/orgs/admin/list`; block / unblock); SPL1 `/v2/speakers`; BL1 `/v2/badges`; payments list + GW1 `/v2/payments`; AV1 `/v2/avatars`; T1 `/v2/topics`; S2 `/v2/activity`; S5 `/v2/trash`; BA1 + WT1 `/v2/delivery`.
- Audit defects fixed: Speakers error state; badge revoke confirms (old B1 page).
- Rows open today's detail pages until W4 builds them.
- Built (9 Dec batch): M4 `/v2/payouts` + MS1 `/v2/payouts/[clubId]` (record dialog, over-balance 'Record anyway', void with reason), M5 `/v2/disputes` (list + reader, notes), RV1 `/v2/revenue` (Money › Overview opens it until M1), L1 `/v2/leads` (board + table), TR1 `/v2/team-reports`, GM1 `/v2/games` (linked from E1), SP1 `/v2/speakers/duplicates`, S7 `/v2/backups`.
- Audit defects fixed: lead contact remove confirms; Teamwork settings deletes confirm; admin role change confirms (user drawer); club message limits 'Back to the plan's' confirms; Subscriptions totals / Plans / Compare show an error, never ₹0 or empty; support-case tag changes no longer race.

## W3 Needs you — built (8 Dec, code + unit tests)
- N1 Support cases `/v2/support` (+ `/v2/support/{id}`), N2 My day + X3 `/v2/my-day`, N3 Mail `/v2/mail`, N4 WhatsApp `/v2/whatsapp`, N5 Flagged content `/v2/flagged` (in part). Readers reuse today's tested parts (case reader, mail-ui, WhatsApp thread, report card); pixel restyle of those later.
- N5: owner decision O6 open, so Hide while we check, club pushes as reportable, warn / pause pushes are NOT built (G7).
- Waits on backend: thread → case (mail, WhatsApp; batch 3), "Any channel" + overdue count on cases, WhatsApp opted-out filter + event picker, reports reason filter + author history + moderators' action (D11), mail → lead.
- Waits on deploy (batch 3, committed): My week (`/admin/my-week`) on N2's This week; Support role trimmed to no Sales/System.
- O8/O13 decided 8 Dec (see PARITY §7); B1 tile + M2 drawer follow in W4/W5.

## W4 detail pages — done in code (8 Dec; not pixel-checked)
- Shared: `v2/ui/detail.tsx` (header, banner, KPI row, URL tabs, two columns, Facts, ActionsPanel, DetailGate: 404 → "isn't here any more", else X2), `v2/ui/record-lists.tsx` (PagedPanel: server-paged sub-lists with their own offset; RecordHistory: audit rows for one record), `v2/data/console.ts` (batch 3 clients; every read `nullIfRouteMissing`).
- P1 `/v2/people/[userId]` (People rows open it; payments rows too). DPDP export: confirm with reason → the browser downloads the server's NDJSON (streamed, audited).
- C1 `/v2/clubs/[clubId]` (Clubs rows open it): checks, similar clubs, standing (Warned / Blocked / pushes paused, `v2/pages/club-moderation.tsx`, reused by N5). CL1 gains the Checks column; CLL1 the Paying view and Plan column.
- E2 `/v2/events/[eventId]` with Hide from discovery (O10); E1 gains the batch-3 views, capacity and stage (rows from an older server that ignored `view=` are not shown as if filtered).
- OR2 `/v2/organisations/[orgId]`; OR1 per-org counts (batch 3).
- SPD1 `/v2/speakers/[speakerId]` (+ Move to Trash, batch 3).
- LD1 `/v2/leads/[leadId]` (today's lead parts in the new frame).
- B1 `/v2/badges/[badgeId]` with the 4th tile Trials ending this week (O8).
- T1: interests edited inside a topic (no more trip to /interests).
- TS1 `/v2/team-settings` (nav item under Sales, O3).
- S4 `/v2/settings` (batch-3 keys incl. int limits; O18 keys "waits on backend").
- S3 `/v2/jobs` (batch-3 queue figures).
- S6 `/v2/developers` (KPIs + the four integrations screens as tabs).
- N5 finished (O6): Hide while we check (threads, comments) and the club's standing panel under the reader; users still can't report pushes.
- X1 / O16: owner picker under the reason; names for Support need `owners` on `/admin/ops/me` (backend, not built).

## W5 money + outreach — done in code (8 Dec; not pixel-checked)
- M1 `/v2/money` (nav Money › Overview now opens it) from revenue, payouts totals, open disputes and trials ending; fees/held/next run wait on backend (D18, D20).
- M2: Plan charges view in Payments with the refund drawer (part or all, why); ticket/store refunds removed from the admin list (O13: clubs refund those).
- M3 `/v2/plans`: Needs attention (Retry charge, Extend trial), Trials ending (keyset), today's tabs inside; B1 and M1 link to `?tab=trials`.
- O1 `/v2/push` on the batch-3 broadcast (dry run before send, test to my phone, topics ≤4).
- O2: health KPIs above Delivery's lists + a Failing webhooks view with Turn off.
- CA1 `/v2/announcements` (days + club filter on the existing admin notifications route).

## Backend batch 2 wired (feat/scale-clubs-v2, not deployed)
- Role map = the server's `ROLE_CAPABILITIES` exactly (`v2/roles.ts` `CAPS`, pinned by a test): Finance has no export_data, Content moderates, `handle_disputes` and `see_internal` added. Support has no see_internal (owner, 8 Dec later; server tightened in batch 3): no Sales or System, as X1 draws it.
- Viewers get 403 on `/admin/admins`: X1's line is "Ask an owner." without names for them (no call made).
- Trust this computer: box on A0.2, `trust_device` sent with the code (app-kit `login` / `googleLogin`, optional field). The gateway now re-roots an API-scoped cookie Path (`/api/v1/auth` → `/api/gateway/api/v1/auth`) so the trusted cookie comes back; Cookie passes up unchanged (`apps/admin/src/app/api/gateway/trusted-cookie.test.ts`).
- Forgot password: A0.5 sends the link; `/reset-password?token=` (and `/v2/reset-password`) checks and sets; both open in `proxy.ts`.
- Lost both: owner's "Reset two-factor…" (reason ≥ 10 + own code) on today's Admins page; `TWO_FACTOR_REQUIRED` sends the admin to set-up; a null role parses as "none".
- Invite: inviter's name and a name field. SEC1: two-factor-on and password-changed dates, trusted computers with Forget / Forget all. PL1: one counts call, Signed up this week (joined_since = the counts' own cutoff), fallback to per-view calls on an older server.

## Waits on deploy (backend batch 2)
- Finance / Content roles, no-role lockout, trust device, forgot-password, Lost-both reset, invite names, security dates, people counts + joined_since, 12-char passwords, 10 backup codes. All wired; each degrades quietly on today's server.

## Waits on backend (not built yet)
- D5/G1: Needs-you total is summed from existing counts until `/admin/needs-you`.
- Lists: Paying clubs + current plan (CLL1), Checks (G8), Warned / Blocked clubs (D13), E1's Today / Live / Drafts / With games / no-attendance views and capacity (D15), per-org counts (D16), badge last-7-days (D27), payment source views (D19), audit "last N days", Trash badges/speakers + purge (D23), avatar hide/order/usage (G16), topic followers (D26).

## Owner decisions applied (8 Dec)
- Password minimum 12 (`MIN_ADMIN_PASSWORD`), 10 backup codes (`RECOVERY_CODE_COUNT`) — the backend agent is moving its constants to match.
- Viewer sees no Sales or System (already so in `roles.ts`).
- "Lost both": another owner resets two-factor after their own step-up, with a reason, logged. Copy on A0.5 says so; the button stays disabled until the backend reset lands.

## Owner questions - O2, O3, O6, O7, O9–O12 still open; nothing depending on them is built. O8 decided (B1 4th tile = Trials ending this week, batch 3) and O13 decided (no clawback; admin refunds only for plan payments; drop the next-payout line) on 8 Dec.

## Pixel exceptions
- Google button is Google's own (GSI), not the App Button.
- Ops banners above the shell still use the old style.

## Backend batch 4 + 5 wired (9 Dec; feat/scale-clubs-v2, not deployed)
- New clients in `v2/data/batch4.ts`; each read degrades to "not on this server yet" and each filter an older server ignores is detected from the rows (never passed off as filtered).
- O1: typed SEND → `confirm: "SEND"`; opened % / turned off per push and on the KPI (B).
- N1: Ask an owner… on a case → owner's bell + email + internal note (A); owners from `/admin/ops/me` for every role (X1).
- N5: Reason filter, Earlier reports (`author_id`), held tag, author's earlier reports (C).
- CL1/CLL1: Warned / Blocked views + standing on rows (D); Verified tag on rows (batch 5).
- C1: Verified tag switch (batch 5 item 2) and Email owner… (G). M3: Email owner on Needs attention rows (G).
- B1: Give asks why (`reason`), shown on recent awards (D).
- CA1: per-send club link, opened %, Big / At limit, open reports → Flagged content, Big sends view (E).
- O2/WT1: Ask Meta again per template; Tell the club on failing webhooks (F).
- M1: Credit packs tile + row (G); Fees held / Paid out / Next payout run dropped (approved difference); M4 drops Next payout run.
- M2: Tickets / Store views split each payment, `sums` as the view total, refund method (item 2); no ticket refunds (H).
- S4: `free_event_size`, `refund_window_days` (item 3).

## W6 the rest — built (9 Dec, code + unit tests; not pixel-checked)
- H1 Home `/v2` (nav Home opens it): greeting, today's KPIs (`/admin/overview`), Waiting on the team (`/admin/needs-you`, role-filtered, one action each; older server: the sidebar's counts), Health (`/admin/health`), Money this month. RS1–RS3: same layout narrowed; phone = 2 × 2 KPIs, waiting rows without buttons, no Health / Money (O7).
- NT1 bell panel in the top bar + NT2 `/v2/notifications` on the per-admin bell (`/admin/my-alerts`, prefs = Choose what I get; `owner_asked` → the case). Older server: shared `/admin/alerts`, no prefs.
- K1 ⌘K (`v2/shell/command-k.tsx`) on `/admin/search` (5 groups) + Actions by role + Go to; ">" actions only; ⌘Enter new tab. Older server: people / clubs / events lists.
- S1 `/v2/admins`: role cards (5 roles), role change with confirm, invite (name + role), resend, Reset two-factor, Remove (typed), last owner guarded.
- MO1 `v2/motion.css`: the admin's §8.3 values over dc's; page cross-fade; Settings rows flash when saved; reduced motion → 120 ms fade.
- Lists: every list pages and searches on the server except GM1 + MS1 (server sends the range whole / capped) and the bounded BL1, WT1, S1, SP1 (PARITY §11.1, Q-paging).
- Owner questions raised: Q-tiles, Q-ask-elsewhere, Q-paging, Q-badge-why (PARITY §7.7).
- Next: the pixel pass (needs the visual lane: `npm run e2e -w @moa/admin`, frames in `apps/admin/e2e/frames.ts`), then deploy batch 3–5 and walk each "waits on deploy" on a real server.

## 8 Dec, pixel lane 2 (admin)
- Shared: the extra 24px page padding is gone from every v2 page, ListScreen and DetailGate (the shell's content card already pads). Lists: gap 24, 50px table header, no pager when everything fits on one page. Record pages: tabs are Figma's chips, Facts rows are label-left value-right at 41px, PanelHead is 50px.
- CL1 passes (L 1.14 / D 1.02). C1 passes (L 2.0 / D 1.8). H1 is unchanged (owner-accepted tag flag).
- Fix: `similar_name` was read inverted (the server sends true when no similar club exists).
- PAYOUTS REVERSED: the M1/M4/MS1 payout tiles and M2's next-payout refund line are back, wired optional to batch 7 (BATCH7.md wasn't written yet; field names `held`, `next_run {on, clubs, amount}` and statement `next_run_on` are my guesses, so check them against batch 7).
- Batch 6 wired (optional), except D15 (event charts, event.tsx) and D12 beyond C1's checks.
- Harness: frame `check`, decoded-query fixture match, `PX_PROBE=<css>` prints element boxes. The compare script needs a python with PIL (pyenv 3.11 here; `python3 -I` loses it).
- Next: P1 (needs a rework like C1's: header actions More actions / Suspend, tabs above KPIs, Events / Support cases rows, Details / Admin access / Owner actions rows), then E1/E2, N1, N5, M1, M2, B1, S1.


## 9 Dec, pixel lane 3 (admin)
- Owner answers recorded (PARITY §7.7): pronouns stay "them"/"their" (masked words only); text width will be calibrated in `@moa/dc` after both lanes stop, so drift is listed per screen in SCREENS.md with px offsets; batch 7 real contracts wired (`v2/data/batch7.ts`: summary, records(/{id}), sent, failed, clubs/{id}/balance; runs off after deploy = "Runs off"); batch 8 (first run review, commission % per plan, owner name, email-confirmed, org short name/city, similar clubs' org/followers, trial length) NOT wired yet: BATCH8.md wasn't written.
- P1 passes (L 1.80 / D 1.62), E1 passes (L 1.15 / D 1.07), E2 passes (L 1.48 / D 1.64) with D15's sign-ups chart. Shared: `RecordRow` (ui/detail), `ClubSelect` ("Any club" App Select), ListExport is the App Button, list meta 13px. CL1 / C1 re-run after the shared changes: still pass.
- Asked of the backend (optional now): P1 data (PARITY §4.1), E2 data with proposed names (§4.2: confirmed/waitlist, per-event refunds, payments_to, hosts, `/events/admin/{id}/guest-fixes`).
- Next: N1 (refs saved: N1-support-case-{light,dark}.png; fixture needs /support/topics, /admin/support/cases/1, the Mine list), then N5, M1, M4 (records tabs + Mark sent / failed are in batch7.ts, not on the page yet), MS1 (balance card + lines), M2, B1, S1, then the rest. C1's banner "them" for Figma's "her" has no mask yet (passes without one).
- Batch 7 open point: the backend keeps admin ticket refunds blocked (CLUBS_REFUND); M2's drawer still offers the platform-gateway ticket refund from "PAYOUTS REVERSED" — owner to confirm which wins.

## 9 Dec, pixel lane 4 (admin)
- Text width: took the `packages/dc` part of 2a70910 from feat/clubs-redesign (b0b4f75): `font.sans-variation` normal, `.dc` `font-optical-sizing: auto` (QUALITY_BAR_PIXEL §6). A plain cherry-pick conflicted on clubs screenshots that rename detection mapped onto admin tools, so only the dc files were applied. Re-measure of H1/CL1/C1/P1/E1/E2 (+ C1 dark): NOT done yet, see below.
- Backend batch 8 wired, optional, waits on deploy (4912711, `v2/data/batch8.ts`):
  - First run review `/v2/payouts/first-run` (GET /admin/payouts/first-run, keyset): would-pay per club with the breakdown, Record a past payment (M4's dialog, idempotent by UTR on the server), Turn on payout runs (owner, needs the "reviewed" tick, POST /admin/payouts/runs) / Turn off. M4 shows a "First run review" button only while the summary says runs are off (not drawn; absent in the Figma fixture).
  - Commission % per plan in the plan editor (PUT /admin/plans/{id}/commission, saved apart from the plan form; "waits on deploy" when the plan read has no `commission_bps`); MS1's fees caption adds "commission ₹…" when the statement has it; run lines read `commission_amount`; summary `commission.plans`.
  - H1 Needs you: `negative_balances` → "Clubs negative 30+ days", opens `/v2/payouts/negative` (GET /admin/payouts/negative, 30+ days / All).
  - N5: `club_action_by_user.name` instead of "person #id". C1: similar clubs' `organisation.name` + followers, `email_confirmed_at`, org `short_name`/`city`, `requested_plan_trial_days` (was guessed as `requested_trial_days`). OR2 edit form: Short name + City (ignored by an older server). Old badge page (`features/badges/components/badge-detail.tsx`) now asks why (≥3, ≤300) and sends `reason` (BATCH8 8d).
- Batch 9: BATCH9.md not written yet at the end of this run; M2's ticket Refund… already shows only for `gateway: "platform"` captured payments with the next-payout note (matches the owner's YES); endpoint/role check to confirm against batch 9.
- Pixel pass blocked: swap stayed at 4.86–4.96 GB all run (the other lane's processes; my server stopped by PID as the rule says). H1 light was measured once before stopping: mean 0.97, 2 edges flagged at y 570/598 x 854–903 (look like the tag row; H1 had an owner-accepted tool flag there before). N1 fixture drafted (`e2e/fixtures/N1-support-case.json`), not captured. M4 light ref saved (`figma-refs/M4-payouts-light.png`; the frame is the Record a payout dialog open).
- Second try (swap fell to 4.47 GB): starting the dev server took swap to 5.39 GB before a capture ran; server stopped by PID, lane ended. Next run: the re-measure needs the other lane idle (or one lane at a time).

## 9 Dec, pixel lane 5 (admin)
- Re-measure after the opsz fix (b0b4f75), all still pass: H1 L 0.97 / D 0.84 (same 1px '5 new' tag flag), CL1 1.00 / 0.89, C1 1.95 / 1.76 (now with the Q-pronoun mask on the banner's "them": unmasked it was 2.0002), P1 1.67 / 1.51 (same Came/No-show tag flags, crops identical), E1 1.05 / 0.98, E2 1.51 / 1.36 (same Merge / disabled Delete flags).
- Text drift NOT cleared by the opsz fix: at 14px opsz auto = the old pin, and the admin's 14px body values still run 1.7% narrower than the admin Figma refs (C1 right-aligned values 2–5px, P1 Details +3px). Probed: 14px/400 DM Sans, opsz auto, no tracking. Clubs' calibration says 14px matches there, so the admin file's value style needs a look in Figma (Q-text-14).
- Backend batch 9 wired (2c71f38, optional, waits on deploy): see SCREENS "Batch 9".
- S1 rebuilt to Figma (cf92d82): boxes + colours pass L 1.55 / D 1.42; copy waits on Q-S1-counts (Figma's 10 admins / showing 6 vs 6 drawn rows) and Q-S1-reset (where Reset two-factor… lives; the name opens it for now).
- N1 not started: Figma's reader has no side panel (assignee / status / priority / topic / tags / timers / linked records), no Attach files, no Ask an owner; composer is Reply / Internal note + "Insert a saved reply" + "Sends from support@ · marks 'Waiting on them'" + Send reply; list has Any channel + Any topic side by side, selected row yellow. Needs an owner call on where the case controls go (Q-N1-panel) before a pass is possible; fixture also needs GET /support/topics and /admin/support/saved-replies.
- M4 not started: fixture missing (/admin/payouts?owing=true…, ?limit=1, /summary) and the frame is the Record a payout dialog open (needs a frame `open` step in capture.mjs). Light ref only.
- Harness: `PX_PROBE_FONT=1` with `PX_PROBE` prints computed font size/weight/tracking/opsz. The /dc-preview seed no longer pre-fills ["admin","admins"] on the admins screen (S1 reads its gateway fixture).

## 10 Dec, pixel lane 6 (admin)
- Q-text-14 settled, not a token issue: the admin Figma's 14px styles are App/Body (DM Sans Regular 400, opsz 14, 0 tracking, 20px) and App/Body Medium (500, same) — identical to clubs. The "1.7% narrower" was weight: every Details value (C1, P1, …) is App/Body Medium in Figma and was `dc-body` (400) in `Facts`. Now `dc-body-medium`. C1 L 1.95 → 1.65 / D 1.76 → 1.47; P1 L 1.54 / D 1.38.
- S1 done: fixture sends Figma's counts as optional server fields `total` (10) and `by_role` (2/4/1/1/2); the eyebrow says "10 admins · showing 6" only when the server's total is larger than what it sent (no filter/search). L 1.52 / D 1.40, no edge off. Reset two-factor… stays on the admin's name.
- Refs exported (get_screenshot at maxDimension 1440 = Figma 1x, byte-identical to the older M4 light ref): M4 dark, MS1, M2, B1, K1, NT1, NT2, N2 (light + dark).

- N1 rebuilt to Figma (3eba8a4): list (Any channel + Any topic, lit row with 3px left rule, created time), reader head (Merge, Turn into a lead; tags: priority, topic, Assigned to you, reply due), thread bubbles, the linked record card ("Open payment"), composer (Reply / Internal note, reply box, Insert a saved reply, caption, Send reply → today's preview). Details panel: the tags row is its toggle (no pixels added); it holds Ask an owner, CaseSidebar (status, priority, assignee, topic, tags, take), LinkedPanel. Files: drop / paste on the reply box, or "Attach files…" in the saved-reply menu. counts.overdue (proposed) for "3 past their reply time". Not measured yet.
- M4 (3eba8a4): G53 form dialog `AdminFormDialog` (560, r20, "Logged as", scrim ink 25%, centred over the content +140px), Paid on reads "Mon 7 Dec 2026" over the native picker, Figma's 7 columns (Fees added), dc-small values, Name cell without picture, lit row while its dialog is open. Owed money view: no search / sort / export (All clubs keeps them). Proposed summary fields: payouts_this_month, fees_this_month, run_cadence; row `notify: "email"` for "They’re told". capture.mjs: `click` + `clickIndex`, `fill`, `wait`. Not measured yet.
- MS1 (3eba8a4): AdminPageHeader, Export CSV (menu: CSV / Excel), Record payout secondary, DayPill range (From / To), search only when > 25 in range, Figma's column widths, "due Fri 11 Dec". Not measured yet.
- B1 (8da5a70): page header (Delete… menu: Move to Trash / Delete now; Edit), Total given "Since Mar 2025", Recently given (count + See all → recipients), Give by hand: Person combobox (↑↓ Enter; "8 events" / "already has it"), Why, Give badge (no confirm; Take back undoes). Mask: O8 4th tile. Not measured yet.
- Shared: a page shorter than the page size is the last page (no pager), so Figma's "18 clubs / 23 in range" samples with 4 / 3 rows draw no pager.

- Measured 10 Dec (slot 3): N1 L 1.07 / D 0.95, M4 L 0.64 / D 0.59, MS1 L 0.70 / D 0.65, B1 L 0.71 / D 0.88 (O8 mask), all no edge off. Fixes on the way: MS1 crumbs are "Payouts / {club}" (no "Money"); B1 Edit is a secondary md button; M4 scrim is ink 50% and the dialog title/description use explicit sizes (shadcn's text-lg / text-sm won the merge before); admin fields focus with Figma's 2px link-blue border (no halo).
- DcPanelHeader keeps py-4 (H1's headers are 51 with the rule); it takes a `className`, and MS1's two panels use py-3.5 (Figma draws those 50 with the rule). A shared py-3.5 had pushed H1 to 2.45.
- Regression run after the shared changes: H1 0.97, CL1 1.00 / 0.89, C1 1.60 / 1.43, P1 1.52 / 1.36, E1 1.05 / 0.98, E2 1.51 / 1.36, S1 1.52 / 1.40 — same as before (P1/E2/H1 tool flags are the known tag/button-hug runs).

- M2 to Figma: the list is Figma's (Payer, For, Amount right-aligned, Status, Money goes to, When "1 Dec, 09:12", ⋯ menu: Refund… / Open person / Copy payment ID); Last 30 days / Any status / Goes to anyone selects; counts only on Failed, Refunded, Club gateways; Disputed moved into the Status select; sort select dropped (Figma has none; `?sort=` still read). The refund is M2's 480 drawer (`payment-refund-drawer.tsx`) over a 50% ink scrim; the row stays lit. O13: the brief said "no clawback", but PARITY §7 records the owner's reversal the same day, so the drawer keeps "Taken from {club}’s next payout" (the frame's own words). Proposed fields: payment `for_label`, `club`, `kind` (plan charges in All), `refund_to` (D19), list `since`. capture.mjs: `click` may be a list of {role, name, index}. L 0.62 / D 0.58, no edge off.

- A0.1 / A0.2: the auth page background was the `.dc` rule's subtle, not sunken (unlayered `.dc { background }` beats Tailwind's layered `bg-*`; same reason dialogs need `!bg-dc-bg`): now `!bg-dc-sunken`. A0.1's preview draws Figma's "Continue with Google" button + "or" (`SignIn googleStandIn`); live keeps Google's own button (branding rule). A0.2: Verify is always enabled (Figma) and says "Type all 6 digits." when short; "Back to sign in" removed (not in Figma; reload or browser back). A0.1 L 0.12 / D 0.11; A0.2 L 0.12 / D 0.11.

- A0.3–A0.5 (10 Dec, refs exported): A0.3 preview draws Figma's QR placeholder (live: the real code in the same 160 box), the key in DM Sans, Turn on always lit ("Type all 6 digits." when short), fixture key JBSW Y3DP EHPK 3PXP. A0.4 is "You’re invited to MyOtherApp Admin", Email first then Your name (no hint), no autofocus, Accept always lit, foot line left. A0.5 is Figma's option rows (text left, button right): Send link mails the ?email= sign-in passed, or asks for the address first; Ask an owner shows whom to contact. A0.3 L 0.21 / D 0.19, A0.4 L 0.16 / D 0.14, A0.5 L 0.19 / D 0.18, no edge off.

- K1 (10 Dec): Figma's palette (680 at top 120 over the content, ink 50% scrim, title-m input, Esc pill, eyebrow groups, 32 icon squares, lit row accent-soft + accent icon + "Enter ↵", Action tags, sunken key-hint footer). The top club hit adds Give a plan to {club} (→ its Plan & money tab), Open {club}’ support cases (→ Support searched by name), Payouts › {club} statement, by role. Proposed /admin/search fields read as optional: clubs city, followers_count, plan, open_cases, owed; people created_at; payments label, created_at. capture.mjs `press` (Control+k). L 0.74 / D 0.69.
- NT1 / NT2 (10 Dec): one AlertRow (dot in --chart-data, short kind tag + India time, title, line); the bell drops kind chips and per-row buttons (a row opens and marks read), shows "N new", Unread / All counts, newest 5, "N more unread", See all notifications; NT2 has chips with counts, Every kind select, day panels "N unread" (header 50 with its rule), one action per row, the 30-day note. Proposed my-alerts `total` (All's count). New kinds read: job_stuck, webhook_failing, daily_takings. NT1 L 0.91 / D 0.79, NT2 L 0.73 / D 0.67; only the tags' 1px text hug flagged (as H1).

- N2 (10 Dec): headers carry counts (py-3.5: Figma's 50 with the rule), one button per follow-up (case / club → Open, lead → Done), "N things due today" counts the overdue too, late days are India calendar days, open-case rows are links with Reply due / Waiting on them / Due tomorrow tags. Proposed optional fields: follow-up `context`, `club`; case `requester_name`, `channel`, `reply_due_at`, `due_at`. L 0.58 / D 0.51.

- N3 (10 Dec): the admin draws its own row + reader (`v2/pages/mail-reader.tsx`) on @moa/mail-ui's hooks; mail-ui's ThreadView/ThreadRow stay for the clubs dashboard. mail-ui threadSchema gains optional `support_case_id` (backend has it) and proposed `from_org`; lead-match gains proposed `owner_name`, `last_contact_at`. The newest conversation shows open when none is picked (Figma). Row actions (Mark unread / Archive / Spam / Delete…) on a ⋯ shown on hover/focus only. L 0.83 / D 0.78; only the chips' text hug flagged (each ~1.5px narrower; 4th chip 5px left) — recorded as assumed.

## 11 Dec, pixel lane 7 (admin)
- Refs: every remaining admin frame exported over the REST images API at 1x (41 screens, light + dark; MO1 light only) into `e2e/figma-refs/<frame>-{light,dark}.png`; `pixel-frames.json` rows carry the dark ids and real heights. Scratch dump tool for node boxes/colours lives in the lane's scratchpad (nodes.py), not the repo.
- Shared: ListPanel's footer overlaps the last row's rule (-mt-px, Figma draws one line); ListScreen `more` = Figma's "Showing 5 of 64 · Load more" (asks for N+25 rows, pager past 100); PagedPanel's short page is the last page (ListScreen's rule); ListExport `tone` (ghost Export in OR1/PL1/CLL1/GM1); DetailHeader `center`; `sep()` writes Sep, not Chrome's "Sept", in every date helper; nav item `also` (Games lights Events).
- OR1 (L 0.62 / D 0.55), PL1 (0.68 / 0.61), CLL1 (0.57 / 0.51), CD1 (0.58 / 0.53), GM1 (0.53 / 0.48), OR2 (0.81 / 0.74): all pass, no edge off. Regression of the 21 done: same means, only the known text-hug tag flags.
- Assumed: OR1 rows have no Block… (it lives on OR2), status is Active / Blocked (no Verified / Listed), sort sends `sort=clubs` (proposed); CLL1 draws its own chip row (All clubs, Waiting for checks, Verified, Paying, Web addresses) in every view but Applications, which keeps CL1's; CLL1 status is Verified / Waiting (no "Verified tag"); CD1 has no Export or Create a club, statuses read Live / Waiting / Not working, a server sentence in last_error shows as is; GM1 has no search until there's a second page, All time opens both ends (`from=all`); OR2 drops the History chip (Figma: Clubs / Events only; the Activity log keeps it) and the College domain fact, phone is masked like N4, Delete sits in a Danger zone.
- M1 (L 0.86 / D 0.77): chips This month / Last 3 / Last 12 months, Export (the months as CSV/Excel), Figma's bars (this year, this month lime with 10px headroom), Needs action rows only when non-zero (failed charges = past due, as Figma counts them), Where the money is = this month. Sidebar now shows Clubs (applications waiting) and Disputes (open) counts like Figma (two limit=1 reads, shared cache keys).
- Proposed (batch 19, optional, read as such): revenue `mrr_last_month_paise`, counts `in_grace_first_ends_at`, by_plan `price_paise` + `cycle`, series `credits_paise`; payouts summary `record_over`; orgs `created_at`, `blocked_at`, `region`, `created_by_name`, `sort=clubs|name|created`, analytics `paying_clubs`, `events_this_term`; clubs list `plan.cycle`, `draft_events_count`; club-domains `sort=problems`, `failing_since`, `ssl_expires_at`; games overview `sort=players`, totals `events_in_range`, `clubs`, `clubs_both`, `checkins`, cards `prizes_claimed`, hunt `started`, `avg_minutes`, `connected_now`.

## 11 Dec, pixel lane 8 (admin)
- Chip / tag / button text width (M3 light, N3, N4 dark): Figma sizes a hugging text box to its text width rounded UP to a whole px. Measured over all 80 App Chip / App Tag / App Button labels in the admin frames: Figma − Chrome is 0..1px every time (DM Sans 13/500 and Plex Mono 12). Chrome hugs the fraction, so each text run came out up to 1px narrow and a chip row drifted 3–5px by its fourth chip. Fix at the component level in `@moa/dc`: `DcFit` (primitives.tsx) sets a text run's min-width to ceil(its used width), batched into one read pass per commit before paint, re-fit once when fonts land; DcChip (label + count), DcTag and DcButton (plain-text children) use it. The old per-screen hacks are gone (ViewChips' and DetailTabs' `ml-px`, DetailTabs' `px-[12.5px]`). M3's chips now probe at Figma's exact boxes (128 / 73 / 120 / 119 at 329 / 465 / 546 / 674). Clubs shares `@moa/dc`, so its F3.4 chip note (QUALITY_BAR_PIXEL §6 "Watch") should get the same gain when this merges.
- Pill edges: `pixel_compare.py --pills` (owner rule, 11 Dec). An edge the 48px run misses gets a second check only when it is short (≤ 120px: a pill, tag or small button). At 25/50/75% along it, the capture must step within 1px of every step the ref makes there. For a pill's top and bottom, the pill's middle row is also scanned out from each end of the run to its outer side, ref vs capture within 1px. Negative test: M3's Plans chip moved 2px right fails. Longer edges get no second chance. `--crop` and `--run` are documented in the usage line.
- Re-measure of every done screen (37, light and dark, masks from `pixel_masks.txt`): 74 of 74 pass. Means fell everywhere (H1 0.97 → 0.64, C1 1.65 → 1.40, E2 1.51 → 1.32, N3 0.83 → 0.66). N3 and N4 dark now pass with no edge off. Pill-checked: H1, NT1, NT2, P1 (Came / No-show), E2 dark (Merge / Delete), M5 (Won), RV1 (Failed), S3 (Stuck / Failed), A0.2 (code-box sides). Counted done: M3, M5, RV1, S3.

### Resume here
- Done DONE 11 Dec lane 9: SPD1 (L 0.79 / D 0.72), T1 (0.99 / 0.87) → 47 of 65 done.
- Next: NEXT: SP1, AV1, O1, O2, CA1, BA1, WT1, L1, TR1, LD1, TS1, X1, RS3, RS4, MO1 (no frame yet); most need a fixture first, then layout. ALWAYS run ~/.pyenv/versions/3.11.11/bin/python3 by absolute path (plain python3 = 3.13 framework build prints nothing and exits 0).
- Assumed, owner to confirm: N1 tags row opens Details; N1 files via drop/paste + saved-reply menu; M4 Owed money without search/sort/export, "They’re told" only with notify=email; MS1 Export CSV is a CSV/Excel menu, search only past 25; B1 Delete… is a menu (Trash / Delete now), Give badge without a confirm; A0.1 live page keeps Google's own button; A0.2 has no "Back to sign in" and Verify is never greyed; A0.3 Turn on / A0.4 Accept never greyed (short input says so); A0.5 Send link without a known address asks for it first, Ask an owner reveals whom to contact (no call: they're locked out); K1 club actions go to the club's Plan & money tab / Support searched by the club's name; NT1 has no kind chips or per-row buttons (Figma), the row itself opens; N2 lead follow-ups get Done, case/club ones Open (one button, as Figma); N3 opens the newest conversation by default, row actions hide behind a hover ⋯, a thread already a case says Open case, chip text-hug drift accepted (same on M3's Plans chip in light); M3 Needs attention lists only trials with no card on file, Trials ending is a chip only while open (?tab=trials / from M1), a subscriber row opens the club's Plan & money tab; M5 has no search/sort row until a second page (sort still reads ?sort=), "Add a note" opens a box under the notes with Save note / Cancel, days left count India calendar days; RV1 charges show this month by default (a chart bar picks a month, ?month=all for every month), Details opens the club's Plan & money tab, See all opens Plans & subscribers; pill tags/chips under ~75px can miss the 48px edge-run minimum on identical boxes (antialias), recorded per screen; GW1 shows Figma's three chips (All payments / Refunds / Club gateways) in place of M2's seven, Turn off… is a plain ghost button (not red) as Figma; S2 has one panel per India day, no action/sort selects (?action= / ?sort=oldest still work), Last 7 days by default, From = the record's area; S3 lists stuck/failed/retrying together (newest 25 of each, a line says how many more), Running "Normal" with a runner, Queues "Healthy" under a 5-min wait, queues named from job names and added up, Cancel still confirms; N4 says "Open their page" / "their last message" (Q-pronoun), Any club / Any event list the clubs and events of the chats loaded, a STOP chat shows an Unsubscribed tag with no unread tag, the pager shows only past one page; N5 keeps Figma's note "tells {name} which rule it broke. Reporters get a “thanks, we acted” note" (backend must send both: proposed), the club's standing panel only under reports about a club itself (a post's club name links to the club page), the search also filters the loaded page when the server ignores `q`; P1 Erase (DPDP) is a fifth Owner actions row "Erase (DPDP) · Anonymise them everywhere · Erase…" (red), hidden for admins/club accounts/yourself, then back to People; M2 keeps the next-payout line (owner reversal of O13), Disputed lives in the Status select, no sort select, "All of it" refunds what is left (`rest`), "Part of it" is part of the ticket; a short page is the last page; proposed backend fields (counts.overdue, channel filter, payouts_this_month, fees_this_month, run_cadence, notify, event_name, events_attended, badge created_at, admins total/by_role).

- Later in the lane: S7 Backups + account menu, SEC1, X2, X3, BL1, SPL1 pass light + dark; full re-measure of all 48 pixel-checked screens: 96/96 pass (B1 got KpiRow `stretch`).
- Harness: frame keys `systemTheme` (the app follows the device; S7's menu reads "Match my device") and `fail` (calls answered 502; X2's money panel). The preview no longer seeds sessions / two-factor for S7 and SEC1 (their fixtures answer).
- Assumed: S7 the Expires cell pins / unpins (Figma draws no pin button), "Kept off this server" strip dropped; SEC1 trusted computers panel only once one is trusted, Figma's lower-case "required for every admin"; X2 Figma's "The money summary didn’t load", reference masked (one per failure); BL1 most given first (Figma's sample rows contradict its own meta: masked), no row Delete (on B1), no Export / sort picker; SPL1 Hide / Show on the speaker page, most talks first, "Any city" from proposed `cities` else the page's.
- Proposed (optional): backups `label` / `created_by` / `expires_at` / `keep_days`; speakers list `cities`.

## 11 Dec, pixel lane 9 (admin)
- SPD1 (L 0.79 / D 0.72, no edge off): Figma's page: header without tags while active (Hidden / Merged / Removed tags only otherwise), "claimed {her} profile on …"; KPIs Talks ("N this term") / Clubs (the clubs that keep the speaker, names as caption) / People reached / Rating (Following dropped); Talks table Talk (title over the event) / Club / Date, server order; History in words ("Merged with “X” by Y", "· can be undone for 30 days" within 30 days, "Claimed her profile · email", "First added from a talk at {club}"); About; Contact, per club as Facts ("Via club only" when the club kept no address); More rows (57): Hide / Show again, Invite… (unclaimed), Unmerge (itself if merged away, else the newest profile merged in), Remove… (typed). TwoColumns `wideSide` (666 + 380). Crumbs "Speakers / {name}".
- Assumed: photo and Move to Trash live in the Edit profile dialog's footer (Figma draws neither); topics no longer in the subtitle (they're in Edit profile); "Where it came from" panel folded into History.
- Proposed (batch 23, optional): speaker `pronoun` (her/his/their; "their" when absent), `talks_this_term`.
- T1 (L 0.99 / D 0.87): Figma's page: subtitle "The order here is the order people see in the app and on myotherapp.in/topics", New interest + New topic (secondary); rows 65: drag handle (plain icon button; drag the row, or focus the handle and press ↑/↓), 40 emoji tile, "N interests · N followers", interests as neutral tags without dot, as many as fit on one line (max 290, the rest wrap out of sight), Edit (ghost). Edit lights the row (accent-soft) and opens the side panel "Editing: {topic}" (Name / Web address shown as "/topics/slug" / Emoji, Delete topic… / Save); New topic opens it empty (Cancel / Add topic). "Where topics show" Facts (4 fixed rows). TwoColumns `sideWidth` 340 | 360 | 380 (replaces SPD1's wideSide). Frame: `?size=6` ("8 topics · showing 6", PL1's precedent) + click "Edit AI & ML".
- Assumed: the clubs / upcoming-events counts per topic (GET /interests/topics) are no longer shown (Figma draws followers only); "+ Interest" chip replaced by the header's New interest (topic picked in the dialog, the edited topic preselected); the move up/down buttons replaced by drag + arrow keys on the handle; Delete lives in the edit panel. Startups' tags start 2px left (each of Figma's 49.x text widths rounds up to 50 in DcFit) — chip text-hug drift, accepted as on N3.
- Python: plain `python3` here is the 3.13 framework build that prints nothing and exits 0. Every measurement in this lane (and lanes 7–8's px.sh) ran `~/.pyenv/versions/3.11.11/bin/python3` by path and printed real numbers; a deliberate mismatch (T1 ref vs SPD1 capture) prints FAIL mean 5.22.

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

## W2 restyled lists — in progress
- Shared: list table (`v2/ui/table.tsx`), `ListScreen` (`v2/ui/list-screen.tsx`: header, view chips, filters, panel, loading / X2 error / empty, pager), `ListExport` (CSV / Excel through the same server list, export_data only), `localPage` for the few small whole tables.
- Built: PL1 `/v2/people`, CLL1 + CL1 + CD1 `/v2/clubs` (views All / Waiting for checks / Verified / Web addresses; approve, reject with reason, bulk approve, create-club wizard; domains re-check / remove / check all), E1 `/v2/events` (Coming up / Past / All, club picker, type, fee, sort), OR1 `/v2/organisations` (on `/orgs/admin/list`; block / unblock), SPL1 `/v2/speakers` (views, topic, club, sort, server export, hide / show), BL1 `/v2/badges` (views, typed delete).
- Audit defects fixed: Speakers error state (never "No speakers match"); badge revoke confirms (old B1 page).
- Rows open today's detail pages until W4 builds them.
- Next: AV1, T1, payments + GW1, S2, S5, BA1, WT1, M4, M5, MS1, RV1, L1, TR1, GM1, SP1, S7.

## Waits on backend
- PL1: "Signed up this week" needs a joined-since filter on `/user/admin/list`; view counts are one call each (D17).
- G13: Finance and Content roles; an admin with no role gets no access (O1 yes). Frontend already draws both and the no-role page.
- G20: "Trust this computer for 30 days" (O4 yes): no field on `/auth/token`; the box is hidden until there is.
- Admin forgot-password: `/auth/password/forgot` serves app accounts only, and sends a code, not Figma's link. A0.5 button drawn disabled.
- G21 + O5: "Lost both" owner-assisted reset.
- Invite: inviter's name not in `/admin/invites/check`; no name field in the accept body.
- SEC1: dates for "two-factor on since" and "password changed" are not stored.
- D5/G1: Needs-you total is summed from existing counts until `/admin/needs-you`.

## Owner decisions applied (8 Dec)
- Password minimum 12 (`MIN_ADMIN_PASSWORD`), 10 backup codes (`RECOVERY_CODE_COUNT`) — the backend agent is moving its constants to match.
- Viewer sees no Sales or System (already so in `roles.ts`).
- "Lost both": another owner resets two-factor after their own step-up, with a reason, logged. Copy on A0.5 says so; the button stays disabled until the backend reset lands.

## Owner questions - O2, O3, O6–O13 still open; nothing depending on them is built.

## Pixel exceptions
- Google button is Google's own (GSI), not the App Button.
- Ops banners above the shell still use the old style.

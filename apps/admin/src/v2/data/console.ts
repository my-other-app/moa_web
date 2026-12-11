"use client";

/**
 * Backend batch 3 (feat/scale-clubs-v2, docs/scale/BATCH3.md), not deployed
 * yet. Every read here goes through `nullIfRouteMissing`: an older server
 * answers 404 for the route, the read gives null, and the screen says
 * "not on this server yet" instead of a zero or an error. Writes on an
 * older server fail with the server's own 404 words in the confirm dialog.
 *
 * Schemas are lenient (`catch`) on figures, strict on ids: a missing count
 * is drawn as "—", never as 0.
 */

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { nullIfRouteMissing } from "@moa/api";
import { api } from "@moa/app-kit";

const A = "/api/v1/admin";
const n = z.coerce.number();
const nn = z.coerce.number().nullish().catch(null);

/* ── Club moderation (item 22): Warned / Blocked, paused pushes ─────────── */

export const CLUB_STATES = ["ok", "warned", "blocked"] as const;
export type ClubState = (typeof CLUB_STATES)[number];

export const clubModerationSchema = z.object({
  state: z.enum(CLUB_STATES).catch("ok"),
  note: z.string().nullish(),
  at: z.string().nullish(),
  pushes_paused_until: z.string().nullish(),
  pushes_note: z.string().nullish(),
  listed: z.boolean().nullish(),
  /* Batch 5 item 2: the public Verified tag (null on an older server). */
  verified_badge: z.boolean().nullish().catch(null),
  verified_badge_at: z.string().nullish(),
});
export type ClubModeration = z.infer<typeof clubModerationSchema>;

export const consoleKeys = {
  moderation: (clubId: number) => ["admin-v2", "clubs", "moderation", clubId] as const,
  checks: (clubId: number) => ["admin-v2", "clubs", "checks", clubId] as const,
  checksMany: (ids: readonly number[]) => ["admin-v2", "clubs", "checks-many", ids.join(",")] as const,
  trials: (days: number, before: string | null, limit: number) => ["admin-v2", "trials", days, before, limit] as const,
  trialsAll: ["admin-v2", "trials"] as const,
  jobs: ["admin-v2", "jobs-summary"] as const,
  health: ["admin-v2", "health"] as const,
  delivery: ["admin-v2", "delivery-health"] as const,
  push: ["admin-v2", "push"] as const,
};

export async function fetchClubModeration(clubId: number): Promise<ClubModeration | null> {
  return nullIfRouteMissing(async () => clubModerationSchema.parse(await api.get<unknown>(`${A}/clubs/${clubId}/moderation`)));
}

export function useClubModeration(clubId: number, { enabled = true } = {}) {
  return useQuery({ queryKey: consoleKeys.moderation(clubId), queryFn: () => fetchClubModeration(clubId), staleTime: 30_000, retry: false, enabled });
}

/** The words a state goes by (CLL1 "Warned 7 Dec", C1's banner). */
export const CLUB_STATE_LABEL: Record<ClubState, string> = { ok: "In good standing", warned: "Warned", blocked: "Blocked" };

/** "Paused until 9 Dec, 14:00"; null when pushes run. */
export function pausedUntil(m: Pick<ClubModeration, "pushes_paused_until"> | null | undefined, now = new Date()): Date | null {
  if (!m?.pushes_paused_until) return null;
  const d = new Date(m.pushes_paused_until);
  return Number.isNaN(d.getTime()) || d <= now ? null : d;
}

export function useClubModerationActions(clubId: number) {
  const qc = useQueryClient();
  const done = (data: unknown) => {
    const parsed = clubModerationSchema.safeParse(data);
    if (parsed.success) {
      const before = qc.getQueryData<ClubModeration | null>(consoleKeys.moderation(clubId));
      qc.setQueryData(consoleKeys.moderation(clubId), { ...(before ?? {}), ...parsed.data });
    }
    void qc.invalidateQueries({ queryKey: consoleKeys.moderation(clubId) });
    void qc.invalidateQueries({ queryKey: ["admin-v2", "activity"] });
  };
  return {
    setState: useMutation({
      mutationFn: (input: { state: ClubState; note?: string }) => api.put<unknown>(`${A}/clubs/${clubId}/moderation`, { state: input.state, note: input.note || null }),
      onSuccess: done,
    }),
    pause: useMutation({
      mutationFn: (input: { hours: number; note?: string }) => api.post<unknown>(`${A}/clubs/${clubId}/pushes/pause`, { hours: input.hours, note: input.note || null }),
      onSuccess: done,
    }),
    resume: useMutation({
      mutationFn: () => api.post<unknown>(`${A}/clubs/${clubId}/pushes/resume`, {}),
      onSuccess: done,
    }),
  };
}

/** Pause lengths offered (1 h to 30 days; the server's bounds). */
export const PAUSE_CHOICES = [
  { value: "24", label: "24 hours" },
  { value: "72", label: "3 days" },
  { value: "168", label: "7 days" },
  { value: "720", label: "30 days" },
] as const;

/* ── Event hidden from discovery (item 22) ─────────────────────────────── */

export async function setEventHidden(eventId: number, hidden: boolean, note?: string): Promise<{ event_id: number; hidden_from_discovery: boolean }> {
  const raw = await api.put<unknown>(`${A}/events/${eventId}/discovery`, { hidden, note: note || null });
  return z.object({ event_id: n, hidden_from_discovery: z.boolean() }).parse(raw);
}

/* ── Report hold (item 22) ─────────────────────────────────────────────── */

/** Only threads and comments can be held (422 NOT_HOLDABLE otherwise). */
export function holdable(targetType: string): boolean {
  return targetType === "thread" || targetType === "comment";
}

export async function holdReport(reportId: number): Promise<{ held: boolean }> {
  const raw = await api.post<unknown>(`/api/v1/admin/reports/${reportId}/hold`, {});
  return z.object({ held: z.boolean().catch(true) }).parse(raw);
}

/* ── DPDP per-person export (item 23) ──────────────────────────────────── */

/**
 * The browser downloads the server's NDJSON file itself (streamed from a
 * temp file; nothing held in page memory). Owner and Finance only; 10 an
 * hour; the reason lands in the audit log.
 */
export function personExportUrl(userId: number, reason: string): string {
  return `/api/gateway${A}/users/${userId}/data-export?reason=${encodeURIComponent(reason.trim())}`;
}

/* ── Club application checks (item 7) ──────────────────────────────────── */

export const checksSchema = z.object({
  club_id: n,
  checks: z.object({
    email_confirmed: z.boolean().nullish(),
    known_organisation: z.boolean().nullish(),
    web_address_free: z.boolean().nullish(),
    similar_name: z.boolean().nullish(),
  }),
  all_clear: z.boolean().catch(false),
  similar_clubs: z
    .array(
      z.object({
        id: n,
        name: z.string(),
        slug: z.string().nullish(),
        is_verified: z.boolean().nullish(),
        similarity: nn,
        /* C1 "Rajagiri SoE · 412 followers": batch 8 item 9 (waits on deploy) sends `organisation {id, name}`; the line drops what's missing. */
        organisation: z.object({ id: z.number().nullish(), name: z.string().nullish() }).nullish().catch(null),
        org_name: z.string().nullish(),
        followers_count: z.number().nullish(),
      }),
    )
    .catch([]),
  /* C1 "Matches TKM College, Kollam": the club's organisation (batch 3); short_name (the org's own, else initials; `short_name_set` says which) + city: batch 8 item 9, waits on deploy. */
  organisation: z.object({ id: n, name: z.string().nullish(), short_name: z.string().nullish(), short_name_set: z.boolean().nullish(), city: z.string().nullish() }).nullish().catch(null),
  /* C1 "Confirmed 4 Dec": when the owner confirmed their email (batch 8 item 9, waits on deploy). */
  email_confirmed_at: z.string().nullish(),
  /* Batch 6 D12 (waits on deploy): the application's own words; null for clubs that applied before. */
  application: z.object({ why: z.string().nullish(), team: z.array(z.string()).catch([]) }).nullish().catch(null),
});
export type ClubChecks = z.infer<typeof checksSchema>;

export const CHECK_LABEL: Record<keyof ClubChecks["checks"], { ok: string; bad: string }> = {
  email_confirmed: { ok: "Email confirmed", bad: "Email not confirmed" },
  known_organisation: { ok: "Known organisation", bad: "Organisation not known" },
  web_address_free: { ok: "Web address free", bad: "Web address taken" },
  // The server sends similar_name true when NO similar club exists (club_checks.py: `not similar`).
  similar_name: { ok: "No similar club", bad: "Similar club exists" },
};

/** Whether a check passed: every check, similar_name too, is true when it passed (the server's all_clear is all(values)). */
export function checkPassed(_key: keyof ClubChecks["checks"], value: boolean | null | undefined): boolean | null {
  if (value == null) return null;
  return value;
}

/** The order the checks are drawn in. */
export const CHECK_ORDER = ["email_confirmed", "known_organisation", "web_address_free", "similar_name"] as const;

/** Passed and failed counts (unknown ones in neither). */
export function checksSummary(c: Pick<ClubChecks, "checks">): { passed: number; failed: number } {
  let passed = 0;
  let failed = 0;
  for (const k of CHECK_ORDER) {
    const p = checkPassed(k, c.checks[k]);
    if (p === true) passed += 1;
    else if (p === false) failed += 1;
  }
  return { passed, failed };
}

export function useClubChecks(clubId: number, { enabled = true } = {}) {
  return useQuery({
    queryKey: consoleKeys.checks(clubId),
    queryFn: () => nullIfRouteMissing(async () => checksSchema.parse(await api.get<unknown>(`${A}/clubs/${clubId}/checks`))),
    staleTime: 60_000,
    retry: false,
    enabled,
  });
}

/** The Applications column: one call for the page's ids (≤ 50, the server's cap). */
export function useClubChecksMany(ids: readonly number[]) {
  const sorted = [...new Set(ids)].sort((a, b) => a - b).slice(0, 50);
  return useQuery({
    queryKey: consoleKeys.checksMany(sorted),
    queryFn: () =>
      nullIfRouteMissing(async () => {
        const raw = await api.get<unknown>(`${A}/clubs/checks`, { query: { ids: sorted.join(",") } });
        const items = z.object({ items: z.array(checksSchema) }).parse(raw).items;
        return new Map(items.map((c) => [c.club_id, c]));
      }),
    enabled: sorted.length > 0,
    staleTime: 60_000,
    retry: false,
    placeholderData: keepPreviousData,
  });
}

/* ── Trials ending + Extend trial (item 19) ────────────────────────────── */

export const trialRowSchema = z.object({
  subscription_id: z.union([z.string(), z.number()]).transform(String),
  club: z.object({ id: n, name: z.string(), slug: z.string().nullish() }),
  kind: z.enum(["enterprise", "free", "checkout"]).catch("free"),
  plan: z.object({ id: z.union([z.string(), z.number()]).nullish(), name: z.string().nullish(), key: z.string().nullish() }).nullish(),
  ends_at: z.string(),
  days_left: nn,
  status: z.string().nullish(),
  /* Proposed (batch 19), M3 "no card yet": whether a card is on file for after the trial. */
  has_card: z.boolean().nullish().catch(null),
});
export type TrialRow = z.infer<typeof trialRowSchema>;
export const trialsPageSchema = z.object({ days: n.catch(7), count: nn, items: z.array(trialRowSchema), next_before: z.string().nullish() });
export type TrialsPage = z.infer<typeof trialsPageSchema>;

export async function fetchTrialsEnding(days: number, before: string | null, limit: number): Promise<TrialsPage | null> {
  return nullIfRouteMissing(async () => trialsPageSchema.parse(await api.get<unknown>(`${A}/subscriptions/trials-ending`, { query: { days, before: before ?? undefined, limit } })));
}

export function useTrialsEnding(days: number, before: string | null, limit: number, { enabled = true } = {}) {
  return useQuery({ queryKey: consoleKeys.trials(days, before, limit), queryFn: () => fetchTrialsEnding(days, before, limit), staleTime: 60_000, retry: false, placeholderData: keepPreviousData, enabled });
}

/** "Checkout" trials run at Razorpay and can't be extended here (409 TRIAL_AT_RAZORPAY). */
export const canExtendTrial = (row: Pick<TrialRow, "kind">): boolean => row.kind !== "checkout";

export function useExtendTrial() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { clubId: number; days: number; trial?: "enterprise" | "free" }) => api.post<unknown>(`${A}/subscriptions/club/${input.clubId}/extend-trial`, { days: input.days, trial: input.trial }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: consoleKeys.trialsAll });
      void qc.invalidateQueries({ queryKey: ["subscriptions"] });
      void qc.invalidateQueries({ queryKey: ["admin-v2", "plans"] });
    },
  });
}

/** Extend by 1–90 days (the server's bounds). */
export const validTrialDays = (v: string): boolean => /^\d+$/.test(v.trim()) && Number(v) >= 1 && Number(v) <= 90;

/* ── Jobs (item 2) ─────────────────────────────────────────────────────── */

export const jobsSummarySchema = z.object({
  waiting: nn,
  running: nn,
  stuck: nn,
  failed_today: nn,
  oldest_waiting_seconds: nn,
  queues: z
    // core/jobs.stats: per job name; `abandoned` = lock ran out (stuck), `dead` = gave up.
    // label: proposed (batch 19), S3's "Emails" / "Money sync"; without it the page names the queue from the job's name.
    .array(z.object({ name: z.string(), label: z.string().nullish().catch(null), due: nn, scheduled: nn, running: nn, abandoned: nn, oldest_due_seconds: nn, dead: nn }).passthrough())
    .catch([]),
  runners: nn,
  mode: z.string().nullish(),
  /* Proposed (batch 19), S3: how long the oldest stuck job has been stuck ("For 40 min"), and the jobs that failed today then went through on a retry ("2 more retried fine"). */
  stuck_for_seconds: nn,
  retried_ok_today: nn,
});
export type JobsSummary = z.infer<typeof jobsSummarySchema>;

export function useJobsSummary({ enabled = true } = {}) {
  return useQuery({
    queryKey: consoleKeys.jobs,
    queryFn: () => nullIfRouteMissing(async () => jobsSummarySchema.parse(await api.get<unknown>(`${A}/jobs-summary`))),
    staleTime: 15_000,
    refetchInterval: 30_000,
    retry: false,
    enabled,
  });
}

/** "4 min", "2 h 5 min", "3 d" for a wait in seconds. */
export function waitLabel(seconds: number | null | undefined): string {
  if (seconds == null) return "—";
  if (seconds < 60) return `${Math.max(0, Math.round(seconds))} s`;
  const m = Math.round(seconds / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  if (h < 48) return m % 60 ? `${h} h ${m % 60} min` : `${h} h`;
  return `${Math.floor(h / 24)} d`;
}

/* ── Delivery health (item 12) ─────────────────────────────────────────── */

export const deliveryHealthSchema = z.object({
  kpis: z.object({
    email_delivered_pct_7d: nn,
    blocked_addresses: nn,
    whatsapp_templates_approved: z.object({ approved: nn, total: nn }).nullish().catch(null),
    club_webhooks_failing: nn,
  }),
  email_7d: z.object({ attempted: nn, sent: nn, failed: nn, bounced: nn, delivered: nn, confirmed: nn, delivered_pct: nn }).nullish().catch(null),
  blocked: z.object({ total: nn, last_7_days: nn }).nullish().catch(null),
  webhooks_failing: z
    .object({
      total: nn,
      items: z
        .array(z.object({ id: z.union([z.string(), z.number()]), club: z.object({ id: n, name: z.string() }).passthrough().nullish(), url: z.string().nullish(), failing_since: z.string().nullish(), consecutive_failures: nn, /* proposed (batch 23): "timed out", "401 not allowed" */ last_error: z.string().nullish().catch(null) }).passthrough())
        .catch([]),
    })
    .nullish()
    .catch(null),
  /* Proposed (batch 23, optional; O2's KPI captions): club webhook endpoints in all, templates Meta rejected. */
  endpoints_total: nn,
  templates_rejected: nn,
});
export type DeliveryHealth = z.infer<typeof deliveryHealthSchema>;

export function useDeliveryHealth() {
  return useQuery({
    queryKey: consoleKeys.delivery,
    queryFn: () => nullIfRouteMissing(async () => deliveryHealthSchema.parse(await api.get<unknown>(`${A}/delivery-health`))),
    staleTime: 60_000,
    retry: false,
  });
}

/* ── Push to everyone (item 11) ────────────────────────────────────────── */

export const pushSummarySchema = z.object({
  limit_per_day: nn,
  sent_today: nn,
  left_today: nn,
  reach: z.object({ devices: nn }).nullish().catch(null),
  recent: z.array(z.object({ id: z.union([z.string(), z.number()]).nullish(), title: z.string().nullish(), body: z.string().nullish(), created_at: z.string().nullish(), sent_at: z.string().nullish(), reach: nn, opened: nn, opened_pct: nn, turned_off: nn }).passthrough()).catch([]),
  /* Proposed (batch 23, optional; O1's Push health): when the push service was last checked, and people who turned pushes off this month. */
  checked_at: z.string().nullish().catch(null),
  turned_off_month: nn,
});
export type PushSummary = z.infer<typeof pushSummarySchema>;

export function usePushSummary({ enabled = true } = {}) {
  return useQuery({
    queryKey: consoleKeys.push,
    queryFn: () => nullIfRouteMissing(async () => pushSummarySchema.parse(await api.get<unknown>(`${A}/push`))),
    staleTime: 30_000,
    retry: false,
    enabled,
  });
}

export interface PushInput {
  title: string;
  body: string;
  link?: string | undefined;
  topic_ids: number[];
  dry_run?: boolean;
  test?: boolean;
  /** A real send needs the typed word (batch 4 B; an older server ignores it). */
  confirm?: "SEND";
}

/** The word typed to send a push to everyone (Q-push, 9 Dec). */
export const PUSH_CONFIRM_WORD = "SEND" as const;

/** The real send's body: dry runs and tests carry no confirm word (exported for tests). */
export function pushSendBody(input: PushInput): PushInput {
  return input.dry_run || input.test ? input : { ...input, confirm: PUSH_CONFIRM_WORD };
}

/** "42 %" for the newest push that has a figure; null on an older server (D30). */
export function lastOpened(recent: PushSummary["recent"]): { pct: number; turnedOff: number | null } | null {
  const r = recent.find((x) => x.opened_pct != null);
  return r && r.opened_pct != null ? { pct: r.opened_pct, turnedOff: r.turned_off ?? null } : null;
}

export const PUSH_TITLE_MAX = 50;
export const PUSH_BODY_MAX = 150;

/** An app path ("/events/abc") or an https address; empty is fine (the server's pattern). */
export function validPushLink(v: string): boolean {
  const s = v.trim();
  return s === "" || /^\/\S*$/.test(s) || /^https:\/\/\S+$/.test(s);
}

export function pushReady(input: Pick<PushInput, "title" | "body" | "link">): boolean {
  const t = input.title.trim();
  const b = input.body.trim();
  return t.length >= 1 && t.length <= PUSH_TITLE_MAX && b.length >= 1 && b.length <= PUSH_BODY_MAX && validPushLink(input.link ?? "");
}

export function usePushBroadcast() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: PushInput) => api.post<Record<string, unknown>>(`${A}/push/broadcast`, { ...pushSendBody(input), link: input.link?.trim() || null }),
    onSuccess: (_d, input) => {
      if (!input.dry_run && !input.test) void qc.invalidateQueries({ queryKey: consoleKeys.push });
    },
  });
}

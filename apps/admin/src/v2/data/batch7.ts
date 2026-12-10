"use client";

/**
 * Backend batch 7 (feat/scale-clubs-v2, docs/scale/BATCH7.md item 5): club
 * payouts on the platform gateway. Built, not deployed. Same rule as
 * batch4.ts / batch6.ts: a read on an older server gives null ("not on this
 * server yet"), never a zero; a write on an older server fails with the
 * server's own words. Payout runs start OFF after deploy (`runs_on` false):
 * then there is no next run and the tiles say "Runs off".
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { nullIfRouteMissing } from "@moa/api";
import { api, staleTimes } from "@moa/app-kit";
import { toast } from "@moa/ui";

const P = "/api/v1/admin/payouts";
const money = z.coerce.number().catch(0);
const opt = z.coerce.number().nullish().catch(null);
const who = z.object({ id: z.number().nullish(), name: z.string().nullish() }).nullish().catch(null);

/** GET /admin/payouts/summary (M1 / M4 tiles). Rupees beside `*_paise`; `available` below zero = carried forward. */
export const payoutSummarySchema = z.object({
  held: money,
  available: money,
  owed: money,
  paid_out_this_month: money,
  owed_payouts: z.number().catch(0),
  owed_clubs: z.number().catch(0),
  clubs_carrying_negative: z.number().catch(0),
  next_payout_run_at: z.string().nullish().catch(null),
  runs_on: z.boolean().catch(false),
  hold_days: z.number().catch(7),
  /* Proposed to the backend (M4 tiles, 10 Dec; waits on it): payouts recorded and Razorpay fees this India month, and the run's cadence ("weekly"). */
  payouts_this_month: z.number().nullish().catch(null),
  fees_this_month: z.coerce.number().nullish().catch(null),
  run_cadence: z.string().nullish().catch(null),
  /* Proposed (batch 19), M1 "Clubs owed over ₹10,000": the floor a payout is recorded at (rupees). */
  record_over: z.coerce.number().nullish().catch(null),
  /* Batch 8 item 2: {plans:[{id,key,name,commission_bps}]}, null when no plan has one (or an older server). */
  commission: z.object({ plans: z.array(z.object({ id: z.number(), key: z.string().nullish(), name: z.string().nullish(), commission_bps: z.number().catch(0) })).catch([]) }).nullish().catch(null),
});
export type PayoutSummary = z.infer<typeof payoutSummarySchema>;

export async function fetchPayoutSummary(): Promise<PayoutSummary | null> {
  const raw = await nullIfRouteMissing(() => api.get<unknown>(`${P}/summary`));
  return raw == null ? null : payoutSummarySchema.parse(raw);
}

export function usePayoutSummary() {
  return useQuery({ queryKey: ["admin", "payouts", "summary"], queryFn: fetchPayoutSummary, staleTime: staleTimes.volatile });
}

export const PAYOUT_STATUSES = ["due", "sent", "failed", "returned", "void"] as const;
export type PayoutStatus = (typeof PAYOUT_STATUSES)[number];

export const payoutRecordSchema = z.object({
  id: z.number(),
  club_id: z.number().nullish(),
  club: z.object({ id: z.number(), name: z.string(), slug: z.string().nullish() }).nullish().catch(null),
  amount: money,
  status: z.string().catch("due"),
  origin: z.string().nullish(),
  run_on: z.string().nullish(),
  due_since: z.string().nullish(),
  paid_on: z.string().nullish(),
  reference: z.string().nullish(),
  note: z.string().nullish(),
  sent_at: z.string().nullish(),
  sent_by: who,
  failed_at: z.string().nullish(),
  failure_reason: z.string().nullish(),
  voided_at: z.string().nullish(),
  created_at: z.string().nullish(),
  created_by: who,
});
export type PayoutRecord = z.infer<typeof payoutRecordSchema>;

export const payoutRecordsSchema = z.object({
  items: z.array(payoutRecordSchema).catch([]),
  next: z.string().nullish().catch(null),
  counts: z.record(z.string(), z.number()).catch({}),
  due_amount: money,
});

/** GET /admin/payouts/records (M4's list): keyset paged, `counts` per status. */
export async function fetchPayoutRecords(q: { status?: PayoutStatus; club_id?: number; origin?: "run" | "manual"; limit?: number; after?: string | null } = {}) {
  const raw = await nullIfRouteMissing(() =>
    api.get<unknown>(`${P}/records`, { query: { status: q.status, club_id: q.club_id, origin: q.origin, limit: q.limit ?? 50, after: q.after || undefined } }),
  );
  return raw == null ? null : payoutRecordsSchema.parse(raw);
}

export function usePayoutRecords(q: Parameters<typeof fetchPayoutRecords>[0] = {}) {
  return useQuery({ queryKey: ["admin", "payouts", "records", q], queryFn: () => fetchPayoutRecords(q), staleTime: staleTimes.volatile });
}

const eventLine = z.object({
  event: z.object({ id: z.number().nullish(), name: z.string().nullish() }).nullish(),
  paid_before: z.boolean().catch(false),
  sales: z.number().catch(0),
  sales_amount: money,
  fees_amount: money,
  refunds_amount: money,
  chargebacks_amount: money,
  /* Batch 8 item 2 (waits on deploy). */
  commission_amount: z.coerce.number().nullish().catch(null),
  net_amount: money,
});

/** GET /admin/payouts/records/{id} (MS1 per payout): per-event lines and what was carried forward. */
export const payoutRecordDetailSchema = z.object({
  payout: payoutRecordSchema,
  events: z.array(eventLine).catch([]),
  carried_forward: z.record(z.string(), z.number()).catch({}),
});

export async function fetchPayoutRecord(id: number) {
  const raw = await nullIfRouteMissing(() => api.get<unknown>(`${P}/records/${id}`));
  return raw == null ? null : payoutRecordDetailSchema.parse(raw);
}

export function usePayoutRecord(id: number | null) {
  return useQuery({ queryKey: ["admin", "payouts", "record", id], queryFn: () => fetchPayoutRecord(id as number), enabled: id != null });
}

/** POST …/{id}/sent: idempotent with the same reference; 409 PAYOUT_ALREADY_SENT / NOT_DUE / VOID, 422 PAYOUT_IN_FUTURE. */
export function useMarkPayoutSent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: number; reference: string; paid_on?: string; note?: string }) =>
      api.post<unknown>(`${P}/${v.id}/sent`, { reference: v.reference.trim(), paid_on: v.paid_on || undefined, note: v.note?.trim() || undefined }),
    onSuccess: async () => {
      toast.success("Marked sent");
      await qc.invalidateQueries({ queryKey: ["admin", "payouts"] });
    },
  });
}

/** POST …/{id}/failed: `returned` only for a sent payout (409 PAYOUT_STATE otherwise). */
export function useMarkPayoutFailed() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { id: number; reason: string; outcome: "failed" | "returned" }) => api.post<unknown>(`${P}/${v.id}/failed`, { reason: v.reason.trim(), outcome: v.outcome }),
    onSuccess: async () => {
      toast.success("Marked failed");
      await qc.invalidateQueries({ queryKey: ["admin", "payouts"] });
    },
  });
}

/** GET /admin/payouts/clubs/{id}/balance (MS1): the club's balance, next payout and its lines. */
export const clubBalanceSchema = z.object({
  payments_to: z.enum(["platform", "club"]).catch("platform"),
  balance: payoutSummarySchema.partial().catch({}),
  next_payout: z.object({ on: z.string().nullish(), amount: opt }).nullish().catch(null),
  lines: z
    .object({
      items: z
        .array(
          z.object({
            id: z.number(),
            kind: z.string(),
            amount: money,
            event: z.object({ id: z.number().nullish(), name: z.string().nullish() }).nullish(),
            payout_id: z.number().nullish(),
            razorpay_payment_id: z.string().nullish(),
            occurred_at: z.string().nullish(),
            in_payout: z.boolean().catch(false),
            note: z.string().nullish(),
          }),
        )
        .catch([]),
      next: z.string().nullish().catch(null),
    })
    .catch({ items: [], next: null }),
});
export type ClubBalance = z.infer<typeof clubBalanceSchema>;

export async function fetchClubBalance(clubId: number, q: { kind?: string; limit?: number; after?: string | null } = {}) {
  const raw = await nullIfRouteMissing(() => api.get<unknown>(`${P}/clubs/${clubId}/balance`, { query: { kind: q.kind, limit: q.limit ?? 50, after: q.after || undefined } }));
  return raw == null ? null : clubBalanceSchema.parse(raw);
}

export function useClubBalance(clubId: number, q: Parameters<typeof fetchClubBalance>[1] = {}) {
  return useQuery({ queryKey: ["admin", "payouts", "balance", clubId, q], queryFn: () => fetchClubBalance(clubId, q), staleTime: staleTimes.volatile });
}

/**
 * "Mon 14 Dec" for the next payout run (exported for tests). undefined while
 * loading; null summary = an older server ("waits on deploy"); runs off
 * (the default after deploy) = "Runs off".
 */
export function nextRunWords(s: PayoutSummary | null | undefined, rupees: (n: number) => string): { value: string; caption: string } {
  if (s === undefined) return { value: "—", caption: "" };
  if (s === null) return { value: "—", caption: "waits on deploy (batch 7)" };
  if (!s.runs_on) return { value: "Runs off", caption: "payout runs are off" };
  if (!s.next_payout_run_at) return { value: "Not scheduled", caption: "" };
  const on = new Date(s.next_payout_run_at).toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short" }).replace(",", "");
  return { value: on, caption: s.available > 0 ? `${rupees(s.available)} ready` : "" };
}

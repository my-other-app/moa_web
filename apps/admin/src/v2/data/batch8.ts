"use client";

/**
 * Backend batch 8 (feat/scale-clubs-v2, docs/scale/BATCH8.md items 1–3).
 * Built, not deployed: every read gives null on an older server ("waits on
 * deploy"), every write fails there with the server's own words.
 *
 * - GET /admin/payouts/first-run: the owner's review before payout runs go on.
 * - POST /admin/payouts/runs {on, reviewed, note?}: owner only; on needs reviewed.
 * - PUT /admin/plans/{id}/commission {commission_bps 0..5000, note?}: MANAGE_MONEY.
 * - GET /admin/payouts/negative: clubs whose balance is below zero, longest first.
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { nullIfRouteMissing } from "@moa/api";
import { api, staleTimes } from "@moa/app-kit";
import { toast } from "@moa/ui";

const P = "/api/v1/admin/payouts";
const paise = z.coerce.number().catch(0);
const club = z.object({ id: z.number(), name: z.string().catch(""), slug: z.string().nullish() }).nullish().catch(null);

export const firstRunRowSchema = z.object({
  club_id: z.number(),
  club,
  breakdown_paise: z.record(z.string(), z.number()).catch({}),
  balance: z
    .object({ held: paise, available: paise, owed: paise, paid_out_this_month: paise })
    .partial()
    .catch({}),
  would_pay_paise: paise,
  payments_to: z.string().nullish(),
});
export type FirstRunRow = z.infer<typeof firstRunRowSchema>;

export const firstRunSchema = z.object({
  items: z.array(firstRunRowSchema).catch([]),
  next: z.string().nullish().catch(null),
  totals: z.record(z.string(), z.unknown()).catch({}),
});
export type FirstRun = z.infer<typeof firstRunSchema>;

export async function fetchFirstRun(q: { limit?: number; after?: string | null } = {}): Promise<FirstRun | null> {
  const raw = await nullIfRouteMissing(() => api.get<unknown>(`${P}/first-run`, { query: { limit: q.limit ?? 50, after: q.after || undefined } }));
  return raw == null ? null : firstRunSchema.parse(raw);
}

export function useFirstRun(q: Parameters<typeof fetchFirstRun>[0] = {}) {
  return useQuery({ queryKey: ["admin", "payouts", "first-run", q], queryFn: () => fetchFirstRun(q), staleTime: staleTimes.volatile });
}

/** Rupees from paise (exported for tests). */
export function fromPaise(p: number | null | undefined): number {
  return Math.round(Number(p ?? 0)) / 100;
}

/** The breakdown's kinds in reading order, with words; unknown kinds keep their key. */
export const BREAKDOWN_WORDS: Record<string, string> = {
  sale: "Sales",
  fee: "Razorpay fees",
  fee_adjust: "Fee corrections",
  commission: "Commission",
  refund: "Refunds",
  chargeback: "Chargebacks",
  payout_by_hand: "Paid by hand",
  payout: "Paid by runs",
};

export function breakdownLines(b: Record<string, number>): { key: string; label: string; amount: number }[] {
  const known = Object.keys(BREAKDOWN_WORDS).filter((k) => k in b);
  const rest = Object.keys(b).filter((k) => !(k in BREAKDOWN_WORDS)).sort();
  return [...known, ...rest].map((k) => ({ key: k, label: BREAKDOWN_WORDS[k] ?? k.replace(/_/g, " "), amount: fromPaise(b[k]) }));
}

/** POST /admin/payouts/runs: 422 FIRST_RUN_NOT_REVIEWED when turning on without the tick. */
export function useSetPayoutRuns() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { on: boolean; reviewed: boolean; note?: string }) => api.post<unknown>(`${P}/runs`, { on: v.on, reviewed: v.reviewed, note: v.note?.trim() || undefined }),
    onSuccess: async (_d, v) => {
      toast.success(v.on ? "Payout runs are on" : "Payout runs are off");
      await qc.invalidateQueries({ queryKey: ["admin", "payouts"] });
    },
  });
}

/** Percent typed as "2.5" → basis points 250; null when outside 0–50 % or more than 2 decimals. */
export function percentToBps(text: string): number | null {
  const t = text.trim().replace(/%$/, "").trim();
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  const bps = Math.round(Number(t) * 100);
  return bps >= 0 && bps <= 5000 ? bps : null;
}

export function bpsWords(bps: number | null | undefined): string {
  if (bps == null) return "—";
  return `${(bps / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })}%`;
}

/** PUT /admin/plans/{id}/commission: only orders made after it pay the new rate. */
export function useSetCommission() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { planId: number; bps: number; note?: string }) => api.put<unknown>(`/api/v1/admin/plans/${v.planId}/commission`, { commission_bps: v.bps, note: v.note?.trim() || undefined }),
    onSuccess: async () => {
      toast.success("Commission saved");
      await qc.invalidateQueries({ queryKey: ["admin"] });
      await qc.invalidateQueries({ queryKey: ["admin-v2"] });
    },
  });
}

export const negativeRowSchema = z.object({
  club,
  club_id: z.number().nullish(),
  amount: z.coerce.number().catch(0),
  amount_paise: z.coerce.number().nullish(),
  negative_since: z.string().nullish(),
  days: z.coerce.number().catch(0),
});

export async function fetchNegativeBalances(q: { days?: number; limit?: number; after?: string | null } = {}) {
  const raw = await nullIfRouteMissing(() => api.get<unknown>(`${P}/negative`, { query: { days: q.days ?? 30, limit: q.limit ?? 50, after: q.after || undefined } }));
  return raw == null ? null : z.object({ items: z.array(negativeRowSchema).catch([]), next: z.string().nullish().catch(null) }).parse(raw);
}

export function useNegativeBalances(q: Parameters<typeof fetchNegativeBalances>[0] = {}) {
  return useQuery({ queryKey: ["admin", "payouts", "negative", q], queryFn: () => fetchNegativeBalances(q), staleTime: staleTimes.volatile });
}

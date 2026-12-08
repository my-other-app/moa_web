"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { z } from "zod";
import { api } from "@moa/app-kit";
import { nullIfRouteMissing } from "@moa/api";

/**
 * Payouts from MyOtherApp (owner, 8 Dec: "PAYOUTS REVERSED"; BATCH7 item 5,
 * waits on deploy). A club without its own Razorpay keys sells through the
 * platform's Razorpay and is paid out per event, 7 days after it ends; a
 * refund after the payout comes off the next one. `payments_to` "club": its
 * own Razorpay, nothing is owed. `null` from a server before batch 7.
 */
const rupees = z.coerce.number().catch(0);
const payoutSchema = z.object({
  id: z.coerce.number(),
  amount: rupees,
  status: z.string(),
  origin: z.string().nullish(),
  run_on: z.string().nullish(),
  paid_on: z.string().nullish(),
  reference: z.string().nullish(),
  failure_reason: z.string().nullish(),
  created_at: z.string().nullish(),
});
export type Payout = z.infer<typeof payoutSchema>;

export const payoutsPageSchema = z.object({
  payments_to: z.enum(["platform", "club"]).catch("platform"),
  balance: z.object({ held: rupees, available: rupees, owed: rupees, paid_out_this_month: rupees }).catch({ held: 0, available: 0, owed: 0, paid_out_this_month: 0 }),
  next_payout: z.object({ on: z.string(), amount: rupees }).nullish().catch(null).transform((v) => v ?? null),
  hold_days: z.number().catch(7),
  items: z.array(payoutSchema).catch([]),
  next: z.string().nullish().transform((v) => v || null),
});
export type PayoutsPage = z.infer<typeof payoutsPageSchema>;

export const PAYOUTS_KEY = ["club-payouts"] as const;

export async function fetchPayouts(after: string | null, limit = 20) {
  return payoutsPageSchema.parse(await api.get<unknown>("/api/v1/clubs/finance/payouts", { query: { limit, after: after ?? undefined } }));
}

export function usePayouts(enabled = true) {
  return useInfiniteQuery({
    queryKey: PAYOUTS_KEY,
    queryFn: ({ pageParam }) => nullIfRouteMissing(() => fetchPayouts(pageParam)),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last?.next ?? undefined,
    enabled,
    staleTime: 60_000,
    retry: false,
  });
}

/** "Sent", "Due", "Failed", "Returned", "Void": the club's words for a payout's status. */
export const PAYOUT_STATUS: Record<string, { label: string; tone: "good" | "warn" | "bad" | "neutral" }> = {
  sent: { label: "Paid", tone: "good" },
  due: { label: "On its way", tone: "warn" },
  failed: { label: "Failed — paid again next run", tone: "bad" },
  returned: { label: "Returned — paid again next run", tone: "bad" },
  void: { label: "Cancelled", tone: "neutral" },
};

import { api } from "@moa/app-kit";

import { paymentPageSchema, paymentTotalsSchema } from "./schemas";

export interface PaymentQuery {
  status?: string | undefined;
  search?: string | undefined;
  userId?: number | undefined;
  /** "club" or "platform": whose Razorpay took it. */
  gateway?: string | undefined;
  /** Backend batch 4 item 2: "ticket" or "store" (an older server ignores it). */
  source?: "ticket" | "store" | undefined;
  /** date (newest first), amount or status; unset: date. */
  sort?: string | undefined;
  /** Proposed for M2's period (waits on backend): ISO day, payments on or after it. */
  since?: string | undefined;
  order?: "asc" | "desc" | undefined;
  offset: number;
  limit: number;
}

export async function fetchPayments(query: PaymentQuery) {
  const raw = await api.get<unknown>("/api/v1/payments/admin/list", {
    query: {
      status: query.status,
      search: query.search,
      user_id: query.userId,
      gateway: query.gateway,
      source: query.source,
      sort: query.sort,
      since: query.since,
      order: query.order,
      offset: query.offset,
      limit: query.limit,
    },
  });
  return paymentPageSchema.parse(raw);
}

export async function fetchPaymentTotals() {
  const raw = await api.get<unknown>("/api/v1/payments/admin/totals");
  return paymentTotalsSchema.parse(raw);
}

/**
 * Full refund only — the service refuses a partial one. Backend batch 9 needs
 * `{reason}` (422 REASON_REQUIRED without it; an older server ignores the body).
 */
export async function refundPayment(input: { id: string; reason: string }): Promise<void> {
  await api.post<void>(`/api/v1/payments/logs/${encodeURIComponent(input.id)}/refund`, { reason: input.reason });
}

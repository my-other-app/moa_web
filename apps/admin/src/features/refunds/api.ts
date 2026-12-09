import { api } from "@moa/app-kit";

import { chargeRefundResultSchema, refundDetailSchema, type PaymentRefundInput } from "./schemas";

export async function fetchRefundDetail(paymentId: string) {
  return refundDetailSchema.parse(await api.get<unknown>(`/api/v1/admin/refunds/payments/${encodeURIComponent(paymentId)}`));
}

export async function refundPaymentPart(paymentId: string, input: PaymentRefundInput) {
  const body: Record<string, unknown> = { kind: input.kind, reason: input.reason };
  if (input.kind === "ticket") body.amount = input.amount;
  if (input.kind === "store_order") body.store_order_id = input.store_order_id;
  if (input.client_ref) body.client_ref = input.client_ref;
  return refundDetailSchema.parse(await api.post<unknown>(`/api/v1/admin/refunds/payments/${encodeURIComponent(paymentId)}`, body));
}

/** Rupees, or all that is left when `amount` is unset. */
export async function refundCharge(chargeId: number | string, input: { amount?: number | undefined; reason: string }) {
  const body: Record<string, unknown> = { reason: input.reason };
  if (input.amount !== undefined) body.amount = input.amount;
  return chargeRefundResultSchema.parse(await api.post<unknown>(`/api/v1/admin/refunds/subscription-charges/${encodeURIComponent(chargeId)}`, body));
}

import { z } from "zod";

const money = z.coerce.number().catch(0);

/**
 * Backend batch 9 item 1 (waits on deploy): the preview's `admin_refund`
 * block. Absent on an older server (the drawer then keeps today's words).
 */
export const adminRefundSchema = z
  .object({
    allowed: z.boolean().catch(false),
    refused: z.string().nullish().catch(null),
    own_keys: z.boolean().catch(false),
    gateway: z.string().nullish().catch(null),
    reason_required: z.boolean().catch(true),
    payout: z
      .object({
        text: z.string().catch("Taken from the club's next payout"),
        line: z.string().nullish().catch(null),
        event_released: z.boolean().nullish().catch(null),
        release_at: z.string().nullish().catch(null),
        next_payout_on: z.string().nullish().catch(null),
        club_id: z.number().nullish().catch(null),
      })
      .nullish()
      .catch(null),
  })
  .nullish()
  .catch(null);
export type AdminRefund = z.infer<typeof adminRefundSchema>;

export const refundDetailSchema = z.object({
  payment: z.object({
    id: z.string(),
    razorpay_payment_id: z.string().nullish(),
    status: z.string(),
    amount: money,
    refunded: money,
    refundable: money,
    gateway: z.string().catch("platform"),
  }),
  ticket: z
    .object({
      registration_id: z.string(),
      name: z.string().nullish(),
      paid_amount: money,
      price: money,
      is_paid: z.boolean().catch(false),
    })
    .nullish(),
  store_orders: z
    .array(
      z.object({
        id: z.string(),
        status: z.string(),
        total: money,
        summary: z.string().catch(""),
        handed_over: z.boolean().catch(false),
        refundable: z.boolean().catch(false),
      })
    )
    .catch([]),
  admin_refund: adminRefundSchema,
  refunds: z
    .array(
      z.object({
        id: z.number(),
        kind: z.string(),
        amount: money,
        reason: z.string().catch(""),
        razorpay_refund_id: z.string().nullish(),
        created_at: z.string().nullish(),
        by: z.string().nullish(),
      })
    )
    .catch([]),
});
export type RefundDetail = z.infer<typeof refundDetailSchema>;

/** What the drawer may do with batch 9's block; null block = an older server, nothing refused here. */
export function adminRefundState(a: AdminRefund | undefined): { refusedWords: string | null; payoutText: string | null } {
  if (!a) return { refusedWords: null, payoutText: null };
  if (a.own_keys || a.refused === "CLUBS_REFUND")
    return { refusedWords: "Only the club can refund this (their own Razorpay).", payoutText: null };
  if (!a.allowed) return { refusedWords: "Admin refunds are turned off for tickets and store orders (Settings).", payoutText: null };
  return { refusedWords: null, payoutText: a.payout?.text || "Taken from the club's next payout" };
}

export type RefundKind = "ticket" | "store_order" | "rest";

export interface PaymentRefundInput {
  kind: RefundKind;
  amount?: number;
  store_order_id?: string;
  reason: string;
  /** Batch 9: one per open dialog; the same ref again answers with the first refund. */
  client_ref?: string;
}

export const chargeRefundResultSchema = z.object({
  id: z.number(),
  amount_paise: z.number(),
  refunded_paise: z.number(),
  status: z.string(),
  razorpay_payment_id: z.string().nullish(),
  refund_id: z.string().nullish(),
});

export const REFUND_KIND_WORDS: Record<string, string> = {
  ticket: "Part of the ticket",
  store_order: "A store order",
  rest: "The rest of the payment",
};

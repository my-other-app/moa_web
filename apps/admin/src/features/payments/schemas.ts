import { paginatedSchema } from "@moa/api";
import { z } from "zod";

/** GET /payments/admin/list. */
export const paymentSchema = z.object({
  id: z.string(),
  razorpay_payment_id: z.string().nullish(),
  status: z.string(),
  amount: z.number().default(0),
  payment_method: z.string().nullish(),
  created_at: z.string(),
  order_id: z.string().nullish(),
  razorpay_order_id: z.string().nullish(),
  receipt: z.string().nullish(),
  order_status: z.string().nullish(),
  user: z
    .object({
      id: z.coerce.number().nullish(),
      full_name: z.string().nullish(),
      email: z.string().nullish(),
    })
    .nullish(),
  /* Computed server-side: only a captured payment can be refunded, and the
     UI should not re-derive a rule the service owns. */
  is_refundable: z.boolean().default(false),
  /* Whose Razorpay took it: the club's own account, or MyOtherApp's. Null
     from a server that does not say (every payment then was MyOtherApp's). */
  gateway: z.enum(["club", "platform"]).nullish().catch(null),
  /* Backend batch 4 item 2 (O17): the ticket's part and the store's, in
     rupees; a payment from before the split reads as all ticket. Null from
     an older server. */
  ticket_amount: z.number().nullish().catch(null),
  merch_amount: z.number().nullish().catch(null),
  /* auto / admin / club / razorpay / self_cancel; null when not refunded. */
  refund_method: z.string().nullish().catch(null),
  /* Proposed for M2 (waits on backend): what it bought ("Flutter Forward
     Kochi · ticket"), the club the money is for, and what kind of payment
     it is (a plan charge in the same list names the club as its payer). */
  for_label: z.string().nullish().catch(null),
  club: z.object({ id: z.coerce.number().nullish(), name: z.string() }).nullish().catch(null),
  kind: z.string().nullish().catch(null),
  /* D19 (waits on backend): "UPI · ••21". */
  refund_to: z.string().nullish().catch(null),
});

export const paymentPageSchema = paginatedSchema(paymentSchema).extend({
  /* Backend batch 4 item 2: sums over every row found (same filters). */
  sums: z.object({ amount: z.number().catch(0), ticket: z.number().catch(0), store: z.number().catch(0) }).nullish().catch(null),
});

const totalsFields = {
  captured_total: z.number().default(0),
  refunded_total: z.number().default(0),
  net_total: z.number().default(0),
  failed_count: z.number().default(0),
};

/** One account's share of the totals: MyOtherApp's own, or every club's own Razorpay together. */
export const paymentTotalsSplitSchema = z.object(totalsFields);
export type PaymentTotalsSplit = z.infer<typeof paymentTotalsSplitSchema>;

export const paymentTotalsSchema = z.object({
  ...totalsFields,
  /* The same four, split by whose Razorpay took the money. Absent (null) from a server that does not split. */
  platform: paymentTotalsSplitSchema.nullish().catch(null),
  club: paymentTotalsSplitSchema.nullish().catch(null),
});

/** The statuses the backend enum actually has. */
export const PAYMENT_STATUSES = [
  "captured",
  "authorized",
  "refunded",
  "failed",
  "pending",
  "created",
  "disputed",
] as const;

/** Where a payment went, as the "Goes to" column and filter word it. */
export const PAYMENT_GATEWAYS = [
  { value: "club", label: "Club" },
  { value: "platform", label: "MyOtherApp" },
] as const;

export function gatewayLabel(gateway: string | null | undefined): string | null {
  return PAYMENT_GATEWAYS.find((g) => g.value === gateway)?.label ?? null;
}

export type Payment = z.infer<typeof paymentSchema>;

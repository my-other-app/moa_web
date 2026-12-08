"use client";

/**
 * M2's refund drawer, for platform plan charges only (owner, O13): all that
 * is left or a part, and why (into the audit log), through POST
 * /admin/refunds/subscription-charges/{id}. No clawback and no "next payout"
 * line: a plan refund is MyOtherApp's own money, nothing comes off a club's
 * payout. Ticket and store refunds stay with the clubs.
 */

import * as React from "react";

import { formatPaise, type Charge } from "@/features/revenue";
import { useRefundCharge } from "@/features/refunds";
import { AdminConfirm } from "../ui/confirm";
import { AdminTextField } from "../ui/field";

/** What may still be refunded, in paise (exported for tests). */
export const leftPaise = (c: Pick<Charge, "amount_paise" | "refunded_paise">) => Math.max(0, c.amount_paise - c.refunded_paise);

/** Typed rupees → paise, or null when it isn't a sum between ₹1 and what is left; "" means all (exported for tests). */
export function parseRefund(text: string, left: number): number | "all" | null {
  const t = text.trim().replace(/[₹,\s]/g, "");
  if (t === "") return "all";
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  const paise = Math.round(Number(t) * 100);
  return paise >= 100 && paise <= left ? paise : null;
}

export function PlanRefundDrawer({ charge, onClose }: { charge: Charge; onClose: () => void }) {
  const refund = useRefundCharge();
  const left = leftPaise(charge);
  const [text, setText] = React.useState("");
  const amount = parseRefund(text, left);
  const who = charge.club?.name ?? "the club";
  return (
    <AdminConfirm
      open
      onOpenChange={(v) => (v ? undefined : onClose())}
      spec={{
        title: `Refund ${who}’s plan charge`,
        body: `${[charge.plan_name, charge.cycle].filter(Boolean).join(" ") || "Plan"} · ${formatPaise(charge.amount_paise)} paid${charge.refunded_paise ? `, ${formatPaise(charge.refunded_paise)} already back` : ""}. Razorpay sends it to the card or account it came from in 5–7 working days. The club’s plan isn’t changed. This can’t be taken back.`,
        confirmLabel: amount === "all" ? `Refund ${formatPaise(left)}` : typeof amount === "number" ? `Refund ${formatPaise(amount)}` : "Refund",
        danger: true,
        content: <AdminTextField label={`Amount, ₹ (blank = all ${formatPaise(left)})`} value={text} onChange={setText} inputMode="decimal" error={text && amount == null ? `₹1 to ${formatPaise(left)}` : null} />,
        valid: amount != null,
        reason: { label: "Why", placeholder: "Charged twice, club asked to cancel…", min: 5 },
      }}
      onConfirm={({ reason }) => refund.mutateAsync({ chargeId: charge.id, reason, amount: amount === "all" || amount == null ? undefined : amount / 100 })}
    />
  );
}

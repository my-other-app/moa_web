"use client";

/**
 * M2's refund drawer (698:3655) for a ticket or store payment taken on
 * MyOtherApp's Razorpay: 480 wide from the right, "How much" (all of it, or
 * part of the ticket), Why (into the activity log), where it goes back,
 * how long, whose payout it comes from, and who is told; "This can’t be
 * undone"; Logged as, Cancel, Refund ₹N.
 *
 * O13 as reversed by the owner (8 Dec): platform-gateway clubs are paid out
 * by MyOtherApp, so the refund is taken from the club's next payout and the
 * drawer says so. GET/POST /admin/refunds/payments/{id}: "All of it" is the
 * `rest` kind (all that is left), "Part of it" the ticket kind with a sum.
 * Waits on backend: "Goes back to UPI · ••21" (D19, `refund_to`); before it
 * the payment's method stands in.
 */

import * as React from "react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@moa/ui";
import { DcButton, DcSegmented } from "@moa/dc";

import type { Payment } from "@/features/payments/schemas";
import { adminRefundState, useRefundDetail, useRefundPaymentPart } from "@/features/refunds";
import { rupees } from "../ui/list-screen";
import { AdminTextField } from "../ui/field";
import { dangerButton } from "../ui/role-limit";
import { useAdminMe } from "../shell/me";

const METHOD: Record<string, string> = { upi: "UPI", card: "Card", netbanking: "Net banking", wallet: "Wallet", emi: "EMI" };

/** "UPI · ••21" from the server when it says (D19), else the method's name (exported for tests). */
export function goesBackTo(p: Pick<Payment, "refund_to" | "payment_method">): string {
  if (p.refund_to) return p.refund_to;
  if (p.payment_method) return METHOD[p.payment_method] ?? p.payment_method;
  return "Where it came from";
}

/** Typed rupees → a sum between ₹1 and what is left, or null (exported for tests). */
export function partOf(text: string, left: number): number | null {
  const t = text.trim().replace(/[₹,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  const n = Number(t);
  return n >= 1 && n <= left ? Math.round(n * 100) / 100 : null;
}

const firstName = (name: string) => name.split(/\s+/)[0] || name;

export function PaymentRefundDrawer({ payment, forLabel, clubName, onClose }: { payment: Payment; forLabel: string; clubName: string | null; onClose: () => void }) {
  const me = useAdminMe();
  const detail = useRefundDetail(payment.id);
  const refund = useRefundPaymentPart(payment.id);
  const [how, setHow] = React.useState<"all" | "part">("all");
  const [part, setPart] = React.useState("");
  const [why, setWhy] = React.useState("");
  const [clientRef] = React.useState(() => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now())));

  const d = detail.data;
  const left = d ? d.payment.refundable : payment.amount;
  const ticketLeft = d?.ticket ? d.ticket.paid_amount : 0;
  const state = adminRefundState(d?.admin_refund);
  const who = payment.user?.full_name || "The guest";
  const first = firstName(who);
  const sum = how === "all" ? left : partOf(part, Math.min(left, ticketLeft || left));
  const ready = !state.refusedWords && left > 0 && sum != null && why.trim().length >= 5 && !refund.isPending;
  const paid = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }).format(new Date(payment.created_at));
  const takenFrom = d?.admin_refund?.payout?.line || (clubName ? `${clubName}’s next payout` : "The club’s next payout");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready || sum == null) return;
    const input = how === "all" ? { kind: "rest" as const, reason: why.trim(), client_ref: clientRef } : { kind: "ticket" as const, amount: sum, reason: why.trim(), client_ref: clientRef };
    refund.mutate(input, { onSuccess: onClose });
  }

  const facts: [string, string][] = [
    ["Goes back to", goesBackTo(payment)],
    [`Reaches ${first} in`, "5–7 working days"],
    ...(payment.gateway === "platform" ? ([["Taken from", takenFrom]] as [string, string][]) : []),
    [`${first} is told`, "By email, when you confirm"],
  ];

  return (
    <Sheet open onOpenChange={(v) => (v || refund.isPending ? undefined : onClose())}>
      <SheetContent
        side="right"
        showClose={false}
        overlayClassName="bg-[rgb(17_24_39/0.5)]"
        className="dc w-full gap-0 border-l border-dc-line !bg-dc-bg p-0 text-dc-ink shadow-[0_12px_32px_rgb(17_24_39/0.14)] sm:max-w-[480px]"
      >
        <form onSubmit={submit} className="flex h-full flex-col">
          <header className="flex items-start gap-2 border-b border-dc-line px-6 pt-6 pb-4">
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <SheetTitle className="dc-title-m text-[16px] leading-[22px] font-semibold text-dc-ink">Refund {who}</SheetTitle>
              <SheetDescription className="dc-small text-[13px] leading-[18px] text-dc-text">
                {[rupees(payment.amount), forLabel, `paid ${paid}`].filter(Boolean).join(" · ")}
              </SheetDescription>
            </div>
            <DcButton size="sm" tone="ghost" onClick={onClose} disabled={refund.isPending}>
              Close
            </DcButton>
          </header>

          <div className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto px-6 py-5">
            <p className="dc-small-medium text-dc-ink">How much</p>
            <DcSegmented
              label="How much"
              className="self-start"
              value={how}
              onChange={setHow}
              options={ticketLeft > 0 ? [{ value: "all", label: `All of it · ${rupees(left)}` }, { value: "part", label: "Part of it" }] : [{ value: "all", label: `All of it · ${rupees(left)}` }]}
            />
            {how === "part" ? (
              <AdminTextField label="How much, ₹" value={part} onChange={setPart} inputMode="decimal" error={part && sum == null ? `₹1 to ${rupees(Math.min(left, ticketLeft))} (the ticket)` : null} />
            ) : null}
            <AdminTextField label="Why" value={why} onChange={setWhy} placeholder="Club cancelled the event" hint={`Saved in the activity log. ${first} doesn’t see it.`} />
            <dl className="flex flex-col gap-2.5 pt-1.5">
              {facts.map(([k, v]) => (
                <div key={k} className="flex items-baseline gap-3">
                  <dt className="dc-body min-w-0 flex-1 text-dc-text">{k}</dt>
                  <dd className="dc-body-medium text-right text-dc-ink">{v}</dd>
                </div>
              ))}
            </dl>
            {state.refusedWords ? (
              <p role="alert" className="dc-small rounded-dc-lg bg-dc-bad-bg px-4 py-3.5 text-dc-bad-ink">
                {state.refusedWords}
              </p>
            ) : (
              <div className="flex flex-col gap-0.5 rounded-dc-lg bg-dc-warn-bg px-4 py-3.5">
                <p className="dc-small-medium text-dc-ink">This can’t be undone</p>
                <p className="dc-caption text-dc-text">
                  The money leaves through Razorpay straight away.
                  {payment.gateway === "platform" ? ` If the club owes less than ${rupees(sum ?? left)}, the difference shows as owed by the club.` : ""}
                </p>
              </div>
            )}
            {detail.isError ? <p className="dc-small text-dc-bad-ink">Couldn’t load what is left to refund. Close and try again.</p> : null}
          </div>

          <footer className="flex items-center gap-2 border-t border-dc-line px-6 py-4">
            <p className="dc-caption min-w-0 flex-1 truncate text-dc-muted">{me ? `Logged as ${me.name}` : ""}</p>
            <DcButton onClick={onClose} disabled={refund.isPending}>
              Cancel
            </DcButton>
            <DcButton type="submit" disabled={!ready} className={dangerButton}>
              {refund.isPending ? "Refunding…" : `Refund ${rupees(sum ?? left)}`}
            </DcButton>
          </footer>
        </form>
      </SheetContent>
    </Sheet>
  );
}

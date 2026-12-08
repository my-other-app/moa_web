"use client";

/**
 * Payments (M2 698:3655, the list part) on GET /payments/admin/list
 * (status, search by payment / order / receipt id, gateway, sort; paged),
 * with GW1 Club gateways as a view, and Plan charges (GET
 * /admin/revenue/charges, server-paged, month filter) where M2's refund
 * drawer lives.
 *
 * O13 (owner): admins refund platform plan payments (Plan charges). PAYOUTS
 * REVERSED (owner, 8 Dec): a ticket or store payment taken on the platform's
 * Razorpay (`gateway: "platform"`) can be refunded here too, and the drawer
 * says it is taken from the club's next payout (a negative balance carries
 * forward). Clubs on their own keys refund in their own Razorpay: no Refund.
 *
 * O17 (owner) on backend batch 4 item 2 (waits on deploy): Tickets and Store
 * views (`source=ticket|store`); a payment that bought both is in both, each
 * view showing its part (`ticket_amount` / `merch_amount`) and the view's
 * total from `sums`. A refunded row says how (`refund_method`). An older
 * server ignores `source` and sends no parts: the two views then say they
 * aren't on this server yet instead of listing every payment.
 * Waits on backend: "goes back to UPI ••21" (D19).
 */

import * as React from "react";
import { useRouter } from "next/navigation";
import { useListParams } from "@moa/app-kit";
import { DcSearchField, DcSelect, DcTag, type TagTone } from "@moa/dc";

import { fetchPayments, type PaymentQuery } from "@/features/payments/api";
import { usePayments } from "@/features/payments/queries";
import { gatewayLabel, type Payment } from "@/features/payments/schemas";
import { useGateways } from "@/features/payment-gateways";
import { formatPaise, useCharges, type Charge } from "@/features/revenue";
import { REFUND_METHOD_LABEL, partAmount, type PaymentSource } from "../data/batch4";
import { ListExport } from "../ui/export";
import { ListScreen, ViewChips, countEyebrow, dayLabel, rupees } from "../ui/list-screen";
import { LimitedButton } from "../ui/role-limit";
import { PlanRefundDrawer } from "./plan-refund";
import { PaymentRefundDialog } from "@/features/refunds";
import { chargeTag, refundable } from "./revenue";
import { ListRow, PersonCell } from "../ui/table";
import { Gateways } from "./gateways";
import { joinedLabel } from "./people";

export const PAYMENT_VIEWS = [
  { id: "all", label: "All" },
  { id: "tickets", label: "Tickets" },
  { id: "store", label: "Store" },
  { id: "failed", label: "Failed" },
  { id: "refunded", label: "Refunded" },
  { id: "disputed", label: "Disputed" },
  { id: "plans", label: "Plan charges" },
  { id: "gateways", label: "Club gateways" },
] as const;
export type PaymentView = (typeof PAYMENT_VIEWS)[number]["id"];

const SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "amount", label: "Largest first" },
] as const;

const GOES_TO = [
  { value: "", label: "Goes to anyone" },
  { value: "platform", label: "MyOtherApp" },
  { value: "club", label: "A club" },
];

const TONE: Record<string, TagTone> = { captured: "good", authorized: "info", refunded: "neutral", failed: "bad", pending: "warn", created: "neutral", disputed: "bad" };
const LABEL: Record<string, string> = { captured: "Paid", authorized: "Authorised", refunded: "Refunded", failed: "Failed", pending: "Pending", created: "Started", disputed: "Disputed" };

export function paymentViewOf(v: string | undefined): PaymentView {
  return PAYMENT_VIEWS.some((x) => x.id === v) ? (v as PaymentView) : "all";
}

/** The part a view shows: Tickets and Store split each payment (O17). */
export function sourceOf(view: PaymentView): PaymentSource | null {
  return view === "tickets" ? "ticket" : view === "store" ? "store" : null;
}

/** An older server ignored `source` (no parts on any row): exported for tests. */
export function sourceIgnored(view: PaymentView, rows: readonly Pick<Payment, "ticket_amount" | "merch_amount">[]): boolean {
  if (!sourceOf(view)) return false;
  return rows.some((r) => r.ticket_amount == null && r.merch_amount == null);
}

export function paymentQuery(view: PaymentView, sort: string | undefined, search: string, gateway: string | undefined, offset: number, limit: number): PaymentQuery {
  return {
    status: view === "all" || view === "gateways" || view === "plans" || view === "tickets" || view === "store" ? undefined : view,
    source: sourceOf(view) ?? undefined,
    search: search.trim() || undefined,
    gateway: gateway || undefined,
    sort: sort === "amount" ? "amount" : "date",
    order: sort === "oldest" ? "asc" : "desc",
    offset,
    limit,
  };
}

const GRID = "grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1.6fr)_minmax(0,0.9fr)_minmax(0,0.9fr)_minmax(0,0.9fr)_minmax(0,1.4fr)]";

function useCount(view: PaymentView): number | null {
  const q = usePayments(paymentQuery(view, undefined, "", undefined, 0, 1));
  if (!q.data || sourceIgnored(view, q.data.items)) return null;
  return q.data.total ?? null;
}

export function Payments() {
  const router = useRouter();
  const [ticketRefund, setTicketRefund] = React.useState<string | null>(null);
  const params = useListParams({ pageSize: 25 });
  const view = paymentViewOf(params.param("view"));
  const sort = params.param("sort");
  const gateway = params.param("to");
  const query = paymentQuery(view, sort, params.search, gateway, params.offset, params.pageSize);
  const page = usePayments(query);
  const counts: Record<PaymentView, number | null> = {
    all: useCount("all"),
    tickets: useCount("tickets"),
    store: useCount("store"),
    failed: useCount("failed"),
    refunded: useCount("refunded"),
    disputed: useCount("disputed"),
    plans: useCharges({ offset: 0, limit: 1 }).data?.total ?? null,
    gateways: useGateways({ offset: 0, limit: 1 }).data?.total ?? null,
  };
  const chips = <ViewChips views={PAYMENT_VIEWS.map((v) => ({ ...v, count: counts[v.id] }))} value={view} onPick={(v) => params.setParam("view", v === "all" ? undefined : v)} />;
  const header = { title: "Payments", subtitle: "Tickets, store orders and plan charges, newest first. Clubs refund their own tickets and orders; plan charges are refunded here." };

  if (view === "gateways") return <Gateways views={chips} header={header} />;
  if (view === "plans") return <PlanCharges views={chips} />;
  const source = sourceOf(view);
  const ignored = page.data ? sourceIgnored(view, page.data.items) : false;
  const sums = page.data?.sums;
  const viewSum = sums ? (source === "ticket" ? sums.ticket : source === "store" ? sums.store : sums.amount) : null;

  return (
    <ListScreen<Payment>
      title={header.title}
      subtitle={header.subtitle}
      actions={
        <ListExport<Payment>
          filename="payments"
          columns={[
            { header: "When", value: (p) => p.created_at },
            { header: "Payment id", value: (p) => p.razorpay_payment_id ?? p.id },
            { header: "Order", value: (p) => p.razorpay_order_id ?? p.order_id ?? "" },
            { header: "Receipt", value: (p) => p.receipt ?? "" },
            { header: "Person", value: (p) => p.user?.full_name ?? "" },
            { header: "Email", value: (p) => p.user?.email ?? "" },
            { header: "Amount", value: (p) => p.amount },
            { header: "Ticket part", value: (p) => p.ticket_amount ?? "" },
            { header: "Store part", value: (p) => p.merch_amount ?? "" },
            { header: "Refunded by", value: (p) => (p.refund_method ? (REFUND_METHOD_LABEL[p.refund_method] ?? p.refund_method) : "") },
            { header: "Method", value: (p) => p.payment_method ?? "" },
            { header: "Status", value: (p) => LABEL[p.status] ?? p.status },
            { header: "Goes to", value: (p) => gatewayLabel(p.gateway) ?? "" },
          ]}
          fetchPage={(offset, limit) => fetchPayments({ ...query, offset, limit })}
          disabled={page.data?.total === 0}
        />
      }
      views={chips}
      filters={
        <>
          <DcSearchField value={params.searchInput} onChange={params.setSearchInput} placeholder="Payment, order or receipt id…" label="Search payments" className="min-w-60 flex-1" />
          <DcSelect label="Goes to" value={gateway ?? ""} options={GOES_TO} onChange={(v) => params.setParam("to", v || undefined)} />
          <DcSelect label="Sort" value={sort ?? "newest"} options={SORTS} onChange={(v) => params.setParam("sort", v === "newest" ? undefined : v)} />
        </>
      }
      eyebrow={countEyebrow(page.data?.total, "payment", "payments")}
      meta={[viewSum != null && !ignored ? `${rupees(viewSum)} in all` : null, SORTS.find((s) => s.value === (sort ?? "newest"))?.label].filter(Boolean).join(" · ")}
      grid={GRID}
      head={["When", "Person", "Payment", source === "store" ? "Store part" : source === "ticket" ? "Ticket part" : "Amount", "Status", "Goes to", ""]}
      query={ignored ? { ...page, data: { items: [], total: 0 } } : page}
      what="Payments"
      empty={ignored ? "Tickets and Store as separate parts aren’t on this server yet (they arrive with the next server update). All lists every payment." : params.search ? "No payment has that id." : "No payments here."}
      offset={params.offset}
      page={params.page}
      pageSize={params.pageSize}
      onPage={params.setPage}
      renderRow={(p) => (
        <ListRow key={p.id} grid={GRID} onOpen={p.user?.id ? () => router.push(`/v2/people/${p.user!.id}`) : undefined} label={p.user?.full_name ? `Open ${p.user.full_name}` : undefined}>
          <span>{joinedLabel(p.created_at)}</span>
          <PersonCell name={p.user?.full_name || "Guest"} sub={p.user?.email} />
          <div className="min-w-0">
            <p className="dc-mono truncate">{p.razorpay_payment_id ?? p.id}</p>
            <p className="dc-caption truncate text-dc-muted">{p.payment_method ?? p.receipt ?? ""}</p>
          </div>
          <span className="dc-mono" title={source ? `of ${rupees(p.amount)}` : p.merch_amount ? `tickets ${rupees(p.ticket_amount ?? 0)} · store ${rupees(p.merch_amount)}` : undefined}>
            {rupees(partAmount(p, source))}
            {source && partAmount(p, source) !== p.amount ? <span className="dc-caption block text-dc-muted">of {rupees(p.amount)}</span> : null}
          </span>
          <span title={p.refund_method ? (REFUND_METHOD_LABEL[p.refund_method] ?? p.refund_method) : undefined}>
            <DcTag tone={TONE[p.status] ?? "neutral"}>{LABEL[p.status] ?? p.status}</DcTag>
          </span>
          <span>{gatewayLabel(p.gateway) ?? "—"}</span>
          <span className="flex justify-end" onClick={(e) => e.stopPropagation()}>
            {p.gateway === "platform" && p.status === "captured" ? (
              <LimitedButton cap="manage_money" tone="ghost" danger onClick={() => setTicketRefund(p.id)}>
                Refund…
              </LimitedButton>
            ) : null}
          </span>
        </ListRow>
      )}
    >
      {ticketRefund ? (
        <PaymentRefundDialog
          paymentId={ticketRefund}
          open
          onOpenChange={(v) => (v ? undefined : setTicketRefund(null))}
          note="Paid through MyOtherApp’s Razorpay: the refund is taken from the club’s next payout. If they’ve been paid out already, the next payout is short by this much (a negative balance carries forward)."
        />
      ) : null}
    </ListScreen>
  );
}


const C_GRID = "grid-cols-[minmax(0,0.8fr)_minmax(0,2fr)_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,0.9fr)_minmax(0,0.9fr)]";

/** Plan charges: MyOtherApp's own money, the only payments an admin refunds (O13). */
function PlanCharges({ views }: { views: React.ReactNode }) {
  const params = useListParams({ pageSize: 25 });
  const month = params.param("month");
  const page = useCharges({ offset: params.offset, limit: params.pageSize, month: month || undefined });
  const [refunding, setRefunding] = React.useState<Charge | null>(null);
  return (
    <ListScreen<Charge>
      title="Payments"
      subtitle="Plan charges: what clubs pay MyOtherApp. Only these are refunded here; clubs refund their own tickets and store orders."
      views={views}
      filters={
        <label className="dc-small flex items-center gap-2 text-dc-text">
          Month
          <input type="month" value={month ?? ""} onChange={(e) => params.setParam("month", e.target.value || undefined)} className="dc-small rounded-dc-img border border-dc-field-line bg-dc-bg px-2 py-1 text-dc-ink" />
        </label>
      }
      eyebrow={countEyebrow(page.data?.total, "plan charge", "plan charges")}
      meta={page.data ? formatPaise(page.data.sum_paise) : undefined}
      grid={C_GRID}
      head={["Date", "Club", "Plan", "Amount", "Status", ""]}
      query={page}
      what="Plan charges"
      empty={month ? "No plan charges that month." : "No plan charges yet."}
      offset={params.offset}
      page={params.page}
      pageSize={params.pageSize}
      onPage={params.setPage}
      renderRow={(c) => {
        const tag = chargeTag(c.status);
        return (
          <ListRow key={c.id} grid={C_GRID}>
            <span>{dayLabel(c.charged_at)}</span>
            <span className="truncate">{c.club?.name ?? "—"}</span>
            <span className="truncate">{[c.plan_name, c.cycle].filter(Boolean).join(" ")}</span>
            <span className="dc-mono">{formatPaise(c.amount_paise)}</span>
            <span>
              <DcTag tone={tag.tone}>{tag.label}</DcTag>
            </span>
            <span className="flex justify-end">
              {refundable(c) ? (
                <LimitedButton cap="manage_money" tone="ghost" danger onClick={() => setRefunding(c)}>
                  Refund…
                </LimitedButton>
              ) : null}
            </span>
          </ListRow>
        );
      }}
    >
      {refunding ? <PlanRefundDrawer charge={refunding} onClose={() => setRefunding(null)} /> : null}
    </ListScreen>
  );
}

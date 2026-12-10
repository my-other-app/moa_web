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
 * Razorpay (`gateway: "platform"`) can be refunded here too, from the row's
 * ⋯ menu into M2's drawer, which says it is taken from the club's next
 * payout. Clubs on their own keys refund in their own Razorpay: no Refund.
 * Figma's columns (Payer, For, Amount, Status, Money goes to, When) read the
 * proposed `for_label` / `club` / `kind` fields (waits on backend; the method
 * and "MyOtherApp"/"Club" stand in). The period select sends `since`
 * (proposed); Disputed moved from a chip into the Status select.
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
import { MoreHorizontalIcon } from "lucide-react";
import { DcSearchField, DcSelect, DcTag, type TagTone } from "@moa/dc";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, cn } from "@moa/ui";

import { fetchPayments, type PaymentQuery } from "@/features/payments/api";
import { usePayments } from "@/features/payments/queries";
import { gatewayLabel, type Payment } from "@/features/payments/schemas";
import { useGateways } from "@/features/payment-gateways";
import { formatPaise, useCharges, type Charge } from "@/features/revenue";
import { REFUND_METHOD_LABEL, partAmount, type PaymentSource } from "../data/batch4";
import { ListExport } from "../ui/export";
import { ListScreen, ViewChips, countEyebrow, dayLabel, rupees } from "../ui/list-screen";
import { LimitedButton, useCanV2 } from "../ui/role-limit";
import { PlanRefundDrawer } from "./plan-refund";
import { PaymentRefundDrawer } from "./payment-refund-drawer";
import { chargeTag, refundable } from "./revenue";
import { ListRow, PersonCell } from "../ui/table";
import { Gateways } from "./gateways";

export const PAYMENT_VIEWS = [
  { id: "all", label: "All" },
  { id: "tickets", label: "Tickets" },
  { id: "store", label: "Store" },
  { id: "plans", label: "Plan charges" },
  { id: "failed", label: "Failed" },
  { id: "refunded", label: "Refunded" },
  { id: "gateways", label: "Club gateways" },
] as const;
export type PaymentView = (typeof PAYMENT_VIEWS)[number]["id"];

const GOES_TO = [
  { value: "", label: "Goes to anyone" },
  { value: "platform", label: "MyOtherApp" },
  { value: "club", label: "A club" },
];

/** Figma's period select; the meta says "in the last 30 days" (since: proposed, waits on backend). */
const PERIODS = [
  { value: "7", label: "Last 7 days", words: "in the last 7 days" },
  { value: "30", label: "Last 30 days", words: "in the last 30 days" },
  { value: "90", label: "Last 90 days", words: "in the last 90 days" },
  { value: "any", label: "Any time", words: "in all" },
] as const;

const STATUSES = [
  { value: "", label: "Any status" },
  { value: "captured", label: "Paid" },
  { value: "pending", label: "Pending" },
  { value: "failed", label: "Failed" },
  { value: "refunded", label: "Refunded" },
  { value: "disputed", label: "Disputed" },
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

/** The ISO day a period starts, from Figma's frozen-clock-safe now (exported for tests). */
export function sinceOf(period: string | undefined, now: Date): string | undefined {
  const days = Number(period ?? "30");
  if (!Number.isFinite(days) || days <= 0) return undefined;
  const d = new Date(now.getTime() - days * 86_400_000);
  return d.toISOString().slice(0, 10);
}

export function paymentQuery(view: PaymentView, sort: string | undefined, search: string, gateway: string | undefined, offset: number, limit: number, extra: { status?: string | undefined; since?: string | undefined } = {}): PaymentQuery {
  const viewStatus = view === "failed" || view === "refunded" ? view : undefined;
  return {
    status: viewStatus ?? (extra.status || undefined),
    source: sourceOf(view) ?? undefined,
    search: search.trim() || undefined,
    gateway: gateway || undefined,
    sort: sort === "amount" ? "amount" : "date",
    order: sort === "oldest" ? "asc" : "desc",
    since: extra.since,
    offset,
    limit,
  };
}

/** "1 Dec, 09:12" in India time (exported for tests). */
export function stampLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const day = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }).format(d);
  const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" }).format(d);
  return `${day}, ${time}`;
}

/** What a row bought, in Figma's words; the method stands in on a server without `for_label`. */
export function forOf(p: Payment): string {
  return p.for_label || [p.payment_method ? p.payment_method.toUpperCase() : null, p.razorpay_payment_id ?? null].filter(Boolean).join(" · ") || "Payment";
}

/** Who the money is for: the club's name, or MyOtherApp for a plan charge. */
export function goesToOf(p: Payment): string {
  if (p.kind === "plan" || p.kind === "credits") return "MyOtherApp";
  return p.club?.name || gatewayLabel(p.gateway) || "—";
}

/** Figma's columns: Payer 188, For 230, Amount 96, Status 120, Money goes to 190, When 92, ⋯ 32 (gap 12). */
const GRID = "gap-3 grid-cols-[minmax(0,188fr)_minmax(0,230fr)_minmax(0,96fr)_minmax(0,120fr)_minmax(0,190fr)_minmax(0,92fr)_32px]";

function useCount(view: PaymentView, since: string | undefined): number | null {
  const q = usePayments(paymentQuery(view, undefined, "", undefined, 0, 1, { since }));
  if (!q.data || sourceIgnored(view, q.data.items)) return null;
  return q.data.total ?? null;
}

export function Payments() {
  const router = useRouter();
  const [refunding, setRefunding] = React.useState<Payment | null>(null);
  const canMoney = useCanV2("manage_money");
  const params = useListParams({ pageSize: 25 });
  const view = paymentViewOf(params.param("view"));
  const gateway = params.param("to");
  const period = PERIODS.find((p) => p.value === params.param("period")) ?? PERIODS[1];
  const [now] = React.useState(() => new Date());
  const since = sinceOf(period.value, now);
  const status = params.param("status");
  const query = paymentQuery(view, params.param("sort"), params.search, gateway, params.offset, params.pageSize, { status, since });
  const page = usePayments(query);
  // Figma counts only the views that need a look: Failed, Refunded, Club gateways.
  const counts: Partial<Record<PaymentView, number | null>> = {
    failed: useCount("failed", since),
    refunded: useCount("refunded", since),
    gateways: useGateways({ offset: 0, limit: 1 }).data?.total ?? null,
  };
  const chips = <ViewChips views={PAYMENT_VIEWS.map((v) => ({ ...v, count: counts[v.id] ?? null }))} value={view} onPick={(v) => params.setParam("view", v === "all" ? undefined : v)} />;
  const header = { title: "Payments", subtitle: "Every ticket, store and plan charge in one list · refunds start here" };

  // GW1 draws its own three chips: All payments / Refunds / Club gateways.
  if (view === "gateways")
    return (
      <Gateways
        views={
          <ViewChips
            views={[
              { id: "all" as const, label: "All payments" },
              { id: "refunded" as const, label: "Refunds", count: counts.refunded ?? null },
              { id: "gateways" as const, label: "Club gateways", count: counts.gateways ?? null },
            ]}
            value="gateways"
            onPick={(v) => params.setParam("view", v === "all" ? undefined : v)}
          />
        }
      />
    );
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
            { header: "For", value: (p) => p.for_label ?? "" },
            { header: "Amount", value: (p) => p.amount },
            { header: "Ticket part", value: (p) => p.ticket_amount ?? "" },
            { header: "Store part", value: (p) => p.merch_amount ?? "" },
            { header: "Refunded by", value: (p) => (p.refund_method ? (REFUND_METHOD_LABEL[p.refund_method] ?? p.refund_method) : "") },
            { header: "Method", value: (p) => p.payment_method ?? "" },
            { header: "Status", value: (p) => LABEL[p.status] ?? p.status },
            { header: "Money goes to", value: (p) => goesToOf(p) },
          ]}
          fetchPage={(offset, limit) => fetchPayments({ ...query, offset, limit })}
          disabled={page.data?.total === 0}
        />
      }
      views={chips}
      filters={
        <>
          <DcSearchField value={params.searchInput} onChange={params.setSearchInput} placeholder="Name, email or payment ID" label="Search payments" className="min-w-60 flex-1" />
          <DcSelect label="Period" value={period.value} options={PERIODS.map(({ value, label }) => ({ value, label }))} onChange={(v) => params.setParam("period", v === "30" ? undefined : v)} className="w-[180px]" />
          <DcSelect label="Status" value={status ?? ""} options={STATUSES} onChange={(v) => params.setParam("status", v || undefined)} className="w-[180px]" />
          <DcSelect label="Goes to" value={gateway ?? ""} options={GOES_TO} onChange={(v) => params.setParam("to", v || undefined)} className="w-[180px]" />
        </>
      }
      eyebrow={countEyebrow(page.data?.total, "payment", "payments")}
      meta={viewSum != null && !ignored ? `${rupees(viewSum)} ${period.words}` : undefined}
      grid={GRID}
      head={["Payer", "For", <span key="a" className="block text-right">{source === "store" ? "Store part" : source === "ticket" ? "Ticket part" : "Amount"}</span>, "Status", "Money goes to", "When", ""]}
      query={ignored ? { ...page, data: { items: [], total: 0 } } : page}
      what="Payments"
      empty={ignored ? "Tickets and Store as separate parts aren’t on this server yet (they arrive with the next server update). All lists every payment." : params.search ? "No payment matches that." : "No payments here."}
      offset={params.offset}
      page={params.page}
      pageSize={params.pageSize}
      onPage={params.setPage}
      renderRow={(p) => {
        const plan = p.kind === "plan" || p.kind === "credits";
        const payer = plan ? (p.club?.name ?? "A club") : p.user?.full_name || "Guest";
        const canRefund = p.gateway === "platform" && p.status === "captured" && !plan;
        return (
          <ListRow
            key={p.id}
            grid={GRID}
            onOpen={p.user?.id ? () => router.push(`/v2/people/${p.user!.id}`) : undefined}
            label={p.user?.full_name ? `Open ${p.user.full_name}` : undefined}
            className={cn("py-3", refunding?.id === p.id && "bg-dc-accent-soft hover:bg-dc-accent-soft")}
          >
            <PersonCell name={payer} initials={plan ? twoWords(payer) : undefined} sub={plan ? "club plan" : p.user?.email} avatar={32} spaced />
            <span className="truncate">{forOf(p)}</span>
            <span className="dc-body-medium text-right" title={source ? `of ${rupees(p.amount)}` : p.merch_amount ? `tickets ${rupees(p.ticket_amount ?? 0)} · store ${rupees(p.merch_amount)}` : undefined}>
              {rupees(partAmount(p, source))}
            </span>
            <span title={p.refund_method ? (REFUND_METHOD_LABEL[p.refund_method] ?? p.refund_method) : undefined}>
              <DcTag tone={TONE[p.status] ?? "neutral"}>{LABEL[p.status] ?? p.status}</DcTag>
            </span>
            <span className="truncate">{goesToOf(p)}</span>
            <span className="dc-caption text-dc-text">{stampLabel(p.created_at)}</span>
            <span className="flex justify-end" onClick={(e) => e.stopPropagation()}>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button type="button" aria-label={`More for ${payer}`} className="flex h-9 w-8 items-center justify-center rounded-dc-img text-dc-text hover:bg-dc-sunken focus-visible:outline-2 focus-visible:outline-dc-link">
                    <MoreHorizontalIcon className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="dc min-w-48 rounded-dc-xl border border-dc-line bg-dc-bg p-1 text-dc-ink">
                  {canRefund && canMoney ? <DropdownMenuItem onSelect={() => setRefunding(p)} className="text-dc-bad-ink">Refund…</DropdownMenuItem> : null}
                  {p.user?.id ? <DropdownMenuItem onSelect={() => router.push(`/v2/people/${p.user!.id}`)}>Open {p.user.full_name || "person"}</DropdownMenuItem> : null}
                  <DropdownMenuItem onSelect={() => void navigator.clipboard?.writeText(p.razorpay_payment_id ?? p.id)}>Copy payment ID</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </span>
          </ListRow>
        );
      }}
    >
      {refunding ? <PaymentRefundDrawer payment={refunding} forLabel={refundFor(refunding)} clubName={refunding.club?.name ?? null} onClose={() => setRefunding(null)} /> : null}
    </ListScreen>
  );
}

/** A club's initials as Figma draws them: its first two words ("Nila Design Circle" → ND). */
function twoWords(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
}

/** The drawer's line: "Flutter Forward Kochi ticket" (no middle dot). */
function refundFor(p: Payment): string {
  return p.for_label ? p.for_label.replace(" · ", " ") : "";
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

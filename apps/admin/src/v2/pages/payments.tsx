"use client";

/**
 * Payments (M2 698:3655, the list part) on GET /payments/admin/list
 * (status, search by payment / order / receipt id, gateway, sort; paged),
 * with GW1 Club gateways as a view. Refund… asks first and goes through
 * POST /payments/logs/{id}/refund; Refund part… opens today's part-refund
 * dialog when the backend has admin refunds. M2's refund drawer is W5.
 *
 * Waits on backend (D19): Tickets / Store / Plan charges views (the list
 * has no source), "goes back to UPI ••21".
 */

import * as React from "react";
import { useRouter } from "next/navigation";
import { useListParams } from "@moa/app-kit";
import { DcSearchField, DcSelect, DcTag, type TagTone } from "@moa/dc";

import { useOpsFeature } from "@/features/ops/queries";
import { fetchPayments, type PaymentQuery } from "@/features/payments/api";
import { usePayments, useRefundPayment } from "@/features/payments/queries";
import { gatewayLabel, type Payment } from "@/features/payments/schemas";
import { useGateways } from "@/features/payment-gateways";
import { PaymentRefundDialog } from "@/features/refunds";
import { AdminConfirm } from "../ui/confirm";
import { ListExport } from "../ui/export";
import { ListScreen, ViewChips, countEyebrow, rupees, useRowAction } from "../ui/list-screen";
import { LimitedButton } from "../ui/role-limit";
import { ListRow, PersonCell } from "../ui/table";
import { Gateways } from "./gateways";
import { joinedLabel } from "./people";

export const PAYMENT_VIEWS = [
  { id: "all", label: "All" },
  { id: "failed", label: "Failed" },
  { id: "refunded", label: "Refunded" },
  { id: "disputed", label: "Disputed" },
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

export function paymentQuery(view: PaymentView, sort: string | undefined, search: string, gateway: string | undefined, offset: number, limit: number): PaymentQuery {
  return {
    status: view === "all" || view === "gateways" ? undefined : view,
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
  return usePayments(paymentQuery(view, undefined, "", undefined, 0, 1)).data?.total ?? null;
}

export function Payments() {
  const router = useRouter();
  const params = useListParams({ pageSize: 25 });
  const view = paymentViewOf(params.param("view"));
  const sort = params.param("sort");
  const gateway = params.param("to");
  const query = paymentQuery(view, sort, params.search, gateway, params.offset, params.pageSize);
  const page = usePayments(query);
  const refund = useRefundPayment();
  const parts = useOpsFeature("refunds");
  const act = useRowAction<Payment, "refund" | "part">();
  const counts: Record<PaymentView, number | null> = {
    all: useCount("all"),
    failed: useCount("failed"),
    refunded: useCount("refunded"),
    disputed: useCount("disputed"),
    gateways: useGateways({ offset: 0, limit: 1 }).data?.total ?? null,
  };
  const chips = <ViewChips views={PAYMENT_VIEWS.map((v) => ({ ...v, count: counts[v.id] }))} value={view} onPick={(v) => params.setParam("view", v === "all" ? undefined : v)} />;
  const header = { title: "Payments", subtitle: "Tickets, store orders and plan charges, newest first" };

  if (view === "gateways") return <Gateways views={chips} header={header} />;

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
      meta={SORTS.find((s) => s.value === (sort ?? "newest"))?.label}
      grid={GRID}
      head={["When", "Person", "Payment", "Amount", "Status", "Goes to", ""]}
      query={page}
      what="Payments"
      empty={params.search ? "No payment has that id." : "No payments here."}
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
          <span className="dc-mono">{rupees(p.amount)}</span>
          <span>
            <DcTag tone={TONE[p.status] ?? "neutral"}>{LABEL[p.status] ?? p.status}</DcTag>
          </span>
          <span>{gatewayLabel(p.gateway) ?? "—"}</span>
          <span className="flex justify-end gap-2" onClick={(e) => e.stopPropagation()}>
            {p.is_refundable ? (
              <>
                {parts ? (
                  <LimitedButton cap="manage_money" tone="ghost" onClick={() => act.open(p, "part")}>
                    Refund part…
                  </LimitedButton>
                ) : null}
                <LimitedButton cap="manage_money" tone="ghost" danger onClick={() => act.open(p, "refund")}>
                  Refund…
                </LimitedButton>
              </>
            ) : null}
          </span>
        </ListRow>
      )}
    >
      <AdminConfirm
        open={act.action === "refund"}
        onOpenChange={(v) => (v ? undefined : act.close())}
        spec={{
          title: `Refund ${rupees(act.row?.amount)}?`,
          body: `${act.row?.user?.full_name || "The payer"} gets it back on the card or UPI they paid with, in 5–7 working days. This can’t be taken back.`,
          confirmLabel: "Refund",
          danger: true,
        }}
        onConfirm={() => refund.mutateAsync(act.row!.id)}
      />
      {act.action === "part" && act.row ? <PaymentRefundDialog paymentId={act.row.id} open onOpenChange={(v) => (v ? undefined : act.close())} /> : null}
    </ListScreen>
  );
}

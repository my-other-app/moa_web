"use client";

/**
 * RV1 Revenue (724:20704) on GET /admin/revenue and /admin/revenue/charges:
 * 6 / 12 / 24 months, four KPIs, collected per month, by plan, charges
 * (server-paged, month filter) with Refund… (reason, confirm).
 *
 * Waits on backend: "Renewing in the next 14 days" as a list (the server
 * gives a 30-day count and sum), "₹ at risk" for past due, "+18% on last
 * year".
 */

import * as React from "react";
import { useListParams } from "@moa/app-kit";
import { DcAxis, DcBars, DcKpiCard, DcPanel, DcPanelHeader, DcSegmented, DcTag } from "@moa/dc";

import { formatPaise, monthLabel, shortMonth, useCharges, useRevenue, type Charge } from "@/features/revenue";
import { useRefundCharge } from "@/features/refunds";
import { useAdminCrumbs } from "../shell/admin-shell";
import { AdminConfirm } from "../ui/confirm";
import { dayLabel, num } from "../ui/list-screen";
import { AdminPageHeader } from "../ui/page-header";
import { LimitedButton } from "../ui/role-limit";
import { Section, SectionError, SectionLoading, SectionRow } from "../ui/section";
import { ListEmpty, ListHead, ListPager, ListRow } from "../ui/table";

const GRID = "grid-cols-[minmax(0,0.8fr)_minmax(0,2fr)_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,0.9fr)_minmax(0,0.9fr)]";
const PAGE = 20;
const PERIODS = [
  { value: "6", label: "6 months" },
  { value: "12", label: "12 months" },
  { value: "24", label: "24 months" },
] as const;

/** A charge's tag, in Figma's words. */
export function chargeTag(status: string): { label: string; tone: "good" | "bad" | "neutral" | "warn" } {
  if (status === "failed") return { label: "Failed", tone: "bad" };
  if (status === "refunded") return { label: "Refunded", tone: "neutral" };
  if (status === "partially_refunded") return { label: "Part refunded", tone: "warn" };
  return { label: "Paid", tone: "good" };
}

/** Money still on a charge that can go back. */
export const refundable = (c: Pick<Charge, "status" | "amount_paise" | "refunded_paise">) => c.status !== "failed" && c.amount_paise - c.refunded_paise > 0;

export function Revenue() {
  useAdminCrumbs([{ label: "Money" }, { label: "Overview", href: "/v2/money" }, { label: "Revenue" }]);
  const params = useListParams({ pageSize: PAGE });
  const months = Number(PERIODS.find((p) => p.value === params.param("months"))?.value ?? "12");
  const month = params.param("month");
  const revenue = useRevenue(months);
  const charges = useCharges({ offset: params.offset, limit: params.pageSize, month });
  const refund = useRefundCharge();
  const [refunding, setRefunding] = React.useState<Charge | null>(null);
  const r = revenue.data;
  const year = new Date().getFullYear();
  const rows = charges.data?.items ?? [];

  return (
    <div className="flex flex-col gap-5 p-6">
      <AdminPageHeader
        title="Revenue"
        subtitle="What clubs pay for their plans. Free plans and ticket money held for clubs are not revenue."
        actions={<DcSegmented label="Period" options={PERIODS} value={String(months) as "6" | "12" | "24"} onChange={(v) => params.setParam("months", v === "12" ? undefined : v)} />}
      />
      {revenue.isError ? (
        <DcPanel>
          <SectionError what="Revenue" error={revenue.error} onRetry={() => void revenue.refetch()} retrying={revenue.isFetching} />
        </DcPanel>
      ) : null}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <DcKpiCard label="Monthly recurring" value={r ? formatPaise(r.mrr_paise) : "—"} caption={r ? `${num(r.counts.paying)} paying clubs` : undefined} />
        <DcKpiCard label="Yearly run rate" value={r ? formatPaise(r.arr_paise) : "—"} />
        <DcKpiCard label={`Collected in ${year}`} value={r ? formatPaise(r.collected.year_to_date_paise) : "—"} caption={r ? `${shortMonth(new Date().toISOString().slice(0, 7))} so far ${formatPaise(r.collected.this_month_paise)}` : undefined} />
        <DcKpiCard label="Past due or in grace" value={r ? num(r.counts.past_due) : "—"} caption={r ? `${num(r.counts.in_grace)} in grace` : undefined} />
      </div>
      <Section eyebrow="Collected per month" meta={`Last ${months} months`} query={revenue} what="The chart" rows={4}>
        {(d) =>
          d.series.length === 0 ? (
            <ListEmpty>Nothing collected yet.</ListEmpty>
          ) : (
            <div className="flex flex-col gap-2 px-5 pt-2 pb-5">
              <DcBars values={d.series.map((m) => m.collected_paise)} highlight={d.series.length - 1} label={`Collected per month: ${d.series.map((m) => `${monthLabel(m.month)} ${formatPaise(m.collected_paise)}`).join(", ")}`} />
              <DcAxis items={d.series.filter((_, i) => d.series.length <= 12 || i % 2 === 0).map((m) => shortMonth(m.month))} />
            </div>
          )
        }
      </Section>
      <div className="grid gap-4 lg:grid-cols-2">
        <Section eyebrow="By plan" meta="MRR" query={revenue} what="Plans">
          {(d) =>
            d.by_plan.length === 0 ? (
              <ListEmpty>No club pays for a plan yet.</ListEmpty>
            ) : (
              d.by_plan.map((p) => (
                <SectionRow key={p.plan_id ?? p.plan_key ?? p.plan_name} title={`${p.plan_name ?? p.plan_key ?? "Plan"} · ${num(p.paying)} clubs`} meta={p.trialing || p.complimentary ? `${num(p.trialing)} on trial · ${num(p.complimentary)} given free` : undefined}>
                  <span className="dc-mono text-dc-ink">{formatPaise(p.mrr_paise)}</span>
                </SectionRow>
              ))
            )
          }
        </Section>
        <Section eyebrow="Renewing in the next 30 days" meta={(d) => `${num(d.upcoming_renewals.count)} clubs`} query={revenue} what="Renewals">
          {(d) => (
            <SectionRow title={`${num(d.upcoming_renewals.count)} renewals due`} meta="Club by club once the server lists them">
              <span className="dc-mono text-dc-ink">{formatPaise(d.upcoming_renewals.next_30_days_paise)}</span>
            </SectionRow>
          )}
        </Section>
      </div>
      <DcPanel>
        <DcPanelHeader eyebrow="Charges" meta={charges.data ? `${month ? monthLabel(month) : "All months"} · ${num(charges.data.total)} charges · ${formatPaise(charges.data.sum_paise)}` : undefined} />
        <div className="px-5 pb-3">
          <label className="dc-small flex items-center gap-2 text-dc-text">
            Month
            <input type="month" value={month ?? ""} onChange={(e) => params.setParam("month", e.target.value || undefined)} className="dc-small rounded-dc-img border border-dc-field-line bg-dc-bg px-2 py-1 text-dc-ink" />
          </label>
        </div>
        <ListHead grid={GRID}>
          <span>Date</span>
          <span>Club</span>
          <span>Plan</span>
          <span className="text-right">Amount</span>
          <span>Status</span>
          <span />
        </ListHead>
        {charges.isError ? (
          <SectionError what="Charges" error={charges.error} onRetry={() => void charges.refetch()} retrying={charges.isFetching} />
        ) : !charges.data ? (
          <SectionLoading rows={5} />
        ) : rows.length === 0 ? (
          <ListEmpty>{month ? "No charges that month." : "No plan charges yet."}</ListEmpty>
        ) : (
          rows.map((c) => {
            const tag = chargeTag(c.status);
            return (
              <ListRow key={c.id} grid={GRID}>
                <span>{dayLabel(c.charged_at).replace(/ \d{4}$/, "")}</span>
                <span className="truncate">{c.club?.name ?? "—"}</span>
                <span className="truncate">{[c.plan_name, c.cycle].filter(Boolean).join(" ")}</span>
                <span className="dc-mono text-right">{formatPaise(c.amount_paise)}</span>
                <span>
                  <DcTag tone={tag.tone}>{tag.label}</DcTag>
                </span>
                <span className="flex justify-end">
                  {refundable(c) ? (
                    <LimitedButton cap="manage_money" tone="ghost" onClick={() => setRefunding(c)}>
                      Refund…
                    </LimitedButton>
                  ) : null}
                </span>
              </ListRow>
            );
          })
        )}
        {charges.data && rows.length > 0 ? (
          <ListPager offset={params.offset} shown={rows.length} total={charges.data.total} hasPrev={params.page > 1} hasNext={params.offset + rows.length < charges.data.total} onPrev={() => params.setPage(params.page - 1)} onNext={() => params.setPage(params.page + 1)} busy={charges.isPlaceholderData} />
        ) : null}
      </DcPanel>
      <AdminConfirm
        open={refunding != null}
        onOpenChange={(v) => (v ? undefined : setRefunding(null))}
        spec={{
          title: `Refund ${refunding ? formatPaise(refunding.amount_paise - refunding.refunded_paise) : ""} to ${refunding?.club?.name ?? "the club"}?`,
          body: "Razorpay sends it back to the card or account it came from. The club’s plan isn’t changed.",
          confirmLabel: "Refund",
          danger: true,
          reason: { label: "Why", placeholder: "Charged twice, club asked to cancel…" },
        }}
        onConfirm={({ reason }) => refund.mutateAsync({ chargeId: refunding!.id, reason })}
      />
    </div>
  );
}

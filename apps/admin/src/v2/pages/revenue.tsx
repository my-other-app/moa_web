"use client";

/**
 * RV1 Revenue (724:20704) on GET /admin/revenue and /admin/revenue/charges:
 * 6 / 12 / 24 months, four KPIs, collected per month (a bar picks the
 * month the charges show), by plan, renewing in the next 14 days, this
 * month's charges (server-paged) with Refund… (reason, confirm) and Details.
 *
 * Assumed: the charges show this month by default (Figma "December · 18
 * charges"); a bar picks another month, ?month=all shows every month.
 * Details opens the club's Plan & money tab. Proposed (batch 19):
 * arr_year_ago_paise, counts.at_risk_paise, upcoming_renewals.next_14_days
 * (count + the soonest few); without them the renewals panel shows the
 * 30-day count and sum.
 */

import * as React from "react";
import { useListParams } from "@moa/app-kit";
import { DcButton, DcKpiCard, DcPanel, DcTag } from "@moa/dc";
import { cn } from "@moa/ui";

import { fetchCharges, formatPaise, monthLabel, shortMonth, useCharges, useRevenue, type Charge } from "@/features/revenue";
import type { Revenue as RevenueData } from "@/features/revenue/schemas";
import { useRefundCharge } from "@/features/refunds";
import { useAdminCrumbs } from "../shell/admin-shell";
import { AdminConfirm } from "../ui/confirm";
import { PanelHead, RecordRow } from "../ui/detail";
import { ListExport } from "../ui/export";
import { ViewChips, num, shortDayLabel, weekdayDay } from "../ui/list-screen";
import { AdminPageHeader } from "../ui/page-header";
import { LimitedButton } from "../ui/role-limit";
import { SectionError, SectionLoading } from "../ui/section";
import { ListEmpty, ListHead, ListPager, ListRow } from "../ui/table";

/** RV1's charges: Date 110 / Club 410 / Plan 120 / Amount 100 / Status 110 / action 110 at gap 12. */
const GRID = "gap-3 grid-cols-[minmax(0,110fr)_minmax(0,410fr)_minmax(0,120fr)_minmax(0,100fr)_minmax(0,110fr)_minmax(0,110fr)]";
const PAGE = 20;
const PERIODS = [
  { id: "6", label: "6 months" },
  { id: "12", label: "12 months" },
  { id: "24", label: "24 months" },
] as const;

/** "YYYY-MM" now, in India. */
const thisMonth = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).slice(0, 7);
/** "December" for "2026-12". */
const monthLong = (ym: string) => new Date(`${ym}-15T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", timeZone: "UTC" });

/** "+18% on last year" (exported for tests); null without last year's figure. */
export function yearChange(now: number, yearAgo: number | null | undefined): string | null {
  if (!yearAgo) return null;
  const pct = Math.round(((now - yearAgo) / yearAgo) * 100);
  return `${pct >= 0 ? "+" : "−"}${Math.abs(pct)}% on last year`;
}

/** "Pro monthly · retry Wed 9 Dec" / "Pro yearly · 19 Dec" (exported for tests). */
export function renewalLine(r: { plan_name?: string | null; cycle?: string | null; renews_at?: string | null; retry_at?: string | null }): string {
  const plan = [r.plan_name, r.cycle].filter(Boolean).join(" ");
  const when = r.retry_at ? `retry ${weekdayDay(r.retry_at)}` : r.renews_at ? shortDayLabel(r.renews_at) : null;
  return [plan || null, when].filter(Boolean).join(" · ");
}

/** A charge's tag, in Figma's words. */
export function chargeTag(status: string): { label: string; tone: "good" | "bad" | "neutral" | "warn" } {
  if (status === "failed") return { label: "Failed", tone: "bad" };
  if (status === "refunded") return { label: "Refunded", tone: "neutral" };
  if (status === "partially_refunded") return { label: "Part refunded", tone: "warn" };
  return { label: "Paid", tone: "good" };
}

/** Money still on a charge that can go back. */
export const refundable = (c: Pick<Charge, "status" | "amount_paise" | "refunded_paise">) => c.status !== "failed" && c.amount_paise - c.refunded_paise > 0;

function Chart({ data, picked, onPick }: { data: RevenueData; picked: string | null; onPick: (month: string) => void }) {
  const points = data.series;
  if (points.length === 0) return <ListEmpty>Nothing collected yet.</ListEmpty>;
  const max = Math.max(1, ...points.map((p) => p.collected_paise));
  const last = points.length - 1;
  return (
    <div className="flex flex-col px-5 pt-4 pb-4">
      <div className="flex h-[167px] items-end justify-between">
        {points.map((p, i) => (
          <button
            key={p.month}
            type="button"
            onClick={() => onPick(p.month)}
            aria-label={`${monthLabel(p.month)}: ${formatPaise(p.collected_paise)} collected. Show its charges`}
            aria-pressed={picked === p.month}
            className="group flex h-full min-w-0 shrink basis-[72px] items-end justify-center"
          >
            <span
              className={cn("w-7 max-w-[70%] rounded-[4px] transition-opacity group-hover:opacity-80", i === last ? "bg-dc-accent" : "bg-[var(--chart-data)]", picked && picked !== p.month && "opacity-50")}
              style={{ height: `${Math.max(p.collected_paise > 0 ? 2 : 0, (p.collected_paise / max) * 100)}%` }}
            />
          </button>
        ))}
      </div>
      <div className="mt-[6px] flex justify-between">
        {points.map((p, i) => (
          <span key={p.month} className="dc-caption min-w-0 shrink basis-[72px] text-center text-dc-text">
            {points.length <= 12 || i % 2 === last % 2 ? shortMonth(p.month) : ""}
          </span>
        ))}
      </div>
    </div>
  );
}

function Renewals({ data }: { data: RevenueData }) {
  const soon = data.upcoming_renewals.next_14_days;
  return (
    <DcPanel>
      <PanelHead
        eyebrow={soon ? "Renewing in the next 14 days" : "Renewing in the next 30 days"}
        meta={`${num(soon ? soon.count : data.upcoming_renewals.count)} clubs`}
        action="See all"
        href="/v2/plans"
      />
      {soon ? (
        soon.items.length === 0 ? (
          <ListEmpty>No club renews in the next 14 days.</ListEmpty>
        ) : (
          soon.items.map((r) => (
            <RecordRow key={r.club.id} title={r.club.name} line={renewalLine(r)} href={`/v2/clubs/${r.club.id}?tab=money`}>
              <span className="dc-small text-dc-ink">{formatPaise(r.amount_paise)}</span>
            </RecordRow>
          ))
        )
      ) : (
        <RecordRow title={`${num(data.upcoming_renewals.count)} renewals due`} line="Club by club once the server lists them">
          <span className="dc-small text-dc-ink">{formatPaise(data.upcoming_renewals.next_30_days_paise)}</span>
        </RecordRow>
      )}
    </DcPanel>
  );
}

export function Revenue() {
  useAdminCrumbs([{ label: "Money" }, { label: "Revenue" }]);
  const params = useListParams({ pageSize: PAGE });
  const months = Number(PERIODS.find((p) => p.id === params.param("months"))?.id ?? "12");
  const rawMonth = params.param("month");
  const month = rawMonth === "all" ? undefined : (rawMonth ?? thisMonth());
  const revenue = useRevenue(months);
  const charges = useCharges({ offset: params.offset, limit: params.pageSize, month });
  const refund = useRefundCharge();
  const [refunding, setRefunding] = React.useState<Charge | null>(null);
  const r = revenue.data;
  const year = thisMonth().slice(0, 4);
  const rows = charges.data?.items ?? [];
  const next = rows.length >= params.pageSize && charges.data != null && params.offset + rows.length < charges.data.total;
  const lastPoint = r?.series[r.series.length - 1];

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="Revenue"
        subtitle="What clubs pay for their plans. Free plans and ticket money held for clubs are not revenue."
        actions={
          <ListExport<Charge>
            filename={`charges-${month ?? "all"}`}
            tone="ghost"
            columns={[
              { header: "Date", value: (c) => c.charged_at ?? "" },
              { header: "Club", value: (c) => c.club?.name ?? "" },
              { header: "Plan", value: (c) => [c.plan_name, c.cycle].filter(Boolean).join(" ") },
              { header: "Amount (₹)", value: (c) => c.amount_paise / 100 },
              { header: "Refunded (₹)", value: (c) => c.refunded_paise / 100 },
              { header: "Status", value: (c) => chargeTag(c.status).label },
              { header: "Razorpay payment", value: (c) => c.razorpay_payment_id ?? "" },
            ]}
            fetchPage={(offset, limit) => fetchCharges({ offset, limit, month })}
          />
        }
      />
      <ViewChips views={PERIODS} value={String(months) as "6" | "12" | "24"} onPick={(v) => params.setParam("months", v === "12" ? undefined : v)} />
      {revenue.isError ? (
        <DcPanel>
          <SectionError what="Revenue" error={revenue.error} onRetry={() => void revenue.refetch()} retrying={revenue.isFetching} />
        </DcPanel>
      ) : null}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <DcKpiCard label="Monthly recurring" value={r ? formatPaise(r.mrr_paise) : "—"} caption={r ? `${num(r.counts.paying)} paying clubs` : undefined} />
        <DcKpiCard label="Yearly run rate" value={r ? formatPaise(r.arr_paise) : "—"} caption={r ? (yearChange(r.arr_paise, r.arr_year_ago_paise) ?? undefined) : undefined} />
        <DcKpiCard label={`Collected in ${year}`} value={r ? formatPaise(r.collected.year_to_date_paise) : "—"} caption={r ? `${shortMonth(thisMonth())} so far ${formatPaise(r.collected.this_month_paise)}` : undefined} />
        <DcKpiCard
          label="Past due or in grace"
          value={r ? num(r.counts.past_due) : "—"}
          caption={r ? (r.counts.at_risk_paise != null ? `${formatPaise(r.counts.at_risk_paise)} at risk` : `${num(r.counts.in_grace)} in grace`) : undefined}
        />
      </div>
      <DcPanel>
        <PanelHead eyebrow="Collected per month" meta={lastPoint ? (months > 12 ? `Last ${months} months` : lastPoint.month.slice(0, 4)) : undefined} />
        {revenue.isError ? null : !r ? <SectionLoading rows={4} /> : <Chart data={r} picked={rawMonth && rawMonth !== "all" ? rawMonth : null} onPick={(m) => params.setParam("month", m === thisMonth() ? undefined : m)} />}
      </DcPanel>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <DcPanel>
          <PanelHead eyebrow="By plan" meta="MRR" />
          {!r ? (
            revenue.isError ? null : <SectionLoading rows={3} />
          ) : r.by_plan.length === 0 ? (
            <ListEmpty>No club pays for a plan yet.</ListEmpty>
          ) : (
            <dl className="flex flex-col">
              {r.by_plan.map((p) => (
                <div key={`${p.plan_id ?? p.plan_key ?? p.plan_name}-${p.cycle ?? ""}`} className="flex min-h-[41px] items-center gap-3 border-t border-dc-line px-5 py-2.5 first:border-t-0">
                  <dt className="dc-body min-w-0 flex-1 truncate text-dc-text">
                    {[p.plan_name ?? p.plan_key ?? "Plan", p.cycle].filter(Boolean).join(" ")} · {num(p.paying)} clubs
                  </dt>
                  <dd className="dc-body-medium text-right text-dc-ink">{formatPaise(p.mrr_paise)}</dd>
                </div>
              ))}
            </dl>
          )}
        </DcPanel>
        {r ? <Renewals data={r} /> : null}
      </div>
      <DcPanel>
        <PanelHead
          eyebrow="Charges"
          meta={charges.data ? `${month ? monthLong(month) : "All months"} · ${num(charges.data.total)} charges` : undefined}
          action={rawMonth && rawMonth !== "all" ? "This month" : undefined}
          onAction={() => params.setParam("month", undefined)}
        />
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
              <ListRow key={c.id} grid={GRID} className="py-3">
                <span className="text-dc-text">{shortDayLabel(c.charged_at)}</span>
                <span className="truncate">{c.club?.name ?? "—"}</span>
                <span className="truncate text-dc-text">{[c.plan_name, c.cycle].filter(Boolean).join(" ")}</span>
                <span className="text-right">{formatPaise(c.amount_paise)}</span>
                <span>
                  <DcTag tone={tag.tone} dot>
                    {tag.label}
                  </DcTag>
                </span>
                <span>
                  {refundable(c) ? (
                    <LimitedButton cap="manage_money" tone="ghost" onClick={() => setRefunding(c)}>
                      Refund…
                    </LimitedButton>
                  ) : c.club ? (
                    <DcButton size="sm" tone="ghost" href={`/v2/clubs/${c.club.id}?tab=money`}>
                      Details
                    </DcButton>
                  ) : null}
                </span>
              </ListRow>
            );
          })
        )}
        {charges.data && rows.length > 0 && (params.page > 1 || next) ? (
          <ListPager offset={params.offset} shown={rows.length} total={charges.data.total} hasPrev={params.page > 1} hasNext={next} onPrev={() => params.setPage(params.page - 1)} onNext={() => params.setPage(params.page + 1)} busy={charges.isPlaceholderData} />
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

"use client";

/**
 * M1 Money — Overview (697:3414), from the pieces the server already has
 * (G19): GET /admin/revenue (12 months, sliced for This month / Last 3 /
 * Last 12 months), the payouts summary (batch 7) and overview (limit 1),
 * open disputes (the first page: soonest answer first) and trials ending.
 *
 * KPIs: Monthly recurring (change on last month: proposed
 * `mrr_last_month_paise`), Collected (plans + credit packs), Owed to clubs
 * (+ next payout run), Paying clubs (on trial · past due). Plan revenue
 * collected per month (this year's months, this one in lime); Needs action
 * (rows only when there's something: disputes, failed plan charges, clubs
 * in grace, payouts to record, trials ending this week); Where the money is
 * (this month); By plan with its share of MRR.
 *
 * PAYOUTS REVERSED (owner, 8 Dec): Owed to clubs, Held for clubs, Paid out
 * are back (D18/D20); held + next run wait on deploy (batch 7), "—" before.
 * Proposed (batch 19, optional): mrr_last_month_paise, counts
 * .in_grace_first_ends_at, by_plan price_paise / cycle, series
 * credits_paise, payouts summary record_over.
 */

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useListParams } from "@moa/app-kit";
import { DcButton, DcKpiCard, DcPanel } from "@moa/dc";
import { cn } from "@moa/ui";

import { useDisputes } from "@/features/disputes";
import { usePayoutOverview } from "@/features/payouts";
import { formatPaise, monthLabel, shortMonth, useRevenue, type MonthPoint, type Revenue } from "@/features/revenue";
import { useTrialsEnding } from "../data/console";
import { usePayoutSummary } from "../data/batch7";
import { useAdminCrumbs } from "../shell/admin-shell";
import { Facts, KpiRow, PanelHead } from "../ui/detail";
import { ListExport } from "../ui/export";
import { ViewChips, num, rupees, shortDayLabel } from "../ui/list-screen";
import { AdminPageHeader } from "../ui/page-header";
import { SectionError, SectionLoading } from "../ui/section";
import { ListEmpty } from "../ui/table";

const RANGES = [
  { id: "1", label: "This month" },
  { id: "3", label: "Last 3 months" },
  { id: "12", label: "Last 12 months" },
] as const;
type Range = (typeof RANGES)[number]["id"];

/** The last `months` points of the series and their sums (exported for tests). */
export function rangeOf(series: readonly MonthPoint[], months: number) {
  const points = series.slice(-months);
  return {
    points,
    collected: points.reduce((a, p) => a + p.collected_paise, 0),
    refunded: points.reduce((a, p) => a + p.refunded_paise, 0),
    newPaying: points.reduce((a, p) => a + p.new_paying, 0),
    /** null when the server doesn't send credits per month (proposed). */
    credits: points.every((p) => p.credits_paise == null) ? null : points.reduce((a, p) => a + (p.credits_paise ?? 0), 0),
  };
}

/** "+4.2% on November" from this and last month's MRR (exported for tests). */
export function mrrChange(now: number, before: number | null | undefined, lastMonth: string): string | null {
  if (before == null || before <= 0) return null;
  const pct = ((now - before) / before) * 100;
  const sign = pct > 0 ? "+" : pct < 0 ? "−" : "";
  return `${sign}${Math.abs(pct).toFixed(1)}% on ${lastMonth}`;
}

const MONTH_LONG = (iso: string) => new Date(`${iso}-15T12:00:00+05:30`).toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", month: "long" });
const WEEKDAY_DAY = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short" }).replace(",", "").replace(/\bSept\b/, "Sep");

/** "₹1,499 a month" / "yearly contracts" for a by-plan row. */
function priceLine(p: Revenue["by_plan"][number]): string | null {
  const yearly = p.cycle === "yearly" || p.cycle === "year";
  if (p.price_paise) return `${formatPaise(p.price_paise)} a ${yearly ? "year" : "month"}`;
  return yearly ? "yearly contracts" : null;
}

function ActionRow({ title, line, button, href, danger }: { title: string; line?: string | null; button: string; href: string; danger?: boolean }) {
  const router = useRouter();
  return (
    <div className="flex h-[61px] items-center gap-3 border-t border-dc-line px-5">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="dc-small-medium truncate text-dc-ink">{title}</p>
        {line ? <p className="dc-caption truncate text-dc-muted">{line}</p> : null}
      </div>
      <DcButton size="sm" className={cn(danger && "border-dc-bad-line bg-dc-bad-bg text-dc-bad-ink hover:bg-dc-bad-bg")} onClick={() => router.push(href)}>
        {button}
      </DcButton>
    </div>
  );
}

function Chart({ data }: { data: Revenue }) {
  const points = data.series.slice(-12);
  if (points.length === 0) return <ListEmpty>Nothing collected yet.</ListEmpty>;
  const max = Math.max(1, ...points.map((p) => p.collected_paise));
  const last = points[points.length - 1]!;
  const days = new Date().toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", day: "numeric" });
  const year = last.month.slice(0, 4);
  return (
    <div className="flex flex-col px-5 pt-5 pb-4">
      <div role="img" aria-label={`Plan revenue per month: ${points.map((m) => `${monthLabel(m.month)} ${formatPaise(m.collected_paise)}`).join(", ")}`} className="flex h-[180px] items-end gap-2.5">
        {points.map((p, i) => (
          <span
            key={p.month}
            className={cn("min-w-0 flex-1", i === points.length - 1 ? "border border-dc-accent-line bg-dc-accent" : "bg-[var(--chart-data)]")}
            style={{ height: `${Math.max(p.collected_paise > 0 ? 2 : 0, (p.collected_paise / max) * (170 / 180) * 100)}%` }}
          />
        ))}
      </div>
      <div className="mt-2 flex gap-2.5">
        {points.map((p, i) => (
          <span key={p.month} className={cn("dc-caption min-w-0 flex-1 text-center", i === points.length - 1 ? "text-dc-ink" : "text-dc-muted")}>
            {shortMonth(p.month)}
          </span>
        ))}
      </div>
      <p className="dc-caption mt-2 whitespace-nowrap text-dc-text">
        {MONTH_LONG(last.month)} so far ({days} days) {formatPaise(last.collected_paise)}, in lime · {year} total {formatPaise(data.collected.year_to_date_paise)} · credit packs and ticket money are not counted here
      </p>
    </div>
  );
}

export function Money() {
  const params = useListParams({ pageSize: 25 });
  const raw = params.param("range");
  const range: Range = RANGES.some((r) => r.id === raw) ? (raw as Range) : "1";
  const months = Number(range);
  const revenue = useRevenue(12);
  const payouts = usePayoutOverview({ offset: 0, limit: 1 });
  const summary = usePayoutSummary();
  const sum = summary.data;
  const disputes = useDisputes({ status: "open", offset: 0, limit: 25 });
  const trials = useTrialsEnding(7, null, 1);
  useAdminCrumbs([{ label: "Money" }, { label: "Overview" }]);
  const d = revenue.data;
  const r = d ? rangeOf(d.series, months) : null;
  const pay = payouts.data?.totals;
  const lastPoint = d?.series[d.series.length - 1];
  const monthName = lastPoint ? MONTH_LONG(lastPoint.month) : new Date().toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", month: "long" });
  const prevPoint = d?.series[d.series.length - 2];
  const first = r?.points[0];
  const period = r && first ? (months === 1 ? `${MONTH_LONG(first.month)} ${first.month.slice(0, 4)}` : `${monthLabel(first.month)} – ${monthLabel(r.points[r.points.length - 1]!.month)}`) : null;
  const credits = r ? (r.credits ?? (months === 1 ? (d?.credit_packs?.this_month_paise ?? null) : null)) : null;

  // Needs action: only what has something in it (Figma's four; trials ending when any).
  const dz = disputes.data;
  const firstDue = dz?.items.find((x) => x.respond_by)?.respond_by;
  const held = dz ? dz.items.reduce((a, x) => a + (x.amount_deducted || x.amount), 0) : 0;
  const owedPayouts = sum ? sum.owed_payouts : (payouts.data?.owing_clubs ?? 0);
  const actions = [
    dz && dz.total > 0 ? { key: "d", title: `${num(dz.total)} ${dz.total === 1 ? "dispute" : "disputes"}`, line: [firstDue ? `First due ${WEEKDAY_DAY(firstDue)}` : null, held ? `${rupees(held)} held` : null].filter(Boolean).join(" · "), button: "Respond", href: "/v2/disputes", danger: true } : null,
    d && d.counts.past_due > 0 ? { key: "f", title: `${num(d.counts.past_due)} plan ${d.counts.past_due === 1 ? "charge" : "charges"} failed`, line: "Cards declined · retry or email", button: "Retry", href: "/v2/plans?attention=failed" } : null,
    d && d.counts.in_grace > 0 ? { key: "g", title: `${num(d.counts.in_grace)} ${d.counts.in_grace === 1 ? "club" : "clubs"} in grace`, line: d.counts.in_grace_first_ends_at ? `Grace ends ${shortDayLabel(d.counts.in_grace_first_ends_at)}` : "Plan kept on after a failed charge", button: "See clubs", href: "/v2/plans?attention=grace" } : null,
    owedPayouts > 0 ? { key: "p", title: `${num(owedPayouts)} ${owedPayouts === 1 ? "payout" : "payouts"} to record`, line: sum?.record_over ? `Clubs owed over ${rupees(sum.record_over)}` : "Clubs we owe ticket money", button: "Record", href: "/v2/payouts" } : null,
    (trials.data?.count ?? 0) > 0 ? { key: "t", title: `${num(trials.data!.count)} ${trials.data!.count === 1 ? "trial ends" : "trials end"} this week`, line: "Extend or let them lapse", button: "See trials", href: "/v2/plans?tab=trials" } : null,
  ].filter((x): x is NonNullable<typeof x> => x != null);
  const actionsReady = Boolean(d && dz && payouts.data);

  const mrrShare = (mrr: number) => (d && d.mrr_paise > 0 ? Math.min(1, mrr / d.mrr_paise) : 0);

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="Money"
        subtitle={`${period ? `${period} · ` : ""}plan revenue is what clubs pay us; ticket money is held for clubs and paid out to them`}
        actions={
          <ListExport<MonthPoint>
            filename="money"
            columns={[
              { header: "Month", value: (m) => m.month },
              { header: "Plans collected (₹)", value: (m) => m.collected_paise / 100 },
              { header: "Refunded (₹)", value: (m) => m.refunded_paise / 100 },
              { header: "Credit packs (₹)", value: (m) => (m.credits_paise == null ? "" : m.credits_paise / 100) },
              { header: "New paying clubs", value: (m) => m.new_paying },
              { header: "New trials", value: (m) => m.new_trials },
              { header: "Cancelled", value: (m) => m.cancelled },
            ]}
            fetchPage={async (offset, limit) => {
              const all = r?.points ?? [];
              return { items: all.slice(offset, offset + limit), total: all.length };
            }}
            disabled={!r || r.points.length === 0}
          />
        }
      />
      <ViewChips views={RANGES} value={range} onPick={(v) => params.setParam("range", v === "1" ? undefined : v)} />
      {revenue.isError ? (
        <DcPanel>
          <SectionError what="The money summary" error={revenue.error} onRetry={() => void revenue.refetch()} retrying={revenue.isFetching} />
        </DcPanel>
      ) : (
        <KpiRow>
          <DcKpiCard label="Monthly recurring" value={d ? formatPaise(d.mrr_paise) : "—"} caption={d ? (mrrChange(d.mrr_paise, d.mrr_last_month_paise, prevPoint ? MONTH_LONG(prevPoint.month) : "last month") ?? `${formatPaise(d.arr_paise)} a year`) : undefined} />
          <DcKpiCard
            label={months === 1 ? "Collected this month" : `Collected, last ${months} months`}
            value={r ? formatPaise(r.collected + (credits ?? 0)) : "—"}
            caption={r ? [`Plans ${formatPaise(r.collected)}`, credits != null ? `credits ${formatPaise(credits)}` : null].filter(Boolean).join(" · ") : undefined}
          />
          <DcKpiCard
            label="Owed to clubs"
            value={sum ? rupees(sum.owed) : pay ? rupees(pay.outstanding ?? 0) : "—"}
            caption={
              sum
                ? [`${num(sum.owed_clubs)} clubs`, sum.runs_on && sum.next_payout_run_at ? `payout run ${WEEKDAY_DAY(sum.next_payout_run_at)}` : !sum.runs_on ? "payout runs off" : null].filter(Boolean).join(" · ")
                : payouts.data
                  ? `${num(payouts.data.owing_clubs)} clubs`
                  : payouts.isError
                    ? "couldn’t load"
                    : undefined
            }
          />
          <DcKpiCard label="Paying clubs" value={d ? num(d.counts.paying) : "—"} caption={d ? `${num(d.counts.trialing)} on trial · ${num(d.counts.past_due)} past due` : undefined} />
        </KpiRow>
      )}
      <div className="flex flex-col items-start gap-4 lg:flex-row">
        <div className="flex w-full min-w-0 flex-1 flex-col gap-4">
          <DcPanel>
            <PanelHead eyebrow="Plan revenue collected per month" meta={lastPoint ? lastPoint.month.slice(0, 4) : undefined} action="By month" href="/v2/revenue" />
            {revenue.isError ? (
              <SectionError what="The chart" error={revenue.error} onRetry={() => void revenue.refetch()} retrying={revenue.isFetching} />
            ) : !d ? (
              <SectionLoading rows={4} />
            ) : (
              <Chart data={d} />
            )}
          </DcPanel>
          <DcPanel>
            <PanelHead eyebrow="By plan" meta="Monthly recurring" />
            {!d ? (
              revenue.isError ? null : <SectionLoading rows={3} />
            ) : d.by_plan.length === 0 ? (
              <ListEmpty>No club pays for a plan yet.</ListEmpty>
            ) : (
              d.by_plan.map((p) => (
                <Link key={p.plan_id ?? p.plan_key ?? p.plan_name} href="/v2/plans?tab=plans" className="flex h-[61px] items-center gap-3 border-t border-dc-line px-5 hover:bg-dc-subtle">
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <p className="dc-small-medium truncate text-dc-ink">{p.plan_name ?? p.plan_key ?? "Plan"}</p>
                    <p className="dc-caption truncate text-dc-muted">{[`${num(p.paying)} clubs`, priceLine(p)].filter(Boolean).join(" · ")}</p>
                  </div>
                  <span className="h-2 w-[220px] shrink-0 overflow-hidden rounded-full bg-dc-sunken" aria-hidden="true">
                    <span className="block h-full rounded-full bg-[var(--chart-data)]" style={{ width: `${Math.round(mrrShare(p.mrr_paise) * 100)}%` }} />
                  </span>
                  <span className="dc-body-medium text-dc-ink">{formatPaise(p.mrr_paise)}</span>
                </Link>
              ))
            )}
          </DcPanel>
        </div>
        <div className="flex w-full flex-col gap-4 lg:w-[360px] lg:shrink-0">
          <DcPanel>
            <PanelHead eyebrow="Needs action" meta={actionsReady ? num(actions.length) : undefined} />
            {!actionsReady ? <SectionLoading rows={3} /> : actions.length === 0 ? <ListEmpty>Nothing needs you.</ListEmpty> : actions.map(({ key, ...a }) => <ActionRow key={key} {...a} />)}
          </DcPanel>
          {payouts.isError ? (
            <DcPanel>
              <SectionError what="Payout figures" error={payouts.error} onRetry={() => void payouts.refetch()} retrying={payouts.isFetching} />
            </DcPanel>
          ) : (
            <Facts
              eyebrow="Where the money is"
              meta={monthName}
              rows={[
                ["Held for clubs", sum ? rupees(sum.held) : sum === null ? "waits on deploy" : "—"],
                ["Paid out to clubs", sum ? rupees(sum.paid_out_this_month) : pay ? rupees(pay.paid_out ?? 0) : "—"],
                ["Razorpay fees", sum?.fees_this_month != null ? rupees(sum.fees_this_month) : pay ? rupees(pay.fees ?? 0) : "—"],
                ["Refunded", lastPoint ? formatPaise(lastPoint.refunded_paise) : "—"],
                ["Disputed, held back", dz ? rupees(held) : "—"],
              ]}
            />
          )}
        </div>
      </div>
    </div>
  );
}

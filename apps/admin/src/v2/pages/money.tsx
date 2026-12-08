"use client";

/**
 * M1 Money — Overview (697:3414), frontend first from the pieces the server
 * already has (G19): GET /admin/revenue (12 months, sliced for This month /
 * 3 / 12 months), the payouts overview's totals (limit 1), open disputes
 * (limit 1, the total) and trials ending this week (batch 3).
 *
 * KPIs MRR, collected (plans; refunds beside), credit packs this month
 * (batch 4 G, waits on deploy; "—" before), paying clubs. Plan revenue per
 * month; by plan; Needs action (disputes, past-due charges, clubs in grace,
 * old payouts to record when any, trials ending); Where the money is
 * (credit packs, Razorpay fees, refunded, chargebacks, ticket sales this
 * month).
 *
 * PAYOUTS REVERSED (owner, 8 Dec): clubs without their own Razorpay keys
 * sell through the platform's account and are paid out per event, 7 days
 * after it ends; refunds after payout come off the next payout. So Owed to
 * clubs, Held for clubs, Paid out and Next payout run are back (D18/D20).
 * Held + next run wait on deploy (backend batch 7); "—" before.
 */

import * as React from "react";
import Link from "next/link";
import { useListParams } from "@moa/app-kit";
import { DcAxis, DcBars, DcKpiCard, DcPanel, DcPanelHeader, DcSegmented, DcTag } from "@moa/dc";

import { useDisputes } from "@/features/disputes";
import { usePayoutOverview } from "@/features/payouts";
import { formatPaise, monthLabel, shortMonth, useRevenue, type MonthPoint } from "@/features/revenue";
import { useTrialsEnding } from "../data/console";
import { useAdminCrumbs } from "../shell/admin-shell";
import { KpiRow } from "../ui/detail";
import { num, rupees } from "../ui/list-screen";
import { nextRunWords, usePayoutSummary } from "../data/batch7";
import { AdminPageHeader } from "../ui/page-header";
import { Section, SectionError, SectionLoading, SectionRow } from "../ui/section";
import { ListEmpty } from "../ui/table";

const RANGES = [
  { value: "1", label: "This month" },
  { value: "3", label: "3 months" },
  { value: "12", label: "12 months" },
] as const;
type Range = (typeof RANGES)[number]["value"];

/** The last `months` points of the series and their sums (exported for tests). */
export function rangeOf(series: readonly MonthPoint[], months: number) {
  const points = series.slice(-months);
  return {
    points,
    collected: points.reduce((a, p) => a + p.collected_paise, 0),
    refunded: points.reduce((a, p) => a + p.refunded_paise, 0),
    newPaying: points.reduce((a, p) => a + p.new_paying, 0),
  };
}

function ActionRow({ title, meta, count, href, tone = "warn" }: { title: string; meta?: string; count: number | null | undefined; href: string; tone?: "warn" | "bad" | "info" }) {
  return (
    <Link href={href} className="block hover:bg-dc-subtle">
      <SectionRow title={title} meta={meta}>
        {count == null ? <span className="dc-caption text-dc-muted">—</span> : count === 0 ? <DcTag tone="good">None</DcTag> : <DcTag tone={tone}>{num(count)}</DcTag>}
      </SectionRow>
    </Link>
  );
}

export function Money() {
  const params = useListParams({ pageSize: 25 });
  const raw = params.param("range");
  const range: Range = RANGES.some((r) => r.value === raw) ? (raw as Range) : "1";
  const months = Number(range);
  const revenue = useRevenue(12);
  const payouts = usePayoutOverview({ offset: 0, limit: 1 });
  const summary = usePayoutSummary();
  const sum = summary.data;
  const run = nextRunWords(sum, rupees);
  const disputes = useDisputes({ status: "open", offset: 0, limit: 1 });
  const trials = useTrialsEnding(7, null, 1);
  useAdminCrumbs([{ label: "Money" }, { label: "Overview" }]);
  const d = revenue.data;
  const r = d ? rangeOf(d.series, months) : null;
  const pay = payouts.data?.totals;
  const rangeWord = range === "1" ? "this month" : `last ${months} months`;

  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        title="Money"
        subtitle="What the platform earns from plans, what it holds for clubs, and what needs you"
        actions={<DcSegmented label="Range" options={RANGES} value={range} onChange={(v) => params.setParam("range", v === "1" ? undefined : v)} />}
      />
      {revenue.isError ? (
        <DcPanel>
          <SectionError what="The money summary" error={revenue.error} onRetry={() => void revenue.refetch()} retrying={revenue.isFetching} />
        </DcPanel>
      ) : (
        <KpiRow>
          <DcKpiCard label="MRR" value={d ? formatPaise(d.mrr_paise) : "—"} caption={d ? `${formatPaise(d.arr_paise)} a year` : undefined} />
          <DcKpiCard label="Collected" value={r ? formatPaise(r.collected) : "—"} caption={r ? `plans, ${rangeWord}${r.refunded ? ` · ${formatPaise(r.refunded)} refunded` : ""}` : undefined} />
          <DcKpiCard label="Owed to clubs" value={pay ? rupees(pay.outstanding ?? 0) : "—"} caption={payouts.data ? `${num(payouts.data.owing_clubs)} clubs to pay` : payouts.isError ? "couldn’t load" : undefined} />
          <DcKpiCard label="Paying clubs" value={d ? num(d.counts.paying) : "—"} caption={r ? `${num(r.newPaying)} new, ${rangeWord}` : undefined} />
        </KpiRow>
      )}
      <Section eyebrow="Plan revenue per month" meta="Last 12 months" query={revenue} what="The chart" rows={4}>
        {(data) =>
          data.series.length === 0 ? (
            <ListEmpty>Nothing collected yet.</ListEmpty>
          ) : (
            <div className="flex flex-col gap-2 px-5 py-4">
              <DcBars values={data.series.map((m) => m.collected_paise)} highlight={data.series.length - 1} label={`Collected per month: ${data.series.map((m) => `${monthLabel(m.month)} ${formatPaise(m.collected_paise)}`).join(", ")}`} />
              <DcAxis items={data.series.map((m) => shortMonth(m.month))} />
            </div>
          )
        }
      </Section>
      <div className="grid gap-5 lg:grid-cols-2">
        <DcPanel>
          <DcPanelHeader eyebrow="Needs action" />
          <ActionRow title="Open disputes" meta="Razorpay holds the money until they close" count={disputes.data?.total ?? (disputes.isError ? null : undefined)} href="/v2/disputes" tone="bad" />
          <ActionRow title="Failed plan charges" meta="Past due; Retry from Plans & subscribers" count={d?.counts.past_due} href="/v2/plans" tone="bad" />
          <ActionRow title="Clubs in grace" meta="Plan kept on after a failed charge" count={d?.counts.in_grace} href="/v2/plans" />
          <ActionRow title="Payouts to record" meta="Clubs we owe ticket money" count={sum ? sum.owed_payouts : payouts.data?.owing_clubs} href="/v2/payouts" />
          <ActionRow title="Trials ending this week" meta={trials.data === null ? "not on this server yet" : undefined} count={trials.data?.count} href="/v2/plans?tab=trials" tone="info" />
        </DcPanel>
        <DcPanel>
          <DcPanelHeader eyebrow="Where the money is" meta="All time" />
          {payouts.isError ? (
            <SectionError what="Payout figures" error={payouts.error} onRetry={() => void payouts.refetch()} retrying={payouts.isFetching} />
          ) : !pay ? (
            <SectionLoading rows={4} />
          ) : (
            <>
              <SectionRow title="Held for clubs" meta="Events not yet 7 days past their end">
                <span className={sum ? "dc-mono text-dc-ink" : "dc-caption text-dc-muted"}>{sum ? rupees(sum.held) : sum === null ? "waits on deploy" : "—"}</span>
              </SectionRow>
              <SectionRow title="Paid out" meta={pay.last_payout_on ? `last on ${pay.last_payout_on}` : undefined}>
                <span className="dc-mono text-dc-ink">{rupees(pay.paid_out ?? 0)}</span>
              </SectionRow>
              <SectionRow title="Next payout run" meta={run.caption || undefined}>
                <span className={sum?.next_payout_run_at && sum.runs_on ? "dc-mono text-dc-ink" : "dc-caption text-dc-muted"}>{run.value}</span>
              </SectionRow>
              {d?.credit_packs ? (
                <SectionRow title="Credit packs" meta={`${formatPaise(d.credit_packs.year_to_date_paise)} this year${d.credit_packs.refunded_paise ? ` · ${formatPaise(d.credit_packs.refunded_paise)} refunded` : ""}`}>
                  <span className="dc-mono text-dc-ink">{formatPaise(d.credit_packs.all_time_paise)}</span>
                </SectionRow>
              ) : null}
              <SectionRow title="Razorpay fees" meta={pay.fees_estimated ? "part estimated" : undefined}>
                <span className="dc-mono text-dc-ink">{rupees(pay.fees ?? 0)}</span>
              </SectionRow>
              <SectionRow title="Refunded">
                <span className="dc-mono text-dc-ink">{rupees(pay.refunds ?? 0)}</span>
              </SectionRow>
              <SectionRow title="Chargebacks">
                <span className="dc-mono text-dc-ink">{rupees(pay.chargebacks ?? 0)}</span>
              </SectionRow>
              {d?.ticket_sales ? (
                <SectionRow title="Ticket sales this month" meta="The clubs’ money, not revenue">
                  <span className="dc-mono text-dc-ink">{formatPaise(d.ticket_sales.this_month_paise)}</span>
                </SectionRow>
              ) : null}
            </>
          )}
        </DcPanel>
      </div>
      <Section eyebrow="By plan" meta="MRR" query={revenue} what="Plans">
        {(data) =>
          data.by_plan.length === 0 ? (
            <ListEmpty>No club pays for a plan yet.</ListEmpty>
          ) : (
            data.by_plan.map((p) => (
              <SectionRow key={p.plan_id ?? p.plan_key ?? p.plan_name} title={`${p.plan_name ?? p.plan_key ?? "Plan"} · ${num(p.paying)} clubs`} meta={p.trialing || p.complimentary ? `${num(p.trialing)} on trial · ${num(p.complimentary)} given free` : undefined}>
                <span className="dc-mono text-dc-ink">{formatPaise(p.mrr_paise)}</span>
              </SectionRow>
            ))
          )
        }
      </Section>
      <p className="dc-caption text-dc-muted">
        More: <Link href="/v2/revenue" className="underline-offset-4 hover:underline">Revenue</Link> · <Link href="/v2/payments" className="underline-offset-4 hover:underline">Payments</Link> · <Link href="/v2/payouts" className="underline-offset-4 hover:underline">Payouts</Link>
      </p>
    </div>
  );
}

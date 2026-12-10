"use client";

/**
 * M4 Payouts (705:8701) on GET /admin/payouts: views Owed money (owing) /
 * All clubs / Club accounts (GW1, G55 not drawn), KPIs from the list's own
 * totals, search and sort on the server, Fetch fees from Razorpay, and the
 * record-a-payout dialog per row. A row opens MS1, the club's statement.
 *
 * PAYOUTS REVERSED (owner, 8 Dec): clubs on the platform's Razorpay are paid
 * out per event, 7 days after it ends; refunds after payout come off the
 * next payout. Next payout run is back (backend batch 7, waits on deploy;
 * "—" before). The overview sums every club's totals in Python before
 * paging (scale; small and shrinking).
 *
 * As Figma draws Owed money (10 Dec): no search, sort or export there (the
 * list is short; ⌘K finds any club); All clubs keeps them. Tiles: "Paid out
 * this month" / "Fees · Razorpay, this month" / the run's cadence when the
 * summary carries `payouts_this_month`, `fees_this_month` and `run_cadence`
 * (proposed to the backend, waits on it); all-time figures before. "Club
 * accounts" counts the gateways list.
 */

import * as React from "react";
import { useRouter } from "next/navigation";
import { useListParams } from "@moa/app-kit";
import { DcKpiCard, DcSearchField, DcSelect } from "@moa/dc";
import { cn } from "@moa/ui";

import { useGateways } from "@/features/payment-gateways";
import { fetchPayoutOverview, useFetchFees, usePayoutOverview, type OverviewRow } from "@/features/payouts";
import type { OverviewQuery } from "@/features/payouts/api";
import { ListExport } from "../ui/export";
import { ListScreen, ViewChips, countEyebrow, num, rupees, shortDayLabel } from "../ui/list-screen";
import { LimitedButton } from "../ui/role-limit";
import { ListRow, PersonCell } from "../ui/table";
import { RecordPayoutDialog } from "./record-payout";
import { nextRunWords, usePayoutSummary } from "../data/batch7";

// Figma 705:8701 at 1020px: 308 / 110 / 90 / 90 / 110 / 110 / 130 (gap 12), kept as ratios.
const GRID = "gap-3 grid-cols-[minmax(0,308fr)_minmax(0,110fr)_minmax(0,90fr)_minmax(0,90fr)_minmax(0,110fr)_minmax(0,110fr)_minmax(0,130fr)]";
const PAGE = 25;

export const PAYOUT_SORTS = [
  { value: "", label: "Most owed first" },
  { value: "gross", label: "Most sold first" },
  { value: "paid_out", label: "Most paid out first" },
  { value: "club", label: "Club A–Z" },
] as const;

type View = "owed" | "all";

/** The overview request for a view, search, sort and page (exported for tests). */
export function payoutQuery(view: View, q: string, sort: string | undefined, offset: number, limit: number): OverviewQuery {
  const known = PAYOUT_SORTS.some((s) => s.value === sort) ? sort || undefined : undefined;
  return { q: q.trim() || undefined, owing: view === "owed" ? true : undefined, sort: known, order: known === "club" ? "asc" : known ? "desc" : undefined, offset, limit };
}

/** "Weekly" for the summary's run cadence (exported for tests). */
export function cadenceWord(c: string): string {
  const k = c.toLowerCase();
  return k === "weekly" ? "Weekly" : k === "daily" ? "Daily" : k === "fortnightly" ? "Every two weeks" : k === "monthly" ? "Monthly" : c;
}

export function Payouts() {
  const router = useRouter();
  const params = useListParams({ pageSize: PAGE });
  const view: View = params.param("view") === "all" ? "all" : "owed";
  const sort = params.param("sort");
  const query = payoutQuery(view, params.search, sort, params.offset, params.pageSize);
  const page = usePayoutOverview(query);
  // Owed money's count while All clubs is open, one row only.
  const other = usePayoutOverview(payoutQuery("owed", "", undefined, 0, 1), view === "all");
  const accounts = useGateways({ offset: 0, limit: 1 });
  const fees = useFetchFees();
  const summary = usePayoutSummary();
  const run = nextRunWords(summary.data, rupees);
  const [recording, setRecording] = React.useState<OverviewRow | null>(null);
  const totals = page.data?.totals;
  const owedCount = view === "owed" ? page.data?.total : other.data?.total;
  const month = summary.data?.payouts_this_month != null && summary.data.fees_this_month != null ? summary.data : null;

  return (
    <ListScreen<OverviewRow>
      title="Payouts"
      subtitle="Ticket money we hold for clubs, and what we’ve paid them"
      actions={
        <>
          {view === "all" ? <ListExport<OverviewRow>
            filename="payouts"
            columns={[
              { header: "Club", value: (r) => r.club.name },
              { header: "Gross", value: (r) => r.gross },
              { header: "Fees", value: (r) => r.fees },
              { header: "Refunds", value: (r) => r.refunds },
              { header: "Chargebacks", value: (r) => r.chargebacks },
              { header: "Net", value: (r) => r.net },
              { header: "Paid out", value: (r) => r.paid_out },
              { header: "Owed", value: (r) => r.outstanding },
              { header: "Last paid", value: (r) => r.last_payout_on ?? "" },
            ]}
            fetchPage={(offset, limit) => fetchPayoutOverview({ ...query, offset, limit })}
            disabled={page.data?.total === 0}
          /> : null}
          {summary.data && !summary.data.runs_on ? (
            /* Batch 8 item 1 (waits on deploy): runs deploy off; the owner reviews the first run before turning them on. Not drawn: only while runs are off. */
            <LimitedButton cap="view" tone="secondary" onClick={() => router.push("/v2/payouts/first-run")}>
              First run review
            </LimitedButton>
          ) : null}
          <LimitedButton cap="manage_money" size="md" tone="secondary" disabled={fees.isPending} onClick={() => fees.mutate()}>
            {fees.isPending ? "Asking Razorpay…" : "Fetch fees from Razorpay"}
          </LimitedButton>
        </>
      }
      views={
        <div className="flex flex-col gap-6">
          <ViewChips
            views={[
              { id: "owed", label: "Owed money", count: owedCount ?? null },
              { id: "all", label: "All clubs" },
              { id: "accounts", label: "Club accounts", count: accounts.data?.total ?? null },
            ]}
            value={view}
            onPick={(v) => (v === "accounts" ? router.push("/v2/payments?view=gateways") : params.setParam("view", v === "owed" ? undefined : v))}
          />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <DcKpiCard label="Owed to clubs" value={rupees(summary.data ? summary.data.owed : (totals?.outstanding ?? null))} caption={summary.data ? `${num(summary.data.owed_clubs)} clubs` : page.data ? `${num(page.data.owing_clubs)} clubs` : undefined} />
            {month ? (
              <DcKpiCard label="Paid out this month" value={rupees(month.paid_out_this_month)} caption={`${num(month.payouts_this_month ?? 0)} ${month.payouts_this_month === 1 ? "payout" : "payouts"}`} />
            ) : (
              <DcKpiCard label="Paid out" value={rupees(totals?.paid_out ?? null)} caption={totals ? `${num(totals.payouts ?? 0)} payouts, all time` : undefined} />
            )}
            <DcKpiCard label="Fees" value={rupees(month ? (month.fees_this_month ?? 0) : (totals?.fees ?? null))} caption={month ? "Razorpay, this month" : "Razorpay, all time"} />
            <DcKpiCard label="Next payout run" value={run.value} caption={(summary.data?.runs_on && summary.data.run_cadence ? cadenceWord(summary.data.run_cadence) : run.caption) || undefined} />
          </div>
        </div>
      }
      filters={
        view === "all" ? <>
          <DcSearchField value={params.searchInput} onChange={params.setSearchInput} placeholder="Club name…" label="Search clubs" className="min-w-60 flex-1" />
          <DcSelect label="Sort" value={sort ?? ""} options={[...PAYOUT_SORTS]} onChange={(v) => params.setParam("sort", v || undefined)} />
        </> : undefined
      }
      eyebrow={view === "owed" ? `${countEyebrow(page.data?.total, "club", "clubs")} owed money` : countEyebrow(page.data?.total, "club", "clubs")}
      meta={PAYOUT_SORTS.find((s) => s.value === (sort ?? ""))?.label ?? "Most owed first"}
      grid={GRID}
      head={["Club", <span key="g" className="block text-right">Gross</span>, <span key="f" className="block text-right">Fees</span>, <span key="r" className="block text-right">Refunds</span>, <span key="p" className="block text-right">Paid out</span>, <span key="o" className="block text-right">Owed</span>, ""]}
      query={page}
      what="Payouts"
      empty={params.search ? "No club matches that search." : view === "owed" ? "No club is owed money." : "No club has sold on our Razorpay yet."}
      offset={params.offset}
      page={params.page}
      pageSize={params.pageSize}
      onPage={params.setPage}
      renderRow={(r) => (
        <ListRow key={r.club.id} grid={GRID} onOpen={() => router.push(`/v2/payouts/${r.club.id}`)} label={`Open ${r.club.name}’s statement`} className={cn("py-3", recording?.club.id === r.club.id && "bg-dc-accent-soft")}>
          <PersonCell avatar="none" name={r.club.is_deleted ? `${r.club.name} (deleted)` : r.club.name} sub={r.last_payout_on ? `Last paid ${shortDayLabel(r.last_payout_on)}` : "Never paid out"} />
          <span className="dc-small text-right text-dc-ink">{rupees(r.gross)}</span>
          <span className="dc-small text-right text-dc-ink">{rupees(r.fees)}</span>
          <span className="dc-small text-right text-dc-ink">{r.refunds > 0 ? rupees(r.refunds) : "₹0"}</span>
          <span className="dc-small text-right text-dc-ink">{rupees(r.paid_out)}</span>
          <span className="dc-body-medium text-right text-dc-ink">{rupees(r.outstanding)}</span>
          <span className="flex" onClick={(e) => e.stopPropagation()}>
            <LimitedButton cap="manage_money" tone="secondary" disabled={r.outstanding <= 0} onClick={() => setRecording(r)}>
              Record payout
            </LimitedButton>
          </span>
        </ListRow>
      )}
    >
      <RecordPayoutDialog club={recording ? { id: recording.club.id, name: recording.club.name, outstanding: recording.outstanding, notify: recording.notify } : null} onClose={() => setRecording(null)} />
    </ListScreen>
  );
}

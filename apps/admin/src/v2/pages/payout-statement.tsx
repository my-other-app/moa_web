"use client";

/**
 * MS1 Payout statement (724:21293) on GET /admin/payouts/clubs/{id}: KPIs
 * (net, fees-refunds-chargebacks, paid out, owed now), a date range that
 * narrows the lists (the balance stays all-time), payments on our Razorpay,
 * payouts with Void… (reason, confirm), Export CSV / Excel (the server's
 * statement file), Record payout.
 *
 * Batch 6 MS1 (waits on deploy): the server pages the payments (`limit`
 * 25, `after` = `payments_next_cursor`) and finds them (`q`: an exact
 * `pay_…` id, or event-name words of 3+ letters); `payments_total` covers
 * the whole period and the KPIs stay all-time. An older server sends the
 * newest 500 unpaged (no `payments_next_cursor`): they are searched and
 * paged here 25 at a time and the panel says when the range holds more. "Owed now" says "due {next run}" from the
 * club's balance (`/admin/payouts/clubs/{id}/balance` `next_payout`, backend batch 7, waits on deploy).
 */

import * as React from "react";
import { useListParams, withFormat } from "@moa/app-kit";
import { DcButton, DcKpiCard, DcPanel, DcPanelHeader, DcSearchField, DcTag } from "@moa/dc";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@moa/ui";

import { useClubBalance } from "../data/batch7";
import { statementCsvUrl, useStatement, useVoidPayout, type Payout, type StatementPayment } from "@/features/payouts";
import { useAdminCrumbs } from "../shell/admin-shell";
import { AdminConfirm } from "../ui/confirm";
import { DayPill } from "../ui/day-pill";
import { AdminPageHeader } from "../ui/page-header";
import { dayLabel, localPage, num, rupees, shortDayLabel } from "../ui/list-screen";
import { LimitedButton, useCanV2 } from "../ui/role-limit";
import { SectionError, SectionLoading } from "../ui/section";
import { ListEmpty, ListHead, ListPager, ListRow } from "../ui/table";
import { RecordPayoutDialog } from "./record-payout";
import { searchable, useCursorPages } from "../data/batch6";

// Figma 724:21293 at 1020px, gap 12: payments 150 / 430 / 100 / 90 / 90 / 100, payouts 150 / 120 / 432 / 160 / 110.
const PAY_GRID = "gap-3 grid-cols-[minmax(0,150fr)_minmax(0,430fr)_minmax(0,100fr)_minmax(0,90fr)_minmax(0,90fr)_minmax(0,100fr)]";
const OUT_GRID = "gap-3 grid-cols-[minmax(0,150fr)_minmax(0,120fr)_minmax(0,432fr)_minmax(0,160fr)_minmax(0,110fr)]";
const PAGE = 25;

/** "pay_8KqA…31": the start and end of a long Razorpay id. */
export function shortId(id: string | null | undefined): string {
  if (!id) return "—";
  return id.length > 14 ? `${id.slice(0, 8)}…${id.slice(-2)}` : id;
}

/** Every word of the search is in the event's name (an older server's statement, searched here; exported for tests). */
export function matchesWords(term: string, name: string | null | undefined): boolean {
  const hay = (name ?? "").toLowerCase();
  return term
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w));
}

const dash = (n: number) => (n > 0 ? rupees(n) : "—");

/** "Fri 11 Dec" for the next run's day (exported for tests). */
export function runDay(iso: string): string {
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00+05:30` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short" }).replace(",", "");
}

export function PayoutStatement({ clubId }: { clubId: number }) {
  const params = useListParams({ pageSize: PAGE });
  const from = params.param("from");
  const to = params.param("to");
  /* Whether the server pages the payments (batch 6): its last reply had `payments_next_cursor`. */
  const [paged, setPaged] = React.useState(false);
  const term = params.search.trim();
  const find = term.startsWith("pay_") || searchable(term) ? term : undefined;
  const cursor = useCursorPages(`${from ?? ""}|${to ?? ""}|${find ?? ""}`, params.page, params.setPage, paged);
  const statement = useStatement(clubId, { from, to, limit: PAGE, after: cursor.after, q: find });
  const balance = useClubBalance(clubId, { limit: 1 });
  const nextOn = balance.data?.next_payout?.on ?? null;
  const voider = useVoidPayout();
  const canExport = useCanV2("export_data");
  const [recording, setRecording] = React.useState(false);
  const [voiding, setVoiding] = React.useState<Payout | null>(null);
  const data = statement.data;
  const s = data?.summary;
  const name = data?.club.name ?? "Club";
  useAdminCrumbs([{ label: "Payouts", href: "/v2/payouts" }, { label: name }]);

  if (data != null && (data.payments_next_cursor !== undefined) !== paged) setPaged(data.payments_next_cursor !== undefined);
  const { remember } = cursor;
  React.useEffect(() => {
    if (paged && !statement.isPlaceholderData) remember(params.page, data?.payments_next_cursor);
  }, [paged, statement.isPlaceholderData, data?.payments_next_cursor, params.page, remember]);
  const payments = paged && data
    ? { items: data.payments, total: data.payments_total }
    : localPage<StatementPayment>(data?.payments, (p) => !term || p.razorpay_payment_id === term || matchesWords(term, p.event?.name), params.offset, params.pageSize);
  const tooShort = paged && term !== "" && find == null;
  const badRange = Boolean(from && to && from > to);

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title={`${name} — statement`}
        subtitle="Ticket money we hold for this club. The balance is all-time; dates only narrow the lists."
        actions={
          <>
            {canExport ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <DcButton tone="ghost">
                    Export CSV
                  </DcButton>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="dc rounded-dc-xl border border-dc-line bg-dc-bg p-1 text-dc-ink">
                  <DropdownMenuItem asChild>
                    <a href={statementCsvUrl(clubId, { from, to })}>CSV file</a>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <a href={withFormat(statementCsvUrl(clubId, { from, to }), "xlsx")}>Excel file</a>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
            <LimitedButton cap="manage_money" size="md" tone="secondary" disabled={!s} onClick={() => setRecording(true)}>
              Record payout
            </LimitedButton>
          </>
        }
      />

      {statement.isError && !data ? (
        <DcPanel>
          <SectionError what="The statement" error={statement.error} onRetry={() => void statement.refetch()} retrying={statement.isFetching} />
        </DcPanel>
      ) : null}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <DcKpiCard label="Net ticket money" value={rupees(s?.net ?? null)} caption="after fees and refunds" />
        <DcKpiCard label="Fees, refunds, chargebacks" value={s ? rupees(s.fees + s.refunds + s.chargebacks) : "—"} caption={s ? `fees ${rupees(s.fees)} · refunds ${rupees(s.refunds)}${s.chargebacks ? ` · chargebacks ${rupees(s.chargebacks)}` : ""}${s.commission ? ` · commission ${rupees(s.commission)}` : ""}` : undefined} />
        <DcKpiCard label="Paid out" value={rupees(s?.paid_out ?? null)} caption={s?.last_payout_on ? `last ${shortDayLabel(s.last_payout_on)}` : s ? "never" : undefined} />
        <DcKpiCard label="Owed now" value={rupees(s?.outstanding ?? null)} caption={nextOn ? `due ${runDay(nextOn)}` : balance.data === null && data && (s?.outstanding ?? 0) > 0 ? "next run: waits on deploy" : undefined} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <DayPill label="From" prefix="From" empty="From the start" value={from} max={to} onChange={(v) => params.setParam("from", v)} invalid={badRange} />
        <DayPill label="To" prefix="To" empty="To today" value={to} min={from} onChange={(v) => params.setParam("to", v)} invalid={badRange} />
        {badRange ? <span className="dc-caption text-dc-bad-ink">Ends before it starts</span> : null}
        {/* Figma draws no search: it shows once the range holds more than a page (a pay_… id or event words). */}
        {(data?.payments_total ?? 0) > PAGE || term ? (
          <DcSearchField value={params.searchInput} onChange={params.setSearchInput} placeholder="pay_… or event name" label="Find a payment" className="min-w-60 flex-1" />
        ) : null}
      </div>

      <DcPanel>
        <DcPanelHeader className="py-3.5" eyebrow="Payments on our Razorpay" meta={tooShort ? "Type 3 letters or more to find" : data ? (paged ? `${num(data.payments_total)} in range${find ? " matching" : ""}` : `${num(data.payments_total)} in range${data.payments_total > data.payments.length ? ` · newest ${num(data.payments.length)} shown` : ""}`) : undefined} />
        <ListHead grid={PAY_GRID} className="gap-3">
          <span>Payment</span>
          <span>Event</span>
          <span className="text-right">Gross</span>
          <span className="text-right">Fee</span>
          <span className="text-right">Refunded</span>
          <span className="text-right">Net</span>
        </ListHead>
        {statement.isError ? (
          <SectionError what="Payments" error={statement.error} onRetry={() => void statement.refetch()} retrying={statement.isFetching} />
        ) : !payments ? (
          <SectionLoading rows={5} />
        ) : payments.items.length === 0 ? (
          <ListEmpty>{term ? "No payment matches that." : from || to ? "No payments in these dates." : "No payments on our Razorpay yet."}</ListEmpty>
        ) : (
          payments.items.map((p) => (
            <ListRow key={p.payment_log_id} grid={PAY_GRID} className="py-3">
              <span className="truncate text-dc-text">{shortId(p.razorpay_payment_id)} · {dayLabel(p.paid_at).replace(/ \d{4}$/, "")}</span>
              <span className="truncate">{p.event?.name ?? "—"}</span>
              <span className="text-right">{rupees(p.gross)}</span>
              <span className="text-right" title={p.fee_estimated ? "Estimated until Razorpay's fee is read" : undefined}>{rupees(p.fee)}{p.fee_estimated ? "*" : ""}</span>
              <span className="text-right">{dash(p.refunded + p.chargeback)}</span>
              <span className="text-right">{dash(p.net)}</span>
            </ListRow>
          ))
        )}
        {payments && payments.items.length > 0 && (params.page > 1 || params.offset + payments.items.length < payments.total) && payments.items.length >= params.pageSize ? (
          <ListPager offset={params.offset} shown={payments.items.length} total={payments.total} hasPrev={params.page > 1} hasNext={params.offset + payments.items.length < payments.total} onPrev={() => params.setPage(params.page - 1)} onNext={() => params.setPage(params.page + 1)} />
        ) : null}
      </DcPanel>

      <DcPanel>
        <DcPanelHeader className="py-3.5" eyebrow="Payouts" meta={data ? `${num(data.payouts.length)} in range` : undefined} />
        <ListHead grid={OUT_GRID} className="gap-3">
          <span>Paid on</span>
          <span className="text-right">Amount</span>
          <span>Reference</span>
          <span>Recorded by</span>
          <span />
        </ListHead>
        {statement.isError ? null : !data ? (
          <SectionLoading rows={2} />
        ) : data.payouts.length === 0 ? (
          <ListEmpty>No payouts recorded{from || to ? " in these dates" : ""}.</ListEmpty>
        ) : (
          data.payouts.map((p) => (
            <ListRow key={p.id} grid={OUT_GRID} className="py-3">
              <span>{dayLabel(p.paid_on)}</span>
              <span className={`text-right ${p.voided ? "text-dc-muted line-through" : ""}`}>{rupees(p.amount)}</span>
              <span className="truncate text-dc-text">{p.reference}</span>
              <span className="truncate text-dc-text">{p.created_by?.name ?? "—"}</span>
              <span className="flex min-h-8 items-center">
                {p.voided ? (
                  <DcTag tone="neutral">Voided</DcTag>
                ) : (
                  <LimitedButton cap="manage_money" tone="ghost" onClick={() => setVoiding(p)}>
                    Void…
                  </LimitedButton>
                )}
              </span>
            </ListRow>
          ))
        )}
      </DcPanel>

      <RecordPayoutDialog club={recording && s ? { id: clubId, name, outstanding: s.outstanding } : null} onClose={() => setRecording(false)} />
      <AdminConfirm
        open={voiding != null}
        onOpenChange={(v) => (v ? undefined : setVoiding(null))}
        spec={{
          title: `Void the ${rupees(voiding?.amount ?? 0)} payout?`,
          body: `Recorded ${dayLabel(voiding?.paid_on)}, reference ${voiding?.reference ?? ""}. It goes back on what ${name} is owed. Use this only for a payout recorded by mistake.`,
          confirmLabel: "Void payout",
          danger: true,
          reason: { label: "Why", placeholder: "Recorded twice, wrong club…" },
        }}
        onConfirm={({ reason }) => voider.mutateAsync({ id: voiding!.id, reason })}
      />
    </div>
  );
}

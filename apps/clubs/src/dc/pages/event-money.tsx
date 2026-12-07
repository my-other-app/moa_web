"use client";

/**
 * Closeout › Money (Figma F9.6).
 *
 * The event's money after the day, from the event finance summary: what came
 * in (tickets, merch, other income), what went out (refunds, costs logged),
 * what's left; a ledger line for each; how people paid; who still owes; the
 * statement as CSV. Costs are logged on the current Finance page.
 *
 * Not in the product (PARITY G118, D20): payment fees, discount totals,
 * settlement status and the payout to the club's bank account; sales per
 * ticket type. Refund and cancel stay where they are (Guests) and are not
 * rebuilt here.
 */

import * as React from "react";

import { categoryLabel, statementUrl, useFinance, type Expense } from "@/features/finance";

import { dayLabel } from "../event/event-frame";
import { V2 } from "../shell/nav";
import { DcBarRow } from "../ui/blocks";
import { DcButton, DcKpiCard, DcPanel, DcPanelHeader, DcTag } from "../ui/primitives";
import { DcErrorState, DcSkeletonPage } from "../ui/states";
import { CloseoutFrame, CloseoutTitle, Note, n, plural, rupees } from "./closeout-frame";

export function DcEventMoney({ eventId }: { eventId: number }) {
  return <CloseoutFrame eventId={eventId} crumb="Money">{({ detail }) => <Body eventId={detail.id} />}</CloseoutFrame>;
}

type Line = { key: string; when: string; what: string; detail: string; amount: number; tag?: string };

function Body({ eventId }: { eventId: number }) {
  const fin = useFinance({ kind: "event", eventId }, {});
  const f = fin.data;
  if (fin.isError) return <DcErrorState onRetry={() => fin.refetch()} />;
  if (!f) return <DcSkeletonPage />;
  const x = f.figures;
  const [p0, p1] = [dayLabel(f.period.start), dayLabel(f.period.end)];
  const period = p0 === p1 ? p0 : `${p0} – ${p1}`;
  const costs = f.expenses.filter((e) => e.kind === "expense");
  const income = f.expenses.filter((e) => e.kind === "income");
  const cameIn = x.tickets + x.merch + x.other_income;
  const wentOut = x.refunds + x.expenses;
  const lines: Line[] = [
    ...(x.tickets ? [{ key: "tickets", when: period, what: "Ticket sales", detail: `${n(x.paying)} ${plural(x.paying, "paid ticket")}`, amount: x.tickets }] : []),
    ...(x.merch ? [{ key: "merch", when: period, what: "Merch sales", detail: f.income_by_category.find((c) => c.category === "merch") ? `${n(f.income_by_category.find((c) => c.category === "merch")!.count)} orders` : "Store and door swag", amount: x.merch }] : []),
    ...income.map((e) => line(e, 1)),
    ...(x.refunds ? [{ key: "refunds", when: period, what: "Refunds", detail: `${n(x.refund_count)} ${plural(x.refund_count, "ticket")} given back`, amount: -x.refunds }] : []),
    ...costs.map((e) => line(e, -1)),
  ];
  const nothing = !cameIn && !wentOut;
  const how = [
    { label: "Online", amount: x.online, count: x.online_count },
    { label: "Cash at the door", amount: x.cash, count: x.cash_count },
  ].filter((h) => h.amount || h.count);
  const howTotal = how.reduce((t, h) => t + h.amount, 0) || 1;
  const finance = `/events/${eventId}/finance`;

  return (
    <>
      <CloseoutTitle
        title="Money"
        subtitle={nothing ? "No money moved for this event" : `${rupees(x.net)} left after refunds and costs`}
        actions={
          <>
            <DcButton href={finance} tone="ghost">
              Log a cost
            </DcButton>
            <DcButton href={statementUrl({ kind: "event", eventId }, {})} tone="secondary">
              Download statement
            </DcButton>
          </>
        }
      />
      <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        <DcKpiCard compact label="Came in" value={rupees(cameIn)} caption={`${n(x.paying)} paid${x.merch ? " · incl. merch" : ""}`} />
        <DcKpiCard compact label="Went out" value={wentOut ? rupees(-wentOut) : rupees(0)} caption={[x.refund_count ? `${n(x.refund_count)} ${plural(x.refund_count, "refund")}` : null, x.expense_count ? `${n(x.expense_count)} ${plural(x.expense_count, "cost")}` : null].filter(Boolean).join(" · ") || "No refunds or costs"} />
        <DcKpiCard compact label="Left" value={rupees(x.net)} caption={x.margin != null ? `${Math.round(x.margin)}% margin` : x.net < 0 ? "Costs ran over sales" : "After refunds and costs"} />
      </div>
      {x.outstanding ? (
        <Note tone="warn" title={`${rupees(x.outstanding)} still owed`} body={`${n(x.outstanding_count)} ${plural(x.outstanding_count, "guest")} confirmed but not paid.`} action={<DcButton href={`${V2}/events/${eventId}/guests`}>Open Guests</DcButton>} />
      ) : null}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <DcPanel className="overflow-hidden">
          <DcPanelHeader eyebrow="Ledger" meta={`${n(lines.length)} ${plural(lines.length, "line")}`} />
          {lines.length ? (
            <table className="w-full table-fixed border-collapse">
              <thead className="bg-dc-sunken max-md:hidden">
                <tr className="dc-eyebrow text-left text-dc-muted">
                  <th className="w-[150px] py-3 pr-3 pl-5 font-normal">When</th>
                  <th className="py-3 pr-3 font-normal">What</th>
                  <th className="w-[130px] py-3 pr-5 text-right font-normal">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dc-line border-t border-dc-line">
                {lines.map((l) => (
                  <tr key={l.key} className="max-md:grid max-md:grid-cols-[1fr_auto] max-md:gap-x-3 max-md:px-5 max-md:py-3">
                    <td className="dc-small py-3 pr-3 pl-5 text-dc-text max-md:col-span-2 max-md:p-0 max-md:text-[12px] max-md:text-dc-muted">{l.when}</td>
                    <td className="min-w-0 py-3 pr-3 max-md:p-0">
                      <span className="dc-small-medium flex items-center gap-2 text-dc-ink">
                        <span className="truncate">{l.what}</span>
                        {l.tag ? (
                          <DcTag tone="neutral" dot={false} size="sm">
                            {l.tag}
                          </DcTag>
                        ) : null}
                      </span>
                      {l.detail ? <span className="dc-caption block truncate text-dc-muted">{l.detail}</span> : null}
                    </td>
                    <td className="dc-mono py-3 pr-5 text-right text-[13px] text-dc-ink max-md:self-center max-md:p-0">{l.amount > 0 ? `+${rupees(l.amount)}` : rupees(l.amount)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-dc-line bg-dc-sunken max-md:flex max-md:justify-between max-md:px-5 max-md:py-3">
                  <td className="max-md:hidden" />
                  <td className="dc-small-medium py-3 pr-3 text-dc-ink max-md:p-0">Left</td>
                  <td className="dc-mono py-3 pr-5 text-right text-[13px] font-medium text-dc-ink max-md:p-0">{rupees(x.net)}</td>
                </tr>
              </tfoot>
            </table>
          ) : (
            <p className="dc-small px-5 py-5 text-dc-muted">Nothing paid, refunded or spent yet.</p>
          )}
        </DcPanel>
        <div className="flex flex-col gap-5">
          <DcPanel className="overflow-hidden">
            <DcPanelHeader eyebrow="How people paid" />
            <div className="flex flex-col gap-3.5 px-5 py-4">
              {how.length ? how.map((h, i) => <DcBarRow key={h.label} label={h.label} value={rupees(h.amount)} share={h.amount / howTotal} caption={`${n(h.count)} ${plural(h.count, "payment")}`} muted={i > 0} />) : <p className="dc-small text-dc-muted">No payments.</p>}
            </div>
          </DcPanel>
          {f.by_category.length ? (
            <DcPanel className="overflow-hidden">
              <DcPanelHeader eyebrow="Costs by kind" />
              <ul className="flex flex-col gap-2 px-5 py-4">
                {f.by_category.map((c) => (
                  <li key={c.category} className="flex items-center justify-between gap-3">
                    <span className="dc-small text-dc-ink">{categoryLabel(c.category)}</span>
                    <span className="dc-mono text-[13px] text-dc-ink">{rupees(c.amount)}</span>
                  </li>
                ))}
              </ul>
            </DcPanel>
          ) : null}
          <Note tone="plain" title="Refunds" body="Refund a guest from their row in Guests; each one shows up here." />
        </div>
      </div>
    </>
  );
}

function line(e: Expense, sign: 1 | -1): Line {
  return { key: e.id, when: dayLabel(e.incurred_on), what: e.title, detail: e.note ?? "", amount: sign * e.amount, tag: categoryLabel(e.category) };
}

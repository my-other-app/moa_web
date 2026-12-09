"use client";

/**
 * Payouts — first run review (not drawn in Figma; BATCH8 item 1, owner's
 * "Payouts detail (8 Dec)"): payout runs deploy OFF. The owner reads what the
 * first run would pay each club, records transfers already made by hand
 * (idempotent by bank reference), then turns runs on with a "reviewed" tick.
 *
 * GET /admin/payouts/first-run (keyset), POST /admin/payouts/clubs/{id}
 * (Record a past payment: M4's dialog), POST /admin/payouts/runs (owner).
 * Waits on deploy (batch 8): an older server says so.
 */

import * as React from "react";
import Link from "next/link";
import { DcButton, DcKpiCard } from "@moa/dc";

import { AdminConfirm } from "../ui/confirm";
import { ListScreen, num, rupees } from "../ui/list-screen";
import { LimitedButton } from "../ui/role-limit";
import { ListRow, PersonCell } from "../ui/table";
import { RecordPayoutDialog } from "./record-payout";
import { usePayoutSummary } from "../data/batch7";
import { breakdownLines, fromPaise, useFirstRun, useSetPayoutRuns, type FirstRunRow } from "../data/batch8";

const GRID = "grid-cols-[minmax(0,2fr)_minmax(0,2.4fr)_minmax(0,1fr)_minmax(0,1fr)]";
const PAGE = 50;

export function FirstRunReview() {
  const [cursor, setCursor] = React.useState<(string | null)[]>([null]);
  const page = useFirstRun({ limit: PAGE, after: cursor[cursor.length - 1] });
  const summary = usePayoutSummary();
  const runs = useSetPayoutRuns();
  const [recording, setRecording] = React.useState<FirstRunRow | null>(null);
  const [turning, setTurning] = React.useState<"on" | "off" | null>(null);
  const [reviewed, setReviewed] = React.useState(false);
  const runsOn = summary.data?.runs_on ?? null;
  const totals = page.data?.totals as Record<string, number> | undefined;
  const missing = page.isSuccess && page.data == null;

  const query = {
    ...page,
    data: page.data ? { items: page.data.items, total: null } : page.data === null ? { items: [], total: 0 } : undefined,
  };

  return (
    <>
      <ListScreen<FirstRunRow>
        title="First payout run"
        subtitle={
          <>
            What the first run would pay each club. Record transfers you already made by hand, then turn runs on.{" "}
            <Link href="/v2/payouts" className="underline underline-offset-4">Back to payouts</Link>
          </>
        }
        actions={
          runsOn ? (
            <LimitedButton cap="manage_admins" tone="secondary" onClick={() => setTurning("off")}>Turn payout runs off</LimitedButton>
          ) : (
            <LimitedButton cap="manage_admins" disabled={missing || runsOn == null} onClick={() => { setReviewed(false); setTurning("on"); }}>Turn on payout runs</LimitedButton>
          )
        }
        views={
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <DcKpiCard label="Runs" value={runsOn == null ? "—" : runsOn ? "On" : "Off"} caption={summary.data === null ? "waits on deploy (batch 7)" : undefined} />
            <DcKpiCard label="First run would pay" value={totals ? rupees(fromPaise(totals.would_pay_paise as number)) : "—"} caption={missing ? "waits on deploy (batch 8)" : undefined} />
            <DcKpiCard label="Held" value={summary.data ? rupees(summary.data.held) : "—"} caption={summary.data ? `${summary.data.hold_days} days after each event` : undefined} />
            <DcKpiCard label="Clubs" value={totals && totals.clubs != null ? num(Number(totals.clubs)) : "—"} />
          </div>
        }
        eyebrow={missing ? "Not on this server yet" : "Clubs with money on our Razorpay"}
        meta={missing ? "waits on deploy (batch 8)" : undefined}
        grid={GRID}
        head={["Club", "Breakdown", <span key="w" className="block text-right">Would pay</span>, ""]}
        query={query}
        what="First run review"
        empty={missing ? "The first run review isn’t on this server yet (batch 8)." : "No club has money on our Razorpay yet."}
        offset={0}
        page={cursor.length}
        pageSize={PAGE}
        onPage={() => undefined}
        renderRow={(r) => (
          <ListRow key={r.club_id} grid={GRID} label={r.club?.name ?? `Club #${r.club_id}`}>
            <PersonCell name={r.club?.name ?? `Club #${r.club_id}`} sub={r.payments_to === "club" ? "Now on its own Razorpay" : "On our Razorpay"} />
            <span className="dc-caption text-dc-muted">
              {breakdownLines(r.breakdown_paise).map((l) => `${l.label} ${rupees(l.amount)}`).join(" · ") || "—"}
            </span>
            <span className="dc-mono text-right font-medium text-dc-ink">{rupees(fromPaise(r.would_pay_paise))}</span>
            <span className="flex justify-end" onClick={(e) => e.stopPropagation()}>
              <LimitedButton cap="manage_money" tone="secondary" onClick={() => setRecording(r)}>Record a past payment</LimitedButton>
            </span>
          </ListRow>
        )}
      >
        {page.data?.next ? (
          <div className="flex justify-center pt-3">
            <DcButton tone="secondary" onClick={() => setCursor((c) => [...c, page.data!.next ?? null])}>Next clubs</DcButton>
          </div>
        ) : null}
      </ListScreen>
      <RecordPayoutDialog
        club={recording ? { id: recording.club_id, name: recording.club?.name ?? `Club #${recording.club_id}`, outstanding: fromPaise(recording.would_pay_paise) } : null}
        onClose={() => setRecording(null)}
      />
      <AdminConfirm
        open={turning != null}
        onOpenChange={(v) => (v ? undefined : setTurning(null))}
        spec={
          turning === "on"
            ? {
                title: "Turn on payout runs",
                body: "The next run after 06:00 IST makes every due payout. Check each club’s figure against the bank first.",
                confirmLabel: "Turn on",
                valid: reviewed,
                reason: { label: "Note (optional)", min: 0 },
                content: (
                  <label className="dc-small flex items-center gap-2 text-dc-text">
                    <input type="checkbox" checked={reviewed} onChange={(e) => setReviewed(e.target.checked)} />
                    I’ve reviewed what the first run would pay and recorded past payments
                  </label>
                ),
              }
            : { title: "Turn payout runs off", body: "No new payouts are made until runs are on again. Balances keep updating.", confirmLabel: "Turn off", reason: { label: "Note (optional)", min: 0 } }
        }
        onConfirm={async ({ reason }) => {
          await runs.mutateAsync({ on: turning === "on", reviewed: turning === "on" && reviewed, note: reason });
        }}
      />
    </>
  );
}

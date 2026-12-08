"use client";

/**
 * M4's "Record a payout to {club}" dialog (705:8701, the G53 pattern for
 * every create form): amount (starts at what is owed), paid on, bank
 * reference (UTR), then what the club will be owed after. It records a
 * transfer already made; it moves no money.
 *
 * POST /admin/payouts/clubs/{id}. More than the balance answers 409
 * PAYOUT_EXCEEDS_BALANCE: the dialog stays open with the server's words and
 * the button becomes "Record anyway" (force). Waits on backend: the club
 * isn't emailed the reference (Figma "They're told: By email"), so that line
 * isn't drawn.
 */

import * as React from "react";
import { ApiError } from "@moa/api";

import { useRecordPayout } from "@/features/payouts";
import { AdminConfirm } from "../ui/confirm";
import { AdminTextField } from "../ui/field";
import { rupees } from "../ui/list-screen";

/** Today in India, as the date input wants it. */
export function todayIst(now = new Date()): string {
  return new Date(now.getTime() + 330 * 60_000).toISOString().slice(0, 10);
}

/** A rupee amount typed as "42,300" or "42300.50"; null when it isn't one. */
export function parseRupees(text: string): number | null {
  const clean = text.replace(/[₹,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  const n = Number(clean);
  return n > 0 ? Math.round(n * 100) / 100 : null;
}

export function RecordPayoutDialog({ club, onClose }: { club: { id: number; name: string; outstanding: number } | null; onClose: () => void }) {
  const record = useRecordPayout(club?.id ?? 0);
  const [amount, setAmount] = React.useState("");
  const [paidOn, setPaidOn] = React.useState(todayIst());
  const [reference, setReference] = React.useState("");
  const [force, setForce] = React.useState(false);

  // Each opening starts from the balance owed.
  const [opened, setOpened] = React.useState<number | null>(null);
  if (club && opened !== club.id) {
    setOpened(club.id);
    setAmount(club.outstanding > 0 ? String(club.outstanding) : "");
    setPaidOn(todayIst());
    setReference("");
    setForce(false);
  }
  if (!club && opened !== null) setOpened(null);

  const value = parseRupees(amount);
  const after = club && value != null ? Math.max(0, Math.round((club.outstanding - value) * 100) / 100) : null;
  const valid = value != null && reference.trim().length > 0 && Boolean(paidOn) && paidOn <= todayIst();

  return (
    <AdminConfirm
      open={club != null}
      onOpenChange={(v) => (v ? undefined : onClose())}
      spec={{
        title: `Record a payout to ${club?.name ?? ""}`,
        body: "Use this after the bank transfer has gone out. It doesn’t move any money.",
        confirmLabel: force ? "Record anyway" : "Record payout",
        valid,
        content: (
          <div className="flex flex-col gap-3">
            <AdminTextField label="Amount" value={amount} onChange={(v) => { setAmount(v); setForce(false); }} inputMode="decimal" hint={club ? `Owed now: ${rupees(club.outstanding)}` : undefined} error={amount && value == null ? "Enter an amount in rupees" : null} />
            <AdminTextField label="Paid on" type="date" value={paidOn} onChange={setPaidOn} max={todayIst()} />
            <AdminTextField label="Bank reference (UTR)" value={reference} onChange={setReference} maxLength={120} hint="From the bank’s transfer receipt" autoComplete="off" />
            <dl className="flex flex-col gap-1.5 rounded-dc-img bg-dc-sunken px-3.5 py-3">
              <div className="flex items-center justify-between gap-3">
                <dt className="dc-small text-dc-text">{club?.name ?? "The club"} will be owed</dt>
                <dd className="dc-small-medium text-dc-ink">{after == null ? "—" : rupees(after)}</dd>
              </div>
            </dl>
          </div>
        ),
      }}
      onConfirm={async () => {
        if (!club || value == null) return;
        try {
          await record.mutateAsync({ amount: value, paid_on: paidOn, reference: reference.trim(), force });
        } catch (e) {
          if (e instanceof ApiError && e.errorCode === "PAYOUT_EXCEEDS_BALANCE") setForce(true);
          throw e;
        }
      }}
    />
  );
}

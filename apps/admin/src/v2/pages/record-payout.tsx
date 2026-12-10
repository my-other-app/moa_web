"use client";

/**
 * M4's "Record a payout to {club}" dialog (705:8701, the G53 pattern for
 * every create form): amount (starts at what is owed), paid on, bank
 * reference (UTR), then what the club will be owed after. It records a
 * transfer already made; it moves no money.
 *
 * POST /admin/payouts/clubs/{id}. More than the balance answers 409
 * PAYOUT_EXCEEDS_BALANCE: the dialog stays open with the server's words and
 * the button becomes "Record anyway" (force). "They're told: By email, with
 * the reference" is drawn only when the club's row says the server emails it
 * (`notify: "email"`, proposed to the backend 10 Dec; today's server doesn't).
 * Drawn on the G53 form dialog (AdminFormDialog): Figma's 560px card with
 * "Logged as …"; Paid on shows "Mon 7 Dec 2026" over the native date picker.
 */

import * as React from "react";
import { ApiError } from "@moa/api";
import { cn } from "@moa/ui";

import { useRecordPayout } from "@/features/payouts";
import { AdminFormDialog } from "../ui/form-dialog";
import { AdminTextField, adminInput } from "../ui/field";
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

/** "Mon 7 Dec 2026" for a yyyy-mm-dd day (exported for tests). */
export function longDay(iso: string): string {
  const d = new Date(`${iso}T12:00:00+05:30`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", year: "numeric" }).replace(",", "");
}

/** A date field that reads like Figma's ("Mon 7 Dec 2026") and opens the browser's own picker. */
function DayField({ label, value, onChange, max }: { label: string; value: string; onChange: (v: string) => void; max: string }) {
  const id = React.useId();
  return (
    <div className="flex w-full flex-col gap-1.5">
      <label htmlFor={id} className="dc-small-medium text-dc-ink">
        {label}
      </label>
      <div className="relative">
        <div aria-hidden="true" className={cn(adminInput, "pointer-events-none")}>
          {value ? longDay(value) : "Pick a day"}
        </div>
        <input
          id={id}
          type="date"
          value={value}
          max={max}
          onChange={(e) => onChange(e.target.value)}
          onClick={(e) => e.currentTarget.showPicker?.()}
          className="absolute inset-0 h-full w-full cursor-pointer rounded-dc-img opacity-0 focus-visible:opacity-0"
        />
      </div>
    </div>
  );
}

export function RecordPayoutDialog({ club, onClose }: { club: { id: number; name: string; outstanding: number; notify?: string | null } | null; onClose: () => void }) {
  const record = useRecordPayout(club?.id ?? 0);
  const [amount, setAmount] = React.useState("");
  const [paidOn, setPaidOn] = React.useState(todayIst());
  const [reference, setReference] = React.useState("");
  const [force, setForce] = React.useState(false);

  // Each opening starts from the balance owed.
  const [opened, setOpened] = React.useState<number | null>(null);
  if (club && opened !== club.id) {
    setOpened(club.id);
    setAmount(club.outstanding > 0 ? rupees(club.outstanding) : "");
    setPaidOn(todayIst());
    setReference("");
    setForce(false);
  }
  if (!club && opened !== null) setOpened(null);

  const value = parseRupees(amount);
  const after = club && value != null ? Math.max(0, Math.round((club.outstanding - value) * 100) / 100) : null;
  const valid = value != null && reference.trim().length > 0 && Boolean(paidOn) && paidOn <= todayIst();

  return (
    <AdminFormDialog
      open={club != null}
      onOpenChange={(v) => (v ? undefined : onClose())}
      title={`Record a payout to ${club?.name ?? ""}`}
      body="Use this after the bank transfer has gone out. It doesn’t move any money."
      confirmLabel={force ? "Record anyway" : "Record payout"}
      valid={valid}
      onConfirm={async () => {
        if (!club || value == null) return;
        try {
          await record.mutateAsync({ amount: value, paid_on: paidOn, reference: reference.trim(), force });
        } catch (e) {
          if (e instanceof ApiError && e.errorCode === "PAYOUT_EXCEEDS_BALANCE") setForce(true);
          throw e;
        }
      }}
    >
      <AdminTextField label="Amount" value={amount} onChange={(v) => { setAmount(v); setForce(false); }} inputMode="decimal" hint={club ? `Owed now: ${rupees(club.outstanding)}` : undefined} error={amount && value == null ? "Enter an amount in rupees" : null} />
      <DayField label="Paid on" value={paidOn} onChange={setPaidOn} max={todayIst()} />
      <AdminTextField label="Bank reference (UTR)" value={reference} onChange={setReference} maxLength={120} hint="From the bank’s transfer receipt" autoComplete="off" />
      <dl className="flex flex-col gap-2 pt-1">
        <div className="flex items-center justify-between gap-3">
          <dt className="dc-body text-dc-text">{club?.name ?? "The club"} will be owed</dt>
          <dd className="dc-body-medium text-dc-ink">{after == null ? "—" : rupees(after)}</dd>
        </div>
        {club?.notify === "email" ? (
          <div className="flex items-center justify-between gap-3">
            <dt className="dc-body text-dc-text">They’re told</dt>
            <dd className="dc-body-medium text-dc-ink">By email, with the reference</dd>
          </div>
        ) : null}
      </dl>
    </AdminFormDialog>
  );
}

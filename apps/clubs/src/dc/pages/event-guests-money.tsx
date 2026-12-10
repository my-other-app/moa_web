"use client";

/**
 * Guests › waiting list, refunds (Figma F26.1–F26.3).
 *
 * Views of the guest list for a paid or full event:
 * - Waitlist (F26.1): the event's waiting list in line order, per ticket
 *   type, with the automatic offer switch (the waiting list's own `enabled`:
 *   a freed place goes to the next person, who gets `offer_hours` to pay).
 *   A row can be offered a place now, have its offer link copied, or be
 *   taken off the list.
 * - Refunded: every payment with money given back.
 * - The refund panel (F26.2) from a paid guest's row: all of it back and the
 *   ticket cancelled, or a part back and the ticket kept, with a reason the
 *   team keeps. It goes out after an 8-second undo (F26.3); the server has
 *   no undo, so the wait is the dashboard's.
 *
 * Not in the product (PARITY G74–G78): switching a guest to another ticket
 * type, giving a ticket to someone else, a message to the waiting list,
 * the provider's fee on a refund, guests asking for a refund after the event.
 */

import * as React from "react";
import { CopyIcon, MoreHorizontalIcon, Undo2Icon } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { qk } from "@moa/api";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  cn,
  toast,
} from "@moa/ui";

import { paymentsKey, refundPayment, refundSourceLine, useEventPayments, type PaymentItem } from "@/features/event-payments";
import { removeRegistration } from "@/features/registrations";
import { TICKETING_KEY, useOfferWaitlistEntry, useRemoveWaitlistEntry, useWaitlist, useWaitlistSettings, type WaitlistEntry } from "@/features/ticketing";

import { V2 } from "../shell/nav";
import { dcInput, DcSwitch, DcButton, DcPanel, DcPanelHeader, DcTag, DcErrorState } from "@moa/dc";

const n = (v: number) => v.toLocaleString("en-IN");
const stamp = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false });
const short = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
const UNDO_SECONDS = 8;
/** Rupees as the design writes them: ₹799, ₹12.50. */
const formatCurrency = (v: number) => `₹${v.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

// ─── Payments by guest ───────────────────────────────────────────────────

/** Each guest's payment that still has money to give back, by registration id; null while unknown or on a free event. */
export function useGuestPayments(eventId: number, enabled: boolean) {
  const q = useEventPayments(eventId, enabled);
  return React.useMemo(() => {
    const items = q.data?.items ?? [];
    if (!items.length) return { byGuest: null as Map<string, PaymentItem> | null, refunded: [] as PaymentItem[] };
    const byGuest = new Map<string, PaymentItem>();
    for (const p of items) if (p.registration_id && p.refundable > 0) byGuest.set(p.registration_id, p);
    return { byGuest, refunded: items.filter((p) => p.refunded > 0 || p.refunds.some((r) => r.status === "pending")) };
  }, [q.data]);
}

// ─── Waitlist (F26.1) ────────────────────────────────────────────────────

/** The waiting list's size for its chip; null when the event has none (off, and nobody ever joined). */
export function useWaitlistCount(eventId: number, enabled: boolean): number | null {
  const q = useWaitlist(eventId);
  if (!enabled || !q.data) return null;
  const c = q.data.counts;
  const live = (c.waiting ?? 0) + (c.offered ?? 0);
  return q.data.settings.enabled || q.data.total > 0 ? live : null;
}

export function WaitlistView({ eventId, canEdit }: { eventId: number; canEdit: boolean }) {
  const list = useWaitlist(eventId);
  const settings = useWaitlistSettings(eventId);
  const now = useNow(30_000);
  if (list.isError) return <DcErrorState onRetry={() => list.refetch()} />;
  if (!list.data) return <div className="h-48 animate-pulse rounded-dc-lg bg-dc-sunken" />;
  const s = list.data.settings;
  const open = list.data.entries.filter((e) => e.status === "waiting" || e.status === "offered");
  const groups = new Map<string, WaitlistEntry[]>();
  for (const e of open) {
    const k = e.ticket_type_name ?? "Tickets";
    groups.set(k, [...(groups.get(k) ?? []), e]);
  }
  return (
    <div className="flex flex-col gap-5">
      <DcPanel className="flex-row items-center gap-4 px-4 py-4">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="dc-body-medium text-dc-ink">Offer freed places automatically</p>
          <p className="dc-small text-dc-text">
            {s.allowed
              ? `When someone gives a ticket back, the next person in line gets ${s.offer_hours} hours to pay. If they don’t, it moves on.`
              : "Your plan doesn’t have the waiting list."}
          </p>
        </div>
        {canEdit && s.allowed ? <DcSwitch on={s.enabled} label="Offer freed places automatically" disabled={settings.isPending} onChange={(v) => settings.mutate({ enabled: v })} /> : null}
      </DcPanel>

      {open.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-dc-lg border border-dashed border-dc-line px-6 py-12 text-center">
          <p className="dc-body-medium text-dc-ink">Nobody is waiting</p>
          <p className="dc-small max-w-[46ch] text-dc-text">{s.enabled ? "When a ticket type sells out, people can join the line from the event page." : "Switch it on and people can join a line when a ticket type sells out."}</p>
        </div>
      ) : (
        [...groups].map(([type, rows]) => (
          <DcPanel key={type} className="overflow-hidden">
            <DcPanelHeader eyebrow={`Waiting for ${type}`} meta={`${n(rows.length)} ${rows.length === 1 ? "person" : "people"} · in the order they joined`} />
            <table className="w-full table-fixed border-collapse">
              <thead className="bg-dc-sunken max-md:hidden">
                <tr className="dc-eyebrow text-left text-dc-muted">
                  <th className="w-14 py-3 pl-5 font-normal">#</th>
                  <th className="py-3 pr-3 font-normal">Name</th>
                  <th className="w-[200px] py-3 pr-3 font-normal max-lg:hidden">Joined</th>
                  <th className="w-[210px] py-3 pr-4" aria-label="Status" />
                </tr>
              </thead>
              <tbody className="divide-y divide-dc-line">
                {rows.map((e, i) => (
                  <WaitRow key={e.id} eventId={eventId} entry={e} place={e.position ?? i + 1} now={now} canEdit={canEdit} />
                ))}
              </tbody>
            </table>
          </DcPanel>
        ))
      )}

      <div className="rounded-dc-lg bg-dc-sunken px-4 py-3">
        <p className="dc-small-medium text-dc-ink">People on the waiting list haven’t paid</p>
        <p className="dc-small text-dc-text">Nobody is charged until they claim a place. They can leave the list from their email any time.</p>
      </div>
    </div>
  );
}

function WaitRow({ eventId, entry: e, place, now, canEdit }: { eventId: number; entry: WaitlistEntry; place: number; now: number; canEdit: boolean }) {
  const offer = useOfferWaitlistEntry(eventId);
  const remove = useRemoveWaitlistEntry(eventId);
  const offered = e.status === "offered";
  const left = e.offer_expires_at ? Math.max(0, new Date(e.offer_expires_at).getTime() - now) : null;
  const leftText = left == null ? null : left >= 3_600_000 ? `${Math.floor(left / 3_600_000)} h left` : `${Math.max(1, Math.round(left / 60_000))} min left`;
  return (
    <tr className={cn(offered && "bg-dc-accent-soft")}>
      <td className="dc-body py-3 pl-5 text-dc-ink">{place}</td>
      <td className="py-3 pr-3">
        <p className="dc-body truncate text-dc-ink">{e.full_name}</p>
        <p className="dc-small truncate text-dc-text">{e.email ?? e.phone ?? "—"}</p>
      </td>
      <td className="dc-mono py-3 pr-3 text-[12px] text-dc-text max-lg:hidden">{stamp.format(new Date(e.created_at)).replace(",", " ·")}</td>
      <td className="py-3 pr-4">
        <div className="flex items-center justify-end gap-2">
          {offered ? <DcTag tone="warn">{leftText ? `Offered · ${leftText}` : "Offered"}</DcTag> : <DcTag tone="neutral">Waiting</DcTag>}
          {canEdit ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button type="button" aria-label={`More for ${e.full_name}`} className="grid size-8 place-items-center rounded-dc-img text-dc-text hover:bg-dc-sunken hover:text-dc-ink">
                  <MoreHorizontalIcon className="size-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-[200px]">
                <DropdownMenuItem disabled={offer.isPending} onSelect={() => offer.mutate(e.id)}>
                  {offered ? "Offer again" : "Offer a place now"}
                </DropdownMenuItem>
                {e.offer_url ? (
                  <DropdownMenuItem
                    onSelect={() => {
                      void navigator.clipboard.writeText(e.offer_url!).then(() => toast.success("Offer link copied"));
                    }}
                  >
                    <CopyIcon className="size-4" /> Copy offer link
                  </DropdownMenuItem>
                ) : null}
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-dc-bad-ink" disabled={remove.isPending} onSelect={() => remove.mutate({ id: e.id, name: e.full_name })}>
                  Take off the list
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <span className="size-8" />
          )}
        </div>
      </td>
    </tr>
  );
}

// ─── Refunded ────────────────────────────────────────────────────────────

export function RefundedView({ rows, pending }: { rows: PaymentItem[]; pending: PendingRefund | null }) {
  if (!rows.length && !pending)
    return (
      <div className="flex flex-col items-center gap-2 rounded-dc-lg border border-dashed border-dc-line px-6 py-12 text-center">
        <p className="dc-body-medium text-dc-ink">No refunds</p>
        <p className="dc-small max-w-[46ch] text-dc-text">Refund a guest from their row’s menu. It shows here with what went back.</p>
      </div>
    );
  return (
    <DcPanel className="overflow-hidden">
      <DcPanelHeader eyebrow="Refunds" meta={`${n(rows.length)} ${rows.length === 1 ? "guest" : "guests"}`} />
      <ul className="divide-y divide-dc-line">
        {rows.map((p) => {
          const last = p.refunds[0];
          const going = p.refunds.some((r) => r.status === "pending");
          // An admin's refund (BATCH10 item 3) can't be retried by the club.
          const failed = last?.status === "failed" && last.source !== "admin";
          const whose = last ? refundSourceLine(last) : null;
          return (
            <li key={p.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="dc-body truncate text-dc-ink">{p.guest_name ?? "Guest"}</span>
                <span className="dc-small truncate text-dc-text">{p.guest_email ?? "—"}</span>
              </div>
              <span className="dc-small w-[200px] text-dc-text max-md:hidden">
                {formatCurrency(p.refunded)} of {formatCurrency(p.amount)}
                {whose ? ` · ${whose}` : last?.reason ? ` · ${last.reason}` : ""}
              </span>
              {going ? <DcTag tone="warn">On its way</DcTag> : failed ? <DcTag tone="bad">Failed · retry on Money</DcTag> : <DcTag tone="good">{p.refundable > 0 ? "Part refunded" : "Refunded"}</DcTag>}
            </li>
          );
        })}
      </ul>
    </DcPanel>
  );
}

// ─── The refund panel (F26.2) and its undo (F26.3) ───────────────────────

export interface PendingRefund {
  paymentId: string;
  name: string;
  amount: number;
  /** When it goes out (ms). */
  at: number;
  next: string | null;
}

const REASONS = ["They asked — can’t make it", "They paid twice", "We changed the event", "A goodwill refund"] as const;

/**
 * Holds a refund for UNDO_SECONDS, then sends it (and cancels the ticket
 * when asked). The timer is not cleared on unmount, so leaving the page
 * doesn't drop a refund the club already pressed.
 */
export function useUndoableRefund(eventId: number, slug: string) {
  const queryClient = useQueryClient();
  const [pending, setPending] = React.useState<PendingRefund | null>(null);
  const timer = React.useRef<number | null>(null);
  const now = useNow(pending ? 250 : 0);

  const start = (p: PaymentItem, opts: { cancel: boolean; amount?: number; reason: string; next: string | null }) => {
    const amount = opts.amount ?? p.refundable;
    const job: PendingRefund = { paymentId: p.id, name: p.guest_name ?? "the guest", amount, at: Date.now() + UNDO_SECONDS * 1000, next: opts.cancel ? opts.next : null };
    setPending(job);
    const ref = `dc-${p.id}-${Date.now()}`;
    timer.current = window.setTimeout(() => {
      timer.current = null;
      setPending(null);
      void (async () => {
        try {
          const r = await refundPayment(eventId, p.id, { ...(opts.amount !== undefined && opts.amount < p.refundable ? { amount: opts.amount } : {}), reason: opts.reason, client_ref: ref });
          if (opts.cancel && p.registration_id) await removeRegistration(eventId, p.registration_id, slug);
          if (r.refund.status === "failed") toast.error(`Razorpay didn’t take the refund to ${job.name}${r.refund.error ? `: ${r.refund.error}` : ""}. Retry it on Money.`);
          else toast.success(`Refund of ${formatCurrency(amount)} to ${job.name} is on its way. They’ve been emailed.`);
        } catch (e) {
          toast.error(e instanceof Error ? e.message : "The refund didn’t go through. Nothing was sent.");
        } finally {
          void queryClient.invalidateQueries({ queryKey: paymentsKey(eventId) });
          void queryClient.invalidateQueries({ queryKey: qk.events.registrations(eventId) });
          void queryClient.invalidateQueries({ queryKey: TICKETING_KEY });
        }
      })();
    }, UNDO_SECONDS * 1000);
  };
  const undo = () => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
    setPending(null);
    toast.success("Refund cancelled. Nothing was sent.");
  };
  const secondsLeft = pending ? Math.max(0, Math.ceil((pending.at - now) / 1000)) : 0;
  return { pending, start, undo, secondsLeft };
}

export function UndoToast({ pending, secondsLeft, onUndo }: { pending: PendingRefund; secondsLeft: number; onUndo: () => void }) {
  return (
    <div role="status" className="fixed bottom-8 left-1/2 z-50 flex -translate-x-1/2 items-center gap-6 rounded-dc-lg bg-dc-ink px-5 py-3 text-dc-bg shadow-lg max-sm:inset-x-4 max-sm:translate-x-0">
      <div className="flex min-w-0 flex-col">
        <span className="dc-small-medium">
          Refunding {formatCurrency(pending.amount)} to {pending.name}
        </span>
        {pending.next ? <span className="dc-caption opacity-80">{pending.next} will be offered the place</span> : null}
      </div>
      <button type="button" onClick={onUndo} className="dc-small-medium inline-flex h-9 items-center gap-1.5 rounded-dc border border-white/20 px-3 text-dc-accent hover:bg-white/10">
        <Undo2Icon className="size-4" /> Undo · {secondsLeft}
      </button>
    </div>
  );
}

export function RefundSheet({
  eventId,
  payment: p,
  ticketType,
  ticketCode,
  onClose,
  onStart,
}: {
  eventId: number;
  payment: PaymentItem;
  ticketType: string | null;
  ticketCode: string | null;
  onClose: () => void;
  onStart: (opts: { cancel: boolean; amount?: number; reason: string; next: string | null }) => void;
}) {
  const wl = useWaitlist(eventId);
  const [kind, setKind] = React.useState<Kind>("cancel");
  const [amount, setAmount] = React.useState("");
  const [reason, setReason] = React.useState<string>(REASONS[0]);
  const [other, setOther] = React.useState("");
  const name = p.guest_name ?? "this guest";
  const first = name.split(/\s+/)[0] ?? name;
  const s = wl.data?.settings;
  const next = s?.enabled ? (wl.data?.entries.find((e) => e.status === "waiting" && (!ticketType || e.ticket_type_name === ticketType)) ?? null) : null;
  const partValue = Number(amount);
  const partOk = kind === "cancel" || (Number.isFinite(partValue) && partValue > 0 && partValue < p.refundable);
  const why = reason === "other" ? other.trim() : reason;
  const ok = partOk && why.length >= 3;
  const paidLine = [ticketType, formatCurrency(p.amount), p.paid_at ? `paid ${short.format(new Date(p.paid_at))}${p.method ? ` by ${p.method.toUpperCase()}` : ""}` : null, ticketCode ? `ticket ${ticketCode}` : null].filter(Boolean).join(" · ");

  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="dc flex w-full flex-col gap-0 border-dc-line bg-dc-bg p-0 text-dc-ink sm:max-w-[470px]">
        <SheetHeader className="gap-1 border-b border-dc-line px-6 py-5 pr-12">
          <SheetTitle className="dc-title-m text-dc-ink">{name}</SheetTitle>
          <SheetDescription className="dc-small text-dc-text">{paidLine}</SheetDescription>
        </SheetHeader>
        <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-5">
          <p className="dc-eyebrow text-dc-muted">What do you want to do?</p>
          <Option kind={kind} setKind={setKind} value="cancel" title="Refund and cancel the ticket" note={`${formatCurrency(p.refundable)} goes back to how they paid in 5–7 days`} />
          <Option kind={kind} setKind={setKind} value="part" title="Refund part, keep the ticket" note="Some of it back; their ticket still works" />
          {kind === "part" ? (
            <label className="flex flex-col gap-1.5">
              <span className="dc-small-medium text-dc-ink">Amount (₹, under {formatCurrency(p.refundable)})</span>
              <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))} className={cn(dcInput, "h-10 px-3")} placeholder="e.g. 200" />
            </label>
          ) : null}
          <label className="flex flex-col gap-1.5">
            <span className="dc-small-medium text-dc-ink">Reason (only your team sees this)</span>
            <select value={reason} onChange={(e) => setReason(e.target.value)} className={cn(dcInput, "h-10 rounded-dc px-3")}>
              {REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
              <option value="other">Something else…</option>
            </select>
          </label>
          {reason === "other" ? <input value={other} maxLength={300} onChange={(e) => setOther(e.target.value)} className={cn(dcInput, "h-10 px-3")} placeholder="In a few words" aria-label="Reason" /> : null}
          {kind === "cancel" ? (
            <div className="flex flex-col gap-0.5">
              <span className="dc-small-medium text-dc-ink">The waiting list</span>
              <span className="dc-small text-dc-text">
                {next ? `${next.full_name} is next — they get ${s?.offer_hours ?? 24} hours to pay.` : s?.enabled ? "Nobody is waiting for this ticket." : "Off — the place goes back on sale."}
              </span>
            </div>
          ) : null}
        </div>
        <SheetFooter className="flex-row items-center gap-3 border-t border-dc-line px-6 py-4">
          <span className="dc-caption flex-1 text-dc-muted">
            {first} gets an email right away{p.gateway === "platform" && p.from_next_payout ? " · this is taken from your next payout" : ""}
          </span>
          <DcButton tone="ghost" onClick={onClose}>
            Cancel
          </DcButton>
          <button
            type="button"
            disabled={!ok}
            onClick={() => onStart({ cancel: kind === "cancel", amount: kind === "part" ? partValue : undefined, reason: why, next: next?.full_name ?? null })}
            className="dc-body-medium inline-flex h-10 items-center rounded-dc border border-dc-bad-line bg-dc-bad-bg px-4 text-dc-bad-ink hover:brightness-95 disabled:opacity-50"
          >
            Refund {formatCurrency(kind === "part" && partOk && amount ? partValue : p.refundable)}
          </button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

type Kind = "cancel" | "part";
function Option({ kind, setKind, value, title, note }: { kind: Kind; setKind: (k: Kind) => void; value: Kind; title: string; note: string }) {
  return (
    <label className={cn("flex cursor-pointer items-start gap-3 rounded-dc-lg border px-4 py-3 transition-colors", kind === value ? "border-dc-accent-line bg-dc-accent-soft ring-1 ring-dc-accent-line" : "border-dc-line hover:border-dc-line-hover")}>
      <input type="radio" name="refund-kind" className="mt-1 size-4 accent-[var(--dc-ink)]" checked={kind === value} onChange={() => setKind(value)} />
      <span className="flex flex-col gap-0.5">
        <span className="dc-body-medium text-dc-ink">{title}</span>
        <span className="dc-small text-dc-text">{note}</span>
      </span>
    </label>
  );
}

/** "Add places" for a sold-out event: the ticket types in Setup. */
export function addPlacesHref(eventId: number) {
  return `${V2}/events/${eventId}/setup/tickets`;
}

function useNow(every: number) {
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    if (!every) return;
    const t = window.setInterval(() => setNow(Date.now()), every);
    return () => window.clearInterval(t);
  }, [every]);
  return now;
}

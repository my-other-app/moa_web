"use client";

/**
 * Messages › Delivery log (Figma F29.1–F29.3, F4.5).
 *
 * Every send this event made (tickets, certificates, messages), problems
 * first: four figures, chips by kind and Problems, a line saying how many
 * didn't arrive, then the sends newest first. A ticket or certificate that
 * didn't land opens Fix and resend (F29.2): correct the guest's email and
 * send it again. While something is going out (F29.3) a progress card leads,
 * and the list refreshes itself.
 *
 * On the deliveries API. Not in the product (PARITY G85–G87): filtering by
 * channel, an SMS fallback, a suggested address for a typo, resending one
 * message (a broadcast) to one guest.
 */

import * as React from "react";
import { DownloadIcon, MoreHorizontalIcon, SearchIcon } from "lucide-react";
import { downloadCsv, toCsv, type CsvColumn } from "@moa/app-kit";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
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

import { useAccess } from "@/features/access";
import {
  addTallies,
  fetchDeliveryLog,
  isProblem,
  tallyFigures,
  useDeliveryLog,
  useDeliveryTallies,
  useSendOneDocument,
  verdictOf,
  type DeliveryLogRow,
} from "@/features/deliveries";
import { useUpdateRegistration } from "@/features/registrations";

import { DcEventHeader, stageOf, useDcEvent } from "../event/event-frame";
import { V2 } from "../shell/nav";
import { useDcPage } from "../shell/dc-shell";
import { dcInput } from "../ui/form";
import { DcButton, DcKpiCard, DcPanel, DcPanelHeader, DcTag, type TagTone } from "../ui/primitives";
import { DcErrorState, DcSkeletonPage } from "../ui/states";
import { useIsClient } from "../ui/use-client";

const n = (v: number) => v.toLocaleString("en-IN");
const stamp = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false });
const clock = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
const PAGE = 50;

type Kind = "all" | "ticket" | "certificate" | "message";
const KINDS: { key: Kind; label: string }[] = [
  { key: "all", label: "All" },
  { key: "ticket", label: "Tickets" },
  { key: "certificate", label: "Certificates" },
  { key: "message", label: "Messages" },
];
const CHANNEL: Record<string, string> = { email: "Email", whatsapp: "WhatsApp", push: "App", app: "App", sms: "SMS" };
const WHAT: Record<string, string> = { ticket: "Ticket", certificate: "Certificate", message: "Message" };
const toneOf = (t: string): TagTone => (t === "success" ? "good" : t === "destructive" ? "bad" : t === "warning" ? "warn" : t === "info" ? "info" : "neutral");
/** The reason, as a guest's organiser would say it. */
function reasonOf(r: DeliveryLogRow): string {
  const why = (r.reason ?? "").toLowerCase();
  if (r.outcome === "bounced") return why.includes("full") || why.includes("quota") ? "Bounced — mailbox full" : "Bounced — the address doesn’t exist";
  if (r.outcome === "complained") return "Marked as spam";
  if (r.status === "skipped") return r.reason || "Skipped — no address";
  if (r.status === "failed") return r.reason || "Refused by the provider";
  return verdictOf(r).label;
}

export function DcEventDeliveryLog({ eventId, fix }: { eventId: number; fix?: string }) {
  const { detail, summary } = useDcEvent(eventId);
  const client = useIsClient();
  const [now] = React.useState(() => Date.now());
  const d = detail.data;
  const tallies = useDeliveryTallies(eventId);
  const all = tallyFigures(addTallies(tallies.ticket, tallies.certificate, tallies.message));
  useDcPage({
    crumbs: [{ label: "Events", href: `${V2}/events` }, { label: d?.name ?? "Event", href: `${V2}/events/${eventId}` }, { label: "Delivery log" }],
    eventId,
    counts: all.problems ? { "Delivery log": all.problems } : undefined,
  });
  if (detail.isError) return <DcErrorState onRetry={() => detail.refetch()} />;
  if (!d || !client) return <DcSkeletonPage />;
  const stage = stageOf(d, summary.data);
  return (
    <div className="flex flex-col gap-5">
      <DcEventHeader detail={d} summary={summary.data} stage={stage} now={now} />
      <Log eventId={eventId} slug={d.slug ?? `event-${eventId}`} initialFix={fix ?? null} />
    </div>
  );
}

function Log({ eventId, slug, initialFix }: { eventId: number; slug: string; initialFix: string | null }) {
  const { can } = useAccess();
  const tallies = useDeliveryTallies(eventId);
  const by = { ticket: tallyFigures(tallies.ticket), certificate: tallyFigures(tallies.certificate), message: tallyFigures(tallies.message) };
  const all = tallyFigures(addTallies(tallies.ticket, tallies.certificate, tallies.message));
  const sending = all.pending > 0;
  const [kind, setKind] = React.useState<Kind>("all");
  // Problems first, unless something is going out right now: then the live list.
  const [problemPick, setProblem] = React.useState<boolean | null>(initialFix != null ? true : null);
  const problem = problemPick ?? (all.problems > 0 && !sending);
  const [input, setInput] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [fixId, setFixId] = React.useState<string | null>(initialFix);
  const [downloading, setDownloading] = React.useState(false);
  React.useEffect(() => {
    const t = window.setTimeout(() => setSearch(input.trim()), 350);
    return () => window.clearTimeout(t);
  }, [input]);
  const q = { eventId, kind: kind === "all" ? undefined : kind, problem, search: search || undefined, page, pageSize: PAGE };
  const log = useDeliveryLog(q);
  const rows = log.data?.items ?? [];
  const total = log.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const fixing = fixId ? rows.find((r) => r.id === fixId) : undefined;

  const download = async () => {
    setDownloading(true);
    try {
      const out: DeliveryLogRow[] = [];
      for (let p = 1; p <= 200; p++) {
        const res = await fetchDeliveryLog({ ...q, page: p, pageSize: 200 });
        out.push(...res.items);
        if (out.length >= res.total || !res.items.length) break;
      }
      const cols: CsvColumn<DeliveryLogRow>[] = [
        { header: "Guest", value: (r) => r.name },
        { header: "Address", value: (r) => r.address ?? "" },
        { header: "What", value: (r) => r.what || WHAT[r.kind] || r.kind },
        { header: "Channel", value: (r) => CHANNEL[r.channel] ?? r.channel },
        { header: "Result", value: (r) => verdictOf(r).label },
        { header: "Why", value: (r) => (isProblem(r) ? reasonOf(r) : "") },
        { header: "Sent at", value: (r) => r.sent_at ?? "" },
      ];
      downloadCsv(`${slug}-deliveries${problem ? "-problems" : ""}.csv`, toCsv(out, cols));
    } catch {
      toast.error("The export didn’t finish. Try again.");
    } finally {
      setDownloading(false);
    }
  };

  const chipCount = (k: Kind) => (k === "all" ? all.sends : by[k].sends);
  const subtitle = sending ? `${n(all.pending)} still going out · the list updates as they land` : `Every ticket, certificate and message for this event · ${n(all.sends)} sent · sent → delivered → read`;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="dc-title-l text-dc-ink">Delivery log</h2>
          <p className="dc-small text-dc-text">{subtitle}</p>
        </div>
        {can.exports ? (
          <DcButton icon={DownloadIcon} disabled={downloading || total === 0} onClick={() => void download()}>
            {downloading ? "Exporting…" : "Export"}
          </DcButton>
        ) : null}
      </div>

      {sending ? (
        <DcPanel className="gap-3 px-5 py-4">
          <div className="flex items-center gap-3">
            <p className="dc-body-medium flex-1 text-dc-ink">Sending right now</p>
            <span className="dc-mono text-[13px] text-dc-ink">
              {n(all.sends - all.pending)} of {n(all.sends)}
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-dc-sunken">
            <div className="h-1.5 rounded-full bg-dc-good-ink transition-[width]" style={{ width: `${Math.round(((all.sends - all.pending) / Math.max(1, all.sends)) * 100)}%` }} />
          </div>
          <p className="dc-caption text-dc-muted">Each guest’s own channel; the figures below move as reports come in.</p>
        </DcPanel>
      ) : null}

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <DcKpiCard label="Sent" value={n(all.sent)} caption={`${n(by.ticket.sent)} tickets · ${n(by.message.sent)} messages`} />
        <DcKpiCard label="Delivered" value={all.deliveryRate == null ? "—" : `${all.deliveryRate}%`} caption={`${n(all.delivered)} of ${n(all.known)} reported`} />
        <DcKpiCard label="Did not arrive" value={n(all.problems)} caption={`${n(all.bounced)} bounced · ${n(all.undelivered + all.notSent)} not delivered`} />
        <DcKpiCard label="Waiting for a report" value={n(all.awaiting)} caption="email providers report late" />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {KINDS.map((k) => {
          const on = kind === k.key && !problem;
          return (
            <Chip key={k.key} on={on} label={k.label} count={chipCount(k.key)} onClick={() => (setKind(k.key), setProblem(false), setPage(1))} />
          );
        })}
        <Chip on={problem} label="Problems" count={kind === "all" ? all.problems : by[kind].problems} onClick={() => (setProblem(true), setPage(1))} />
        <span className="flex-1" />
        <label className={cn(dcInput, "flex h-9 w-full max-w-[280px] items-center gap-2 rounded-full px-3")}>
          <SearchIcon className="size-4 shrink-0 text-dc-muted" strokeWidth={1.75} aria-hidden="true" />
          <span className="sr-only">Search sends</span>
          <input value={input} onChange={(e) => (setInput(e.target.value), setPage(1))} placeholder="Name or address" className="dc-body min-w-0 flex-1 bg-transparent text-dc-ink outline-none placeholder:text-dc-muted" />
        </label>
      </div>

      {problem && all.problems > 0 ? (
        <div className="rounded-dc-lg border border-dc-warn-line bg-dc-warn-bg px-4 py-3">
          <p className="dc-body-medium text-dc-ink">
            {n(all.problems)} {all.problems === 1 ? "send" : "sends"} didn’t arrive
          </p>
          <p className="dc-small text-dc-text">A bounced ticket or certificate is usually a typo in the address — fix it and it goes again. Messages can be sent again from Compose.</p>
        </div>
      ) : null}

      <DcPanel className="overflow-hidden">
        <DcPanelHeader eyebrow={problem ? "Problems" : sending ? "Just now" : "Sends"} meta={sending ? "live" : "newest first"} />
        {log.isError && !log.data ? (
          <DcErrorState onRetry={() => log.refetch()} />
        ) : (
          <table className="w-full table-fixed border-collapse">
            <thead className="bg-dc-sunken max-md:hidden">
              <tr className="dc-eyebrow text-left text-dc-muted">
                <th className="py-3 pr-3 pl-5 font-normal">To</th>
                <th className="w-[200px] py-3 pr-3 font-normal max-lg:hidden">Message</th>
                <th className="w-[100px] py-3 pr-3 font-normal max-xl:hidden">Channel</th>
                <th className="w-[120px] py-3 pr-3 font-normal max-lg:hidden">When</th>
                <th className="w-[230px] py-3 pr-3 font-normal">{problem ? "Why" : "Result"}</th>
                <th className="w-12 py-3" aria-label="Actions" />
              </tr>
            </thead>
            <tbody className="divide-y divide-dc-line">
              {log.isPending
                ? Array.from({ length: 5 }, (_, i) => (
                    <tr key={i}>
                      <td colSpan={6} className="px-5 py-3">
                        <div className="h-9 animate-pulse rounded-dc bg-dc-sunken" />
                      </td>
                    </tr>
                  ))
                : rows.map((r) => <SendRow key={r.id} r={r} sending={sending} canFix={Boolean(can.edit_events)} onFix={() => setFixId(r.id)} />)}
            </tbody>
          </table>
        )}
        {log.isSuccess && rows.length === 0 ? (
          <p className="dc-small px-5 py-8 text-center text-dc-text">{problem ? "Nothing failed. Every send arrived or is waiting for its report." : search ? `Nothing matches “${search}”.` : "Nothing sent yet."}</p>
        ) : null}
        {total > PAGE ? (
          <footer className="flex items-center gap-3 border-t border-dc-line px-5 py-3">
            <span className="dc-mono flex-1 text-[12px] text-dc-muted">
              {n((page - 1) * PAGE + 1)}–{n(Math.min(page * PAGE, total))} of {n(total)}
            </span>
            <DcButton size="sm" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              ←
            </DcButton>
            <DcButton size="sm" aria-label="Next page" disabled={page >= pages} onClick={() => setPage(page + 1)}>
              →
            </DcButton>
          </footer>
        ) : null}
      </DcPanel>

      {fixing ? <FixSheet eventId={eventId} row={fixing} onClose={() => setFixId(null)} /> : null}
    </div>
  );
}

function Chip({ on, label, count, onClick }: { on: boolean; label: string; count: number; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn("dc-small-medium inline-flex h-8 items-center gap-1.5 rounded-full border px-3 transition-colors", on ? "border-dc-accent-line bg-dc-accent text-dc-on-accent" : "border-dc-line bg-dc-bg text-dc-ink hover:border-dc-line-hover")}
    >
      {label}
      <span className={cn("dc-mono text-[11px]", on ? "opacity-70" : "text-dc-muted")}>{n(count)}</span>
    </button>
  );
}

function SendRow({ r, sending, canFix, onFix }: { r: DeliveryLogRow; sending: boolean; canFix: boolean; onFix: () => void }) {
  const problem = isProblem(r);
  const v = verdictOf(r);
  const doc = r.kind === "ticket" || r.kind === "certificate";
  const when = r.outcome_at ?? r.sent_at;
  return (
    <tr className={cn(problem && r.outcome === "bounced" && "bg-dc-bad-bg/40")}>
      <td className="py-3 pr-3 pl-5">
        <p className="dc-body truncate text-dc-ink">{r.name || "Guest"}</p>
        <p className="dc-small truncate text-dc-text">{r.address ?? "—"}</p>
      </td>
      <td className="dc-small truncate py-3 pr-3 text-dc-ink max-lg:hidden">{r.what || WHAT[r.kind] || r.kind}</td>
      <td className="dc-small py-3 pr-3 text-dc-ink max-xl:hidden">{CHANNEL[r.channel] ?? r.channel}</td>
      <td className="dc-mono py-3 pr-3 text-[12px] text-dc-text max-lg:hidden">{when ? (sending ? clock : stamp).format(new Date(when)) : "—"}</td>
      <td className="py-3 pr-3">{problem ? <span className="dc-small text-dc-bad-ink">{reasonOf(r)}</span> : <DcTag tone={toneOf(v.tone)}>{v.label}</DcTag>}</td>
      <td className="py-3 pr-3">
        {problem && doc && canFix ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button type="button" aria-label={`Fix for ${r.name}`} className="grid size-8 place-items-center rounded-dc-img text-dc-text hover:bg-dc-sunken hover:text-dc-ink">
                <MoreHorizontalIcon className="size-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-[180px]">
              <DropdownMenuItem onSelect={onFix}>Fix and resend…</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </td>
    </tr>
  );
}

/** F29.2: correct the address, then send the ticket (or certificate) again. */
function FixSheet({ eventId, row: r, onClose }: { eventId: number; row: DeliveryLogRow; onClose: () => void }) {
  const isEmail = r.channel === "email";
  const [address, setAddress] = React.useState(r.address ?? "");
  const update = useUpdateRegistration(eventId);
  const resend = useSendOneDocument(eventId, r.kind === "certificate" ? "certificate" : "ticket");
  const changed = isEmail && address.trim() !== (r.address ?? "") && /.+@.+\..+/.test(address.trim());
  const busy = update.isPending || resend.isPending;
  const first = (r.name || "They").split(/\s+/)[0];
  const go = async () => {
    try {
      if (changed) await update.mutateAsync({ registrationId: r.registration_id, patch: { email: address.trim() } });
      await resend.mutateAsync({ registrationId: r.registration_id, channels: isEmail ? "email" : undefined });
      onClose();
    } catch {
      /* the hooks toast their own errors */
    }
  };
  return (
    <Sheet open onOpenChange={(o) => !o && !busy && onClose()}>
      <SheetContent side="right" className="dc flex w-full flex-col gap-0 border-dc-line bg-dc-bg p-0 text-dc-ink sm:max-w-[470px]">
        <SheetHeader className="gap-1 border-b border-dc-line px-6 py-5 pr-12">
          <SheetTitle className="dc-title-m text-dc-ink">{r.name || "Guest"}</SheetTitle>
          <SheetDescription className="dc-small text-dc-text">
            {r.address ?? "no address"} · {WHAT[r.kind] ?? r.kind} didn’t arrive
          </SheetDescription>
        </SheetHeader>
        <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-5">
          <div className="rounded-dc-lg bg-dc-bad-bg px-4 py-3">
            <p className="dc-body-medium text-dc-ink">{reasonOf(r)}</p>
            <p className="dc-small text-dc-text">{r.reason && r.reason !== reasonOf(r) ? r.reason : isEmail ? "Check the address for a typo — or with the guest if you’re not sure." : "Their number couldn’t be reached on this channel."}</p>
          </div>
          {isEmail ? (
            <label className="flex flex-col gap-1.5">
              <span className="dc-small-medium text-dc-ink">Email address</span>
              <input value={address} onChange={(e) => setAddress(e.target.value)} className={cn(dcInput, "h-10 rounded-dc px-3")} inputMode="email" autoComplete="off" />
              <span className="dc-caption text-dc-muted">Saved on their registration; their ticket goes to the new address.</span>
            </label>
          ) : null}
          <div className="flex items-center justify-between gap-3 border-t border-dc-line pt-4">
            <span className="flex flex-col">
              <span className="dc-small-medium text-dc-ink">{WHAT[r.kind] ?? "It"}</span>
              <span className="dc-caption text-dc-muted">{r.sent_at ? `First sent ${stamp.format(new Date(r.sent_at))}` : "Not sent yet"}</span>
            </span>
            <DcTag tone="neutral">Goes again</DcTag>
          </div>
        </div>
        <SheetFooter className="flex-row items-center gap-3 border-t border-dc-line px-6 py-4">
          <span className="dc-caption flex-1 text-dc-muted">{first} gets it again{isEmail ? " by email" : ""}</span>
          <DcButton tone="ghost" disabled={busy} onClick={onClose}>
            Cancel
          </DcButton>
          <DcButton tone="accent" disabled={busy} onClick={() => void go()}>
            {busy ? "Sending…" : changed ? "Fix and resend" : "Resend"}
          </DcButton>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

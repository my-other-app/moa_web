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
import { dcInput, DcButton, DcKpiCard, DcPanel, DcPanelHeader, DcTag, type TagTone, DcErrorState, DcSkeletonPage, useIsClient } from "@moa/dc";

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
      <Log eventId={eventId} slug={d.slug ?? `event-${eventId}`} initialFix={fix ?? null} after={stage === "closed"} guests={summary.data?.registered ?? null} />
    </div>
  );
}

/** `after` (Figma F4.5, owner 11 Dec): once the event is closed the log is the after-event one: problems with a fix on each row. */
function Log({ eventId, slug, initialFix, after, guests }: { eventId: number; slug: string; initialFix: string | null; after: boolean; guests: number | null }) {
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
  if (after) {
    return (
      <AfterLog
        all={all}
        by={by}
        guests={guests}
        kind={kind}
        problem={problem}
        pick={(k, p) => (setKind(k), setProblem(p), setPage(1))}
        rows={rows}
        log={log}
        page={page}
        pages={pages}
        total={total}
        setPage={setPage}
        canExport={Boolean(can.exports)}
        downloading={downloading}
        download={() => void download()}
        eventId={eventId}
        canFix={Boolean(can.edit_events)}
        initialOpen={initialFix}
      />
    );
  }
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
        <DcKpiCard label="Did not arrive" value={n(all.problems)} caption={`${n(all.bounced)} bounced · ${n(all.problems - all.bounced)} not delivered`} />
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

// ─── After the event (F4.5) ───────────────────────────────────────

/** F4.5's words for why a send failed. */
export function whyFailed(r: DeliveryLogRow): string {
  const why = (r.reason ?? "").toLowerCase();
  if (r.outcome === "bounced") return why.includes("full") || why.includes("quota") ? "Bounced — mailbox full" : "Bounced — the mailbox doesn’t exist";
  if (r.outcome === "complained") return "Marked as spam once";
  if (r.channel === "whatsapp" && /whatsapp|not on|131026|not registered/.test(why)) return "Not on WhatsApp";
  return reasonOf(r);
}

/** What a row can do (F4.5's Fix column). */
export type FixKind = "address" | "email" | "again" | "compose" | "leave";
export function fixOf(r: DeliveryLogRow): FixKind {
  const doc = r.kind === "ticket" || r.kind === "certificate";
  const why = whyFailed(r);
  if (r.outcome === "complained") return "leave";
  if (why === "Bounced — the mailbox doesn’t exist" && r.channel === "email") return "address";
  if (why === "Not on WhatsApp") return doc ? "email" : "compose";
  return doc ? "again" : "compose";
}

const CHANNEL_LOWER: Record<string, string> = { email: "email", whatsapp: "WhatsApp", push: "app", app: "app", sms: "SMS" };

type Figures = ReturnType<typeof tallyFigures>;

function AfterLog(p: {
  all: Figures;
  by: Record<"ticket" | "certificate" | "message", Figures>;
  guests: number | null;
  kind: Kind;
  problem: boolean;
  pick: (k: Kind, problem: boolean) => void;
  rows: DeliveryLogRow[];
  log: ReturnType<typeof useDeliveryLog>;
  page: number;
  pages: number;
  total: number;
  setPage: (n: number) => void;
  canExport: boolean;
  downloading: boolean;
  download: () => void;
  eventId: number;
  canFix: boolean;
  initialOpen: string | null;
}) {
  const { all, by, problem, kind } = p;
  const [open, setOpen] = React.useState<string | null>(p.initialOpen);
  const chips: { key: Kind; label: string; count: number }[] = [
    { key: "all", label: "Everything", count: all.sends },
    { key: "ticket", label: "Tickets", count: by.ticket.sends },
    ...(by.certificate.sends > 0 ? [{ key: "certificate" as const, label: "Certificates", count: by.certificate.sends }] : []),
    { key: "message", label: "Messages", count: by.message.sends },
  ];
  return (
    <div className="flex flex-col gap-5">
      {/* Figma F4.5: the page header's action is 36 tall, centred on the title block. */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="dc-title-l text-dc-ink">Delivery log</h2>
          <p className="dc-small text-dc-text">{`${n(all.sends)} sends${p.guests ? ` to ${n(p.guests)} guests` : ""} · sent → delivered → read`}</p>
        </div>
        {p.canExport ? (
          <DcButton size="header" icon={DownloadIcon} disabled={p.downloading || p.total === 0} onClick={p.download}>
            {p.downloading ? "Exporting…" : "Export"}
          </DcButton>
        ) : null}
      </div>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <DcKpiCard label="Sent" value={n(all.sent)} caption={`${n(by.ticket.sent)} tickets · ${n(by.message.sent)} messages`} />
        <DcKpiCard label="Delivered" value={all.deliveryRate == null ? "—" : `${all.deliveryRate}%`} caption={`${n(all.delivered)} of ${n(all.known)} reported`} />
        <DcKpiCard label="Did not arrive" value={n(all.problems)} caption={`${n(all.bounced)} bounced · ${n(all.problems - all.bounced)} not delivered`} />
        <DcKpiCard label="Waiting for a report" value={n(all.awaiting)} caption="email providers report late" />
      </div>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Show">
        {chips.map((c) => (
          <AppChip key={c.key} on={kind === c.key && !problem} label={c.label} count={c.count} onClick={() => p.pick(c.key, false)} />
        ))}
        <AppChip on={problem} label="Problems" count={kind === "all" ? all.problems : by[kind].problems} onClick={() => p.pick(kind, true)} />
      </div>

      <div className="overflow-hidden rounded-dc-xl border border-dc-line bg-dc-bg">
        {p.log.isError && !p.log.data ? (
          <DcErrorState onRetry={() => p.log.refetch()} />
        ) : (
          <table className="w-full table-fixed border-collapse">
            <thead className="bg-dc-sunken max-md:hidden">
              <tr className="dc-eyebrow text-left text-dc-muted">
                <th className="h-[34px] w-[232px] pr-3 pl-5 font-medium">Guest</th>
                <th className="w-[162px] pr-3 font-medium max-lg:hidden">What</th>
                <th className="pr-3 font-medium">{problem ? "Why it failed" : "Result"}</th>
                <th className="w-[270px] pr-5 font-medium">{problem ? "Fix" : "When"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dc-line border-t border-dc-line">
              {p.log.isPending
                ? Array.from({ length: 4 }, (_, i) => (
                    <tr key={i}>
                      <td colSpan={4} className="px-5 py-3">
                        <div className="h-8 animate-pulse rounded-dc bg-dc-sunken" />
                      </td>
                    </tr>
                  ))
                : p.rows.map((r) => (
                    <AfterRow key={r.id} r={r} eventId={p.eventId} canFix={p.canFix} open={open === r.id} onOpen={() => setOpen(r.id)} />
                  ))}
            </tbody>
          </table>
        )}
        {p.log.isSuccess && p.rows.length === 0 ? (
          <p className="dc-small px-5 py-8 text-center text-dc-text">{problem ? "Nothing failed. Every send arrived or is waiting for its report." : "Nothing sent yet."}</p>
        ) : null}
        {p.total > PAGE ? (
          <footer className="flex items-center gap-3 border-t border-dc-line px-5 py-3">
            <span className="dc-mono flex-1 text-[12px] text-dc-muted">
              {n((p.page - 1) * PAGE + 1)}–{n(Math.min(p.page * PAGE, p.total))} of {n(p.total)}
            </span>
            <DcButton size="sm" aria-label="Previous page" disabled={p.page <= 1} onClick={() => p.setPage(p.page - 1)}>
              ←
            </DcButton>
            <DcButton size="sm" aria-label="Next page" disabled={p.page >= p.pages} onClick={() => p.setPage(p.page + 1)}>
              →
            </DcButton>
          </footer>
        ) : null}
      </div>
    </div>
  );
}

/** Figma "App Chip": 32 tall, 12 in, label and a mono count; picked is lime with an ink line. */
function AppChip({ on, label, count, onClick }: { on: boolean; label: string; count: number; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn("inline-flex h-8 items-center gap-1.5 rounded-full border px-3 transition-colors", on ? "border-dc-ink bg-dc-accent" : "border-dc-line bg-dc-bg hover:border-dc-line-hover")}
    >
      <span className="dc-small-medium text-dc-ink">{label}</span>
      <span className={cn("dc-mono", on ? "text-dc-ink" : "text-dc-muted")}>{n(count)}</span>
    </button>
  );
}

function AfterRow({ r, eventId, canFix, open, onOpen }: { r: DeliveryLogRow; eventId: number; canFix: boolean; open: boolean; onOpen: () => void }) {
  const problem = isProblem(r);
  const v = verdictOf(r);
  const what = `${r.kind === "message" ? r.what || "Message" : WHAT[r.kind] ?? r.kind} · ${CHANNEL_LOWER[r.channel] ?? r.channel}`;
  const when = r.outcome_at ?? r.sent_at;
  return (
    <tr className={cn("h-14", open && "bg-dc-sunken")}>
      <td className="dc-small-medium truncate py-3 pr-3 pl-5 text-dc-ink">{r.name || "Guest"}</td>
      <td className="dc-small truncate py-3 pr-3 text-dc-text max-lg:hidden">{what}</td>
      <td className="py-3 pr-3">
        {problem ? (
          <span className={cn("dc-small", r.outcome === "complained" ? "text-dc-text" : "text-dc-bad-ink")}>{whyFailed(r)}</span>
        ) : (
          <DcTag tone={toneOf(v.tone)}>{v.label}</DcTag>
        )}
      </td>
      <td className="py-3 pr-5">
        {problem ? (
          <Fix r={r} eventId={eventId} canFix={canFix} onOpen={onOpen} />
        ) : (
          <span className="dc-mono text-dc-text">{when ? stamp.format(new Date(when)) : "—"}</span>
        )}
      </td>
    </tr>
  );
}

function Fix({ r, eventId, canFix, onOpen }: { r: DeliveryLogRow; eventId: number; canFix: boolean; onOpen: () => void }) {
  const kind = fixOf(r);
  const [address, setAddress] = React.useState(r.address ?? "");
  const update = useUpdateRegistration(eventId);
  const resend = useSendOneDocument(eventId, r.kind === "certificate" ? "certificate" : "ticket");
  const busy = update.isPending || resend.isPending;
  const doc = r.kind === "ticket" || r.kind === "certificate";
  if (kind === "leave") return <span className="dc-caption text-dc-muted">{r.read_in_app ? "Leave it — they read it in the app" : "Leave it — don’t send again"}</span>;
  if (!canFix) return null;
  if (kind === "compose")
    return (
      <DcButton size="sm" href={`${V2}/events/${eventId}/messages?compose=1`}>
        Try again
      </DcButton>
    );
  if (kind === "email" || kind === "again")
    return (
      <DcButton size="sm" disabled={busy} onClick={() => resend.mutate({ registrationId: r.registration_id, channels: kind === "email" ? "email" : undefined })}>
        {kind === "email" ? "Send by email" : "Try again"}
      </DcButton>
    );
  const valid = /.+@.+\..+/.test(address.trim());
  const go = async () => {
    try {
      if (address.trim() !== (r.address ?? "")) await update.mutateAsync({ registrationId: r.registration_id, patch: { email: address.trim() } });
      if (doc) await resend.mutateAsync({ registrationId: r.registration_id, channels: "email" });
      else toast.success("Address saved", { description: "Messages from now on go to the new address." });
    } catch {
      /* the hooks toast their own errors */
    }
  };
  return (
    <div className="flex items-center gap-2">
      <input
        value={address}
        onChange={(e) => setAddress(e.target.value)}
        onFocus={onOpen}
        aria-label={`Email address for ${r.name}`}
        inputMode="email"
        autoComplete="off"
        className="dc-mono h-[31px] w-[170px] min-w-0 rounded-dc border border-dc-line bg-dc-bg px-2.5 text-dc-ink outline-none focus:border-dc-ink focus:shadow-[0_0_0_3px_var(--dc-focus-halo)]"
      />
      <DcButton size="sm" disabled={busy || !valid} onClick={() => void go()}>
        {doc ? "Resend" : "Save"}
      </DcButton>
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

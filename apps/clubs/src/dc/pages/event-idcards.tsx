"use client";

/**
 * Event day › ID cards (Figma F11.1–F11.4).
 *
 * - Before (F11.1): who gets a card, what's printed ahead, whether the door
 *   prints the first card; print ahead by role (marked as printed, or a
 *   preview), the print stations, and the card rules (print at check-in,
 *   who may print a second card, what's already on the blank).
 * - Live (F11.2): each station's state, print one guest's card, the queue as
 *   it prints (waiting, printed, failed with retry). A refused second card
 *   opens "Print another card" (F11.3) for someone allowed to override.
 * - After (F11.4): first cards, reprints, everything printed, every print
 *   job with its source, and a CSV.
 *
 * On the idcards and print-station APIs. Not in the product (PARITY G95–G96):
 * the reason for a reprint (and its log), a station's test print.
 */

import * as React from "react";
import { MoreHorizontalIcon } from "lucide-react";
import { ApiError } from "@moa/api";
import { downloadCsv, toCsv, type CsvColumn, type EventSummary } from "@moa/app-kit";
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
import type { EventDetail } from "@/features/events";
import { SOURCE_LABEL, batchPdfUrl, openPdf, useCardSummary, usePrintJobs, useUpdateCardSettings, type CardSummary, type PrintJob } from "@/features/idcards";
import { REPRINT_NOT_ALLOWED, createPrintRequest, usePrintQueue, usePrinters, useRetryPrintRequest, type PrintRequest, type Printer } from "@/features/printing";
import { useRegistrations } from "@/features/registrations";

import { DcEventHeader, stageOf, useDcEvent, type StageKey } from "../event/event-frame";
import { V2 } from "../shell/nav";
import { useDcPage } from "../shell/dc-shell";
import { DcSearchField, DcSegmented } from "../ui/controls";
import { DcSwitch } from "../ui/form";
import { DcButton, DcKpiCard, DcPanel, DcPanelHeader, DcSelect, DcTag, type TagTone } from "../ui/primitives";
import { DcErrorState, DcSkeletonPage } from "../ui/states";
import { useIsClient } from "../ui/use-client";

const n = (v: number) => v.toLocaleString("en-IN");
const OVERLAY = "dc border-dc-line bg-dc-bg text-dc-ink";
const ROLE_LABEL: Record<string, string> = { attendee: "Guests", speaker: "Speakers", volunteer: "Volunteers", organiser: "Organisers", organizer: "Organisers", sponsor: "Sponsors", mentor: "Mentors", judge: "Judges" };
const roleLabel = (r: string) => ROLE_LABEL[r.toLowerCase()] ?? r.charAt(0).toUpperCase() + r.slice(1);

function clocks(tz: string) {
  const t = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: tz });
  const d = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: tz });
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: tz });
  return {
    time: (v: string | number) => t.format(new Date(v)),
    /** The time on the event's day, the date on another. */
    when: (v: string, ref: number) => (day.format(new Date(v)) === day.format(new Date(ref)) ? t.format(new Date(v)) : d.format(new Date(v))),
  };
}

export function DcEventIdCards({ eventId, reprint }: { eventId: number; reprint?: { id: string; name: string } }) {
  const { detail, summary } = useDcEvent(eventId);
  const client = useIsClient();
  const [now] = React.useState(() => Date.now());
  const d = detail.data;
  useDcPage({
    crumbs: [{ label: "Events", href: `${V2}/events` }, { label: d?.name ?? "Event", href: `${V2}/events/${eventId}` }, { label: "ID cards" }],
    eventId,
  });
  if (detail.isError) return <DcErrorState onRetry={() => detail.refetch()} />;
  if (!d || !client) return <DcSkeletonPage />;
  const stage = stageOf(d, summary.data);
  return (
    <div className="flex flex-col gap-5">
      <DcEventHeader detail={d} summary={summary.data} stage={stage} now={now} />
      <Body detail={d} summary={summary.data} stage={stage} now={now} reprint={reprint ?? null} />
    </div>
  );
}

function Body({ detail: d, summary: s, stage, now, reprint }: { detail: EventDetail; summary: EventSummary | undefined; stage: StageKey; now: number; reprint: { id: string; name: string } | null }) {
  const cards = useCardSummary(d.id);
  const printers = usePrinters(d.id);
  const { can } = useAccess();
  if (cards.isError) return <DcErrorState onRetry={() => cards.refetch()} />;
  if (!cards.data) return <div className="h-64 animate-pulse rounded-dc-xl bg-dc-sunken" />;
  const tz = s?.timezone ?? "Asia/Kolkata";
  const stations = printers.data ?? [];
  const edit = Boolean(can.edit_events);
  if (stage === "live") return <Live eventId={d.id} stations={stations} tz={tz} now={now} edit={edit} initialReprint={reprint} />;
  if (stage === "closed" || stage === "cancelled") return <After eventId={d.id} cards={cards.data} s={s} tz={tz} now={now} />;
  return <Before eventId={d.id} cards={cards.data} stations={stations} tz={tz} edit={edit} />;
}

function Title({ title, subtitle, action }: { title: string; subtitle: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-1">
        <h2 className="dc-title-l text-dc-ink">{title}</h2>
        <p className="dc-small text-dc-text">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}

function stationState(p: Printer, time: (v: string) => string, before = false): { tone: TagTone; word: string; line: string } {
  if (p.online) return { tone: "good", word: "Online", line: `Online · prints for ${p.door?.name ?? "any door"}` };
  if (before && p.last_seen_at) return { tone: "good", word: `Tested ${time(p.last_seen_at)}`, line: `Connected at ${time(p.last_seen_at)} · prints for ${p.door?.name ?? "any door"}` };
  if (p.last_seen_at) return { tone: "warn", word: "Offline", line: `Offline since ${time(p.last_seen_at)} — its cards go to another station` };
  return { tone: "warn", word: "Not connected", line: "Not connected yet — open the station link on that laptop" };
}

/* ── Before (F11.1) ───────────────────────────────────────────────────── */

function Before({ eventId, cards: c, stations, tz, edit }: { eventId: number; cards: CardSummary; stations: Printer[]; tz: string; edit: boolean }) {
  const [record, setRecord] = React.useState<"record" | "preview">("record");
  const { time } = clocks(tz);
  const auto = c.settings.auto_print_badges;
  const ahead = c.by_role.filter((r) => r.printed > 0);
  const notYet = Math.max(0, c.registered - c.printed);
  const print = (role: string | null) => openPdf(batchPdfUrl(eventId, { scope: "not_printed", role, record: record === "record" }));
  return (
    <div className="flex flex-col gap-5">
      <Title title="ID cards" subtitle={auto ? "Cards print at the door on each guest’s first check-in. Print ahead only the ones you want ready." : "The door doesn’t print cards. Print them ahead here, or one at a time from a guest."} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <DcKpiCard compact label="With a ticket" value={n(c.registered)} caption="Each gets one card" />
        <DcKpiCard compact label="Printed ahead" value={n(c.printed)} caption={ahead.length ? ahead.map((r, i) => (i ? roleLabel(r.role).toLowerCase() : roleLabel(r.role))).join(" and ") : "None yet"} />
        <DcKpiCard compact label="Print at check-in" value={auto ? "On" : "Off"} caption={auto ? "The door prints the first card" : "Nothing prints at the door"} />
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-5">
          <DcPanel className="overflow-hidden">
            <DcPanelHeader eyebrow="Print ahead" meta={auto ? "Optional" : undefined} />
            <div className="flex flex-col gap-4 px-5 py-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="dc-small text-dc-text">Each card in the PDF is</span>
                <DcSegmented
                  label="Each card in the PDF is"
                  options={[
                    { value: "record", label: "Marked as printed" },
                    { value: "preview", label: "Preview only" },
                  ]}
                  value={record}
                  onChange={setRecord}
                />
              </div>
              {c.by_role.map((r) => {
                const left = Math.max(0, r.registered - r.printed);
                return (
                  <div key={r.role} className="flex items-center justify-between gap-3">
                    <span className="flex min-w-0 flex-col">
                      <span className="dc-body-medium text-dc-ink">{roleLabel(r.role)}</span>
                      <span className="dc-small text-dc-muted">
                        {n(r.printed)} of {n(r.registered)} printed
                      </span>
                    </span>
                    {r.registered && !left ? (
                      <DcTag tone="good">Done</DcTag>
                    ) : left ? (
                      <DcButton size="sm" disabled={!edit} onClick={() => print(r.role)}>
                        Print {n(left)}
                      </DcButton>
                    ) : null}
                  </div>
                );
              })}
              {c.by_role.filter((r) => r.registered > r.printed).length > 1 && notYet ? (
                <div className="flex items-center justify-between gap-3 border-t border-dc-line pt-4">
                  <span className="flex min-w-0 flex-col">
                    <span className="dc-body-medium text-dc-ink">Everyone not printed yet</span>
                    <span className="dc-small text-dc-muted">{n(notYet)} guests{auto ? " — most clubs let the door print these" : ""}</span>
                  </span>
                  <DcButton size="sm" disabled={!edit} onClick={() => print(null)}>
                    Print {n(notYet)}
                  </DcButton>
                </div>
              ) : null}
            </div>
          </DcPanel>
          <DcPanel className="overflow-hidden">
            <DcPanelHeader eyebrow="Print stations" meta={`${n(stations.length)} ${stations.length === 1 ? "laptop" : "laptops"}`} action="Add a station →" href={`${V2}/events/${eventId}/day/devices`} />
            {stations.length ? (
              <ul className="divide-y divide-dc-line">
                {stations.map((p) => {
                  const st = stationState(p, time, true);
                  return (
                    <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                      <span className="flex min-w-0 flex-col">
                        <span className="dc-body-medium text-dc-ink">{p.name}</span>
                        <span className="dc-small text-dc-muted">{st.line}</span>
                      </span>
                      <DcTag tone={st.tone}>{st.word}</DcTag>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="dc-small px-5 py-5 text-dc-muted">No print stations. Pair a laptop with a card printer in Devices{auto ? " — the door can’t print cards without one" : ""}.</p>
            )}
          </DcPanel>
        </div>
        <CardRules eventId={eventId} cards={c} edit={edit} />
      </div>
    </div>
  );
}

function CardRules({ eventId, cards: c, edit }: { eventId: number; cards: CardSummary; edit: boolean }) {
  const update = useUpdateCardSettings(eventId);
  const st = c.settings;
  const carries = c.preprinted_layers.filter((l) => st.preprinted_carries.includes(l.key)).map((l) => l.label);
  const policies = c.reprint_policies.map((p) => ({ value: p.key, label: p.label }));
  const busy = !edit || update.isPending;
  return (
    <DcPanel className="overflow-hidden">
      <DcPanelHeader eyebrow="Card set-up" action="Design →" href={`${V2}/events/${eventId}/setup/designs`} />
      <dl className="flex flex-col gap-3.5 px-5 py-4">
        <Fact term="Design" value={`v${c.design_version}`} />
        <div className="flex items-center justify-between gap-3">
          <dt className="dc-small text-dc-text">Print at first check-in</dt>
          <dd>
            <DcSwitch on={st.auto_print_badges} label="Print at first check-in" disabled={busy} onChange={(v) => update.mutate({ auto_print_badges: v })} />
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="dc-small text-dc-text">Second card</dt>
          <dd>
            {policies.length ? <DcSelect label="Who may print a second card" value={st.reprint_policy} options={policies} onChange={(v) => !busy && update.mutate({ reprint_policy: v as typeof st.reprint_policy })} /> : <span className="dc-small text-dc-ink">{st.reprint_policy}</span>}
          </dd>
        </div>
        <Fact term="Already on the blank" value={carries.length ? carries.join(", ") : "Nothing — every layer prints"} />
      </dl>
      <p className="dc-caption border-t border-dc-line px-5 py-3 text-dc-muted">{c.reprint_policies.find((p) => p.key === st.reprint_policy)?.note ?? "A second card follows this rule at the door and here."}</p>
    </DcPanel>
  );
}

function Fact({ term, value }: { term: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="dc-small text-dc-text">{term}</dt>
      <dd className="dc-small text-right text-dc-ink">{value}</dd>
    </div>
  );
}

/* ── Live (F11.2, F11.3) ──────────────────────────────────────────────── */

type Chip = "all" | "waiting" | "failed";
const STATUS: Record<PrintRequest["status"], { tone: TagTone; word: string }> = {
  queued: { tone: "neutral", word: "Waiting" },
  printing: { tone: "info", word: "Printing" },
  printed: { tone: "good", word: "Printed" },
  failed: { tone: "bad", word: "Didn’t print" },
  cancelled: { tone: "neutral", word: "Cancelled" },
};

function Live({ eventId, stations, tz, now, edit, initialReprint }: { eventId: number; stations: Printer[]; tz: string; now: number; edit: boolean; initialReprint: { id: string; name: string } | null }) {
  const queue = usePrintQueue(eventId, "all");
  const retry = useRetryPrintRequest(eventId);
  const [chip, setChip] = React.useState<Chip>("all");
  const [search, setSearch] = React.useState("");
  const [again, setAgain] = React.useState<{ id: string; name: string } | null>(initialReprint);
  const { time, when } = clocks(tz);
  const items = queue.data?.items ?? [];
  const waiting = items.filter((r) => r.status === "queued" || r.status === "printing");
  const failed = items.filter((r) => r.status === "failed");
  const printed = items.filter((r) => r.status === "printed").length;
  const shown = chip === "waiting" ? waiting : chip === "failed" ? failed : items;
  return (
    <div className="flex flex-col gap-5">
      {stations.length ? (
        <div className="grid gap-3 md:grid-cols-2">
          {stations.map((p) => {
            const st = stationState(p, time);
            const mine = waiting.filter((r) => (r.station ?? r.printer)?.id === p.id).length;
            return (
              <div key={p.id} className={cn("flex items-center justify-between gap-3 rounded-dc-lg border px-4 py-3", p.online ? "border-dc-line bg-dc-bg" : "border-dc-warn-line bg-dc-warn-bg")}>
                <span className="flex min-w-0 flex-col">
                  <span className="dc-body-medium text-dc-ink">{p.name}</span>
                  <span className="dc-caption text-dc-text">{p.online ? `Online · ${n(mine)} in its queue` : st.line}</span>
                </span>
                <DcTag tone={st.tone}>{st.word}</DcTag>
              </div>
            );
          })}
        </div>
      ) : null}
      <Title title="ID cards" subtitle={`${n(printed)} printed · ${n(waiting.length)} waiting${failed.length ? ` · ${n(failed.length)} didn’t print` : ""}`} />
      {edit ? <PrintOne eventId={eventId} value={search} onChange={setSearch} onRefused={setAgain} /> : null}
      <DcPanel className="overflow-hidden">
        <DcPanelHeader eyebrow="Live" meta="newest first" />
        <div className="flex flex-wrap gap-2 border-b border-dc-line px-5 py-3">
          {(
            [
              ["all", "All", items.length],
              ["waiting", "Waiting", waiting.length],
              ["failed", "Didn’t print", failed.length],
            ] as const
          ).map(([k, label, count]) => (
            <button key={k} type="button" aria-pressed={chip === k} onClick={() => setChip(k)} className={cn("dc-small-medium inline-flex h-8 items-center gap-1.5 rounded-full border px-3", chip === k ? "border-dc-accent-line bg-dc-accent text-dc-on-accent" : "border-dc-line bg-dc-bg text-dc-ink hover:border-dc-line-hover")}>
              {label}
              <span className="dc-mono text-[12px] opacity-70">{n(count)}</span>
            </button>
          ))}
        </div>
        {shown.length ? (
          <ul className="divide-y divide-dc-line">
            {shown.map((r) => (
              <li key={r.id} className="grid grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 px-5 py-3 md:grid-cols-[56px_minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,0.8fr)_130px_32px]">
                <span className="dc-mono text-dc-ink">{r.created_at ? when(r.created_at, now) : "—"}</span>
                <span className="dc-body min-w-0 truncate text-dc-ink">{r.name ?? "A guest"}</span>
                <span className="dc-small text-dc-text max-md:hidden">{r.error && r.status === "failed" ? r.error : r.source === "door" ? "At check-in" : r.source === "kiosk" ? "At a kiosk" : "By hand · from this page"}</span>
                <span className="dc-small text-dc-text max-md:hidden">{(r.station ?? r.printer)?.name ?? (r.door ? `Any station · ${r.door.name}` : "Next free station")}</span>
                <span className="max-md:col-start-3 max-md:row-start-1 md:justify-self-end">
                  <DcTag tone={STATUS[r.status].tone}>{STATUS[r.status].word}</DcTag>
                </span>
                {edit && r.registration_id ? (
                  <RowMenu
                    label={r.name ?? "this card"}
                    items={[
                      ...(r.status === "failed" ? [{ label: "Try again", onSelect: () => retry.mutate(r.id) }] : []),
                      { label: "Print another card…", onSelect: () => setAgain({ id: r.registration_id!, name: r.name ?? "This guest" }) },
                    ]}
                  />
                ) : (
                  <span className="max-md:hidden" />
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="dc-small px-5 py-6 text-dc-muted">{chip === "all" ? "Nothing has printed yet." : chip === "waiting" ? "Nothing is waiting." : "Every card printed."}</p>
        )}
      </DcPanel>
      {again ? <PrintAgain eventId={eventId} guest={again} stations={stations} onClose={() => setAgain(null)} /> : null}
    </div>
  );
}

function PrintOne({ eventId, value, onChange, onRefused }: { eventId: number; value: string; onChange: (v: string) => void; onRefused: (g: { id: string; name: string }) => void }) {
  const q = value.trim();
  const found = useRegistrations({ eventId, search: q || undefined, offset: 0, limit: 5 });
  const [busy, setBusy] = React.useState<string | null>(null);
  const send = async (id: string, name: string) => {
    setBusy(id);
    try {
      await createPrintRequest(eventId, { registration_id: id });
      toast.success(`${name}’s card is on its way`);
      onChange("");
    } catch (e) {
      if (e instanceof ApiError && e.errorCode === REPRINT_NOT_ALLOWED) onRefused({ id, name });
      else toast.error(e instanceof Error ? e.message : "It didn’t print");
    } finally {
      setBusy(null);
    }
  };
  const rows = q.length >= 2 ? (found.data?.items ?? []) : [];
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <DcSearchField value={value} onChange={onChange} placeholder="Print one guest’s card — name, email or ticket" label="Print one guest’s card" className="min-w-0 flex-1 sm:w-auto" />
        <span className="dc-small text-dc-muted max-sm:hidden">Goes to the first free station</span>
      </div>
      {rows.length ? (
        <ul className="divide-y divide-dc-line rounded-dc-lg border border-dc-line bg-dc-bg">
          {rows.map((g) => {
            const name = g.full_name || g.name || "Guest";
            return (
              <li key={g.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <span className="flex min-w-0 flex-col">
                  <span className="dc-body-medium truncate text-dc-ink">{name}</span>
                  <span className="dc-caption text-dc-muted">{[g.ticket_type_name, g.admission_no].filter(Boolean).join(" · ") || "Guest"}</span>
                </span>
                <DcButton size="sm" disabled={busy === g.id} onClick={() => void send(g.id, name)}>
                  {busy === g.id ? "Sending…" : "Print card"}
                </DcButton>
              </li>
            );
          })}
        </ul>
      ) : q.length >= 2 && found.data ? (
        <p className="dc-small text-dc-muted">Nobody matches “{q}”.</p>
      ) : null}
    </div>
  );
}

/** F11.3: a second card, past the event's rule, for someone allowed to override it. */
function PrintAgain({ eventId, guest, stations, onClose }: { eventId: number; guest: { id: string; name: string }; stations: Printer[]; onClose: () => void }) {
  const online = stations.filter((p) => p.online);
  const [station, setStation] = React.useState<string>(online[0]?.id ?? "");
  const [busy, setBusy] = React.useState(false);
  const go = async () => {
    setBusy(true);
    try {
      await createPrintRequest(eventId, { registration_id: guest.id, printer_id: station || null, override: true });
      toast.success(`Another card for ${guest.name} is on its way`);
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "It didn’t print");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet open onOpenChange={(o) => !o && !busy && onClose()}>
      <SheetContent className={cn(OVERLAY, "flex w-full flex-col gap-5 sm:max-w-[460px]")}>
        <SheetHeader>
          <SheetTitle>Print another card</SheetTitle>
          <SheetDescription>{guest.name} already has a card. A second one goes past the event’s rule; it’s logged as a second card.</SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-1.5 px-4">
          <span className="dc-small-medium text-dc-ink">Print on</span>
          <DcSelect
            label="Print on"
            className="w-full"
            value={station}
            options={[{ value: "", label: "The next free station" }, ...stations.map((p) => ({ value: p.id, label: `${p.name} · ${p.online ? "online" : "offline"}` }))]}
            onChange={(v) => setStation(String(v))}
          />
        </div>
        <div className="mx-4 rounded-dc-lg border border-dc-info-line bg-dc-link-soft px-4 py-3">
          <p className="dc-body-medium text-dc-ink">If the name is wrong</p>
          <p className="dc-small text-dc-text">Fix it on the guest first, so the new card is right.</p>
        </div>
        <SheetFooter className="mt-auto flex-row gap-2">
          <DcButton tone="accent" disabled={busy} onClick={() => void go()}>
            {busy ? "Sending…" : "Print again"}
          </DcButton>
          <DcButton tone="ghost" disabled={busy} onClick={onClose}>
            Cancel
          </DcButton>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

/* ── After (F11.4) ────────────────────────────────────────────────────── */

type JobChip = "all" | "checkin" | "batch" | "again";
const JOB_COLUMNS: CsvColumn<PrintJob>[] = [
  { header: "When", value: (j) => j.created_at },
  { header: "Guest", value: (j) => j.guest ?? "" },
  { header: "How", value: (j) => (j.overrode ? "Second card" : (SOURCE_LABEL[j.source] ?? j.source)) },
  { header: "Cards", value: (j) => String(j.cards) },
  { header: "Door", value: (j) => j.door ?? "" },
  { header: "Problem", value: (j) => j.error ?? "" },
];

function After({ eventId, cards: c, s, tz, now }: { eventId: number; cards: CardSummary; s: EventSummary | undefined; tz: string; now: number }) {
  const jobs = usePrintJobs(eventId);
  const [chip, setChip] = React.useState<JobChip>("all");
  const { when } = clocks(tz);
  const all = jobs.data ?? [];
  const sum = (xs: PrintJob[]) => xs.reduce((t, j) => t + j.cards, 0);
  const again = all.filter((j) => j.overrode);
  const checkin = all.filter((j) => !j.overrode && (j.source === "checkin" || j.source === "kiosk" || j.source === "walkup"));
  const batch = all.filter((j) => j.source === "batch");
  const shown = chip === "again" ? again : chip === "checkin" ? checkin : chip === "batch" ? batch : all;
  const failed = all.filter((j) => j.error);
  const byGuest = new Map<string, number>();
  for (const j of all) if (j.guest && j.source !== "batch") byGuest.set(j.guest, (byGuest.get(j.guest) ?? 0) + 1);
  const most = [...byGuest.entries()].sort((a, b) => b[1] - a[1])[0];
  return (
    <div className="flex flex-col gap-5">
      <Title
        title="ID cards"
        subtitle="Printing is closed · the log stays for your records"
        action={<DcButton onClick={() => downloadCsv(`id-cards-${eventId}.csv`, toCsv(all, JOB_COLUMNS))}>Download CSV</DcButton>}
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <DcKpiCard compact label="Card holders" value={n(s?.analytics.cards.holders ?? c.printed)} caption={`of ${n(s?.checked_in ?? c.registered)} who came`} />
        <DcKpiCard compact label="Second cards" value={n(sum(again))} caption={again.length ? "each one logged" : "none needed"} />
        <DcKpiCard compact label="All printed" value={n(sum(all))} caption={`${n(sum(checkin))} at check-in + ${n(sum(batch))} ahead${again.length ? ` + ${n(sum(again))} second` : ""}`} />
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <DcPanel className="overflow-hidden">
          <DcPanelHeader eyebrow="Every print" meta={n(all.length)} />
          <div className="flex flex-wrap gap-2 border-b border-dc-line px-5 py-3">
            {(
              [
                ["all", "All", all.length],
                ["checkin", "At check-in", checkin.length],
                ["batch", "Printed ahead", batch.length],
                ["again", "Second cards", again.length],
              ] as const
            ).map(([k, label, count]) => (
              <button key={k} type="button" aria-pressed={chip === k} onClick={() => setChip(k)} className={cn("dc-small-medium inline-flex h-8 items-center gap-1.5 rounded-full border px-3", chip === k ? "border-dc-accent-line bg-dc-accent text-dc-on-accent" : "border-dc-line bg-dc-bg text-dc-ink hover:border-dc-line-hover")}>
                {label}
                <span className="dc-mono text-[12px] opacity-70">{n(count)}</span>
              </button>
            ))}
          </div>
          {shown.length ? (
            <ul className="divide-y divide-dc-line">
              {shown.slice(0, 50).map((j) => (
                <li key={j.id} className="grid grid-cols-[56px_minmax(0,1fr)] items-center gap-x-3 gap-y-0.5 px-5 py-3 md:grid-cols-[64px_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,0.8fr)]">
                  <span className="dc-mono text-dc-ink">{when(j.created_at, now)}</span>
                  <span className="dc-body min-w-0 truncate text-dc-ink">{j.guest ?? (j.source === "batch" ? `${n(j.cards)} cards` : "A guest")}</span>
                  <span className={cn("dc-small max-md:col-start-2", j.error ? "text-dc-bad-ink" : "text-dc-text")}>{j.error ? `Didn’t print — ${j.error}` : j.overrode ? "Second card" : (SOURCE_LABEL[j.source] ?? j.source)}</span>
                  <span className="dc-small text-dc-text max-md:hidden">{j.door ?? (j.source === "batch" ? "Batch" : "—")}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="dc-small px-5 py-6 text-dc-muted">{jobs.isLoading ? "Loading…" : "Nothing here."}</p>
          )}
          {shown.length > 50 ? <p className="dc-caption border-t border-dc-line px-5 py-3 text-dc-muted">The latest 50 of {n(shown.length)} · the CSV has every one</p> : null}
        </DcPanel>
        <DcPanel className="overflow-hidden">
          <DcPanelHeader eyebrow="What the log says" />
          <div className="flex flex-col gap-4 px-5 py-4">
            <Insight title={batch.length ? "Printing ahead worked" : "Nothing was printed ahead"} body={batch.length ? `${n(sum(batch))} cards were ready before the door opened.` : "Every card printed at the door or by hand."} />
            <Insight title={failed.length ? `${n(failed.length)} ${failed.length === 1 ? "print" : "prints"} didn’t go through` : "Every print went through"} body={failed.length ? "Each is in the list with the station’s reason — keep a spare station ready next time." : "No station reported a problem."} />
            {most && most[1] >= 3 ? <Insight title={`${most[0]} needed ${n(most[1])} cards`} body="Each one is in the log as a second card." /> : null}
          </div>
        </DcPanel>
      </div>
    </div>
  );
}

function Insight({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="dc-body-medium text-dc-ink">{title}</span>
      <span className="dc-small text-dc-text">{body}</span>
    </div>
  );
}

function RowMenu({ label, items }: { label: string; items: { label: string; onSelect: () => void }[] }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-label={`More for ${label}`} className="grid size-8 place-items-center justify-self-end rounded-dc-img text-dc-text hover:bg-dc-sunken hover:text-dc-ink max-md:hidden">
          <MoreHorizontalIcon className="size-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[190px]">
        {items.map((it) => (
          <DropdownMenuItem key={it.label} onSelect={it.onSelect}>
            {it.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

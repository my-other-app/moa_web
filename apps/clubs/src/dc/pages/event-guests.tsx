"use client";

/**
 * Guests › Guest list (Figma F2.1–F2.6).
 *
 * Everyone with a ticket: filter chips that follow the event's stage (before:
 * not delivered, speakers; on the day: in the house / not in yet; after:
 * checked in / no-shows / given back), role and order, search by name, email,
 * phone or ticket, 50 to a page. Each row: who, institution, role, ticket
 * type and code, how the ticket went, and when they registered or whether
 * they're in. Rows can be picked for a message, an export, a new role or
 * removal. A row opens the guest panel beside the list (F2.6).
 *
 * All of it is the current registrations API. Registrations waiting for
 * review are on Review queue (the list holds confirmed guests only).
 *
 * Not in the product (PARITY G67–G69): a walk-up mark on a guest, the
 * check-in time on the list, issuing one guest's certificate from here.
 *
 * A paid or full event adds Waitlist and Refunded views and a refund from a
 * guest's row (F26, event-guests-money.tsx).
 */

import * as React from "react";
import { ArrowLeftIcon, AwardIcon, CheckIcon, ChevronRightIcon, DownloadIcon, MoreHorizontalIcon, SearchIcon, SendIcon, UserPlusIcon, UsersIcon, XIcon, PanelRightCloseIcon } from "lucide-react";
import { useListParams } from "@moa/app-kit";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  cn,
  toast,
} from "@moa/ui";

import { useAccess } from "@/features/access";
import type { EventSummary } from "@/features/console";
import { sendMessage } from "@/features/emails";
import type { EventDetail } from "@/features/events";
import { MessageGuestDialog, useGuestProfile, type GuestProfileData } from "@/features/people";
import {
  AttendeeFormDialog,
  useGuestCounts,
  GUEST_SORTS,
  REGISTRATION_ROLES,
  addAttendee,
  eventFieldSchema,
  exportUrl,
  markAttendance,
  removeRegistration,
  setRegistrationRole,
  useMarkAttendance,
  useMissingCount,
  useRegistration,
  useRegistrations,
  type EventField,
  type Registration,
  type RegistrationQuery,
  type RegistrationRole,
} from "@/features/registrations";
import { useRequestCounts } from "@/features/requests";
import { useDeliverySummary, useDeliveryTally, verdictOf } from "@/features/deliveries";
import { useGivenBack } from "@/features/ticket-cancel";
import { useQueryClient } from "@tanstack/react-query";
import { qk } from "@moa/api";

import { DcEventHeader, dayLabel, stageOf, useDcEvent, type StageKey } from "../event/event-frame";
import { V2 } from "../shell/nav";
import { useDcPage } from "../shell/dc-shell";
import { useArrived, DcField, dcInput, DcAvatar, DcButton, DcCheckbox, DcChip, DcDataBar, DcPanel, DcSelect, DcTag, type TagTone, DcErrorState, DcEmptyInset, DcSkeletonPage, useIsClient } from "@moa/dc";
import { RefundSheet, RefundedView, UndoToast, WaitlistView, addPlacesHref, useGuestPayments, useUndoableRefund, useWaitlistCount } from "./event-guests-money";

const n = (v: number) => v.toLocaleString("en-IN");
const ROLE: Record<RegistrationRole, string> = { attendee: "Attendee", speaker: "Speaker", staff: "Staff" };
const ROLE_OPTIONS = [{ value: "", label: "All roles" }, ...REGISTRATION_ROLES.map((r) => ({ value: r, label: r === "staff" ? "Staff" : `${ROLE[r]}s` }))] as const;
const SORT_OPTIONS = GUEST_SORTS.map((s) => ({ value: s.value as string, label: s.label }));
const PAGER_BTN = "grid size-9 place-items-center rounded-dc-img border border-dc-line bg-dc-bg text-dc-muted transition-colors hover:text-dc-ink aria-disabled:cursor-default aria-disabled:hover:text-dc-muted focus-visible:outline-2 focus-visible:outline-dc-link";
const PAGE_SIZES = [25, 50, 100].map((v) => ({ value: v, label: `${v} per page` }));
const nameOf = (r: Registration) => r.full_name || r.name || r.user?.full_name || "Unknown";
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "?";
const dayTime = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
const dayFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
function registeredText(iso: string | null | undefined, now: number) {
  if (!iso) return "—";
  const d = new Date(iso);
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  if (d.getTime() >= start.getTime()) return `Today ${dayTime.format(d)}`;
  if (d.getTime() >= start.getTime() - 86_400_000) return "Yesterday";
  return dayFmt.format(d);
}

/** How the ticket went, as one tag: bounced or not delivered first, then the latest send's word. */
function ticketTag(r: Registration): { label: string; tone: TagTone } {
  if (r.ticket_revoked_at) return { label: "Revoked", tone: "neutral" };
  if (r.email_bounced_at) return { label: "Bounced", tone: "bad" };
  const sends = r.ticket_deliveries;
  if (!sends.length) return { label: "Not sent", tone: "neutral" };
  const best = sends.find((d) => d.outcome === "read") ?? sends.find((d) => d.outcome === "delivered") ?? sends[0]!;
  const v = verdictOf(best);
  const tone: TagTone = v.tone === "success" ? "info" : v.tone === "destructive" ? "bad" : v.tone === "warning" ? "warn" : v.tone === "info" ? "info" : "neutral";
  return { label: v.label, tone };
}

const EMPTY: Set<string> = new Set();

type Filter = "all" | "nd" | "speakers" | "in" | "out" | "walkups" | "missing" | "given" | "waitlist" | "refunded";
const FILTER_KEYS = ["f", "role", "q", "sort", "page"];

function queryOf(f: Filter): Partial<RegistrationQuery> {
  switch (f) {
    case "nd":
      return { delivery: "not_delivered" };
    case "speakers":
      return { role: "speaker" };
    case "in":
      return { isAttended: true };
    case "out":
      return { isAttended: false };
    case "walkups":
      return { walkUp: true };
    case "missing":
      return { missing: "1" };
    default:
      return {};
  }
}

export function DcEventGuests({ eventId, open, picked, refund }: { eventId: number; open?: string; picked?: string[]; refund?: string }) {
  const { detail, summary } = useDcEvent(eventId);
  const client = useIsClient();
  const [now] = React.useState(() => Date.now());
  const d = detail.data;
  const counts = useRequestCounts(eventId);
  const pending = counts.data?.counts.pending ?? 0;
  useDcPage({
    crumbs: [{ label: "Events", href: `${V2}/events` }, { label: d?.name ?? "Event", href: `${V2}/events/${eventId}` }, { label: "Guest list" }],
    eventId,
    counts: { ...(summary.data?.registered ? { "Guest list": summary.data.registered } : {}), ...(pending ? { "Review queue": pending } : {}) },
  });
  if (detail.isError) return <DcErrorState onRetry={() => detail.refetch()} />;
  if (!d || !client) return <DcSkeletonPage />;
  const stage = stageOf(d, summary.data);
  return (
    <Body head={<DcEventHeader detail={d} summary={summary.data} stage={stage} now={now} />} detail={d} summary={summary.data} stage={stage} now={now} pending={pending} initialOpen={open ?? null} initialPicked={picked} initialRefund={refund ?? null} />
  );
}

function Body({ head, detail: d, summary, stage, now, pending, initialOpen, initialPicked, initialRefund }: { head: React.ReactNode; detail: EventDetail; summary?: EventSummary; stage: StageKey; now: number; pending: number; initialOpen: string | null; initialPicked?: string[]; initialRefund: string | null }) {
  const eventId = d.id;
  const params = useListParams({ pageSize: 50 });
  const { can } = useAccess();
  const day = stage === "live";
  const after = stage === "closed";
  // BATCH6 E4 (waits on deploy): a server that counts walk-ups can filter by them; Figma's day chips end with Walk-ups.
  const walkUps = useGuestCounts(eventId, day || after).data?.walk_ups ?? null;
  const chips: { key: Filter; label: string }[] = day
    ? [
        { key: "all", label: "Everyone" },
        { key: "in", label: "In the house" },
        { key: "out", label: "Not in yet" },
        walkUps !== null ? { key: "walkups", label: "Walk-ups" } : { key: "nd", label: "Not delivered" },
      ]
    : after
      ? [
          { key: "all", label: "Everyone" },
          { key: "in", label: "Checked in" },
          { key: "out", label: "No-shows" },
          { key: "nd", label: "Not delivered" },
          { key: "given", label: "Given back" },
        ]
      : [
          { key: "all", label: "Everyone" },
          { key: "nd", label: "Not delivered" },
          { key: "speakers", label: "Speakers" },
        ];
  // F2.1's order: Everyone · Waiting for review (the review queue) · Not delivered · Speakers.
  const reviewChip = !day && !after && pending > 0;
  const missingN = useMissingCount(eventId, true).data ?? 0;
  if (missingN > 0 || params.param("f") === "missing") chips.push({ key: "missing", label: "Missing answers" });
  const waitN = useWaitlistCount(eventId, !after);
  if (waitN != null) chips.splice(1, 0, { key: "waitlist", label: "Waitlist" });
  const money = useGuestPayments(eventId, Boolean(can.money));
  if (money.refunded.length || params.param("f") === "refunded") chips.push({ key: "refunded", label: "Refunded" });
  const refund = useUndoableRefund(eventId, d.slug ?? "");
  const raw = (params.param("f") ?? "all") as Filter;
  const filter: Filter = chips.some((c) => c.key === raw) ? raw : "all";
  const roleParam = params.param("role") as RegistrationRole | undefined;
  const role = roleParam && REGISTRATION_ROLES.includes(roleParam) ? roleParam : undefined;
  const sortParam = params.param("sort");
  const sort = sortParam && GUEST_SORTS.some((s) => s.value === sortParam) ? sortParam : undefined;

  const base: RegistrationQuery = { eventId, offset: params.offset, limit: params.pageSize, search: params.search || undefined, role, sort };
  const list = useRegistrations({ ...base, ...queryOf(filter), ...(filter === "speakers" && role ? { role } : {}) });
  const other = filter === "given" || filter === "waitlist" || filter === "refunded";
  const rows = other ? [] : (list.data?.items ?? []);
  const arrived = useArrived(
    rows.map((r) => r.id),
    JSON.stringify([base, filter])
  );
  const total = list.data?.total ?? 0;
  const everyone = useCount(eventId, {});
  const inHouse = useCount(eventId, { isAttended: true }, day || after);
  const notDelivered = useCount(eventId, { delivery: "not_delivered" });
  const speakers = useCount(eventId, { role: "speaker" }, !day && !after);
  const given = useGivenBack(eventId);
  const delivery = useDeliverySummary(eventId, "ticket");
  // F2.4/F2.5: on and after the day the tickets strip says what arrived: "388 delivered · 1 bounced" (the delivery log's ticket tally).
  const ticketTally = useDeliveryTally(eventId, "ticket");

  // What's picked belongs to one view of the list: another filter, search, role or page starts empty.
  const view = JSON.stringify([filter, params.search, role, params.page, sort]);
  const [picks, setPicks] = React.useState<{ view: string; ids: Set<string> }>(() => ({ view, ids: new Set(initialPicked ?? []) }));
  const selected = picks.view === view ? picks.ids : EMPTY;
  const setSelected = (next: Set<string> | ((s: Set<string>) => Set<string>)) => setPicks((p) => ({ view, ids: typeof next === "function" ? next(p.view === view ? p.ids : EMPTY) : next }));
  const [openId, setOpenId] = React.useState<string | null>(initialOpen);
  const [refundId, setRefundId] = React.useState<string | null>(initialRefund);
  const [dialog, setDialog] = React.useState<null | { kind: "edit"; id: string } | { kind: "message"; ids: string[] } | { kind: "remove"; ids: string[] } | { kind: "walkup"; name: string } | { kind: "add" }>(null);
  // The search applies as they type, a beat after the last key.
  const { searchInput, commitSearch } = params;
  React.useEffect(() => {
    const t = window.setTimeout(() => commitSearch(searchInput), 350);
    return () => window.clearTimeout(t);
  }, [searchInput, commitSearch]);

  const fields: EventField[] = React.useMemo(() => {
    const raw = (d as { additional_details?: unknown }).additional_details;
    return Array.isArray(raw) ? raw.flatMap((f) => { const p = eventFieldSchema.safeParse(f); return p.success ? [p.data] : []; }) : [];
  }, [d]);

  const countOf = (k: Filter): number | null =>
    k === "all" ? everyone : k === "in" ? inHouse : k === "out" ? (everyone != null && inHouse != null ? everyone - inHouse : null) : k === "nd" ? notDelivered : k === "walkups" ? walkUps : k === "missing" ? missingN : k === "given" ? (given.data?.length ?? null) : k === "waitlist" ? waitN : k === "refunded" ? money.refunded.length : k === "speakers" ? (filter === "speakers" ? total : speakers) : null;

  const registered = everyone ?? 0;
  const subtitle = (() => {
    if (registered === 0 && !params.search) return d.reg_enddate ? `No registrations yet · registrations open until ${dayLabel(d.reg_enddate)}` : "No registrations yet";
    if (day) return `${n(registered)} confirmed · ${n(inHouse ?? 0)} in the house${params.search ? ` · searching “${params.search}”` : ` · ${n(Math.max(0, registered - (inHouse ?? 0)))} not in yet · updates every 15 s`}`;
    // F2.5: no-shows picked → say what the selection is for.
    if (after && filter === "out" && selected.size) return `${n(total)} no-shows · ${n(selected.size)} selected — send them the recording and next event`;
    if (after) return `${n(registered)} guests · ${n(inHouse ?? 0)} checked in · ${n(Math.max(0, registered - (inHouse ?? 0)))} no-shows${given.data?.length ? ` · ${n(given.data.length)} gave their ticket back` : ""}`;
    // F2.1: "182 registered · 141 confirmed · 41 waiting for review" (registered = confirmed + still under review).
    return pending ? `${n(registered + pending)} registered · ${n(registered)} confirmed · ${n(pending)} waiting for review` : `${n(registered)} registered${notDelivered ? ` · ${n(notDelivered)} not delivered` : ""}`;
  })();

  const pageIds = rows.map((r) => r.id);
  const allOnPage = pageIds.length > 0 && pageIds.every((id) => selected.has(id));
  const pick = (id: string, on: boolean) =>
    setSelected((s) => {
      const next = new Set(s);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  const picked = rows.filter((r) => selected.has(r.id));
  const refundRow = refundId ? rows.find((r) => r.id === refundId) : undefined;
  const refundPay = refundId ? money.byGuest?.get(refundId) : undefined;
  const panel = openId !== null;
  const pages = Math.max(1, Math.ceil(total / params.pageSize));
  const empty = registered === 0 && !params.search && filter === "all" && !role && list.isSuccess;

  return (
    // F2.6: the guest panel is a 400-wide column the full height of the page, beside the event header too;
    // it bleeds over the content's padding (pt-5 pr-7 pb-8) so the line runs top to bottom.
    <div className={cn("grid gap-5", panel && "xl:-mt-5 xl:-mr-7 xl:-mb-8 xl:grid-cols-[minmax(0,1fr)_400px] xl:gap-0")}>
      <div className={cn("flex min-w-0 flex-col gap-5", panel && "xl:pt-5 xl:pr-7 xl:pb-8")}>
        {head}
        {/* Figma page header (220:7856): 50 tall, the actions centred on it, 16 apart. */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <h2 className="dc-title-l text-dc-ink">Guest list</h2>
            <p className="dc-small text-dc-text">{subtitle}</p>
          </div>
          <div className="flex items-center gap-4">
            {filter === "waitlist" && can.edit_events ? <DcButton size="sm" href={addPlacesHref(eventId)}>Add places</DcButton> : null}
            {can.exports ? (
              <DcButton size="sm" icon={DownloadIcon} href={exportUrl(eventId, filter === "in" ? { isAttended: true } : filter === "out" ? { isAttended: false } : {})}>
                Export
              </DcButton>
            ) : null}
            <PageMenu eventId={eventId} canEdit={Boolean(can.edit_events)} onAdd={() => setDialog({ kind: "add" })} />
          </div>
        </div>

        {empty ? (
          // Figma F2.2: the table's solid 1px frame (radius 16) holds App Empty State.
          <div className="rounded-dc-xl border border-dc-line">
            <DcEmptyInset
              icon={UsersIcon}
              title="No guests yet"
              body="Guests appear here as they register. Share the link, import a list from a sheet, or add people by hand."
              actions={
                can.edit_events ? (
                  <>
                    <DcButton href={`/events/${eventId}/attendees`}>Import a list</DcButton>
                    <DcButton tone="ghost" onClick={() => setDialog({ kind: "add" })}>
                      Add a guest
                    </DcButton>
                  </>
                ) : undefined
              }
            />
          </div>
        ) : (
          <>
            <StatusBar eventId={eventId} day={day || after} live={day && !params.search ? { registered, inHouse: inHouse ?? 0, last15: summary?.analytics.arrivals.at(-1)?.admits ?? null, phones: summary?.door_phones ?? null } : null} notDelivered={notDelivered} delivery={delivery.data ?? null} tally={day || after ? (ticketTally.data ?? null) : null} />

            {/* Figma toolbar (220:7868): chips and selects, then the search 10px under them. */}
            {/* With the guest panel open (F2.6) the selects go and the search joins the chips' last row. */}
            <div className={cn("flex flex-col gap-2.5", panel && "xl:flex-row xl:flex-wrap xl:items-center xl:gap-x-2")}>
              <div className={cn("flex flex-wrap items-center gap-2", panel && "xl:contents")}>
                {chips.flatMap((c, i) => {
                  const on = filter === c.key;
                  const count = countOf(c.key);
                  const chip = (
                    <DcChip
                      key={c.key}
                      on={on}
                      label={c.label}
                      count={count != null ? n(count) : undefined}
                      onClick={() => {
                        params.setParam("f", c.key === "all" ? undefined : c.key);
                        if (params.page !== 1) params.setPage(1);
                      }}
                    />
                  );
                  return i === 0 && reviewChip ? [chip, <DcChip key="review" on={false} href={`${V2}/events/${eventId}/guests/review`} label="Waiting for review" count={n(pending)} />] : [chip];
                })}
                <span className="flex-1" />
                {other ? null : (
                  <>
                    <DcSelect label="Role" value={role ?? ""} options={ROLE_OPTIONS} onChange={(v) => params.setParam("role", v || undefined)} className={cn("w-[150px]", panel && "xl:hidden")} />
                    <DcSelect label="Order" value={sort ?? ""} options={SORT_OPTIONS} onChange={(v) => params.setParam("sort", v || undefined)} className={cn("w-[150px]", panel && "xl:hidden")} />
                  </>
                )}
              </div>

              {/* Figma App Search Field (161:11922): sunken pill, --dc-line edge, 250 wide; focused (F2.4) on the page colour with a 1.5px --dc-link edge and no clear button. */}
              <label className={cn("group flex h-9 w-full max-w-[250px] items-center gap-2 rounded-dc-2xl border border-dc-line bg-dc-sunken px-3 focus-within:border-dc-link-blue focus-within:bg-dc-bg focus-within:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--dc-link)_50%,transparent)]", other && "hidden")}>
                <SearchIcon className="size-4 shrink-0 text-dc-muted" strokeWidth={1.75} aria-hidden="true" />
                <span className="sr-only">Search guests</span>
                <input
                  value={params.searchInput}
                  onChange={(e) => params.setSearchInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") params.commitSearch(params.searchInput);
                    if (e.key === "Escape") params.reset();
                  }}
                  onBlur={() => params.commitSearch(params.searchInput)}
                  placeholder="Name, email, phone or ticket"
                  className="dc-body min-w-0 flex-1 bg-transparent text-dc-ink outline-none placeholder:text-dc-muted"
                />
                {params.searchInput ? (
                  <button type="button" onClick={() => params.reset()} aria-label="Clear search" className="text-dc-muted group-focus-within:hidden hover:text-dc-ink">
                    <XIcon className="size-4" />
                  </button>
                ) : null}
              </label>
            </div>

            {filter === "given" ? (
              <GivenBack eventId={eventId} />
            ) : filter === "waitlist" ? (
              <WaitlistView eventId={eventId} canEdit={Boolean(can.edit_events)} />
            ) : filter === "refunded" ? (
              <RefundedView rows={money.refunded} pending={refund.pending} />
            ) : list.isError ? (
              <DcErrorState onRetry={() => list.refetch()} />
            ) : (
              <DcPanel className="overflow-hidden">
                {picked.length ? (
                  <BulkBar
                    rows={picked}
                    after={after}
                    filter={filter}
                    canEdit={Boolean(can.edit_events)}
                    canExport={Boolean(can.exports)}
                    onClear={() => setSelected(new Set())}
                    onMessage={() => setDialog({ kind: "message", ids: picked.map((r) => r.id) })}
                    onRemove={() => setDialog({ kind: "remove", ids: picked.map((r) => r.id) })}
                    eventId={eventId}
                    eventName={d.name}
                  />
                ) : null}
                <table className={cn("w-full table-fixed border-collapse", panel && "xl:w-[776px] xl:max-w-none")}>
                  <thead className="border-b border-dc-line bg-dc-sunken max-md:hidden">
                    <tr className="dc-eyebrow text-left text-dc-muted">
                      <th className="w-[46px] py-2.5 pl-4">
                        <Check on={allOnPage} some={!allOnPage && pageIds.some((id) => selected.has(id))} label="Pick everyone on this page" onChange={(v) => setSelected(v ? new Set(pageIds) : new Set())} />
                      </th>
                      <th className="py-2.5 pr-3 font-normal">Guest</th>
                      {/* F2.6 (owner, 10 Dec: "exactly as Figma"): with the panel open the head reads Ticket · Check-in, 20px left of
                          the columns below; the open guest's row carries ticket + delivery there, every other row institution · role · ticket,
                          the table running on under the panel's edge. */}
                      <th className={cn("w-[162px] py-2.5 pr-3 font-normal", !panel && "max-xl:hidden")}>{panel ? <span className="relative -left-5">Ticket</span> : "Institution"}</th>
                      <th className={cn("w-[92px] py-2.5 pr-3 font-normal", !panel && "max-lg:hidden")}>{panel ? <span className="relative -left-5 whitespace-nowrap">{day || after ? "Check-in" : "Registered"}</span> : "Role"}</th>
                      <th className="w-[162px] py-2.5 pr-3 font-normal max-lg:hidden">{panel ? null : "Ticket"}</th>
                      <th className={cn("w-[104px] py-2.5 pr-3 font-normal", panel && "hidden")}>{day || after ? "Delivery" : "Ticket sent"}</th>
                      <th className={cn("w-[116px] py-2.5 pr-3 font-normal", panel && "hidden")}>{day || after ? "Check-in" : "Registered"}</th>
                      <th className="w-[42px] py-2.5" aria-label="Actions" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-dc-line">
                    {list.isPending
                      ? Array.from({ length: 6 }, (_, i) => (
                          <tr key={i}>
                            <td colSpan={8} className="px-4 py-3">
                              <div className="h-9 animate-pulse rounded-dc bg-dc-sunken" />
                            </td>
                          </tr>
                        ))
                      : rows.map((r) => (
                          <GuestRow
                            key={r.id}
                            arrived={arrived.has(String(r.id))}
                            eventId={eventId}
                            row={r}
                            now={now}
                            day={day}
                            after={after}
                            panel={panel}
                            open={openId === r.id}
                            picked={selected.has(r.id)}
                            canEdit={Boolean(can.edit_events)}
                            onPick={(v) => pick(r.id, v)}
                            onOpen={() => setOpenId(openId === r.id ? null : r.id)}
                            onEdit={() => setDialog({ kind: "edit", id: r.id })}
                            onMessage={() => setDialog({ kind: "message", ids: [r.id] })}
                            onRemove={() => setDialog({ kind: "remove", ids: [r.id] })}
                            onRefund={money.byGuest?.has(r.id) && can.money ? () => setRefundId(r.id) : undefined}
                          />
                        ))}
                  </tbody>
                </table>
                {list.isSuccess && rows.length === 0 ? (
                  <NoMatch
                    search={params.search}
                    day={day}
                    canEdit={Boolean(can.edit_events)}
                    onClear={() => {
                      params.reset();
                      params.clearParams(FILTER_KEYS);
                    }}
                    onWalkUp={() => setDialog({ kind: "walkup", name: params.search })}
                  />
                ) : null}
                {total > 0 ? (
                  <footer className="flex flex-wrap items-center gap-3 border-t border-dc-line px-4 py-3">
                    <span className="dc-mono flex-1 text-[12px] text-dc-muted">
                      {n(params.offset + 1)}–{n(Math.min(params.offset + params.pageSize, total))} of {n(total)} guests
                    </span>
                    <DcSelect label="Per page" value={params.pageSize} options={PAGE_SIZES} onChange={(v) => params.setPageSize(v)} className="w-[150px] max-sm:hidden" />
                    {/* Figma F2.6: two 36px outlined squares, a left arrow and a right chevron in the muted grey; the end of the list does not fade them. */}
                    <button type="button" className={PAGER_BTN} aria-label="Previous page" aria-disabled={params.page <= 1} onClick={() => params.page > 1 && params.setPage(params.page - 1)}>
                      <ArrowLeftIcon className="size-4" strokeWidth={1.75} aria-hidden="true" />
                    </button>
                    <button type="button" className={PAGER_BTN} aria-label="Next page" aria-disabled={params.page >= pages} onClick={() => params.page < pages && params.setPage(params.page + 1)}>
                      <ChevronRightIcon className="size-4" strokeWidth={1.75} aria-hidden="true" />
                    </button>
                    <span className="dc-mono text-[12px] text-dc-muted">
                      {params.page} / {pages}
                    </span>
                  </footer>
                ) : null}
              </DcPanel>
            )}
          </>
        )}
      </div>

      {panel ? <GuestPanel eventId={eventId} id={openId!} onClose={() => setOpenId(null)} onMessage={() => setDialog({ kind: "message", ids: [openId!] })} /> : null}

      {dialog?.kind === "edit" ? <EditGuest eventId={eventId} id={dialog.id} fields={fields} onClose={() => setDialog(null)} /> : null}
      <AttendeeFormDialog eventId={eventId} fields={fields} existing={null} open={dialog?.kind === "add"} onOpenChange={(o) => !o && setDialog(null)} />
      {dialog?.kind === "message" ? <MessageDialog eventId={eventId} ids={dialog.ids} rows={rows} onClose={() => setDialog(null)} onSent={() => setSelected(new Set())} /> : null}
      {dialog?.kind === "remove" ? <RemoveDialog eventId={eventId} slug={d.slug ?? ""} rows={rows.filter((r) => dialog.ids.includes(r.id))} onClose={() => setDialog(null)} onDone={() => setSelected(new Set())} /> : null}
      {refundRow && refundPay ? (
        <RefundSheet
          eventId={eventId}
          payment={refundPay}
          ticketType={refundRow.ticket_type_name ?? null}
          ticketCode={refundRow.ticket_id ?? null}
          onClose={() => setRefundId(null)}
          onStart={(o) => {
            refund.start(refundPay, o);
            setRefundId(null);
          }}
        />
      ) : null}
      {refund.pending ? <UndoToast pending={refund.pending} secondsLeft={refund.secondsLeft} onUndo={refund.undo} /> : null}
      {dialog?.kind === "walkup" ? <WalkUpDialog eventId={eventId} name={dialog.name} onClose={() => setDialog(null)} /> : null}
    </div>
  );
}

/** A count for a chip: the list's total for one row. */
function useCount(eventId: number, q: Partial<RegistrationQuery>, enabled = true): number | null {
  const r = useRegistrations({ eventId, offset: 0, limit: 1, ...q });
  return enabled ? (r.data?.total ?? null) : null;
}

// ─── The bar above the chips ─────────────────────────────────────────────

function StatusBar({ eventId, day, live, notDelivered, delivery, tally }: { tally: { delivered: number; bounced: number; complained: number } | null; eventId: number; day: boolean; live: { registered: number; inHouse: number; last15: number | null; phones: number | null } | null; notDelivered: number | null; delivery: { registrations: number; channels: { channel: string; sent: number; failed: number; pending: number; unsent: number }[] } | null }) {
  // F2.3: on the day the strip counts the house; F2.4 (searching at the desk) and after the day it is the tickets again.
  if (live) {
    const share = live.registered ? Math.min(1, live.inHouse / live.registered) : 0;
    return (
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 rounded-dc-lg bg-dc-sunken px-4 py-3">
        <span className="dc-eyebrow text-dc-muted">Live</span>
        <DcDataBar share={share} track="muted" thin className="w-[220px] max-sm:w-full" />
        <span className="dc-small min-w-0 flex-1 text-dc-ink">{[`${n(live.inHouse)} of ${n(live.registered)} in`, live.last15 != null ? `${n(live.last15)} in the last 15 minutes` : null, live.phones ? `door mode on ${n(live.phones)} ${live.phones === 1 ? "phone" : "phones"}` : null].filter(Boolean).join(" · ")}</span>
        <a href={`${V2}/events/${eventId}/day`} className="dc-small-medium text-dc-link hover:underline">
          Door →
        </a>
      </div>
    );
  }
  if (!delivery) return null;
  const email = delivery.channels.find((c) => c.channel === "email");
  const total = delivery.registrations;
  const sent = email?.sent ?? 0;
  const share = total ? Math.min(100, (sent / total) * 100) : 0;
  // F2.1: "141 of 141 confirmed guests sent their ticket · 3 not delivered" (the count the Not delivered chip shows).
  const bounced = tally ? tally.bounced + tally.complained : 0;
  const words = [
    day ? `${n(sent)} of ${n(total)} sent` : `${n(sent)} of ${n(total)} confirmed guests sent their ticket`,
    email?.pending ? `${n(email.pending)} sending` : null,
    ...(tally ? [`${n(tally.delivered)} delivered`, bounced ? `${n(bounced)} bounced` : null] : [notDelivered ? `${n(notDelivered)} not delivered` : null]),
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 rounded-dc-lg bg-dc-sunken px-4 py-3">
      <span className="dc-eyebrow text-dc-muted">Tickets</span>
      {/* Figma "delivery" strip (220:7862): the 6px Data Bar, teal on the chart-muted track. */}
      <DcDataBar share={share / 100} track="muted" thin className="w-[220px] max-sm:w-full" />
      <span className="dc-small min-w-0 flex-1 text-dc-ink">{words}</span>
      <a href={`${V2}/events/${eventId}/messages/log`} className="dc-small-medium text-dc-link hover:underline">
        Delivery log →
      </a>
    </div>
  );
}

// ─── A row ───────────────────────────────────────────────────────────────

function Check({ on, some, label, onChange }: { on: boolean; some?: boolean; label: string; onChange: (v: boolean) => void }) {
  return <DcCheckbox checked={on} indeterminate={some} aria-label={label} onChange={(e) => onChange(e.target.checked)} onClick={(e) => e.stopPropagation()} />;
}

function GuestRow({
  eventId,
  row: r,
  now,
  day,
  after,
  panel,
  open,
  picked,
  canEdit,
  onPick,
  onOpen,
  onEdit,
  onMessage,
  onRemove,
  onRefund,
  arrived,
}: {
  arrived?: boolean;
  eventId: number;
  row: Registration;
  now: number;
  day: boolean;
  after: boolean;
  panel: boolean;
  open: boolean;
  picked: boolean;
  canEdit: boolean;
  onPick: (v: boolean) => void;
  onOpen: () => void;
  onEdit: () => void;
  onMessage: () => void;
  onRemove: () => void;
  onRefund?: () => void;
}) {
  const name = nameOf(r);
  const tag = ticketTag(r);
  const mark = useMarkAttendance(eventId);
  const setRole = useRoleChange(eventId);
  // Figma F2.3: "In · 10:09" with the time they came in (attended_on), in a 24px slot like the delivery tag.
  const checkIn = r.is_attended ? (
    <DcTag tone="good" size="sm">
      {r.attended_on ? `In · ${dayTime.format(new Date(r.attended_on))}` : "In"}
    </DcTag>
  ) : after ? (
    <DcTag tone="neutral" size="sm">
      No-show
    </DcTag>
  ) : canEdit ? (
    <DcButton size="sm" icon={CheckIcon} disabled={mark.isPending || !!r.ticket_revoked_at} onClick={(e) => (e.stopPropagation(), mark.mutate(r.id))}>
      Check in
    </DcButton>
  ) : (
    <DcTag tone="neutral" size="sm">
      Not in
    </DcTag>
  );
  // Figma's ticket frame is 30 tall with its code hanging 6px below; centred the same way here.
  const ticketCell = (
    <span className="flex h-[30px] min-w-0 flex-col gap-0.5 [&>*]:shrink-0">
      <span className="dc-small truncate text-dc-ink">{r.ticket_type_name || "Ticket"}</span>
      <span className="dc-mono truncate text-[12px] text-dc-muted">{r.ticket_id || "—"}</span>
    </span>
  );
  // Figma row (412:90356): the tag and the time hang from the top of a 24px slot centred in the row.
  const tagCell = (
    <span className="flex h-6 items-start">
      <DcTag tone={tag.tone} size="sm">
        {tag.label}
      </DcTag>
    </span>
  );
  return (
    <tr onClick={onOpen} className={cn(arrived && "dc-arrived", "cursor-pointer align-middle transition-colors max-md:flex max-md:flex-wrap max-md:items-center max-md:gap-x-3 max-md:px-4 max-md:py-3", picked ? "bg-dc-accent-soft" : open ? "bg-dc-sunken" : "hover:bg-dc-subtle")}>
      <td className="py-3 pl-4 max-md:p-0">
        <Check on={picked} label={`Pick ${name}`} onChange={onPick} />
      </td>
      {/* F2.6: rows sit on Figma's 60.14px pitch: 59 + the line, the open one 60 (its lines land within 1px of Figma's 554…975). */}
      <td className={cn("min-w-0 py-3 pr-3 max-md:flex-1 max-md:p-0", panel && (open ? "xl:py-[12px]" : "xl:py-[11.57px]"))}>
        <span className="flex min-w-0 items-center gap-2.5">
          <DcAvatar text={initials(name)} />
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="dc-small-medium truncate text-dc-ink">{name}</span>
            <span className="dc-mono truncate text-[12px] text-dc-muted">{r.email || r.phone || "—"}</span>
          </span>
        </span>
      </td>
      {panel && open ? (
        <>
          <td className="py-3 pr-3">{ticketCell}</td>
          <td className="overflow-visible py-3 pr-3">{tagCell}</td>
          <td className="max-lg:hidden" />
        </>
      ) : (
        <>
          <td className={cn("dc-small truncate py-3 pr-3 text-dc-text", !panel && "max-xl:hidden")}>{r.institution || "—"}</td>
          <td className={cn("dc-small py-3 pr-3 text-dc-text", !panel && "max-lg:hidden")}>{ROLE[r.role]}</td>
          <td className="py-3 pr-3 max-lg:hidden">{ticketCell}</td>
        </>
      )}
      <td className={cn("py-3 pr-3 max-md:hidden", panel && "hidden")}>{tagCell}</td>
      <td className={cn("py-3 pr-3 max-md:p-0", panel && "hidden")}>{day || after ? <span className="flex h-6 items-start">{checkIn}</span> : <span className="dc-mono flex h-6 items-start pt-0.5 text-[12px] text-dc-text">{registeredText(r.created_at, now)}</span>}</td>
      <td className={cn("py-3 pr-3 text-right max-md:p-0", panel && "xl:py-[11.57px]")} onClick={(e) => e.stopPropagation()}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" aria-label={`More for ${name}`} className="grid size-9 place-items-center rounded-dc-img text-dc-ink hover:bg-dc-sunken">
              <MoreHorizontalIcon className="size-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-[200px]">
            <DropdownMenuItem onSelect={onOpen}>Open</DropdownMenuItem>
            <DropdownMenuItem asChild>
              <a href={`/events/${eventId}/people/${encodeURIComponent(r.id)}`}>Open as page</a>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onMessage}>Message</DropdownMenuItem>
            {canEdit ? (
              <>
                <DropdownMenuItem onSelect={onEdit}>Edit details</DropdownMenuItem>
                {onRefund ? <DropdownMenuItem onSelect={onRefund}>Refund…</DropdownMenuItem> : null}
                <DropdownMenuSeparator />
                <DropdownMenuLabel className="dc-eyebrow text-dc-muted">Attending as</DropdownMenuLabel>
                {REGISTRATION_ROLES.map((x) => (
                  <DropdownMenuItem key={x} disabled={x === r.role || setRole.busy} onSelect={() => void setRole.run([r.id], x, name)}>
                    {ROLE[x]}
                    {x === r.role ? <CheckIcon className="ml-auto size-4" /> : null}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-dc-bad-ink" onSelect={onRemove}>
                  Remove…
                </DropdownMenuItem>
              </>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      </td>
    </tr>
  );
}

/** Setting a role for one guest or many: one call each (there is no bulk endpoint), one toast at the end. */
function useRoleChange(eventId: number) {
  const qc = useQueryClient();
  const [busy, setBusy] = React.useState(false);
  const run = async (ids: string[], role: RegistrationRole, name?: string) => {
    setBusy(true);
    let failed = 0;
    for (const id of ids) {
      try {
        await setRegistrationRole(eventId, id, role);
      } catch {
        failed += 1;
      }
    }
    setBusy(false);
    await qc.invalidateQueries({ queryKey: qk.events.registrations(eventId) });
    const done = ids.length - failed;
    if (done) toast.success(ids.length === 1 && name ? `${name} is attending as ${ROLE[role].toLowerCase()}` : `${n(done)} now attending as ${ROLE[role].toLowerCase()}`, { description: "Their ticket and certificate use that role's design." });
    if (failed) toast.error(`${n(failed)} couldn't be changed — try again`);
  };
  return { run, busy };
}

// ─── Picked rows ─────────────────────────────────────────────────────────

function BulkBar({ eventId, eventName, rows, after, filter, canEdit, canExport, onClear, onMessage, onRemove }: { eventId: number; eventName: string; rows: Registration[]; after: boolean; filter: Filter; canEdit: boolean; canExport: boolean; onClear: () => void; onMessage: () => void; onRemove: () => void }) {
  const setRole = useRoleChange(eventId);
  const who = after && filter === "out" ? (rows.length === 1 ? "no-show" : "no-shows") : rows.length === 1 ? "guest" : "guests";
  const exportPicked = () => {
    const head = ["Name", "Email", "Phone", "Institution", "Role", "Ticket type", "Ticket", "Checked in", "Registered"];
    const cell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const body = rows.map((r) => [nameOf(r), r.email, r.phone, r.institution, ROLE[r.role], r.ticket_type_name, r.ticket_id, r.is_attended ? "Yes" : "No", r.created_at?.slice(0, 10)].map(cell).join(","));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([[head.join(","), ...body].join("\n")], { type: "text/csv" }));
    a.download = `${eventName.replace(/[^\w-]+/g, "-").toLowerCase()}-guests.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    // Figma F2.5 bulk bar: 10/16 in, 10 between, an 8px spacer after the count.
    <div className="flex flex-wrap items-center gap-2.5 bg-dc-hero px-4 py-2.5 text-dc-on-dark">
      <Check on={false} some label="Clear the selection" onChange={onClear} />
      <span className="dc-small-medium">{n(rows.length)} selected</span>
      <span className="w-2" aria-hidden="true" />
      <DcButton size="sm" icon={SendIcon} onClick={onMessage}>
        Message {n(rows.length)} {who}
      </DcButton>
      {canExport ? (
        <DcButton size="sm" icon={DownloadIcon} onClick={exportPicked}>
          Export
        </DcButton>
      ) : null}
      {canEdit ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" disabled={setRole.busy} className="dc-small-medium inline-flex h-8 items-center rounded-dc-img border border-dc-line bg-dc-bg px-3 text-dc-ink disabled:opacity-50">
              {setRole.busy ? "Changing…" : "Change role"}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            {REGISTRATION_ROLES.map((x) => (
              <DropdownMenuItem key={x} onSelect={() => void setRole.run(rows.map((r) => r.id), x)}>
                {ROLE[x]}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
      <span className="flex-1" />
      {canEdit ? (
        <button type="button" onClick={onRemove} className="dc-small-medium h-8 rounded-dc-img border border-dc-bad-line bg-dc-bad-bg px-3 text-dc-bad-ink">
          Remove…
        </button>
      ) : null}
      <button type="button" onClick={onClear} className="dc-small-medium h-8 text-dc-on-dark-muted hover:text-dc-bg">
        Clear
      </button>
    </div>
  );
}

// ─── Empty results ───────────────────────────────────────────────────────

function NoMatch({ search, day, canEdit, onClear, onWalkUp }: { search: string; day: boolean; canEdit: boolean; onClear: () => void; onWalkUp: () => void }) {
  // Figma F2.4: App Empty State under the table head (300 tall with three body lines).
  return (
    <DcEmptyInset
      icon={UserPlusIcon}
      title={search ? `No one called “${search}”` : "Nobody here"}
      body={
        search
          ? day
            ? "Try the phone number or the ticket code. If they never registered, add them as a walk-up — they get a ticket and are checked in at once."
            : "Try the phone number or the ticket code."
          : "No guest matches these filters."
      }
      actions={
        <>
          {search && day && canEdit ? <DcButton onClick={onWalkUp}>Add as walk-up</DcButton> : null}
          <DcButton tone="ghost" onClick={onClear}>
            {search ? "Clear search" : "Clear filters"}
          </DcButton>
        </>
      }
    />
  );
}

function GivenBack({ eventId }: { eventId: number }) {
  const list = useGivenBack(eventId);
  const items = list.data ?? [];
  return (
    <DcPanel>
      <header className="flex min-h-[50px] items-center justify-between gap-3 border-b border-dc-line px-5 py-2.5">
        <h3 className="dc-eyebrow text-dc-muted">Gave their ticket back</h3>
        <a href={`/events/${eventId}/attendees`} className="dc-caption text-dc-link hover:underline">
          Export on the current page
        </a>
      </header>
      {list.isPending ? (
        <div className="m-5 h-16 animate-pulse rounded-dc bg-dc-sunken" />
      ) : items.length === 0 ? (
        <p className="dc-small px-5 py-6 text-dc-text">Nobody has given a ticket back.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-dc-line">
          {items.map((g) => (
            <li key={g.registration_id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3.5">
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="dc-small-medium text-dc-ink">{g.full_name || "Guest"}</span>
                <span className="dc-mono truncate text-[12px] text-dc-muted">{g.email}</span>
              </span>
              <span className="dc-caption max-w-[40ch] text-dc-text">{g.reason ? `“${g.reason}”` : g.cancelled_by === "attendee" ? "No reason given" : "By the club"}</span>
              <span className="dc-mono text-[12px] text-dc-muted">{g.cancelled_at ? dayFmt.format(new Date(g.cancelled_at)) : ""}</span>
            </li>
          ))}
        </ul>
      )}
    </DcPanel>
  );
}

// ─── The page's menu ─────────────────────────────────────────────────────

function PageMenu({ eventId, canEdit, onAdd }: { eventId: number; canEdit: boolean; onAdd: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-label="More" className="grid size-9 place-items-center rounded-dc-img border border-dc-line bg-dc-bg text-dc-ink hover:border-dc-line-hover">
          <MoreHorizontalIcon className="size-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[200px]">
        {canEdit ? <DropdownMenuItem onSelect={onAdd}>Add a guest</DropdownMenuItem> : null}
        {canEdit ? (
          <DropdownMenuItem asChild>
            <a href={`/events/${eventId}/attendees`}>Import a list</a>
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem asChild>
          <a href={`${V2}/events/${eventId}/messages/log`}>Delivery log</a>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <a href={`${V2}/events/${eventId}/day/cards`}>ID cards</a>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ─── The guest panel (F2.6) ──────────────────────────────────────────────

const STAGE_WORD: Record<GuestProfileData["status"]["stage"], { label: string; tone: TagTone }> = {
  confirmed: { label: "Confirmed", tone: "good" },
  under_review: { label: "Waiting for review", tone: "warn" },
  waitlisted: { label: "On the waiting list", tone: "info" },
  declined: { label: "Declined", tone: "bad" },
  cancelled: { label: "Gave the ticket back", tone: "neutral" },
  removed: { label: "Removed", tone: "neutral" },
};
const stampDay = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
const stampTime = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" });
/** Figma F2.6: "20 Dec · 18:00". */
const stamp = { format: (d: Date) => `${stampDay.format(d)} · ${stampTime.format(d)}` };

function GuestPanel({ eventId, id, onClose, onMessage }: { eventId: number; id: string; onClose: () => void; onMessage: () => void }) {
  const profile = useGuestProfile(eventId, id);
  const mark = useMarkAttendance(eventId);
  const p = profile.data;
  return (
    <aside className="flex min-w-0 flex-col gap-5 max-xl:fixed max-xl:inset-y-0 max-xl:right-0 max-xl:z-40 max-xl:w-[min(400px,100vw)] max-xl:overflow-y-auto max-xl:bg-dc-bg max-xl:p-5 max-xl:shadow-xl xl:border-l xl:border-dc-line xl:px-6 xl:pt-5 xl:pb-8" aria-label="Guest">
      <div className="flex items-center justify-between gap-3">
        <span className="dc-eyebrow text-dc-muted">Guest</span>
        <span className="flex items-center gap-3">
          <a href={`/events/${eventId}/people/${encodeURIComponent(id)}`} className="dc-small-medium text-dc-link hover:underline">
            Open as page ↗
          </a>
          <button type="button" onClick={onClose} aria-label="Close" className="grid size-9 place-items-center rounded-dc-img text-dc-text hover:bg-dc-sunken">
            {/* Figma F2.6: the panel-collapse glyph, not a cross. */}
            <PanelRightCloseIcon className="size-4" />
          </button>
        </span>
      </div>
      {profile.isError ? (
        <p className="dc-small text-dc-text">Couldn&apos;t open this guest. Try the page view.</p>
      ) : !p ? (
        <div className="flex flex-col gap-3" aria-busy="true">
          <div className="h-14 animate-pulse rounded-dc bg-dc-sunken" />
          <div className="h-40 animate-pulse rounded-dc bg-dc-sunken" />
        </div>
      ) : (
        <>
          <div className="flex items-center gap-3">
            <DcAvatar text={initials(p.person.full_name)} size={40} />
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="dc-title-m text-dc-ink">{p.person.full_name}</span>
              <span className="dc-small text-dc-text">{[p.ticket?.type_name ? `${p.ticket.type_name} ticket` : null, p.person.institution].filter(Boolean).join(" · ") || ROLE[(p.person.role as RegistrationRole) ?? "attendee"] || "Guest"}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <DcTag tone={STAGE_WORD[p.status.stage].tone}>{STAGE_WORD[p.status.stage].label}</DcTag>
            {p.status.checked_in ? <DcTag tone="good">{p.check_in?.at ? `Checked in ${stampTime.format(new Date(p.check_in.at))}` : "Checked in"}</DcTag> : null}
            {p.status.card_printed ? <DcTag tone="neutral">Card printed</DcTag> : null}
            {p.status.email_bounced ? <DcTag tone="bad">Email bounced</DcTag> : null}
            {p.status.certificate === "issued" ? <DcTag tone="good">Certificate sent</DcTag> : p.status.checked_in ? <DcTag tone="warn">No certificate yet</DcTag> : null}
          </div>
          <div className="flex min-h-9 flex-wrap items-start gap-2">
            {p.status.checked_in && p.status.certificate !== "issued" ? (
              <DcButton size="sm" icon={AwardIcon} href={`${V2}/events/${eventId}/closeout/certificates`}>
                Issue certificate
              </DcButton>
            ) : null}
            {p.actions.can_check_in && !p.status.checked_in && p.registration_id ? (
              <DcButton size="sm" icon={CheckIcon} disabled={mark.isPending} onClick={() => mark.mutate(p.registration_id!, { onSuccess: () => void profile.refetch() })}>
                Check in
              </DcButton>
            ) : null}
            {p.actions.can_message ? (
              <DcButton size="sm" icon={SendIcon} onClick={onMessage}>
                Message
              </DcButton>
            ) : null}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button type="button" aria-label="More for this guest" className="grid size-9 place-items-center rounded-dc-img border border-dc-line bg-dc-bg text-dc-ink hover:border-dc-line-hover">
                  <MoreHorizontalIcon className="size-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-[200px]">
                <DropdownMenuItem asChild>
                  <a href={`/events/${eventId}/people/${encodeURIComponent(id)}`}>Open as page</a>
                </DropdownMenuItem>
                {p.actions.can_check_in && !p.status.checked_in && p.registration_id ? <DropdownMenuItem onSelect={() => mark.mutate(p.registration_id!, { onSuccess: () => void profile.refetch() })}>Check in</DropdownMenuItem> : null}
                <DropdownMenuItem onSelect={onClose}>Close</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {p.timeline.length ? (
            <section className="flex flex-col gap-2.5 border-t border-dc-line pt-[14px]">
              <h3 className="dc-eyebrow text-dc-muted">Timeline</h3>
              <ol className="flex flex-col gap-2.5">
                {[...p.timeline]
                  .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
                  .slice(0, 12)
                  .map((t, i) => (
                    <li key={`${t.at}-${i}`} className="grid grid-cols-[8px_minmax(0,1fr)_auto] items-start gap-x-3">
                      <span aria-hidden="true" className={cn("mt-1.5 size-2 rounded-full", t.tone === "success" ? "bg-dc-good" : t.tone === "danger" ? "bg-dc-bad-ink" : t.tone === "warning" ? "bg-dc-warn" : "bg-dc-line-hover")} />
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="dc-small-medium text-dc-ink">{t.title}</span>
                        {t.detail || t.by ? <span className="dc-caption text-dc-text">{[t.detail, t.by ? `by ${t.by}` : null].filter(Boolean).join(" · ")}</span> : null}
                      </span>
                      <span className="dc-mono text-[12px] whitespace-nowrap text-dc-muted">{stamp.format(new Date(t.at))}</span>
                    </li>
                  ))}
              </ol>
            </section>
          ) : null}

          {p.answers.length ? (
            <section className="flex flex-col gap-2.5 border-t border-dc-line pt-[14px]">
              <h3 className="dc-eyebrow text-dc-muted">Answers</h3>
              <dl className="flex flex-col gap-2.5">
                {p.answers.map((a) => (
                  <div key={a.key} className="flex flex-col gap-0.5">
                    <dt className="dc-caption text-dc-text">{a.label || a.key}</dt>
                    <dd className={cn("dc-small", a.missing ? "text-dc-warn-ink" : "text-dc-ink")}>{a.missing ? "Not answered" : answerText(a.value)}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}

          <section className="flex flex-col gap-2.5 border-t border-dc-line pt-[14px]">
            <h3 className="dc-eyebrow text-dc-muted">Contact</h3>
            <ContactLine label="Email" value={p.person.email} />
            <ContactLine label="Phone" value={p.person.phone} hidden />
          </section>
        </>
      )}
    </aside>
  );
}

function answerText(v: unknown): string {
  if (v === null || v === undefined || v === "") return "—";
  if (Array.isArray(v)) return v.map(String).join(", ");
  if (typeof v === "boolean") return v ? "Yes" : "No";
  return String(v);
}

/** Figma F2.6: a phone shows as "+91 ••••• ••151 · Show" until asked for. */
const maskPhone = (v: string) => {
  const digits = v.replace(/\D/g, "");
  const tail = digits.slice(-3);
  return v.startsWith("+91") ? `+91 ••••• ••${tail}` : `••••• ••${tail}`;
};

function ContactLine({ label, value, hidden }: { label: string; value: string | null; hidden?: boolean }) {
  const [shown, setShown] = React.useState(!hidden);
  return (
    <div className="grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-3">
      <span className="dc-caption text-dc-text">{label}</span>
      <span className="dc-mono truncate text-[12px] text-dc-ink">
        {!value ? "—" : shown ? value : (
          <>
            {maskPhone(value)} ·{" "}
            <button type="button" className="hover:underline" onClick={() => setShown(true)}>
              Show
            </button>
          </>
        )}
      </span>
      {value ? (
        <button
          type="button"
          className="dc-small-medium text-dc-link hover:underline"
          onClick={() =>
            void navigator.clipboard.writeText(value).then(
              () => toast.success(`${label} copied`),
              () => toast.error("Couldn't copy — select it instead")
            )
          }
        >
          Copy
        </button>
      ) : null}
    </div>
  );
}

// ─── Dialogs ─────────────────────────────────────────────────────────────

function EditGuest({ eventId, id, fields, onClose }: { eventId: number; id: string; fields: EventField[]; onClose: () => void }) {
  const r = useRegistration(eventId, id);
  if (!r.data) return null;
  return <AttendeeFormDialog eventId={eventId} fields={fields} existing={r.data} open onOpenChange={(o) => !o && onClose()} />;
}

/** One guest: the product's own dialog (email and/or app). Several: one email through Messages, logged and tracked. */
function MessageDialog({ eventId, ids, rows, onClose, onSent }: { eventId: number; ids: string[]; rows: Registration[]; onClose: () => void; onSent: () => void }) {
  const one = ids.length === 1 ? rows.find((r) => r.id === ids[0]) : undefined;
  const profile = useGuestProfile(eventId, ids.length === 1 ? ids[0]! : null);
  if (ids.length === 1) {
    const name = one ? nameOf(one) : (profile.data?.person.full_name ?? "this guest");
    const email = one?.email ?? profile.data?.person.email ?? null;
    return <MessageGuestDialog eventId={eventId} registrationId={ids[0]!} name={name} email={email} onApp={Boolean(profile.data?.status.on_app)} open onOpenChange={(o) => !o && onClose()} onSent={onSent} />;
  }
  return <MessageMany eventId={eventId} ids={ids} onClose={onClose} onSent={onSent} />;
}

function MessageMany({ eventId, ids, onClose, onSent }: { eventId: number; ids: string[]; onClose: () => void; onSent: () => void }) {
  const [subject, setSubject] = React.useState("");
  const [body, setBody] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const ready = subject.trim().length >= 3 && body.trim().length >= 5 && !sending && ids.length <= 500;
  const send = async () => {
    setSending(true);
    try {
      await sendMessage(eventId, {
        subject: subject.trim(),
        body: body.trim(),
        attachments: { ticketPdf: false, certificatePdf: false },
        audience: { who: "ALL", roles: [], registrationIds: ids },
        clientRef: crypto.randomUUID(),
      });
      toast.success(`Sending to ${n(ids.length)} guests`, { description: "It's in Messages with each delivery." });
      onSent();
      onClose();
    } catch (e) {
      toast.error(e instanceof Error && e.message ? e.message : "Couldn't send — try again");
    } finally {
      setSending(false);
    }
  };
  return (
    <Dialog open onOpenChange={(o) => !o && !sending && onClose()}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>Email {n(ids.length)} guests</DialogTitle>
          <DialogDescription>Only the guests you picked get it. It uses the event&apos;s email design and shows in Messages.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <DcField label="Subject">
            <input className={dcInput} value={subject} maxLength={120} onChange={(e) => setSubject(e.target.value)} placeholder="The recording is up" disabled={sending} />
          </DcField>
          <DcField label="Message">
            <textarea className={cn(dcInput, "min-h-[140px] py-2")} value={body} maxLength={4000} onChange={(e) => setBody(e.target.value)} disabled={sending} />
          </DcField>
          {ids.length > 500 ? <p className="dc-caption text-dc-bad-ink">At most 500 at a time — pick fewer, or send from Messages to a whole group.</p> : null}
        </div>
        <DialogFooter>
          <DcButton tone="ghost" onClick={onClose} disabled={sending}>
            Cancel
          </DcButton>
          <DcButton tone="accent" icon={SendIcon} disabled={!ready} onClick={() => void send()}>
            {sending ? "Sending…" : `Send to ${n(ids.length)}`}
          </DcButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Taking guests off the list: the event's address typed once, then one call each. */
function RemoveDialog({ eventId, slug, rows, onClose, onDone }: { eventId: number; slug: string; rows: Registration[]; onClose: () => void; onDone: () => void }) {
  const qc = useQueryClient();
  const [typed, setTyped] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const many = rows.length > 1;
  const go = async () => {
    setBusy(true);
    let failed = 0;
    for (const r of rows) {
      try {
        await removeRegistration(eventId, r.id, slug);
      } catch {
        failed += 1;
      }
    }
    setBusy(false);
    await qc.invalidateQueries({ queryKey: qk.events.all });
    const done = rows.length - failed;
    if (done) toast.success(many ? `${n(done)} taken off the list` : `${nameOf(rows[0]!)} is off the list`, { description: "Their ticket no longer opens the door." });
    if (failed) toast.error(`${n(failed)} couldn't be removed — try again`);
    onDone();
    onClose();
  };
  return (
    <Dialog open onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>{many ? `Remove ${n(rows.length)} guests?` : `Remove ${rows[0] ? nameOf(rows[0]) : "this guest"}?`}</DialogTitle>
          <DialogDescription>
            {many ? "They come off the list and their tickets stop working." : "They come off the list and their ticket stops working."} Nobody is emailed. This can&apos;t be undone here.
          </DialogDescription>
        </DialogHeader>
        <DcField label={`Type ${slug} to confirm`}>
          <input className={dcInput} value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" disabled={busy} />
        </DcField>
        <DialogFooter>
          <DcButton tone="ghost" onClick={onClose} disabled={busy}>
            Keep them
          </DcButton>
          <DcButton tone="dark" disabled={busy || typed.trim() !== slug || !slug} onClick={() => void go()}>
            {busy ? "Removing…" : "Remove"}
          </DcButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** A walk-up: added by hand, then checked in. Their ticket is sent like anyone added by hand (from the Delivery log). */
function WalkUpDialog({ eventId, name: initial, onClose }: { eventId: number; name: string; onClose: () => void }) {
  const qc = useQueryClient();
  const [name, setName] = React.useState(/@|\d{5,}/.test(initial) ? "" : initial);
  const [email, setEmail] = React.useState(initial.includes("@") ? initial : "");
  const [phone, setPhone] = React.useState(/^\+?\d[\d\s-]{6,}$/.test(initial) ? initial : "");
  const [busy, setBusy] = React.useState(false);
  const ready = name.trim().length >= 3 && /.+@.+\..+/.test(email.trim()) && !busy;
  const go = async () => {
    setBusy(true);
    try {
      const r = await addAttendee(eventId, { full_name: name.trim(), email: email.trim(), phone: phone.trim() || null, role: "attendee" });
      await markAttendance(eventId, r.id);
      await qc.invalidateQueries({ queryKey: qk.events.all });
      toast.success(`${name.trim()} is in`, { description: "Added and checked in. Send their ticket from the Delivery log." });
      onClose();
    } catch (e) {
      toast.error(e instanceof Error && e.message ? e.message : "Couldn't add them — try again");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>Add a walk-up</DialogTitle>
          <DialogDescription>They&apos;re added to the list and checked in at once.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <DcField label="Name">
            <input className={dcInput} value={name} onChange={(e) => setName(e.target.value)} disabled={busy} />
          </DcField>
          <DcField label="Email">
            <input className={dcInput} type="email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={busy} />
          </DcField>
          <DcField label="Phone (optional)">
            <input className={dcInput} type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} disabled={busy} />
          </DcField>
        </div>
        <DialogFooter>
          <DcButton tone="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </DcButton>
          <DcButton tone="accent" icon={CheckIcon} disabled={!ready} onClick={() => void go()}>
            {busy ? "Adding…" : "Add and check in"}
          </DcButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

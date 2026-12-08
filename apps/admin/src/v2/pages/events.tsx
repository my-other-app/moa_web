"use client";

/**
 * E1 Events (704:7979) on GET /events/admin/list: Coming up (soonest first)
 * and Past (latest first) with counts; search, type (category), paid or
 * free; Export. A row opens today's event page until E2.
 *
 * Backend batch 3 (waits on deploy): Today, Live now, Closed without
 * attendance, With games, Drafts and Hidden views (`view=`), capacity
 * ("120 / 200") and the server's stage. An older server ignores `view` and
 * sends rows without `stage`: those views then say they aren't on this
 * server yet rather than show the wrong rows. The club filter is today's
 * server-searched picker.
 */

import * as React from "react";
import { useRouter } from "next/navigation";
import { useListParams } from "@moa/app-kit";
import { DcButton, DcSearchField, DcSelect, DcStatusBadge, DcTag, type EventStage } from "@moa/dc";

import { fetchEvents, useEventCategories, useEvents } from "@/features/events";
import type { EventListQuery } from "@/features/events/api";
import type { AdminEvent } from "@/features/events/schemas";
import { ClubSelect } from "../ui/club-select";
import { ListExport } from "../ui/export";
import { pickedClub } from "./speakers";
import { ListScreen, ViewChips, num, rupees } from "../ui/list-screen";
import { ListRow } from "../ui/table";

export const EVENT_VIEWS = [
  { id: "upcoming", label: "Coming up" },
  { id: "today", label: "Today" },
  { id: "live", label: "Live now" },
  { id: "past", label: "Past" },
  { id: "no_attendance", label: "Closed without attendance" },
  { id: "games", label: "With games" },
  { id: "drafts", label: "Drafts" },
  { id: "hidden", label: "Hidden" },
  { id: "all", label: "All" },
] as const;

/** Views only a batch-3 server knows (an older one ignores `view`). */
export const NEW_EVENT_VIEWS: readonly string[] = ["today", "live", "no_attendance", "games", "drafts", "hidden"];

/** Rows from a server that ignored `view`: no row carries `stage` (exported for tests). */
export function viewIgnored(view: string, rows: readonly { stage?: string | null }[] | undefined): boolean {
  return NEW_EVENT_VIEWS.includes(view) && Boolean(rows && rows.length > 0 && rows.every((r) => r.stage === undefined));
}
export type EventView = (typeof EVENT_VIEWS)[number]["id"];

export const EVENT_SORTS = [
  { value: "date", label: "By date" },
  { value: "created", label: "Newest added" },
  { value: "views", label: "Most viewed" },
  { value: "name", label: "Name A–Z" },
] as const;
type EventSort = (typeof EVENT_SORTS)[number]["value"];

const FEE_OPTIONS = [
  { value: "", label: "Paid or free" },
  { value: "paid", label: "Paid" },
  { value: "free", label: "Free" },
];

export function eventViewOf(v: string | undefined): EventView {
  return EVENT_VIEWS.some((x) => x.id === v) ? (v as EventView) : "upcoming";
}

/** Coming up and Today read soonest first; the rest latest first. */
export function eventQuery(view: EventView, sort: EventSort, search: string, category: string | undefined, fee: string | undefined, offset: number, limit: number, club?: string): EventListQuery {
  const order = sort === "name" ? "asc" : sort === "date" ? (view === "upcoming" || view === "today" || view === "live" ? "asc" : "desc") : "desc";
  return {
    search: search.trim() || undefined,
    categoryId: category ? Number(category) : undefined,
    clubId: pickedClub(club)?.id,
    hasFee: fee === "paid" ? true : fee === "free" ? false : undefined,
    isEnded: view === "upcoming" ? false : view === "past" ? true : undefined,
    view: NEW_EVENT_VIEWS.includes(view) ? view : undefined,
    sort,
    order,
    offset,
    limit,
  };
}

/** "120 / 200" with a limit, "120" without (exported for tests). */
export function capacityLabel(signedUp: number, max: number | null | undefined): string {
  return max ? `${num(signedUp)} / ${num(max)}` : num(signedUp);
}

/** The server's stage as the badge draws it; null when it sent none (older server). */
export function stageBadge(stage: string | null | undefined): EventStage | null {
  if (!stage) return null;
  if (stage === "live") return "Live";
  if (stage === "draft") return "Draft";
  if (stage === "cancelled") return "Cancelled";
  if (stage === "ended" || stage === "closed" || stage === "archived") return "Closed";
  return "Upcoming";
}

/** The badge from the date: Live between start and end, Closed after, else Upcoming. */
export function eventStage(start: string | null | undefined, hours: number | null | undefined, now = Date.now()): EventStage {
  if (!start) return "Upcoming";
  const t = new Date(start).getTime();
  if (Number.isNaN(t)) return "Upcoming";
  const end = t + Math.max(1, hours ?? 2) * 3_600_000;
  if (now >= t && now < end) return "Live";
  return now >= end ? "Closed" : "Upcoming";
}

/** "Today", "Sat 12 Dec", or "Sat 12 Dec 2025" outside this year. */
export function eventDay(iso: string | null | undefined, now = new Date()): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const zone = { timeZone: "Asia/Kolkata" } as const;
  if (d.toLocaleDateString("en-GB", zone) === now.toLocaleDateString("en-GB", zone)) return "Today";
  // The year only when it isn't obvious: past years, or more than half a year ahead ("Sat 9 Jan" in December).
  const sameYear = d.toLocaleDateString("en-GB", { ...zone, year: "numeric" }) === now.toLocaleDateString("en-GB", { ...zone, year: "numeric" });
  const soon = d.getTime() > now.getTime() && d.getTime() - now.getTime() < 183 * 86_400_000;
  return d.toLocaleDateString("en-GB", { ...zone, weekday: "short", day: "numeric", month: "short", ...(sameYear || soon ? {} : { year: "numeric" }) }).replace(",", "");
}

/* Figma E1: 96 / 352 / 110 / 90 / 90 / 90 / 120 with 12 between. */
const GRID = "gap-3 grid-cols-[minmax(0,96fr)_minmax(0,352fr)_minmax(0,110fr)_minmax(0,90fr)_minmax(0,90fr)_minmax(0,90fr)_minmax(0,120fr)]";
const PAGE = 25;
/** Figma's bar; Hidden and All stay reachable by URL (`?view=hidden`, Games at events from the nav). */
const BAR_VIEWS: readonly string[] = ["upcoming", "today", "live", "past", "no_attendance", "games", "drafts"];

function useCount(view: EventView): number | null {
  return useEvents(eventQuery(view, "date", "", undefined, undefined, 0, 1)).data?.total ?? null;
}

export function Events() {
  const router = useRouter();
  const params = useListParams({ pageSize: PAGE });
  const view = eventViewOf(params.param("view"));
  const sort = (EVENT_SORTS.some((s) => s.value === params.param("sort")) ? params.param("sort") : "date") as EventSort;
  const category = params.param("type");
  const fee = params.param("fee");
  const club = params.param("club");
  const query = eventQuery(view, sort, params.search, category, fee, params.offset, params.pageSize, club);
  const page = useEvents(query);
  const categories = useEventCategories();
  const counts: Partial<Record<EventView, number | null>> = {
    upcoming: useCount("upcoming"),
    today: useCount("today"),
    live: useCount("live"),
    no_attendance: useCount("no_attendance"),
    games: useCount("games"),
    drafts: useCount("drafts"),
    all: useCount("all"),
  };
  const ignored = viewIgnored(view, page.data?.items);
  const shown = ignored ? { ...page, data: { ...page.data!, items: [], total: 0 } } : page;
  const typeOptions = [{ value: "", label: "Any type" }, ...(categories.data ?? []).map((c) => ({ value: String(c.id), label: c.name }))];
  const sortLabel = sort === "date" ? (view === "upcoming" ? "Soonest first" : "Latest first") : EVENT_SORTS.find((s) => s.value === sort)!.label;
  // Unfiltered, the eyebrow is the view's own count (the chip's); filtered, what the filters found.
  const filtered = Boolean(params.search || category || fee || club);
  const eyebrowTotal = filtered || ignored ? (shown.data?.total ?? null) : (counts[view] ?? shown.data?.total ?? null);
  const eyebrowWord = view === "upcoming" ? ["coming up", "coming up"] : view === "past" ? ["past event", "past events"] : ["event", "events"];

  return (
    <ListScreen<AdminEvent>
      title="Events"
      subtitle={counts.all == null ? "Every club’s events" : [`${num(counts.all)} events`, `${num(counts.upcoming)} coming up`, counts.live != null ? `${num(counts.live)} live now` : null].filter(Boolean).join(" · ")}
      actions={
        <>
          <ListExport<AdminEvent>
          filename="events"
          columns={[
            { header: "Event", value: (e) => e.name },
            { header: "Club", value: (e) => e.club?.name ?? "" },
            { header: "Date", value: (e) => e.event_datetime ?? "" },
            { header: "Type", value: (e) => e.category?.name ?? "" },
            { header: "Signed up", value: (e) => e.registration_count },
            { header: "Came", value: (e) => e.attended_count },
            { header: "Fee", value: (e) => (e.has_fee ? e.reg_fee ?? "" : 0) },
            { header: "Page views", value: (e) => e.page_views ?? "" },
          ]}
          fetchPage={(offset, limit) => fetchEvents({ ...query, offset, limit })}
          disabled={page.data?.total === 0}
          />
        </>
      }
      views={<ViewChips views={EVENT_VIEWS.filter((v) => BAR_VIEWS.includes(v.id) || v.id === view).map((v) => ({ ...v, count: v.id === "past" ? null : (counts[v.id] ?? null) }))} value={view} onPick={(v) => params.setParam("view", v === "upcoming" ? undefined : v)} />}
      filters={
        <>
          <DcSearchField value={params.searchInput} onChange={params.setSearchInput} placeholder="Event, club or city" label="Search events" className="min-w-60 flex-1" />
          <ClubSelect label="Club" value={pickedClub(club)} onChange={(c) => params.setParam("club", c ? `${c.id}:${c.name}` : undefined)} />
          <DcSelect label="Type" className="w-[180px]" value={category ?? ""} options={typeOptions} onChange={(v) => params.setParam("type", v || undefined)} />
          <DcSelect label="Fee" className="w-[180px]" value={fee ?? ""} options={FEE_OPTIONS} onChange={(v) => params.setParam("fee", v || undefined)} />
        </>
      }
      eyebrow={eyebrowTotal == null ? "Events" : `${num(eyebrowTotal)} ${eyebrowTotal === 1 ? eyebrowWord[0] : eyebrowWord[1]}`}
      meta={sortLabel}
      grid={GRID}
      head={["Date", "Event", "Type", <span key="s" className="block text-right">Signed up</span>, <span key="c" className="block text-right">Capacity</span>, <span key="f" className="block text-right">Fee</span>, "Status"]}
      query={shown}
      what="Events"
      empty={ignored ? "This view isn’t on this server yet (backend batch 3)." : params.search || category || fee || club ? "No event matches these filters." : view === "upcoming" ? "Nothing coming up." : "No events here."}
      offset={params.offset}
      page={params.page}
      pageSize={params.pageSize}
      onPage={params.setPage}
      renderRow={(e) => (
        <ListRow key={e.id} grid={GRID} className="h-[61px] py-0" onOpen={() => router.push(`/v2/events/${e.id}`)} label={`Open ${e.name}`}>
          <span>{eventDay(e.event_datetime)}</span>
          <div className="min-w-0">
            <p className="dc-small-medium truncate text-dc-ink">{e.name}</p>
            <p className="dc-caption truncate text-dc-muted">{[e.club?.name, e.is_online ? "Online" : e.location_name].filter(Boolean).join(" · ")}</p>
          </div>
          <span className="truncate">{e.category?.name ?? "—"}</span>
          <span className="text-right">{num(e.registration_count)}</span>
          <span className="text-right">{e.max_participants ? num(e.max_participants) : "—"}</span>
          <span className="text-right">{e.has_fee && e.reg_fee ? rupees(e.reg_fee) : "Free"}</span>
          <span>
            {e.hidden_from_discovery ? <DcTag tone="neutral">Hidden</DcTag> : <DcStatusBadge stage={stageBadge(e.stage) ?? eventStage(e.event_datetime, e.duration)} />}
          </span>
        </ListRow>
      )}
    />
  );
}


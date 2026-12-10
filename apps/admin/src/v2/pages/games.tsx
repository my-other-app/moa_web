"use client";

/**
 * GM1 Games at events (723:21528) on GET /admin/games/overview: a date range
 * (last 90 days by default, so the answer stays bounded; All time opens it),
 * Events / Games chips, four KPIs, the Hero Cards and Scavenger Hunt panels,
 * then the per club and event table (most players first), Export.
 *
 * Batch 6 GM1 (waits on deploy): the server pages the rows (`limit` 25,
 * `after` = the page before's `next_cursor`) and searches them (`q`, words
 * of 3+ letters); `totals` cover the whole range. Figma draws no search: it
 * shows once the range holds more than a page (MS1's rule). An older server
 * sends every row (no `limit` in the reply): rows are then searched and
 * paged here 25 at a time, as before.
 *
 * Proposed (batch 19, optional): `sort=players`, totals.events_in_range,
 * clubs, clubs_both, checkins, cards.prizes_claimed, hunt.started,
 * hunt.avg_minutes, hunt.connected_now. Missing ones draw "—" or no caption.
 */

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useListParams } from "@moa/app-kit";
import { DcButton, DcKpiCard, DcSearchField } from "@moa/dc";

import { connectedNow, useGamesOverview, type GameRow } from "@/features/games";
import { fetchGamesOverview } from "@/features/games/api";
import { searchable, useCursorPages } from "../data/batch6";
import { useAdminCrumbs } from "../shell/admin-shell";
import { DayPill } from "../ui/day-pill";
import { Facts } from "../ui/detail";
import { ListExport } from "../ui/export";
import { ListScreen, ViewChips, dayLabel, localPage, matchesSearch, num } from "../ui/list-screen";
import { ListRow, PersonCell } from "../ui/table";

// Figma GM1: 492 / 200 / 100 / 90 / 90 at gap 12 inside the 1020 row.
const GRID = "gap-3 grid-cols-[minmax(0,492fr)_minmax(0,200fr)_minmax(0,100fr)_minmax(0,90fr)_minmax(0,90fr)]";
const PAGE = 25;

export function defaultFrom(now = new Date()): string {
  return new Date(now.getTime() - 90 * 86_400_000).toISOString().slice(0, 10);
}

/** GM1's Game column: Both / Hero Cards / Hunt. */
export function gameWord(r: Pick<GameRow, "cards_on" | "hunt_on">): string {
  if (r.cards_on && r.hunt_on) return "Both";
  if (r.cards_on) return "Hero Cards";
  if (r.hunt_on) return "Hunt";
  return "—";
}

function upcoming(r: Pick<GameRow, "event_datetime">, now = Date.now()): boolean {
  const t = r.event_datetime ? new Date(r.event_datetime).getTime() : NaN;
  return !Number.isNaN(t) && t > now;
}

/** "61%" of check-ins that played, or null. */
function share(part: number, whole: number | null): string | null {
  if (!whole) return null;
  return `${Math.round((part / whole) * 100)}%`;
}

export function Games() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const params = useListParams({ pageSize: PAGE });
  // All time: both ends open in one step ("from=all" keeps the 90-day default off).
  const allTime = () => {
    const next = new URLSearchParams(searchParams.toString());
    next.set("from", "all");
    next.delete("to");
    next.delete("page");
    router.push(`${pathname}?${next.toString()}`, { scroll: false });
  };
  useAdminCrumbs([{ label: "Events", href: "/v2/events" }, { label: "Games" }]);
  const fromParam = params.param("from");
  const from = fromParam === "all" ? "" : (fromParam ?? defaultFrom());
  const to = params.param("to") ?? "";
  /* Whether the server pages (batch 6): its last reply had `limit` (kept while the next page loads). */
  const [paged, setPaged] = React.useState(false);
  const words = searchable(params.search) ? params.search.trim() : undefined;
  const filterKey = `${from}|${to}|${words ?? ""}`;
  const cursor = useCursorPages(filterKey, params.page, params.setPage, paged);
  const q = useGamesOverview({ from, to, q: words, sort: "players", limit: PAGE, after: cursor.after });
  if (q.data != null && (q.data.limit != null) !== paged) setPaged(q.data.limit != null);
  const { remember } = cursor;
  React.useEffect(() => {
    if (paged && !q.isPlaceholderData) remember(params.page, q.data?.next_cursor);
  }, [paged, q.isPlaceholderData, q.data?.next_cursor, params.page, remember]);
  /* KPIs over the whole range: the searched reply's totals follow the search, so read them unsearched then. */
  const kpi = useGamesOverview({ from, to, sort: "players", limit: 1 }, { enabled: paged && words != null });
  const o = q.data ?? undefined;
  const k = paged && words != null ? (kpi.data ?? undefined) : o;
  const byPlayers = (a: GameRow, b: GameRow) => b.players - a.players;
  const page = paged && o
    ? { items: o.rows, total: o.totals.events }
    : localPage<GameRow>(o?.rows ?? (q.data === null ? [] : undefined), (r) => matchesSearch(params.search, r.event_name, r.club_name), params.offset, params.pageSize, byPlayers);
  const tooShort = paged && params.search.trim() !== "" && words == null;
  const t = k?.totals;
  // Figma draws no search: it shows once there's more than a page (MS1's rule).
  const showSearch = params.search !== "" || params.page > 1 || (paged ? Boolean(o?.next_cursor) : (o?.rows.length ?? 0) > PAGE);

  return (
    <ListScreen<GameRow>
      title="Games at events"
      subtitle="Hero Cards and Scavenger Hunt — how clubs use them"
      actions={
        <ListExport<GameRow>
          tone="ghost"
          filename="games"
          columns={[
            { header: "Event", value: (r) => r.event_name },
            { header: "Club", value: (r) => r.club_name },
            { header: "Date", value: (r) => r.event_datetime ?? "" },
            { header: "Game", value: (r) => gameWord(r) },
            { header: "Players", value: (r) => r.players },
            { header: "Cards revealed", value: (r) => r.reveals },
            { header: "Cards collected", value: (r) => r.collects },
            { header: "Decks completed", value: (r) => r.decks_completed },
            { header: "Clues solved", value: (r) => r.hunt_claims },
            { header: "Hunts finished", value: (r) => r.hunts_completed },
          ]}
          fetchPage={
            paged
              ? (() => {
                  let after: string | null = null;
                  return async (offset: number, limit: number) => {
                    if (offset === 0) after = null;
                    const p = await fetchGamesOverview({ from, to, q: words, sort: "players", limit: Math.min(limit, 100), after });
                    after = p.next_cursor ?? null;
                    return { items: p.rows, total: p.totals.events };
                  };
                })()
              : async (offset, limit) => {
                  const all = (o?.rows ?? []).filter((r) => matchesSearch(params.search, r.event_name, r.club_name)).sort(byPlayers);
                  return { items: all.slice(offset, offset + limit), total: all.length };
                }
          }
          disabled={!o || o.rows.length === 0}
        />
      }
      views={
        <>
          <ViewChips
            views={[
              { id: "events", label: "Events", count: t?.events_in_range ?? null },
              { id: "games", label: "Games", count: t ? t.events : null },
            ]}
            value="games"
            onPick={(v) => (v === "events" ? router.push("/v2/events") : undefined)}
          />
          <div className="flex flex-wrap items-center gap-2">
            <DayPill label="From" prefix="From" empty="From the start" value={from || undefined} max={to || undefined} onChange={(v) => params.setParam("from", v ?? "all")} />
            <DayPill label="To" prefix="To" empty="To today" value={to || undefined} min={from || undefined} onChange={(v) => params.setParam("to", v)} />
            <DcButton size="sm" tone="ghost" onClick={allTime}>
              All time
            </DcButton>
            {showSearch ? <DcSearchField value={params.searchInput} onChange={params.setSearchInput} placeholder="Event or club…" label="Search games" className="min-w-60 flex-1" /> : null}
          </div>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <DcKpiCard label="Events with a game" value={t ? num(t.events) : "—"} caption={t?.events_in_range != null ? `of ${num(t.events_in_range)} events` : undefined} />
            <DcKpiCard label="Clubs using games" value={t?.clubs != null ? num(t.clubs) : "—"} caption={t?.clubs_both != null ? `${num(t.clubs_both)} use both` : undefined} />
            <DcKpiCard label="Players" value={t ? num(t.players) : "—"} caption={t ? (share(t.players, t.checkins) ? `${share(t.players, t.checkins)} of check-ins` : undefined) : undefined} />
            <DcKpiCard label="Hunts finished" value={t ? num(t.hunt.hunts_completed) : "—"} caption={t?.hunt.avg_minutes != null ? `avg ${num(Math.round(t.hunt.avg_minutes))} min` : undefined} />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Facts
              eyebrow="Hero Cards"
              rows={[
                ["Cards revealed", t ? num(t.cards.reveals) : "—"],
                ["Cards collected", t ? num(t.cards.collects) : "—"],
                ["Decks completed", t ? num(t.cards.decks_completed) : "—"],
                ["Prizes claimed", num(t?.cards.prizes_claimed)],
              ]}
            />
            <Facts
              eyebrow="Scavenger Hunt"
              rows={[
                ["Hunts started", num(t?.hunt.started)],
                ["Hunts finished", t ? num(t.hunt.hunts_completed) : "—"],
                ["Clues solved", t ? num(t.hunt.claims) : "—"],
                ["Playing right now", k ? num(k.totals.hunt.connected_now ?? connectedNow(k)) : "—"],
              ]}
            />
          </div>
        </>
      }
      eyebrow="Per club and event"
      meta={tooShort ? "Type 3 letters or more to search" : "Most players first"}
      grid={GRID}
      head={["Event", "Club", "Game", <span key="p" className="block text-right">Players</span>, <span key="f" className="block text-right">Finished</span>]}
      query={{ ...q, data: page }}
      what="Games"
      empty={q.data === null ? "Games aren’t on this server yet." : params.search ? "No event matches that search." : "No event had games on in these dates."}
      offset={params.offset}
      page={params.page}
      pageSize={params.pageSize}
      onPage={params.setPage}
      renderRow={(r) => {
        const soon = upcoming(r);
        return (
          <ListRow key={String(r.event_id)} grid={GRID} className="py-3" onOpen={() => router.push(`/v2/events/${r.event_id}`)} label={`Open ${r.event_name}`}>
            <PersonCell avatar="none" name={r.event_name} sub={[dayLabel(r.event_datetime), soon ? "upcoming" : null].filter(Boolean).join(" · ")} />
            <span className="truncate text-dc-text">{r.club_name}</span>
            <span>{gameWord(r)}</span>
            <span className="text-right">{soon && r.players === 0 ? "—" : num(r.players)}</span>
            <span className="text-right">{soon && r.players === 0 ? "—" : num(r.decks_completed + r.hunts_completed)}</span>
          </ListRow>
        );
      }}
    />
  );
}

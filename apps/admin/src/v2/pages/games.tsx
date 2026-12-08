"use client";

/**
 * GM1 Games at events (723:21528) on GET /admin/games/overview: a date range
 * (last 90 days by default, so the answer stays bounded), KPIs, Hero Cards
 * and Scavenger Hunt figures, per event table with search, Export.
 *
 * Waits on backend: the overview returns every game event in the range with
 * no offset or search, so rows are searched and paged here 25 at a time.
 */

import * as React from "react";
import { useRouter } from "next/navigation";
import { useListParams } from "@moa/app-kit";
import { DcKpiCard, DcSearchField } from "@moa/dc";

import { connectedNow, gamesOf, useGamesOverview, type GameRow } from "@/features/games";
import { ListExport } from "../ui/export";
import { ListScreen, countEyebrow, dayLabel, localPage, matchesSearch, num } from "../ui/list-screen";
import { AdminTextField } from "../ui/field";
import { ListRow, PersonCell } from "../ui/table";

const GRID = "grid-cols-[minmax(0,2.4fr)_minmax(0,1.6fr)_minmax(0,0.8fr)_minmax(0,0.8fr)_minmax(0,0.8fr)_minmax(0,0.8fr)]";
const PAGE = 25;

export function defaultFrom(now = new Date()): string {
  return new Date(now.getTime() - 90 * 86_400_000).toISOString().slice(0, 10);
}

export function Games() {
  const router = useRouter();
  const params = useListParams({ pageSize: PAGE });
  const from = params.param("from") ?? defaultFrom();
  const to = params.param("to") ?? "";
  const q = useGamesOverview({ from, to });
  const o = q.data ?? undefined;
  const page = localPage<GameRow>(o?.rows ?? (q.data === null ? [] : undefined), (r) => matchesSearch(params.search, r.event_name, r.club_name), params.offset, params.pageSize);

  return (
    <ListScreen<GameRow>
      title="Games at events"
      subtitle="Hero Cards and Scavenger Hunt, where clubs have them on"
      actions={
        <ListExport<GameRow>
          filename="games"
          columns={[
            { header: "Event", value: (r) => r.event_name },
            { header: "Club", value: (r) => r.club_name },
            { header: "Date", value: (r) => r.event_datetime ?? "" },
            { header: "Games", value: (r) => gamesOf(r) },
            { header: "Players", value: (r) => r.players },
            { header: "Cards collected", value: (r) => r.collects },
            { header: "Decks completed", value: (r) => r.decks_completed },
            { header: "Hunt claims", value: (r) => r.hunt_claims },
            { header: "Hunts completed", value: (r) => r.hunts_completed },
          ]}
          fetchPage={async (offset, limit) => {
            const all = (o?.rows ?? []).filter((r) => matchesSearch(params.search, r.event_name, r.club_name));
            return { items: all.slice(offset, offset + limit), total: all.length };
          }}
          disabled={!o || o.rows.length === 0}
        />
      }
      views={
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <DcKpiCard label="Events with games" value={o ? num(o.totals.events) : "—"} caption={o ? `${num(o.clubs_with.game_cards)} clubs can run Hero Cards` : undefined} />
          <DcKpiCard label="Players" value={o ? num(o.totals.players) : "—"} caption={o ? `${num(connectedNow(o))} connected now` : undefined} />
          <DcKpiCard label="Hero Cards" value={o ? num(o.totals.cards.collects) : "—"} caption={o ? `collected · ${num(o.totals.cards.decks_completed)} decks completed` : undefined} />
          <DcKpiCard label="Scavenger Hunt" value={o ? num(o.totals.hunt.claims) : "—"} caption={o ? `claims · ${num(o.totals.hunt.hunts_completed)} hunts completed` : undefined} />
        </div>
      }
      filters={
        <>
          <DcSearchField value={params.searchInput} onChange={params.setSearchInput} placeholder="Event or club…" label="Search games" className="min-w-60 flex-1" />
          <AdminTextField label="From" type="date" value={from} onChange={(v) => params.setParam("from", v || undefined)} className="w-44" />
          <AdminTextField label="To" type="date" value={to} onChange={(v) => params.setParam("to", v || undefined)} className="w-44" />
        </>
      }
      eyebrow={countEyebrow(page?.total, "event", "events")}
      meta="Latest first"
      grid={GRID}
      head={["Event", "Games", "Players", "Collected", "Claims", "Done"]}
      query={{ ...q, data: page }}
      what="Games"
      empty={q.data === null ? "Games aren’t on this server yet." : params.search ? "No event matches that search." : "No event had games on in these dates."}
      offset={params.offset}
      page={params.page}
      pageSize={params.pageSize}
      onPage={params.setPage}
      renderRow={(r) => (
        <ListRow key={String(r.event_id)} grid={GRID} onOpen={() => router.push(`/v2/events/${r.event_id}`)} label={`Open ${r.event_name}`}>
          <PersonCell name={r.event_name} sub={[r.club_name, dayLabel(r.event_datetime)].filter(Boolean).join(" · ")} />
          <span className="truncate">{gamesOf(r)}</span>
          <span className="dc-mono">{num(r.players)}</span>
          <span className="dc-mono">{r.cards_on ? num(r.collects) : "—"}</span>
          <span className="dc-mono">{r.hunt_on ? num(r.hunt_claims) : "—"}</span>
          <span className="dc-mono">{num(r.decks_completed + r.hunts_completed)}</span>
        </ListRow>
      )}
    />
  );
}

"use client";

/**
 * S5 Trash (709:11591): deleted Clubs / Events / Organisations, each a
 * server-paged list with Restore (asks first). People aren't kept in Trash.
 * Waits on deploy (batch 6 D23): "Deleted by X · 7 Dec" per row (one
 * GET /admin/trash/deleted-by per page and kind; an older server answers
 * 404 and the column stays away). Nothing is removed for good on a timer,
 * so there is no removed-for-good date. Waits on backend: Badges and
 * Speakers tabs, Delete now…
 */

import * as React from "react";
import { useListParams } from "@moa/app-kit";

import { useDeletedClubs, useRestoreClub, type AdminClub } from "@/features/clubs";
import { useDeletedEvents, useRestoreEvent } from "@/features/events";
import type { AdminEvent } from "@/features/events/schemas";
import { useDeletedOrgs, useRestoreOrg, type Org } from "@/features/orgs";
import { AdminConfirm } from "../ui/confirm";
import { ListScreen, ViewChips, countEyebrow, useRowAction } from "../ui/list-screen";
import { LimitedButton } from "../ui/role-limit";
import { ListRow, PersonCell } from "../ui/table";
import { eventDay } from "./events";
import { deletedByLine, useDeletedBy, type TrashKind } from "../data/batch6";

const VIEWS = [
  { id: "clubs", label: "Clubs" },
  { id: "events", label: "Events" },
  { id: "orgs", label: "Organisations" },
] as const;
type View = (typeof VIEWS)[number]["id"];
type Row = { id: number; name: string; sub: string };

const GRID = "grid-cols-[minmax(0,3fr)_minmax(0,1fr)]";
const BY_GRID = "grid-cols-[minmax(0,3fr)_minmax(0,2fr)_minmax(0,1fr)]";
const KIND: Record<View, TrashKind> = { clubs: "club", events: "event", orgs: "org" };
const SUBTITLE = "Deleted clubs, events and organisations. Restore puts them back as they were. People aren’t kept in Trash.";

function TrashList({ view }: { view: View }) {
  const params = useListParams({ pageSize: 25 });
  const q = { offset: params.offset, limit: params.pageSize };
  const clubs = useDeletedClubs(q);
  const events = useDeletedEvents(q);
  const orgs = useDeletedOrgs(q);
  const restoreClub = useRestoreClub();
  const restoreEvent = useRestoreEvent();
  const restoreOrg = useRestoreOrg();
  const act = useRowAction<Row, "restore">();
  const counts: Record<View, number | null> = { clubs: clubs.data?.total ?? null, events: events.data?.total ?? null, orgs: orgs.data?.total ?? null };

  const source = view === "clubs" ? clubs : view === "events" ? events : orgs;
  const rows: Row[] | undefined =
    view === "clubs"
      ? clubs.data?.items.map((c: AdminClub) => ({ id: c.id, name: c.name, sub: [c.slug, c.org?.name].filter(Boolean).join(" · ") }))
      : view === "events"
        ? events.data?.items.map((e: AdminEvent) => ({ id: e.id, name: e.name, sub: [e.club?.name, eventDay(e.event_datetime)].filter(Boolean).join(" · ") }))
        : orgs.data?.items.map((o: Org) => ({ id: o.id, name: o.name, sub: o.address ?? "" }));
  const data = rows ? { items: rows, total: counts[view] } : undefined;
  const by = useDeletedBy(KIND[view], rows?.map((r) => r.id) ?? []);
  const showBy = by.data != null;
  const grid = showBy ? BY_GRID : GRID;
  const noun = view === "orgs" ? ["organisation", "organisations"] : view === "events" ? ["event", "events"] : ["club", "clubs"];

  function restore(id: number) {
    return view === "clubs" ? restoreClub.mutateAsync(id) : view === "events" ? restoreEvent.mutateAsync(id) : restoreOrg.mutateAsync(id);
  }

  return (
    <ListScreen<Row>
      title="Trash"
      subtitle={SUBTITLE}
      views={<ViewChips views={VIEWS.map((v) => ({ ...v, count: counts[v.id] }))} value={view} onPick={(v) => params.setParam("view", v === "clubs" ? undefined : v)} />}
      eyebrow={`${countEyebrow(data?.total, noun[0]!, noun[1]!)} in Trash`}
      meta="Newest first"
      grid={grid}
      head={[noun[0]!.charAt(0).toUpperCase() + noun[0]!.slice(1), ...(showBy ? ["Deleted"] : []), ""]}
      query={{ ...source, data }}
      what={`Deleted ${noun[1]}`}
      empty={`No deleted ${noun[1]}.`}
      offset={params.offset}
      page={params.page}
      pageSize={params.pageSize}
      onPage={params.setPage}
      renderRow={(r) => (
        <ListRow key={r.id} grid={grid}>
          <PersonCell name={r.name} sub={r.sub} />
          {showBy ? <span className="dc-caption truncate text-dc-text">{deletedByLine(by.data?.get(r.id))}</span> : null}
          <span className="flex justify-end">
            <LimitedButton cap="moderate" tone="ghost" onClick={() => act.open(r, "restore")}>
              Restore
            </LimitedButton>
          </span>
        </ListRow>
      )}
    >
      <AdminConfirm
        open={act.row != null}
        onOpenChange={(v) => (v ? undefined : act.close())}
        spec={{ title: `Restore ${act.row?.name ?? ""}?`, body: "It comes back as it was before it was deleted, and shows where it used to.", confirmLabel: "Restore" }}
        onConfirm={() => restore(act.row!.id)}
      />
    </ListScreen>
  );
}

export function Trash() {
  const params = useListParams({ pageSize: 25 });
  const v = params.param("view");
  const view: View = v === "events" || v === "orgs" ? v : "clubs";
  return <TrashList key={view} view={view} />;
}

"use client";

/**
 * S5 Trash (709:11591): Clubs / Events / Organisations / Badges / Speakers
 * with counts; per kind a table (name + why, Deleted by, When, Removed for
 * good, Restore + Delete now…) and Figma's "People aren’t kept in Trash".
 * Clubs, events, organisations: today's server-paged lists + D23's
 * deleted-by. Badges and speakers: G28's Trash lists (first 50). Restore
 * asks first; Delete now… asks for the name typed (see data/trash.ts for
 * what the server can do). "Removed for good" shows the server's
 * `removed_for_good_at` (null today: nothing is purged on a timer, so the
 * subtitle says so instead of Figma's "kept 30 days").
 */

import * as React from "react";
import { useListParams } from "@moa/app-kit";
import { DcButton, DcTag } from "@moa/dc";

import { useDeletedClubs, useRestoreClub, type AdminClub } from "@/features/clubs";
import { useDeletedEvents, useRestoreEvent } from "@/features/events";
import type { AdminEvent } from "@/features/events/schemas";
import { useDeletedOrgs, useRestoreOrg, type Org } from "@/features/orgs";
import { AdminConfirm } from "../ui/confirm";
import { DetailBanner } from "../ui/detail";
import { ListScreen, ViewChips, countEyebrow, shortDayLabel, useRowAction } from "../ui/list-screen";
import { LimitedButton } from "../ui/role-limit";
import { ListRow, PersonCell } from "../ui/table";
import { useDeletedBy, type TrashKind } from "../data/batch6";
import { daysUntil, trashLine, useDeleteForGood, useTrashList, useTrashRestore, type TrashKindAll } from "../data/trash";

const VIEWS = [
  { id: "clubs", label: "Clubs" },
  { id: "events", label: "Events" },
  { id: "orgs", label: "Organisations" },
  { id: "badges", label: "Badges" },
  { id: "speakers", label: "Speakers" },
] as const;
type View = (typeof VIEWS)[number]["id"];
type Row = { id: number; name: string; how?: string | null; reason?: string | null; by?: string | null; at?: string | null; purge?: string | null };

// Figma: Club 342 / Deleted by 180 / When 90 / Removed for good 150 / actions 210, 12 apart.
const GRID = "grid-cols-[minmax(0,342fr)_minmax(0,180fr)_minmax(0,90fr)_minmax(0,150fr)_210px] gap-3";
const KIND: Record<View, TrashKindAll> = { clubs: "club", events: "event", orgs: "org", badges: "badge", speakers: "speaker" };
const NOUN: Record<View, [string, string]> = { clubs: ["club", "clubs"], events: ["event", "events"], orgs: ["organisation", "organisations"], badges: ["badge", "badges"], speakers: ["speaker", "speakers"] };

function Purge({ iso, now }: { iso: string | null | undefined; now: Date }) {
  if (!iso) return <span className="text-dc-text">—</span>;
  const d = daysUntil(iso, now);
  if (d <= 7) return <DcTag tone="warn">{d <= 0 ? "Today" : d === 1 ? "Tomorrow" : `In ${d} days`}</DcTag>;
  return <span className="text-dc-text">{shortDayLabel(iso, now)}</span>;
}

function TrashList({ view }: { view: View }) {
  const params = useListParams({ pageSize: 25 });
  const [now] = React.useState(() => new Date());
  const q = { offset: params.offset, limit: params.pageSize };
  const clubs = useDeletedClubs(q);
  const events = useDeletedEvents(q);
  const orgs = useDeletedOrgs(q);
  const badges = useTrashList("badges");
  const speakers = useTrashList("speakers");
  const restoreClub = useRestoreClub();
  const restoreEvent = useRestoreEvent();
  const restoreOrg = useRestoreOrg();
  const restoreOther = useTrashRestore();
  const forGood = useDeleteForGood();
  const act = useRowAction<Row, "restore" | "delete">();
  const keyset = (x: typeof badges) => (x.data ? x.data.items.length : null);
  const counts: Record<View, number | null> = { clubs: clubs.data?.total ?? null, events: events.data?.total ?? null, orgs: orgs.data?.total ?? null, badges: keyset(badges), speakers: keyset(speakers) };

  const older = view === "clubs" || view === "events" || view === "orgs";
  const base: Row[] | undefined =
    view === "clubs"
      ? clubs.data?.items.map((c: AdminClub) => ({ id: c.id, name: c.name }))
      : view === "events"
        ? events.data?.items.map((e: AdminEvent) => ({ id: e.id, name: e.name }))
        : view === "orgs"
          ? orgs.data?.items.map((o: Org) => ({ id: o.id, name: o.name }))
          : (view === "badges" ? badges : speakers).data?.items.map((i) => ({ id: i.id, name: (view === "badges" && i.emoji ? `${i.emoji} ` : "") + (i.name ?? i.display_name ?? `#${i.id}`), by: i.deleted_by?.name, at: i.deleted_at, purge: i.removed_for_good_at, how: (i as { how?: string }).how, reason: (i as { reason?: string }).reason }));
  const by = useDeletedBy((older ? KIND[view] : "club") as TrashKind, older ? (base?.map((r) => r.id) ?? []) : []);
  const rows = base?.map((r) => {
    if (!older) return r;
    const d = by.data?.get(r.id);
    return { ...r, by: d?.deleted_by?.name ?? null, at: d?.deleted_at ?? null, purge: d?.removed_for_good_at ?? null, how: d?.how, reason: d?.reason };
  });
  const source = view === "clubs" ? clubs : view === "events" ? events : view === "orgs" ? orgs : view === "badges" ? badges : speakers;
  const missing = !older && source.data === null;
  const data = rows ? { items: rows, total: counts[view] } : missing ? { items: [], total: 0 } : undefined;
  const timed = rows?.some((r) => r.purge);
  const [one, many] = NOUN[view];
  const Noun = one.charAt(0).toUpperCase() + one.slice(1);

  function restore(r: Row) {
    if (view === "clubs") return restoreClub.mutateAsync(r.id);
    if (view === "events") return restoreEvent.mutateAsync(r.id);
    if (view === "orgs") return restoreOrg.mutateAsync(r.id);
    return restoreOther.mutateAsync({ kind: KIND[view] as "badge" | "speaker", id: r.id });
  }

  return (
    <ListScreen<Row>
      title="Trash"
      subtitle={`Deleted clubs, events, organisations, badges and speakers · ${timed ? "kept 30 days, then removed for good" : "kept until someone deletes them for good"}`}
      views={<ViewChips views={VIEWS.map((v) => ({ ...v, count: counts[v.id] }))} value={view} onPick={(v) => params.setParam("view", v === "clubs" ? undefined : v)} />}
      eyebrow={countEyebrow(data?.total, one, many)}
      grid={GRID}
      head={[Noun, "Deleted by", "When", "Removed for good", ""]}
      query={{ ...source, data } as never}
      what={`Deleted ${many}`}
      empty={missing ? `The ${many} Trash isn’t on this server yet.` : `No deleted ${many}.`}
      offset={older ? params.offset : 0}
      page={older ? params.page : 1}
      pageSize={older ? params.pageSize : 50}
      onPage={params.setPage}
      renderRow={(r) => (
        <ListRow key={r.id} grid={GRID} className="py-3">
          <PersonCell name={r.name} sub={trashLine(r.how, r.reason)} avatar="none" />
          {r.by ? <PersonCell name={r.by} avatar={32} /> : <span className="text-dc-text">—</span>}
          <span className="text-dc-text">{r.at ? shortDayLabel(r.at, now) : "—"}</span>
          <span className="flex">
            <Purge iso={r.purge} now={now} />
          </span>
          <span className="flex items-center gap-1.5">
            <LimitedButton cap="moderate" size="sm" onClick={() => act.open(r, "restore")}>
              Restore
            </LimitedButton>
            <LimitedButton cap="destroy" size="sm" tone="ghost" onClick={() => act.open(r, "delete")}>
              Delete now…
            </LimitedButton>
          </span>
        </ListRow>
      )}
    >
      <DetailBanner tone="link" title="People aren’t kept in Trash">
        Deleting a person is permanent and asks for their name to be typed. Use Suspend if you might need them back.
      </DetailBanner>
      <AdminConfirm
        open={act.row != null && act.action === "restore"}
        onOpenChange={(v) => (v ? undefined : act.close())}
        spec={{ title: `Restore ${act.row?.name ?? ""}?`, body: "It comes back as it was before it was deleted, and shows where it used to.", confirmLabel: "Restore" }}
        onConfirm={() => restore(act.row!)}
      />
      <AdminConfirm
        open={act.row != null && act.action === "delete"}
        onOpenChange={(v) => (v ? undefined : act.close())}
        spec={{ title: `Delete ${act.row?.name ?? ""} for good?`, body: "It can’t be restored after this.", confirmLabel: "Delete for good", danger: true, typed: { label: `Type ${act.row?.name ?? ""} to confirm`, value: act.row?.name ?? "" } }}
        onConfirm={() => forGood.mutateAsync({ kind: KIND[view], id: act.row!.id })}
      />
    </ListScreen>
  );
}

export function Trash() {
  const params = useListParams({ pageSize: 25 });
  const v = params.param("view");
  const view: View = VIEWS.some((x) => x.id === v) ? (v as View) : "clubs";
  return <TrashList key={view} view={view} />;
}

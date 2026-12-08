"use client";

/**
 * BL1 Badges (724:22165) on GET /badges/admin: All / Automatic / By hand
 * with counts, search, sort; New badge; Delete… with a typed confirm. A row
 * opens today's badge page (B1, W4). The endpoint returns the whole
 * catalogue (tens of rows), so it is filtered and paged here.
 * Waits on deploy (batch 6 D27): "Last 7 days" per badge (with the 30-day
 * count beside it); an older server sends neither and the column isn't
 * drawn. Counts grow with users (cache, §11.1).
 */

import * as React from "react";
import { useRouter } from "next/navigation";
import { useListParams } from "@moa/app-kit";
import { DcSearchField, DcSelect, DcTag } from "@moa/dc";

import { NewBadgeButton, useBadges, useDeleteBadge, type Badge } from "@/features/badges";
import { AdminConfirm } from "../ui/confirm";
import { ListExport } from "../ui/export";
import { ListScreen, ViewChips, countEyebrow, localPage, matchesSearch, num, useRowAction } from "../ui/list-screen";
import { LimitedButton, useCanV2 } from "../ui/role-limit";
import { ListRow, PersonCell } from "../ui/table";

export const BADGE_VIEWS = [
  { id: "all", label: "All" },
  { id: "auto", label: "Automatic" },
  { id: "hand", label: "By hand" },
] as const;
export type BadgeView = (typeof BADGE_VIEWS)[number]["id"];

const SORTS = [
  { value: "given", label: "Most given" },
  { value: "name", label: "Name A–Z" },
] as const;

/** Automatic when a metric and threshold award it; by hand otherwise. */
export function isAutomatic(b: Pick<Badge, "trigger_metric">): boolean {
  return Boolean(b.trigger_metric);
}

export function inBadgeView(view: BadgeView, b: Badge): boolean {
  return view === "all" || (view === "auto") === isAutomatic(b);
}

const GRID = "grid-cols-[minmax(0,2.6fr)_minmax(0,0.8fr)_minmax(0,1.6fr)_minmax(0,0.8fr)_minmax(0,0.8fr)]";
const RECENT_GRID = "grid-cols-[minmax(0,2.6fr)_minmax(0,0.8fr)_minmax(0,1.6fr)_minmax(0,0.8fr)_minmax(0,1fr)_minmax(0,0.8fr)]";
const PAGE = 25;

function rule(b: Badge): string {
  if (!b.trigger_metric) return "Given by hand";
  return `${b.trigger_metric.replace(/_/g, " ")} ≥ ${num(b.threshold ?? 0)}`;
}

export function Badges() {
  const router = useRouter();
  const params = useListParams({ pageSize: PAGE });
  const view = (BADGE_VIEWS.some((v) => v.id === params.param("view")) ? params.param("view") : "all") as BadgeView;
  const sort = params.param("sort") === "name" ? "name" : "given";
  const list = useBadges();
  const remove = useDeleteBadge();
  const act = useRowAction<Badge, "delete">();
  const canCreate = useCanV2("manage_content");
  const keep = (b: Badge) => inBadgeView(view, b) && matchesSearch(params.search, b.name, b.slug, b.description);
  const compare = sort === "name" ? (a: Badge, b: Badge) => a.name.localeCompare(b.name) : (a: Badge, b: Badge) => (b.claimed_count ?? 0) - (a.claimed_count ?? 0);
  const data = localPage(list.data, keep, params.offset, params.pageSize, compare);
  /* Batch 6 sends the recent counts on every row; an older server on none. */
  const recent = list.data?.some((b) => b.given_last_7_days != null) === true;
  const grid = recent ? RECENT_GRID : GRID;
  const count = (v: BadgeView) => (list.data ? list.data.filter((b) => inBadgeView(v, b)).length : null);

  return (
    <ListScreen<Badge>
      title="Badges"
      subtitle="What people and clubs earn, automatically or from you"
      actions={
        <>
          <ListExport<Badge>
            filename="badges"
            columns={[
              { header: "Badge", value: (b) => b.name },
              { header: "For", value: (b) => (b.badge_type === "club" ? "Clubs" : "People") },
              { header: "How", value: rule },
              { header: "Given", value: (b) => b.claimed_count ?? 0 },
              ...(recent ? [{ header: "Last 7 days", value: (b: Badge) => b.given_last_7_days ?? "" }, { header: "Last 30 days", value: (b: Badge) => b.given_last_30_days ?? "" }] : []),
            ]}
            fetchPage={async (offset, limit) => localPage(list.data, keep, offset, limit, compare) ?? { items: [], total: 0 }}
            disabled={!list.data}
          />
          {canCreate ? <NewBadgeButton /> : null}
        </>
      }
      views={<ViewChips views={BADGE_VIEWS.map((v) => ({ ...v, count: count(v.id) }))} value={view} onPick={(v) => params.setParam("view", v === "all" ? undefined : v)} />}
      filters={
        <>
          <DcSearchField value={params.searchInput} onChange={params.setSearchInput} placeholder="Badge name…" label="Search badges" className="min-w-60 flex-1" />
          <DcSelect label="Sort" value={sort} options={SORTS} onChange={(v) => params.setParam("sort", v === "given" ? undefined : v)} />
        </>
      }
      eyebrow={countEyebrow(data?.total, "badge", "badges")}
      meta={SORTS.find((s) => s.value === sort)!.label}
      grid={grid}
      head={["Badge", "For", "How it’s given", "Given", ...(recent ? ["Last 7 days"] : []), ""]}
      query={{ ...list, data }}
      what="Badges"
      empty={params.search ? "No badge matches that search." : "No badges here yet."}
      offset={params.offset}
      page={params.page}
      pageSize={params.pageSize}
      onPage={params.setPage}
      renderRow={(b) => (
        <ListRow key={b.id} grid={grid} onOpen={() => router.push(`/v2/badges/${b.id}`)} label={`Open ${b.name}`}>
          <PersonCell name={b.name} sub={b.description} initials={b.emoji || undefined} />
          <span>{b.badge_type === "club" ? "Clubs" : "People"}</span>
          <span className="truncate">{isAutomatic(b) ? rule(b) : <DcTag tone="neutral">By hand</DcTag>}</span>
          <span className="dc-mono">{num(b.claimed_count ?? 0)}</span>
          {recent ? (
            <span className="flex flex-col">
              <span className="dc-mono">{num(b.given_last_7_days)}</span>
              <span className="dc-caption text-dc-muted">{num(b.given_last_30_days)} in 30 days</span>
            </span>
          ) : null}
          <span className="flex justify-end" onClick={(e) => e.stopPropagation()}>
            <LimitedButton cap="destroy" tone="ghost" danger onClick={() => act.open(b, "delete")}>
              Delete…
            </LimitedButton>
          </span>
        </ListRow>
      )}
    >
      <AdminConfirm
        open={act.row != null}
        onOpenChange={(v) => (v ? undefined : act.close())}
        spec={{
          title: `Delete ${act.row?.name ?? ""}?`,
          body: `${num(act.row?.claimed_count ?? 0)} ${act.row?.claimed_count === 1 ? "holder loses" : "holders lose"} it. This can’t be undone.`,
          confirmLabel: "Delete badge",
          danger: true,
          typed: { label: `Type ${act.row?.slug ?? ""} to confirm`, value: act.row?.slug ?? "" },
        }}
        onConfirm={() => remove.mutateAsync(act.row!.id)}
      />
    </ListScreen>
  );
}

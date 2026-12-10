"use client";

/**
 * BL1 Badges (724:22165) on GET /badges/admin: All / Automatic / By hand
 * with counts, search; New badge; most given first (Figma's meta; its four
 * sample rows aren't in that order, assumed illustrative). A row opens the
 * badge page (B1), which holds Delete… (Figma draws no row actions here). The endpoint returns the whole
 * catalogue (tens of rows), so it is filtered and paged here.
 * Waits on deploy (batch 6 D27): "Last 7 days" per badge (with the 30-day
 * count beside it); an older server sends neither and the column isn't
 * drawn. Counts grow with users (cache, §11.1).
 */

import * as React from "react";
import { useRouter } from "next/navigation";
import { useListParams } from "@moa/app-kit";
import { DcButton, DcSearchField } from "@moa/dc";

import { BadgeFormDialog, useBadges, type Badge } from "@/features/badges";
import { ListScreen, ViewChips, countEyebrow, localPage, matchesSearch, num, sep } from "../ui/list-screen";
import { useCanV2 } from "../ui/role-limit";
import { ListRow, PersonCell } from "../ui/table";

export const BADGE_VIEWS = [
  { id: "all", label: "All" },
  { id: "auto", label: "Automatic" },
  { id: "hand", label: "By hand" },
] as const;
export type BadgeView = (typeof BADGE_VIEWS)[number]["id"];

/** Automatic when a metric and threshold award it; by hand otherwise. */
export function isAutomatic(b: Pick<Badge, "trigger_metric">): boolean {
  return Boolean(b.trigger_metric);
}

export function inBadgeView(view: BadgeView, b: Badge): boolean {
  return view === "all" || (view === "auto") === isAutomatic(b);
}

// Figma: Badge 336 / Type 110 / Given when 336 / Given 100 / Last 7 days 90, 12 apart.
const GRID = "grid-cols-[minmax(0,336fr)_minmax(0,110fr)_minmax(0,336fr)_minmax(0,100fr)] gap-3";
const RECENT_GRID = "grid-cols-[minmax(0,336fr)_minmax(0,110fr)_minmax(0,336fr)_minmax(0,100fr)_minmax(0,90fr)] gap-3";
const PAGE = 25;

/** "Given when": the badge's own line, else its rule ("events attended ≥ 5"). */
export function givenWhen(b: Pick<Badge, "description" | "trigger_metric" | "threshold">): string {
  if (b.description?.trim()) return b.description.trim();
  if (!b.trigger_metric) return "Given by hand";
  return `${b.trigger_metric.replace(/_/g, " ")} ≥ ${num(b.threshold ?? 0)}`;
}

/** "Since Jan 2025" (exported for tests). */
export function sinceLabel(iso: string | null | undefined): string | null {
  const d = iso ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return null;
  return sep(`Since ${d.toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", month: "short", year: "numeric" })}`);
}

export function Badges() {
  const router = useRouter();
  const params = useListParams({ pageSize: PAGE });
  const view = (BADGE_VIEWS.some((v) => v.id === params.param("view")) ? params.param("view") : "all") as BadgeView;
  const list = useBadges();
  const canCreate = useCanV2("manage_content");
  const [creating, setCreating] = React.useState(false);
  const keep = (b: Badge) => inBadgeView(view, b) && matchesSearch(params.search, b.name, b.slug, b.description);
  const compare = (a: Badge, b: Badge) => (b.claimed_count ?? 0) - (a.claimed_count ?? 0) || a.name.localeCompare(b.name);
  const data = localPage(list.data, keep, params.offset, params.pageSize, compare);
  /* Batch 6 sends the recent counts on every row; an older server on none. */
  const recent = list.data?.some((b) => b.given_last_7_days != null) === true;
  const grid = recent ? RECENT_GRID : GRID;
  const count = (v: BadgeView) => (list.data ? list.data.filter((b) => inBadgeView(v, b)).length : null);

  return (
    <ListScreen<Badge>
      title="Badges"
      subtitle={list.data ? `Badges people earn in the app · ${countEyebrow(list.data.length, "badge", "badges")}` : "Badges people earn in the app"}
      actions={
        canCreate ? (
          <DcButton size="md" onClick={() => setCreating(true)}>
            New badge
          </DcButton>
        ) : null
      }
      views={<ViewChips views={BADGE_VIEWS.map((v) => ({ ...v, count: count(v.id) }))} value={view} onPick={(v) => params.setParam("view", v === "all" ? undefined : v)} />}
      filters={<DcSearchField value={params.searchInput} onChange={params.setSearchInput} placeholder="Search badges…" label="Search badges" className="min-w-60 flex-1" />}
      eyebrow={countEyebrow(data?.total, "badge", "badges")}
      meta="Most given first"
      grid={grid}
      head={["Badge", "Type", "Given when", <span key="g" className="block text-right">Given</span>, ...(recent ? [<span key="r" className="block text-right">Last 7 days</span>] : [])]}
      query={{ ...list, data }}
      what="Badges"
      empty={params.search ? "No badge matches that search." : "No badges here yet."}
      offset={params.offset}
      page={params.page}
      pageSize={params.pageSize}
      onPage={params.setPage}
      renderRow={(b) => (
        <ListRow key={b.id} grid={grid} onOpen={() => router.push(`/v2/badges/${b.id}`)} label={`Open ${b.name}`} className="py-3">
          <PersonCell name={b.name} sub={sinceLabel(b.created_at)} avatar="none" spaced />
          <span className="text-dc-text">{isAutomatic(b) ? "Automatic" : "By hand"}</span>
          <span className="truncate text-dc-text">{givenWhen(b)}</span>
          <span className="text-right">{num(b.claimed_count ?? 0)}</span>
          {recent ? <span className="text-right" title={b.given_last_30_days != null ? `${num(b.given_last_30_days)} in 30 days` : undefined}>{b.given_last_7_days != null ? num(b.given_last_7_days) : "—"}</span> : null}
        </ListRow>
      )}
    >
      {canCreate ? <BadgeFormDialog open={creating} onOpenChange={setCreating} /> : null}
    </ListScreen>
  );
}

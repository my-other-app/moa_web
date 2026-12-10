"use client";

/**
 * CLL1 Clubs — all (723:20106) and CL1 Applications (700:4221) on
 * GET /clubs/admin/list, plus CD1 Web addresses as a view.
 *
 * Views (CL1's chips): Applications (Open per row; Approve / Reject… live
 * on C1; bulk approve of ticked rows whose checks are all clear, from the
 * dark bar under the table) / All clubs / Paying / Custom domain problems /
 * Blocked; Verified and Warned stay reachable by address (?view=). Search, organisation, sort, all
 * on the server. Create a club opens today's wizard (G52, restyle later).
 *
 * Backend batch 3 (waits on deploy): Paying view (`paying=true`) and the
 * Plan column from each row's `plan`; the Checks column on Applications
 * (one GET /admin/clubs/checks?ids= for the page). An older server ignores
 * `paying` and sends no plan or checks: the Plan column falls back to the
 * plan asked for, the Checks column says "—".
 * Backend batch 4 D (waits on deploy): Warned / Blocked views
 * (`moderation=`) and each row's standing ("Warned 7 Dec"); batch 5: the
 * Verified tag on rows. An older server ignores `moderation`: the view then
 * says it can't filter yet instead of passing every club off as warned.
 */

import * as React from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { qk } from "@moa/api";
import { useListParams } from "@moa/app-kit";
import { DcButton, DcCheckbox, DcSearchField, DcSelect, DcTag } from "@moa/dc";
import { cn, toast } from "@moa/ui";

import { CreateClubWizard, fetchClubs, requestedPlanText, useClubs, type AdminClub } from "@/features/clubs";
import { approveClub } from "@/features/clubs/api";
import { AdminConfirm } from "../ui/confirm";
import { ListExport } from "../ui/export";
import { ListScreen, ViewChips, countEyebrow, monthLabel, num, shortDayLabel } from "../ui/list-screen";
import { useCanV2 } from "../ui/role-limit";
import { ListRow, PersonCell } from "../ui/table";
import { useOrgPage } from "./orgs-data";
import { ClubDomains } from "./club-domains";
import { useClubDomains } from "@/features/club-domains";
import { checksSummary, useClubChecksMany, type ClubChecks } from "../data/console";

export const CLUB_VIEWS = [
  { id: "waiting", label: "Applications" },
  { id: "all", label: "All clubs" },
  { id: "paying", label: "Paying" },
  { id: "domains", label: "Custom domain problems" },
  { id: "blocked", label: "Blocked" },
  // Not drawn as chips in CL1/CLL1; reachable by address (?view=) and shown while open.
  { id: "verified", label: "Verified" },
  { id: "warned", label: "Warned" },
] as const;
// CL1 (Applications open) and CLL1 (every other view) draw different chip rows for the same views.
const CHIP_VIEWS: readonly ClubView[] = ["waiting", "all", "paying", "domains", "blocked"];
const CHIP_VIEWS_ALL: readonly ClubView[] = ["all", "waiting", "verified", "paying", "domains"];
const CHIP_LABEL_ALL: Partial<Record<ClubView, string>> = { waiting: "Waiting for checks", domains: "Web addresses" };
export type ClubView = (typeof CLUB_VIEWS)[number]["id"];

export const CLUB_SORTS = [
  { value: "followers", label: "Most followers", meta: "Most followers first" },
  { value: "newest", label: "Newest first", meta: "Newest first" },
  { value: "oldest", label: "Oldest first", meta: "Oldest first" },
  { value: "name", label: "Name A–Z", meta: "Name A–Z" },
] as const;
export type ClubSort = (typeof CLUB_SORTS)[number]["value"];

const SORT_PARAMS: Record<ClubSort, { sort: string; order: string }> = {
  followers: { sort: "followers", order: "desc" },
  newest: { sort: "created", order: "desc" },
  oldest: { sort: "created", order: "asc" },
  name: { sort: "name", order: "asc" },
};

export function clubViewOf(v: string | undefined): ClubView {
  return CLUB_VIEWS.some((x) => x.id === v) ? (v as ClubView) : "all";
}
export function clubSortOf(v: string | undefined, view: ClubView): ClubSort {
  if (CLUB_SORTS.some((x) => x.value === v)) return v as ClubSort;
  // CL1: applications oldest-waiting first, so nobody waits longest.
  return view === "waiting" ? "oldest" : "followers";
}

export function clubQuery(view: ClubView, sort: ClubSort, search: string, org: string | undefined, offset: number, limit: number) {
  return {
    search: search.trim() || undefined,
    orgId: org ? Number(org) : undefined,
    isVerified: view === "verified" ? true : view === "waiting" ? false : undefined,
    paying: view === "paying" ? true : undefined,
    moderation: view === "warned" || view === "blocked" ? view : undefined,
    ...SORT_PARAMS[sort],
    offset,
    limit,
  };
}

// Figma CLL1: 400 / 200 / 90 / 70 / 90 / 110 at gap 12 inside the 1020 row.
const GRID = "gap-3 grid-cols-[minmax(0,400fr)_minmax(0,200fr)_minmax(0,90fr)_minmax(0,70fr)_minmax(0,90fr)_minmax(0,110fr)]";
// CL1's columns at 1440: tick 36, club 180, organisation 232, plan 152, checks 162, waiting 108, Open.
const APP_GRID = "gap-0 grid-cols-[36px_minmax(0,180fr)_minmax(0,232fr)_minmax(0,152fr)_minmax(0,162fr)_minmax(0,108fr)_minmax(0,150fr)]";
const PAGE = 25;
// CL1's tick: a 24×18 box, the selected-yellow fill in both themes, a 10px mark.
const TICK = "h-[18px] w-6 checked:!bg-[length:17px_17px] checked:bg-[#f9ffa1]";

function useCount(view: "all" | "waiting" | "verified" | "paying" | "warned" | "blocked"): number | null {
  const q = useClubs(clubQuery(view, "newest", "", undefined, 0, 1));
  if (!q.data) return null;
  // An older server ignores `moderation`: its count would be every club's.
  if ((view === "warned" || view === "blocked") && moderationIgnored(view, q.data.items)) return null;
  return q.data.total;
}

/** Rows the server didn't filter by standing: an older server (exported for tests). */
export function moderationIgnored(view: ClubView, rows: readonly Pick<AdminClub, "moderation_state">[]): boolean {
  if (view !== "warned" && view !== "blocked") return false;
  return rows.some((r) => r.moderation_state !== view);
}

/** "Warned 7 Dec" / "Blocked" for a row; null in good standing or from an older server (exported for tests). */
export function standingCell(c: Pick<AdminClub, "moderation_state" | "moderation_at">): string | null {
  if (!c.moderation_state || c.moderation_state === "ok") return null;
  const word = c.moderation_state === "warned" ? "Warned" : "Blocked";
  const d = c.moderation_at ? new Date(c.moderation_at) : null;
  return d && !Number.isNaN(d.getTime()) ? `${word} ${new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" }).format(d)}` : word;
}

function ClubViewChips({ value, onPick }: { value: ClubView; onPick: (v: ClubView) => void }) {
  const counts: Record<ClubView, number | null> = {
    all: useCount("all"),
    waiting: useCount("waiting"),
    verified: useCount("verified"),
    paying: useCount("paying"),
    warned: useCount("warned"),
    blocked: useCount("blocked"),
    domains: useClubDomains({ offset: 0, limit: 1 }).data?.total ?? null,
  };
  const order = value === "waiting" ? CHIP_VIEWS : CHIP_VIEWS_ALL;
  const ids = order.includes(value) ? order : [...order, value];
  const shown = ids.map((id) => CLUB_VIEWS.find((v) => v.id === id)!);
  return <ViewChips views={shown.map((v) => ({ ...v, label: value === "waiting" ? v.label : (CHIP_LABEL_ALL[v.id] ?? v.label), count: counts[v.id] }))} value={value} onPick={onPick} />;
}

function subtitleOf(all: number | null, verified: number | null, waiting: number | null, apps: boolean): string {
  if (all == null) return "Every club on MyOtherApp";
  const parts = [`${num(all)} clubs`];
  if (verified != null) parts.push(`${num(verified)} verified`);
  if (waiting != null) parts.push(`${num(waiting)} waiting for ${apps ? "approval" : "checks"}`);
  return parts.join(" · ");
}

/** The Plan column: the current plan (batch 3), else the plan asked for on a waiting club (exported for tests). */
export function planCell(c: Pick<AdminClub, "plan" | "is_verified" | "requested_plan" | "requested_cycle">): string {
  if (!c.is_verified && (c.plan?.name || c.requested_plan)) return `${planPicked(c)} picked`;
  if (c.plan?.name && c.plan.cycle) return `${c.plan.name} ${c.plan.cycle}${c.plan.status === "past_due" ? " · past due" : ""}`;
  if (c.plan?.name) {
    const trial = c.plan.source === "free_trial" || c.plan.source === "enterprise_trial";
    return `${c.plan.name}${trial ? " · trial" : c.plan.source === "complimentary" ? " · given" : c.plan.status === "past_due" ? " · past due" : ""}`;
  }
  if (!c.is_verified && c.requested_plan) return `${requestedPlanText(c.requested_plan, c.requested_cycle)} picked`;
  return "—";
}

/** CLL1's Events: the count, or "1 draft" while a club has only drafts (proposed draft_events_count; exported for tests). */
export function eventsCell(c: Pick<AdminClub, "events_count" | "draft_events_count">): string {
  if (c.events_count === 0 && c.draft_events_count) return `${num(c.draft_events_count)} ${c.draft_events_count === 1 ? "draft" : "drafts"}`;
  return num(c.events_count);
}

/** CL1's Checks words: "All clear", "Email not confirmed" (the applicant's step, alone), else "N to look at" (exported for tests). */
export function checksWords(checks: Pick<ClubChecks, "all_clear" | "checks">): { tone: "good" | "warn"; text: string } {
  if (checks.all_clear) return { tone: "good", text: "All clear" };
  const { failed } = checksSummary(checks);
  if (failed === 1 && checks.checks.email_confirmed === false) return { tone: "warn", text: "Email not confirmed" };
  return { tone: "warn", text: `${failed} to look at` };
}

function ChecksCell({ checks }: { checks: ClubChecks | undefined }) {
  if (!checks) return <span className="text-dc-muted">—</span>;
  const w = checksWords(checks);
  return (
    <span>
      <DcTag tone={w.tone}>{w.text}</DcTag>
    </span>
  );
}

/** CL1's Plan picked: "Growth trial", "Free"; the current plan (batch 3) else the plan asked for (exported for tests). */
export function planPicked(c: Pick<AdminClub, "plan" | "requested_plan" | "requested_cycle">): string {
  if (c.plan?.name) {
    const trial = c.plan.source === "free_trial" || c.plan.source === "enterprise_trial";
    return `${c.plan.name}${trial ? " trial" : ""}`;
  }
  return requestedPlanText(c.requested_plan, c.requested_cycle) ?? "—";
}

/** CL1's Waiting: "5 hours", "1 day", "3 days" since the application (exported for tests). */
export function waitingFor(iso: string | null | undefined, now = Date.now()): string {
  if (!iso) return "—";
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "—";
  const hours = Math.max(0, Math.floor((now - t) / 3_600_000));
  if (hours < 1) return "Just now";
  if (hours < 24) return hours === 1 ? "1 hour" : `${hours} hours`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "1 day" : `${days} days`;
}

/** "Devika S. · Kollam": the owner's first name and initial, then the club's place. */
export function applicantLine(c: Pick<AdminClub, "owner_name" | "location_name" | "owner_email">): string {
  const words = (c.owner_name ?? "").trim().split(/\s+/).filter(Boolean);
  const who = words.length === 0 ? null : words.length === 1 ? words[0]! : `${words[0]} ${words[words.length - 1]![0]!.toUpperCase()}.`;
  return [who ?? c.owner_email, c.location_name].filter(Boolean).join(" · ");
}

export function Clubs() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useListParams({ pageSize: PAGE });
  const view = clubViewOf(params.param("view"));
  const sort = clubSortOf(params.param("sort"), view);
  const org = params.param("org");
  const query = clubQuery(view, sort, params.search, org, params.offset, params.pageSize);
  const page = useClubs(query, { enabled: view !== "domains" });
  // The Applications column: one checks call for the page (batch 3).
  const checks = useClubChecksMany(view === "waiting" ? (page.data?.items ?? []).map((c) => c.id) : []);
  const orgs = useOrgPage({ offset: 0, limit: 100 });
  const canModerate = useCanV2("moderate");
  const canCreate = useCanV2("manage_content");
  const [creating, setCreating] = React.useState(false);
  const [ticked, setTicked] = React.useState<number[]>([]);
  const [bulkOpen, setBulkOpen] = React.useState(false);
  const all = useCount("all");
  const verified = useCount("verified");
  const waiting = useCount("waiting");

  const pickView = (v: ClubView) => {
    setTicked([]);
    params.setParam("view", v === "all" ? undefined : v);
  };
  const header = {
    title: "Clubs",
    subtitle: subtitleOf(all, verified, waiting, view === "waiting"),
    actions: canCreate ? (
      <DcButton onClick={() => setCreating(true)}>Create a club</DcButton>
    ) : null,
  };
  const chips = <ClubViewChips value={view} onPick={pickView} />;

  if (view === "domains") {
    return (
      <>
        <ClubDomains views={chips} />
        <CreateClubWizard open={creating} onOpenChange={setCreating} />
      </>
    );
  }

  const ignored = page.data ? moderationIgnored(view, page.data.items) : false;
  const rows = ignored ? [] : (page.data?.items ?? []);
  // A selection never outlives its rows (today's selectionWithin rule).
  const selected = ticked.filter((id) => rows.some((r) => r.id === id && !r.is_verified));
  // Only clubs with every check clear are approved together (CL1's bar).
  const clear = selected.filter((id) => checks.data?.get(id)?.all_clear === true);
  const selectedNames = rows.filter((r) => selected.includes(r.id)).map((r) => r.name);
  const apps = view === "waiting";
  const orgOptions = [{ value: "", label: "Any organisation" }, ...(orgs.data?.items ?? []).map((o) => ({ value: String(o.id), label: o.name }))];

  async function approveTicked() {
    let ok = 0;
    for (const id of clear) {
      try {
        await approveClub(id);
        ok += 1;
      } catch {
        /* reported below */
      }
    }
    await queryClient.invalidateQueries({ queryKey: qk.clubs.all });
    setTicked([]);
    if (ok < clear.length) throw new Error(`Approved ${ok} of ${clear.length}. The rest didn’t go through; try them one by one.`);
    toast.success(`Approved ${ok} ${ok === 1 ? "club" : "clubs"}`);
  }

  return (
    <ListScreen<AdminClub>
      title={header.title}
      subtitle={header.subtitle}
      actions={
        apps ? header.actions : <>
          <ListExport<AdminClub>
            tone="ghost"
            filename="clubs"
            columns={[
              { header: "Club", value: (c) => c.name },
              { header: "Handle", value: (c) => c.slug ?? "" },
              { header: "Organisation", value: (c) => c.org?.name ?? "" },
              { header: "Followers", value: (c) => c.followers_count },
              { header: "Events", value: (c) => c.events_count },
              { header: "Verified", value: (c) => (c.is_verified ? "yes" : "no") },
              { header: "Sign-in email", value: (c) => c.owner_email ?? "" },
              { header: "Created", value: (c) => c.created_at ?? "" },
            ]}
            fetchPage={(offset, limit) => fetchClubs({ ...query, offset, limit })}
            disabled={page.data?.total === 0}
          />
          {header.actions}
        </>
      }
      views={chips}
      filters={
        <>
          <DcSearchField value={params.searchInput} onChange={params.setSearchInput} placeholder={apps ? "Club, college or owner" : "Club name or web address…"} label="Search clubs" className="min-w-60 flex-1" />
          <DcSelect label="Organisation" value={org ?? ""} options={orgOptions} onChange={(v) => params.setParam("org", v || undefined)} />
          <DcSelect label="Sort" value={sort} options={CLUB_SORTS} onChange={(v) => params.setParam("sort", v)} />
        </>
      }
      above={
        ignored ? (
          <p className="dc-small text-dc-muted">This server can’t list clubs by standing yet (it arrives with the next server update). Each club’s page shows its standing.</p>
        ) : null
      }
      eyebrow={apps ? "Waiting for approval" : countEyebrow(page.data?.total, "club", "clubs")}
      meta={apps ? [page.data?.total != null ? num(page.data.total) : null, CLUB_SORTS.find((s) => s.value === sort)!.label.toLowerCase()].filter(Boolean).join(" · ") : CLUB_SORTS.find((s) => s.value === sort)!.meta}
      grid={apps ? APP_GRID : GRID}
      head={apps ? [<DcCheckbox key="all" aria-label="Tick every club on this page" className={TICK} checked={rows.length > 0 && selected.length === rows.length} disabled={!canModerate} onChange={(e) => setTicked(e.target.checked ? rows.map((r) => r.id) : [])} />, "Club", "Organisation", "Plan picked", "Checks", "Waiting", ""] : ["Club", "Organisation", "Followers", "Events", "Plan", "Status"]}
      query={ignored ? { ...page, data: { items: [], total: 0 } } : page}
      what="Clubs"
      empty={params.search || org ? "No club matches these filters." : apps ? "No applications waiting. New ones show here." : "No clubs yet."}
      offset={params.offset}
      page={params.page}
      pageSize={params.pageSize}
      onPage={(p) => {
        setTicked([]);
        params.setPage(p);
      }}
      renderRow={(c) =>
        apps ? (
          <ListRow key={c.id} grid={APP_GRID} onOpen={() => router.push(`/v2/clubs/${c.id}`)} label={`Open ${c.name}`} className={cn("h-[61px] py-0 last:h-[60px]", selected.includes(c.id) && "bg-dc-accent-soft hover:bg-dc-accent-soft")}>
            <span onClick={(e) => e.stopPropagation()}>
              <DcCheckbox
                aria-label={`Tick ${c.name}`}
                className={TICK}
                checked={selected.includes(c.id)}
                disabled={!canModerate}
                onChange={(e) => setTicked((t) => (e.target.checked ? [...t, c.id] : t.filter((x) => x !== c.id)))}
              />
            </span>
            <span className="min-w-0">
              <span className="dc-small-medium block truncate text-dc-ink">{c.name}</span>
              <span className="dc-caption block truncate text-dc-muted">{applicantLine(c)}</span>
            </span>
            <span className="truncate">{c.org?.name ?? "No organisation"}</span>
            <span className="truncate">{planPicked(c)}</span>
            <ChecksCell checks={checks.data?.get(c.id)} />
            <span>{waitingFor(c.created_at)}</span>
            <span onClick={(e) => e.stopPropagation()}>
              <DcButton size="sm" onClick={() => router.push(`/v2/clubs/${c.id}`)}>
                Open
              </DcButton>
            </span>
          </ListRow>
        ) : (
          <ListRow key={c.id} grid={GRID} className="py-3" onOpen={() => router.push(`/v2/clubs/${c.id}`)} label={`Open ${c.name}`}>
            <PersonCell avatar="none" name={c.name} sub={[c.slug, c.is_verified ? monthLabel(c.created_at) && `since ${monthLabel(c.created_at)}` : c.created_at && `applied ${shortDayLabel(c.created_at)}`].filter(Boolean).join(" · ")} />
            <span className="truncate text-dc-text">{c.org?.name ?? "—"}</span>
            <span className="text-right">{num(c.followers_count)}</span>
            <span className="text-right">{eventsCell(c)}</span>
            <span className="line-clamp-2 text-dc-text">{planCell(c)}</span>
            <span className="flex flex-wrap gap-1">
              {standingCell(c) ? <DcTag tone={c.moderation_state === "blocked" ? "bad" : "warn"}>{standingCell(c)}</DcTag> : c.is_verified ? <DcTag tone="good">Verified</DcTag> : <DcTag tone="info">Waiting</DcTag>}
            </span>
          </ListRow>
        )
      }
    >
      {apps && selected.length > 0 && canModerate ? (
        <div className="flex h-14 items-center gap-4 rounded-dc-xl bg-dc-hero px-5 text-[var(--text-on-secondary)]">
          <p className="dc-body-medium min-w-0 flex-1 truncate">
            {selected.length} selected · {selectedNames.join(", ")}
          </p>
          <p className="dc-small hidden md:block">Only clubs with all checks clear can be approved together</p>
          <DcButton size="sm" tone="accent" disabled={clear.length === 0} onClick={() => setBulkOpen(true)}>
            Approve {clear.length}
          </DcButton>
        </div>
      ) : null}
      <AdminConfirm
        open={bulkOpen}
        onOpenChange={setBulkOpen}
        spec={{ title: `Approve ${clear.length} ${clear.length === 1 ? "club" : "clubs"}?`, body: "Each goes live and shows in the app. They’re approved one at a time; any that fail stay ticked in the list.", confirmLabel: `Approve ${clear.length}` }}
        onConfirm={approveTicked}
      />
      <CreateClubWizard open={creating} onOpenChange={setCreating} />
    </ListScreen>
  );
}

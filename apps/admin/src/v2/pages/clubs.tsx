"use client";

/**
 * CLL1 Clubs — all (723:20106) and CL1 Applications (700:4221) on
 * GET /clubs/admin/list, plus CD1 Web addresses as a view.
 *
 * Views: All clubs / Waiting for checks (the applications: Approve,
 * Reject… with the reason mailed to the applicant, bulk approve of the
 * ticked rows) / Verified / Web addresses. Search, organisation, sort, all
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
import { DcButton, DcSearchField, DcSelect, DcTag } from "@moa/dc";
import { toast } from "@moa/ui";

import { CreateClubWizard, fetchClubs, requestedPlanText, useApproveClub, useClubs, type AdminClub } from "@/features/clubs";
import { approveClub } from "@/features/clubs/api";
import { useRejectClub } from "@/features/clubs/queries";
import { useOpsFeature } from "@/features/ops/queries";
import { AdminConfirm } from "../ui/confirm";
import { ListExport } from "../ui/export";
import { ListScreen, ViewChips, countEyebrow, monthLabel, num, useRowAction } from "../ui/list-screen";
import { LimitedButton, useCanV2 } from "../ui/role-limit";
import { ListRow, PersonCell } from "../ui/table";
import { useOrgPage } from "./orgs-data";
import { ClubDomains } from "./club-domains";
import { useClubDomains } from "@/features/club-domains";
import { checksSummary, useClubChecksMany, type ClubChecks } from "../data/console";

export const CLUB_VIEWS = [
  { id: "all", label: "All clubs" },
  { id: "waiting", label: "Waiting for checks" },
  { id: "verified", label: "Verified" },
  { id: "paying", label: "Paying" },
  { id: "warned", label: "Warned" },
  { id: "blocked", label: "Blocked" },
  { id: "domains", label: "Web addresses" },
] as const;
export type ClubView = (typeof CLUB_VIEWS)[number]["id"];

export const CLUB_SORTS = [
  { value: "followers", label: "Most followers" },
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name", label: "Name A–Z" },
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
  // Applications read oldest-waiting first is wrong for a queue that grows: newest first, as today.
  return view === "waiting" ? "newest" : "followers";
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

const GRID = "grid-cols-[minmax(0,2.2fr)_minmax(0,1.6fr)_minmax(0,0.7fr)_minmax(0,0.6fr)_minmax(0,1fr)_minmax(0,0.9fr)]";
const APP_GRID = "grid-cols-[20px_minmax(0,2fr)_minmax(0,1.3fr)_minmax(0,1.4fr)_minmax(0,1.2fr)_minmax(0,0.8fr)_minmax(0,1.4fr)]";
const PAGE = 25;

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
  return <ViewChips views={CLUB_VIEWS.map((v) => ({ ...v, count: counts[v.id] }))} value={value} onPick={onPick} />;
}

function subtitleOf(all: number | null, verified: number | null, waiting: number | null): string {
  if (all == null) return "Every club on MyOtherApp";
  const parts = [`${num(all)} clubs`];
  if (verified != null) parts.push(`${num(verified)} verified`);
  if (waiting != null) parts.push(`${num(waiting)} waiting for checks`);
  return parts.join(" · ");
}

/** The Plan column: the current plan (batch 3), else the plan asked for on a waiting club (exported for tests). */
export function planCell(c: Pick<AdminClub, "plan" | "is_verified" | "requested_plan" | "requested_cycle">): string {
  if (c.plan?.name) {
    const trial = c.plan.source === "free_trial" || c.plan.source === "enterprise_trial";
    return `${c.plan.name}${trial ? " · trial" : c.plan.source === "complimentary" ? " · given" : ""}`;
  }
  if (!c.is_verified && c.requested_plan) return `${requestedPlanText(c.requested_plan, c.requested_cycle)} picked`;
  return "—";
}

function ChecksCell({ checks }: { checks: ClubChecks | undefined }) {
  if (!checks) return <span className="text-dc-muted">—</span>;
  if (checks.all_clear) return <DcTag tone="good">All clear</DcTag>;
  const { failed } = checksSummary(checks);
  return <DcTag tone="warn">{failed === 1 ? "1 to look at" : `${failed} to look at`}</DcTag>;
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
  const approve = useApproveClub();
  const reject = useRejectClub();
  const canReject = useOpsFeature("club_reject");
  const canModerate = useCanV2("moderate");
  const canCreate = useCanV2("manage_content");
  const act = useRowAction<AdminClub, "approve" | "reject">();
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
    subtitle: subtitleOf(all, verified, waiting),
    actions: canCreate ? (
      <DcButton size="sm" tone="accent" onClick={() => setCreating(true)}>
        Create a club
      </DcButton>
    ) : null,
  };
  const chips = <ClubViewChips value={view} onPick={pickView} />;

  if (view === "domains") {
    return (
      <>
        <ClubDomains views={chips} header={header} />
        <CreateClubWizard open={creating} onOpenChange={setCreating} />
      </>
    );
  }

  const ignored = page.data ? moderationIgnored(view, page.data.items) : false;
  const rows = ignored ? [] : (page.data?.items ?? []);
  // A selection never outlives its rows (today's selectionWithin rule).
  const selected = ticked.filter((id) => rows.some((r) => r.id === id && !r.is_verified));
  const apps = view === "waiting";
  const orgOptions = [{ value: "", label: "Any organisation" }, ...(orgs.data?.items ?? []).map((o) => ({ value: String(o.id), label: o.name }))];

  async function approveTicked() {
    let ok = 0;
    for (const id of selected) {
      try {
        await approveClub(id);
        ok += 1;
      } catch {
        /* reported below */
      }
    }
    await queryClient.invalidateQueries({ queryKey: qk.clubs.all });
    setTicked([]);
    if (ok < selected.length) throw new Error(`Approved ${ok} of ${selected.length}. The rest didn’t go through; try them one by one.`);
    toast.success(`Approved ${ok} ${ok === 1 ? "club" : "clubs"}`);
  }

  return (
    <ListScreen<AdminClub>
      title={header.title}
      subtitle={header.subtitle}
      actions={
        <>
          <ListExport<AdminClub>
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
          <DcSearchField value={params.searchInput} onChange={params.setSearchInput} placeholder="Club name or web address…" label="Search clubs" className="min-w-60 flex-1" />
          <DcSelect label="Organisation" value={org ?? ""} options={orgOptions} onChange={(v) => params.setParam("org", v || undefined)} />
          <DcSelect label="Sort" value={sort} options={CLUB_SORTS} onChange={(v) => params.setParam("sort", v)} />
        </>
      }
      above={
        ignored ? (
          <p className="dc-small text-dc-muted">This server can’t list clubs by standing yet (it arrives with the next server update). Each club’s page shows its standing.</p>
        ) : apps && selected.length > 0 && canModerate ? (
          <div className="flex items-center gap-3 rounded-dc-xl border border-dc-accent-line bg-dc-accent-soft px-4 py-2.5">
            <p className="dc-small-medium flex-1 text-dc-ink">{selected.length} ticked</p>
            <DcButton size="sm" tone="ghost" onClick={() => setTicked([])}>
              Clear
            </DcButton>
            <DcButton size="sm" tone="accent" onClick={() => setBulkOpen(true)}>
              Approve {selected.length}
            </DcButton>
          </div>
        ) : null
      }
      eyebrow={countEyebrow(page.data?.total, apps ? "application" : "club", apps ? "applications" : "clubs")}
      meta={CLUB_SORTS.find((s) => s.value === sort)!.label}
      grid={apps ? APP_GRID : GRID}
      head={apps ? ["", "Club", "Organisation", "Signs in with", "Checks", "Applied", ""] : ["Club", "Organisation", "Followers", "Events", "Plan", "Status"]}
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
          <ListRow key={c.id} grid={APP_GRID} onOpen={() => router.push(`/v2/clubs/${c.id}`)} label={`Open ${c.name}`}>
            <span onClick={(e) => e.stopPropagation()}>
              <input
                type="checkbox"
                aria-label={`Tick ${c.name}`}
                className="size-4 accent-[var(--dc-ink)]"
                checked={selected.includes(c.id)}
                disabled={!canModerate}
                onChange={(e) => setTicked((t) => (e.target.checked ? [...t, c.id] : t.filter((x) => x !== c.id)))}
              />
            </span>
            <PersonCell name={c.name} sub={requestedPlanText(c.requested_plan, c.requested_cycle) ? `wants ${requestedPlanText(c.requested_plan, c.requested_cycle)}` : c.slug} />
            <span className="truncate">{c.org?.name ?? "—"}</span>
            <span className="truncate">{c.owner_email ?? "—"}</span>
            <ChecksCell checks={checks.data?.get(c.id)} />
            <span>{monthLabel(c.created_at) || "—"}</span>
            <span className="flex justify-end gap-2" onClick={(e) => e.stopPropagation()}>
              {canReject ? (
                <LimitedButton cap="moderate" tone="ghost" danger onClick={() => act.open(c, "reject")}>
                  Reject…
                </LimitedButton>
              ) : null}
              <LimitedButton cap="moderate" tone="accent" onClick={() => act.open(c, "approve")}>
                Approve
              </LimitedButton>
            </span>
          </ListRow>
        ) : (
          <ListRow key={c.id} grid={GRID} onOpen={() => router.push(`/v2/clubs/${c.id}`)} label={`Open ${c.name}`}>
            <PersonCell name={c.name} sub={[c.slug, monthLabel(c.created_at) && `since ${monthLabel(c.created_at)}`].filter(Boolean).join(" · ")} />
            <span className="truncate">{c.org?.name ?? "—"}</span>
            <span className="dc-mono">{num(c.followers_count)}</span>
            <span className="dc-mono">{num(c.events_count)}</span>
            <span className="truncate">{planCell(c)}</span>
            <span className="flex flex-wrap gap-1">
              {standingCell(c) ? <DcTag tone={c.moderation_state === "blocked" ? "bad" : "warn"}>{standingCell(c)}</DcTag> : c.is_verified ? <DcTag tone={c.verified_badge ? "brand" : "good"}>{c.verified_badge ? "Verified tag" : "Approved"}</DcTag> : <DcTag tone="warn">Waiting</DcTag>}
            </span>
          </ListRow>
        )
      }
    >
      <AdminConfirm
        open={act.row != null}
        onOpenChange={(v) => (v ? undefined : act.close())}
        spec={
          act.action === "reject"
            ? {
                title: `Reject ${act.row?.name ?? ""}?`,
                body: "The applicant is emailed your reason. The club goes to Trash for 30 days.",
                confirmLabel: "Reject",
                danger: true,
                reason: { label: "Reason (sent to the applicant)", placeholder: "What they’d need to change to apply again" },
              }
            : { title: `Approve ${act.row?.name ?? ""}?`, body: "The club goes live, shows in the app and can publish events.", confirmLabel: "Approve" }
        }
        onConfirm={({ reason }) => (act.action === "reject" ? reject.mutateAsync({ clubId: act.row!.id, reason }) : approve.mutateAsync(act.row!.id))}
      />
      <AdminConfirm
        open={bulkOpen}
        onOpenChange={setBulkOpen}
        spec={{ title: `Approve ${selected.length} ${selected.length === 1 ? "club" : "clubs"}?`, body: "Each goes live and shows in the app. They’re approved one at a time; any that fail stay ticked in the list.", confirmLabel: `Approve ${selected.length}` }}
        onConfirm={approveTicked}
      />
      <CreateClubWizard open={creating} onOpenChange={setCreating} />
    </ListScreen>
  );
}

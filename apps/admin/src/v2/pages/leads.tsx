"use client";

/**
 * L1 Leads (707:10541) on GET /admin/leads: Board / Table / Mine /
 * Follow-up due, search, type, sort (table), server paging; stage moves
 * through today's mover (Lost asks why, a move with no follow-up asks for
 * one); Import, New lead. A card opens today's lead page until LD1.
 *
 * Waits on backend: ₹ per stage column and "₹ open in the pipeline"
 * (by_stage has counts only).
 */

import * as React from "react";
import { useRouter } from "next/navigation";
import { useListParams } from "@moa/app-kit";
import { DcButton, DcPanel, DcSearchField, DcSelect, DcTag } from "@moa/dc";

import { ImportDialog, NewLeadDialog, STAGES, STAGE_LABEL, byStage, stageLabel, useLeads, useStageMover, type LeadQuery, type LeadRow } from "@/features/leads";
import { useTeamRights } from "@/features/teamwork";
import { ListScreen, ViewChips, countEyebrow, dayLabel, rupees } from "../ui/list-screen";
import { AdminPageHeader } from "../ui/page-header";
import { SectionError, SectionLoading } from "../ui/section";
import { ListRow, PersonCell } from "../ui/table";

type View = "board" | "table" | "mine" | "due";
const VIEWS = [
  { id: "board", label: "Board" },
  { id: "table", label: "Table" },
  { id: "mine", label: "Mine" },
  { id: "due", label: "Follow-up due" },
] as const;
const SORTS = [
  { value: "", label: "Latest activity" },
  { value: "value", label: "Biggest first" },
  { value: "close", label: "Closing soonest" },
  { value: "name", label: "Name A–Z" },
] as const;
const GRID = "grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1.2fr)]";
const STAGE_OPTIONS = STAGES.map((s) => ({ value: s, label: STAGE_LABEL[s] }));

export function leadsQuery(view: View, meId: number | null, q: string, type: string | undefined, sort: string | undefined, page: number, pageSize: number): LeadQuery {
  const known = SORTS.some((s) => s.value === sort) && sort ? sort : undefined;
  return {
    view: view === "board" ? "board" : "table",
    owner: view === "mine" ? (meId ?? undefined) : undefined,
    due: view === "due" ? "overdue" : undefined,
    q: q.trim() || undefined,
    type: type || undefined,
    sort: view === "board" ? undefined : known,
    order: known === "name" || known === "close" ? "asc" : known ? "desc" : undefined,
    page,
    pageSize: view === "board" ? 100 : pageSize,
  };
}

function cardMeta(l: LeadRow): string {
  return [l.type.charAt(0).toUpperCase() + l.type.slice(1), l.value_inr ? rupees(l.value_inr) : null].filter(Boolean).join(" · ");
}

function Card({ l, onOpen, onMove }: { l: LeadRow; onOpen: () => void; onMove: (to: string) => void }) {
  return (
    <div className="flex flex-col gap-2 rounded-dc-img border border-dc-line bg-dc-bg p-3">
      <button type="button" onClick={onOpen} className="flex flex-col gap-0.5 text-left">
        <span className="dc-small-medium text-dc-ink">{l.name}</span>
        <span className="dc-caption text-dc-muted">{cardMeta(l)}</span>
      </button>
      <div className="flex flex-wrap items-center gap-1.5">
        {l.next_follow_up ? <DcTag tone={l.overdue ? "bad" : "neutral"}>{l.next_follow_up.title || dayLabel(l.next_follow_up.due_at)}</DcTag> : null}
        <span className="dc-caption ml-auto text-dc-muted">{l.owner?.name ?? "No owner"}</span>
      </div>
      <DcSelect label={`Stage of ${l.name}`} value={l.stage} options={STAGE_OPTIONS} onChange={(v) => onMove(String(v))} />
    </div>
  );
}

export function Leads() {
  const router = useRouter();
  const params = useListParams({ pageSize: 25 });
  const rights = useTeamRights();
  const v = params.param("view");
  const view: View = VIEWS.some((x) => x.id === v) ? (v as View) : "board";
  const type = params.param("type");
  const sort = params.param("sort");
  const query = leadsQuery(view, rights.meId, params.search, type, sort, params.page, params.pageSize);
  const leads = useLeads(query, view !== "mine" || rights.meId != null);
  const mover = useStageMover();
  const [adding, setAdding] = React.useState(false);
  const [importing, setImporting] = React.useState(false);
  const open = (l: LeadRow) => router.push(`/teamwork/leads/${l.id}`);
  const move = (l: LeadRow, to: string) => mover.request({ id: l.id, name: l.name, stage: l.stage, ownerId: l.owner?.id }, to);
  const page = leads.data ? { items: leads.data.items, total: leads.data.total } : undefined;
  const actions = rights.createLeads ? (
    <>
      <DcButton size="sm" onClick={() => setImporting(true)}>Import</DcButton>
      <DcButton size="sm" tone="dark" onClick={() => setAdding(true)}>New lead</DcButton>
    </>
  ) : null;
  const header = {
    views: <ViewChips views={VIEWS} value={view} onPick={(x) => params.setParam("view", x === "board" ? undefined : x)} />,
    filters: (
      <>
        <DcSearchField value={params.searchInput} onChange={params.setSearchInput} placeholder="Name, city…" label="Search leads" className="min-w-60 flex-1" />
        <DcSelect label="Type" value={type ?? ""} options={[{ value: "", label: "Any type" }, { value: "college", label: "College" }, { value: "company", label: "Company" }, { value: "sponsor", label: "Sponsor" }, { value: "club", label: "Club" }, { value: "other", label: "Other" }]} onChange={(x) => params.setParam("type", x || undefined)} />
        {view !== "board" ? <DcSelect label="Sort" value={sort ?? ""} options={[...SORTS]} onChange={(x) => params.setParam("sort", x || undefined)} /> : null}
      </>
    ),
  };
  const dialogs = (
    <>
      {mover.element}
      <NewLeadDialog open={adding} onOpenChange={setAdding} />
      <ImportDialog open={importing} onOpenChange={setImporting} />
    </>
  );

  if (view === "board") {
    const cols = byStage(leads.data?.items ?? []);
    return (
      <div className="flex flex-col gap-5 p-6">
        <AdminPageHeader title="Leads" subtitle="Colleges, companies and sponsors we’re talking to" actions={actions} />
        {header.views}
        <div className="flex flex-wrap items-center gap-2">{header.filters}</div>
        {leads.isError ? (
          <DcPanel>
            <SectionError what="Leads" error={leads.error} onRetry={() => void leads.refetch()} retrying={leads.isFetching} />
          </DcPanel>
        ) : !leads.data ? (
          <DcPanel>
            <SectionLoading rows={5} />
          </DcPanel>
        ) : (
          <div className="flex gap-3 overflow-x-auto pb-2">
            {STAGES.map((s) => (
              <section key={s} aria-label={STAGE_LABEL[s]} className="flex w-64 shrink-0 flex-col gap-2 rounded-dc-xl bg-dc-sunken p-2">
                <header className="flex items-center justify-between px-1 py-1">
                  <span className="dc-small-medium text-dc-ink">{STAGE_LABEL[s]}</span>
                  <span className="dc-mono text-dc-muted">{leads.data.by_stage[s] ?? cols[s].length}</span>
                </header>
                {cols[s].length === 0 ? <p className="dc-caption px-1 text-dc-muted">None</p> : cols[s].map((l) => <Card key={l.id} l={l} onOpen={() => open(l)} onMove={(to) => move(l, to)} />)}
                {(leads.data.by_stage[s] ?? 0) > cols[s].length ? <p className="dc-caption px-1 text-dc-muted">+{(leads.data.by_stage[s] ?? 0) - cols[s].length} more in Table</p> : null}
              </section>
            ))}
          </div>
        )}
        {dialogs}
      </div>
    );
  }

  return (
    <ListScreen<LeadRow>
      title="Leads"
      subtitle="Colleges, companies and sponsors we’re talking to"
      actions={actions}
      views={header.views}
      filters={header.filters}
      eyebrow={countEyebrow(page?.total, "lead", "leads")}
      meta={SORTS.find((s) => s.value === (sort ?? ""))?.label}
      grid={GRID}
      head={["Lead", "Stage", "Value", "Owner", "Next follow-up"]}
      query={{ ...leads, data: page }}
      what="Leads"
      empty={params.search ? "No lead matches that search." : view === "due" ? "No follow-up is overdue." : view === "mine" ? "You own no leads." : "No leads yet."}
      offset={(params.page - 1) * params.pageSize}
      page={params.page}
      pageSize={params.pageSize}
      onPage={params.setPage}
      renderRow={(l) => (
        <ListRow key={l.id} grid={GRID} onOpen={() => open(l)} label={`Open ${l.name}`}>
          <PersonCell name={l.name} sub={[l.type, l.city].filter(Boolean).join(" · ")} />
          <span>{stageLabel(l.stage)}</span>
          <span className="dc-mono">{l.value_inr ? rupees(l.value_inr) : "—"}</span>
          <span className="truncate">{l.owner?.name ?? "No owner"}</span>
          <span className={l.overdue ? "text-dc-bad-ink" : undefined}>{l.next_follow_up ? dayLabel(l.next_follow_up.due_at) : "—"}</span>
        </ListRow>
      )}
    >
      {dialogs}
    </ListScreen>
  );
}


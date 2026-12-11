"use client";

/**
 * L1 Leads (707:10541) on GET /admin/leads: Board / Table / Mine (count) /
 * Follow-up due (count). The board is Figma's five columns (New, Talking =
 * Contacted + Meeting, Proposal = Proposal + Negotiation, Won, Lost), each
 * with its count and ₹; a card shows type · value, the owner and its corner
 * (cardStatus). Drag a card to another column to move it through today's
 * mover (Lost asks why, a move with no follow-up asks for one); the lead page
 * moves stages too. Search, type and sort live on the table views (Figma's
 * board draws none). Import, New lead.
 *
 * Proposed (optional): page `value_by_stage`, `open_value_inr`; rows
 * `value_period`, `plan_name`, `closed_at`, `lost_reason`, `lost_note`,
 * `last_inbound_at`, `last_activity_kind`. Without them the board adds up the
 * cards it has (and drops ₹ when it holds only the first 100).
 */

import * as React from "react";
import { useRouter } from "next/navigation";
import { useListParams } from "@moa/app-kit";
import { DcAvatar, DcButton, DcPanel, DcSearchField, DcSelect, DcTag } from "@moa/dc";

import { ImportDialog, NewLeadDialog, stageLabel, useLeads, useStageMover, type LeadQuery, type LeadRow, type Stage } from "@/features/leads";
import { useLostReasons, useTeamRights, words } from "@/features/teamwork";
import { ListScreen, ViewChips, countEyebrow, dayLabel, rupees, shortDayLabel } from "../ui/list-screen";
import { AdminPageHeader } from "../ui/page-header";
import { SectionError, SectionLoading } from "../ui/section";
import { ListRow, PersonCell, initialsOf } from "../ui/table";

type View = "board" | "table" | "mine" | "due";
const VIEWS = [
  { id: "board", label: "Board" },
  { id: "table", label: "Table" },
  { id: "mine", label: "Mine" },
  { id: "due", label: "Follow-up due" },
] as const satisfies readonly { id: View; label: string }[];
const SORTS = [
  { value: "", label: "Latest activity" },
  { value: "value", label: "Biggest first" },
  { value: "close", label: "Closing soonest" },
  { value: "name", label: "Name A–Z" },
] as const;
const GRID = "grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1.2fr)]";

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

/** Figma's five board columns over the server's seven stages: Talking holds Contacted + Meeting, Proposal holds Proposal + Negotiation. */
export const BOARD_COLUMNS = [
  { id: "new", label: "New", stages: ["new"] },
  { id: "talking", label: "Talking", stages: ["contacted", "meeting"] },
  { id: "proposal", label: "Proposal", stages: ["proposal", "negotiation"] },
  { id: "won", label: "Won", stages: ["won"] },
  { id: "lost", label: "Lost", stages: ["lost"] },
] as const satisfies readonly { id: string; label: string; stages: readonly Stage[] }[];

const TZ = "Asia/Kolkata";
const ymd = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: TZ });
const typeWord = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** "College · ₹40,000/yr"; a won club's plan ("Club · Pro yearly"); a lost lead's note ("Company · went elsewhere"). */
export function cardMeta(l: LeadRow): string {
  const value = l.value_inr ? `${rupees(l.value_inr)}${l.value_period === "year" ? "/yr" : ""}` : null;
  const second = l.stage === "won" && l.plan_name ? l.plan_name : l.stage === "lost" && l.lost_note ? l.lost_note : value;
  return [typeWord(l.type), second].filter(Boolean).join(" · ");
}

/**
 * The card's corner: won → "Won 2 Dec"; lost → the reason; they wrote today →
 * amber "Wrote today"; a follow-up due today → amber "Due today", past → red
 * "Overdue", this week → "Call Tue", later → "Call 18 Dec"; else our last step
 * ("Email sent") or "Waiting".
 */
export function cardStatus(l: LeadRow, reasons: ReadonlyMap<string, string>, now = new Date()): { tag?: "warn" | "bad"; text: string } {
  const day = (iso: string) => new Date(iso);
  if (l.stage === "won") return { text: `Won ${shortDayLabel(l.closed_at ?? l.updated_at, now)}` };
  if (l.stage === "lost") return { text: l.lost_reason ? (reasons.get(l.lost_reason) ?? words(l.lost_reason)) : "Lost" };
  if (l.last_inbound_at && ymd(day(l.last_inbound_at)) === ymd(now)) return { tag: "warn", text: "Wrote today" };
  const f = l.next_follow_up;
  if (f?.due_at) {
    const due = day(f.due_at);
    if (ymd(due) === ymd(now)) return { tag: "warn", text: "Due today" };
    if (l.overdue || due < now) return { tag: "bad", text: "Overdue" };
    const what = f.title || words(f.kind);
    const days = (Date.parse(ymd(due)) - Date.parse(ymd(now))) / 86_400_000;
    return { text: `${what} ${days < 7 ? due.toLocaleDateString("en-GB", { timeZone: TZ, weekday: "short" }) : shortDayLabel(f.due_at, now)}` };
  }
  const sent: Record<string, string> = { email: "Email sent", whatsapp: "WhatsApp sent", call: "Called", meeting: "Met" };
  return { text: (l.last_activity_kind && sent[l.last_activity_kind]) || "Waiting" };
}

function Card({ l, reasons, onOpen }: { l: LeadRow; reasons: ReadonlyMap<string, string>; onOpen: () => void }) {
  const st = cardStatus(l, reasons);
  return (
    <button
      type="button"
      draggable
      onDragStart={(e) => e.dataTransfer.setData("text/x-lead", String(l.id))}
      onClick={onOpen}
      aria-label={`Open ${l.name}`}
      className="flex flex-col gap-1.5 rounded-dc-img border border-dc-line bg-dc-bg px-3 py-2.5 text-left hover:border-dc-line-hover"
    >
      <span className="dc-small-medium text-dc-ink">{l.name}</span>
      <span className="dc-caption truncate text-dc-text">{cardMeta(l)}</span>
      <span className="flex w-full items-center gap-1.5">
        <DcAvatar text={initialsOf(l.owner?.name, "–")} size={24} />
        <span className="flex-1" />
        {st.tag ? <DcTag tone={st.tag}>{st.text}</DcTag> : <span className="dc-caption truncate text-dc-muted">{st.text}</span>}
      </span>
    </button>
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
  const openLead = (l: LeadRow) => router.push(`/v2/leads/${l.id}`);
  const lostReasons = useLostReasons(view === "board");
  const reasons = React.useMemo(() => new Map((lostReasons.data ?? []).flatMap((r) => [[r.key ?? r.label, r.label] as const, [r.label, r.label] as const])), [lostReasons.data]);
  const mine = useLeads(leadsQuery("mine", rights.meId, "", undefined, undefined, 1, 1), rights.meId != null);
  const due = useLeads(leadsQuery("due", rights.meId, "", undefined, undefined, 1, 1));
  const move = (l: LeadRow, to: string) => mover.request({ id: l.id, name: l.name, stage: l.stage, ownerId: l.owner?.id }, to);
  const page = leads.data ? { items: leads.data.items, total: leads.data.total } : undefined;
  const actions = rights.createLeads ? (
    <>
      <DcButton tone="ghost" onClick={() => setImporting(true)}>Import</DcButton>
      <DcButton onClick={() => setAdding(true)}>New lead</DcButton>
    </>
  ) : null;
  const header = {
    views: <ViewChips views={VIEWS.map((x) => ({ ...x, count: x.id === "mine" ? mine.data?.total : x.id === "due" ? due.data?.total : undefined }))} value={view} onPick={(x) => params.setParam("view", x === "board" ? undefined : x)} />,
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
    const data = leads.data;
    const capped = (data?.items.length ?? 0) >= query.pageSize;
    const cols = BOARD_COLUMNS.map((c) => {
      const items = (data?.items ?? []).filter((l) => (c.stages as readonly string[]).includes(l.stage));
      const count = c.stages.reduce((a, st) => a + (data?.by_stage[st] ?? 0), 0) || items.length;
      const told = data?.value_by_stage ? c.stages.reduce((a, st) => a + (data.value_by_stage?.[st] ?? 0), 0) : null;
      return { ...c, items, count, value: told ?? (capped ? null : items.reduce((a, l) => a + (l.value_inr ?? 0), 0)) };
    });
    const open = data?.open_value_inr ?? (capped ? null : cols.filter((c) => c.id !== "won" && c.id !== "lost").reduce((a, c) => a + (c.value ?? 0), 0));
    const drop = (c: (typeof cols)[number]) => (e: React.DragEvent) => {
      e.preventDefault();
      const l = data?.items.find((x) => String(x.id) === e.dataTransfer.getData("text/x-lead"));
      if (l && !(c.stages as readonly string[]).includes(l.stage)) move(l, c.stages[0]);
    };
    return (
      <div className="flex flex-col gap-6">
        <AdminPageHeader title="Leads" subtitle={`Colleges, companies and sponsors we’re talking to${open ? ` · ${rupees(open)} open in the pipeline` : ""}`} actions={actions} />
        {header.views}
        {leads.isError ? (
          <DcPanel>
            <SectionError what="Leads" error={leads.error} onRetry={() => void leads.refetch()} retrying={leads.isFetching} />
          </DcPanel>
        ) : !data ? (
          <DcPanel>
            <SectionLoading rows={5} />
          </DcPanel>
        ) : (
          <div className="grid grid-cols-[repeat(5,minmax(180px,1fr))] items-start gap-3 overflow-x-auto pb-px">
            {cols.map((c) => (
              <section key={c.id} aria-label={c.label} onDragOver={(e) => e.preventDefault()} onDrop={drop(c)} className="flex flex-col gap-2 rounded-dc-lg bg-dc-sunken px-2.5 py-3">
                <header className="flex h-7 items-center gap-1.5 px-1">
                  <span className="dc-small-medium text-dc-ink">{c.label}</span>
                  <DcTag tone="neutral" dot={false} className="min-w-7 justify-center">{c.count.toLocaleString("en-IN")}</DcTag>
                  <span className="flex-1" />
                  {c.id !== "lost" && c.value != null ? <span className="dc-caption text-dc-muted">{rupees(c.value)}</span> : null}
                </header>
                {c.items.length === 0 ? <p className="dc-caption px-1 text-dc-muted">None</p> : c.items.map((l) => <Card key={l.id} l={l} reasons={reasons} onOpen={() => openLead(l)} />)}
                {capped && c.count > c.items.length ? <p className="dc-caption px-1 text-dc-muted">+{(c.count - c.items.length).toLocaleString("en-IN")} more in Table</p> : null}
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
        <ListRow key={l.id} grid={GRID} onOpen={() => openLead(l)} label={`Open ${l.name}`}>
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


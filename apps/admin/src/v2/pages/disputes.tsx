"use client";

/**
 * M5 Disputes (705:9196) on GET /admin/disputes: views, search by dispute
 * or payment id, sort, list and reader side by side (the reader is the
 * selected row, kept in the URL as ?d=), notes (POST …/{id}/notes, any role
 * with handle_disputes), Open in Razorpay.
 *
 * Waits on backend: Figma's four views (Need an answer / Waiting on bank /
 * Won / Lost) need a status filter per state; the server takes open /
 * closed / all, so the views are Need an answer (open), Closed and All.
 * "Who signed up the card" and "Earlier disputes" aren't in the dispute row.
 */

import * as React from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useListParams } from "@moa/app-kit";
import { DcButton, DcPanel, DcPanelHeader, DcSearchField, DcSelect, DcTag } from "@moa/dc";
import { cn } from "@moa/ui";

import { fetchDisputes, kindLabel, useAddDisputeNote, type Dispute, type DisputeTab } from "@/features/disputes";
import type { DisputeQuery } from "@/features/disputes/api";
import { ViewChips, countEyebrow, dayLabel, rupees } from "../ui/list-screen";
import { AdminPageHeader } from "../ui/page-header";
import { LimitedButton } from "../ui/role-limit";
import { SectionError, SectionLoading } from "../ui/section";
import { ListEmpty, ListPager } from "../ui/table";

const PAGE = 20;
const SORTS = [
  { value: "", label: "Soonest answer first" },
  { value: "amount", label: "Largest first" },
  { value: "updated", label: "Latest change first" },
] as const;

/** Whole days until the answer is due, in India; negative once it's late. */
export function daysLeft(respondBy: string | null | undefined, now = new Date()): number | null {
  if (!respondBy) return null;
  const due = new Date(respondBy).getTime();
  if (Number.isNaN(due)) return null;
  return Math.ceil((due - now.getTime()) / 86_400_000);
}

export function dueTag(d: Dispute, now = new Date()): { label: string; tone: "bad" | "warn" | "neutral" | "good" } | null {
  if (!d.is_open) return d.status === "won" ? { label: "Won", tone: "good" } : d.status === "lost" ? { label: "Lost", tone: "bad" } : { label: "Closed", tone: "neutral" };
  const left = daysLeft(d.respond_by, now);
  if (left == null) return { label: d.status === "under_review" ? "Waiting on bank" : "Open", tone: "neutral" };
  if (left < 0 || d.overdue) return { label: "Past the date", tone: "bad" };
  return { label: left === 0 ? "Due today" : `${left} day${left === 1 ? "" : "s"} left`, tone: left <= 2 ? "bad" : "warn" };
}

export function disputeQuery(view: DisputeTab, q: string, sort: string | undefined, offset: number, limit: number): DisputeQuery {
  const known = SORTS.some((s) => s.value === sort) && sort ? sort : undefined;
  return { status: view, q: q.trim() || undefined, sort: known, order: known ? "desc" : undefined, offset, limit };
}

function useDisputePage(query: DisputeQuery) {
  return useQuery({ queryKey: ["admin", "disputes", query], queryFn: () => fetchDisputes(query), placeholderData: keepPreviousData, staleTime: 30_000 });
}

function Fact({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-t border-dc-line px-5 py-2.5">
      <dt className="dc-small text-dc-text">{label}</dt>
      <dd className="dc-small-medium text-right text-dc-ink">{value}</dd>
    </div>
  );
}

function Reader({ d }: { d: Dispute }) {
  const note = useAddDisputeNote();
  const [text, setText] = React.useState("");
  const what = [rupees(d.amount), d.club?.name, d.event?.name ?? kindLabel(d.kind)].filter(Boolean).join(" · ");
  return (
    <DcPanel className="min-w-0 flex-1">
      <div className="flex flex-col gap-1 px-5 pt-5 pb-3">
        <h2 className="dc-title-m text-dc-ink">{what}</h2>
        <p className="dc-small text-dc-muted">
          Dispute {d.razorpay_dispute_id} · opened {dayLabel(d.opened_at)}
          {d.amount_deducted > 0 ? ` · ${rupees(d.amount_deducted)} held back from our settlement` : ""}
        </p>
        {d.is_open && d.respond_by ? (
          <div>
            <DcTag tone={dueTag(d)?.tone === "bad" ? "bad" : "warn"}>Answer by {dayLabel(d.respond_by)}</DcTag>
          </div>
        ) : null}
      </div>
      <dl>
        <Fact label="Reason from the bank" value={d.reason || d.reason_code || "—"} />
        <Fact label="Charged" value={[d.razorpay_payment_id, kindLabel(d.kind)].filter(Boolean).join(" · ")} />
        <Fact label="Club" value={d.club?.name ?? "—"} />
        <Fact label="Status" value={(d.phase ? `${d.phase}, ` : "") + d.status.replace(/_/g, " ")} />
      </dl>
      <DcPanelHeader eyebrow="Notes" meta={d.notes.length ? String(d.notes.length) : undefined} />
      {d.notes.length === 0 ? <p className="dc-small border-t border-dc-line px-5 py-3 text-dc-muted">No notes yet.</p> : null}
      {d.notes.map((n, i) => (
        <div key={i} className="flex flex-col gap-0.5 border-t border-dc-line px-5 py-3">
          <p className="dc-caption text-dc-muted">
            {n.by_name ?? "An admin"} · {dayLabel(n.at)}
          </p>
          <p className="dc-small whitespace-pre-wrap text-dc-ink">{n.text}</p>
        </div>
      ))}
      <form
        className="flex flex-col gap-2 border-t border-dc-line px-5 py-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim() || note.isPending) return;
          note.mutate({ id: d.id, text: text.trim() }, { onSuccess: () => setText("") });
        }}
      >
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={2}
          maxLength={2000}
          placeholder="What you found, who you spoke to…"
          aria-label="Add a note"
          className="dc-small w-full resize-none rounded-dc-img border border-dc-field-line bg-dc-bg px-3 py-2 text-dc-ink outline-none placeholder:text-dc-muted focus:border-dc-ink"
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="dc-caption text-dc-muted">Evidence is sent from Razorpay</span>
          <div className="flex gap-2">
            <DcButton size="sm" tone="ghost" href={`https://dashboard.razorpay.com/app/disputes/${encodeURIComponent(d.razorpay_dispute_id)}`}>
              Open in Razorpay ↗
            </DcButton>
            <LimitedButton cap="handle_disputes" type="submit" disabled={!text.trim() || note.isPending}>
              {note.isPending ? "Adding…" : "Add a note"}
            </LimitedButton>
          </div>
        </div>
      </form>
    </DcPanel>
  );
}

export function Disputes() {
  const params = useListParams({ pageSize: PAGE });
  const v = params.param("view");
  const view: DisputeTab = v === "closed" || v === "all" ? v : "open";
  const sort = params.param("sort");
  const query = disputeQuery(view, params.search, sort, params.offset, params.pageSize);
  const page = useDisputePage(query);
  const closed = useDisputePage(disputeQuery("closed", "", undefined, 0, 1));
  const rows = page.data?.items ?? [];
  const picked = rows.find((r) => String(r.id) === params.param("d")) ?? rows[0];

  return (
    <div className="flex flex-col gap-5 p-6">
      <AdminPageHeader title="Disputes" subtitle="Chargebacks raised by a payer’s bank · answer before the date or the money is lost" />
      <ViewChips
        views={[
          { id: "open", label: "Need an answer", count: page.data?.open ?? null },
          { id: "closed", label: "Closed", count: closed.data?.total ?? null },
          { id: "all", label: "All" },
        ]}
        value={view}
        onPick={(x) => params.setParam("view", x === "open" ? undefined : x)}
      />
      <div className="flex flex-wrap items-center gap-2">
        <DcSearchField value={params.searchInput} onChange={params.setSearchInput} placeholder="Dispute or payment id…" label="Search disputes" className="min-w-60 flex-1" />
        <DcSelect label="Sort" value={sort ?? ""} options={[...SORTS]} onChange={(x) => params.setParam("sort", x || undefined)} />
      </div>
      <div className="flex flex-col items-start gap-4 lg:flex-row">
        <DcPanel className="w-full lg:w-[380px] lg:shrink-0">
          <DcPanelHeader eyebrow={countEyebrow(page.data?.total, "dispute", "disputes")} meta={SORTS.find((s) => s.value === (sort ?? ""))?.label} />
          {page.isError ? (
            <SectionError what="Disputes" error={page.error} onRetry={() => void page.refetch()} retrying={page.isFetching} />
          ) : !page.data ? (
            <SectionLoading rows={4} />
          ) : rows.length === 0 ? (
            <ListEmpty>{params.search ? "No dispute matches that id." : view === "open" ? "No dispute needs an answer." : "No disputes here."}</ListEmpty>
          ) : (
            <ul>
              {rows.map((d) => {
                const tag = dueTag(d);
                return (
                  <li key={d.id}>
                    <button
                      type="button"
                      onClick={() => params.setParam("d", String(d.id))}
                      aria-current={picked?.id === d.id || undefined}
                      className={cn("flex w-full flex-col gap-1.5 border-t border-dc-line px-5 py-3 text-left hover:bg-dc-subtle", picked?.id === d.id && "bg-dc-sunken")}
                    >
                      <span className="flex flex-wrap gap-1.5">
                        {tag ? <DcTag tone={tag.tone}>{tag.label}</DcTag> : null}
                        <DcTag tone="neutral" dot={false}>{d.kind === "subscription" ? "Plan charge" : d.kind === "ticket" ? "Ticket" : "Payment"}</DcTag>
                      </span>
                      <span className="dc-small-medium truncate text-dc-ink">{[rupees(d.amount), d.club?.name ?? d.event?.name].filter(Boolean).join(" · ")}</span>
                      {d.respond_by && d.is_open ? <span className="dc-caption text-dc-muted">Due {dayLabel(d.respond_by)}</span> : null}
                      {d.reason ? <span className="dc-caption truncate text-dc-text">Payer says: “{d.reason}”</span> : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {page.data && rows.length > 0 ? (
            <ListPager offset={params.offset} shown={rows.length} total={page.data.total} hasPrev={params.page > 1} hasNext={params.offset + rows.length < page.data.total} onPrev={() => params.setPage(params.page - 1)} onNext={() => params.setPage(params.page + 1)} busy={page.isPlaceholderData} />
          ) : null}
        </DcPanel>
        {picked ? <Reader key={picked.id} d={picked} /> : null}
      </div>
    </div>
  );
}

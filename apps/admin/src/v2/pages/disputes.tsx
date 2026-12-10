"use client";

/**
 * M5 Disputes (705:9196) on GET /admin/disputes: Figma's four views (Need
 * an answer / Waiting on bank / Won / Lost), the list and the reader side
 * by side (the reader is the selected row, kept in the URL as ?d=), notes
 * (POST …/{id}/notes, any role with handle_disputes), Open in Razorpay.
 *
 * Today's server filters open / closed only: each view asks for its side
 * (open or closed) plus the proposed `state` (batch 19), and keeps the rows
 * of that state, so the views are right on what loads. Proposed too: a
 * count per view, payer_says, plan_name + charge_for, charged_at +
 * card_last4, club plan_name + plan_since, card_owner, earlier_disputes.
 * Assumed: no search or sort row (Figma has none) until there's a second
 * page; sort still reads ?sort=. "Add a note" opens a box under the notes.
 */

import * as React from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useListParams } from "@moa/app-kit";
import { DcButton, DcPanel, DcSearchField, DcTag } from "@moa/dc";
import { cn } from "@moa/ui";

import { fetchDisputes, kindLabel, useAddDisputeNote, type Dispute } from "@/features/disputes";
import type { DisputeQuery } from "@/features/disputes/api";
import { ViewChips, monthLabel, rupees, shortDayLabel, weekdayDay } from "../ui/list-screen";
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

export const DISPUTE_VIEWS = [
  { id: "answer", label: "Need an answer", side: "open" },
  { id: "waiting", label: "Waiting on bank", side: "open" },
  { id: "won", label: "Won", side: "closed" },
  { id: "lost", label: "Lost", side: "closed" },
] as const;
export type DisputeView = (typeof DISPUTE_VIEWS)[number]["id"];

/** Which of M5's views a dispute sits in; null for a closed one neither won nor lost. */
export function stateOf(d: Pick<Dispute, "is_open" | "status">): DisputeView | null {
  if (d.is_open) return d.status === "under_review" ? "waiting" : "answer";
  return d.status === "won" ? "won" : d.status === "lost" ? "lost" : null;
}

const IST = 330 * 60_000;
const istDay = (t: number) => Math.floor((t + IST) / 86_400_000);

/** Calendar days in India until the answer is due (Wed 9 Dec seen on Mon 7 Dec: 2); negative once the day has passed. */
export function daysLeft(respondBy: string | null | undefined, now = new Date()): number | null {
  if (!respondBy) return null;
  const due = new Date(respondBy).getTime();
  if (Number.isNaN(due)) return null;
  return istDay(due) - istDay(now.getTime());
}

export function dueTag(d: Dispute, now = new Date()): { label: string; tone: "bad" | "warn" | "neutral" | "good" } | null {
  if (!d.is_open) return d.status === "won" ? { label: "Won", tone: "good" } : d.status === "lost" ? { label: "Lost", tone: "bad" } : { label: "Closed", tone: "neutral" };
  const left = daysLeft(d.respond_by, now);
  if (left == null) return { label: d.status === "under_review" ? "Waiting on bank" : "Open", tone: "neutral" };
  if (left < 0 || d.overdue || (d.respond_by && new Date(d.respond_by).getTime() < now.getTime())) return { label: "Past the date", tone: "bad" };
  return { label: left === 0 ? "Due today" : `${left} day${left === 1 ? "" : "s"} left`, tone: left <= 2 ? "bad" : "warn" };
}

export function disputeQuery(view: DisputeView, q: string, sort: string | undefined, offset: number, limit: number): DisputeQuery {
  const known = SORTS.some((s) => s.value === sort) && sort ? sort : undefined;
  const side = DISPUTE_VIEWS.find((v) => v.id === view)?.side ?? "open";
  return { status: side, state: view, q: q.trim() || undefined, sort: known, order: known ? "desc" : undefined, offset, limit };
}

/** "₹1,499 · Kayal Labs Pro plan" / "₹799 · Flutter Forward Kochi" (exported for tests). */
export function disputeTitle(d: Pick<Dispute, "amount" | "kind" | "club" | "event" | "plan_name">): string {
  const what = d.kind === "subscription" ? (d.plan_name ? `${d.club?.name ?? "A club"} ${d.plan_name} plan` : (d.club?.name ?? kindLabel(d.kind))) : (d.event?.name ?? d.club?.name ?? kindLabel(d.kind));
  return `${rupees(d.amount)} · ${what}`;
}

/** "5 Dec · card ••4410 · pay_KL5512" (exported for tests). */
export function chargedLine(d: Pick<Dispute, "charged_at" | "card_last4" | "razorpay_payment_id" | "kind">): string {
  const parts = [d.charged_at ? shortDayLabel(d.charged_at) : null, d.card_last4 ? `card ••${d.card_last4}` : null, d.razorpay_payment_id ?? null].filter(Boolean);
  return parts.length ? parts.join(" · ") : kindLabel(d.kind);
}

function useDisputePage(query: DisputeQuery) {
  return useQuery({ queryKey: ["admin", "disputes", query], queryFn: () => fetchDisputes(query), placeholderData: keepPreviousData, staleTime: 30_000 });
}

function Fact({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="dc-body text-dc-text">{label}</dt>
      <dd className="dc-body-medium text-right text-dc-ink">{value}</dd>
    </div>
  );
}

function Reader({ d }: { d: Dispute }) {
  const note = useAddDisputeNote();
  const [writing, setWriting] = React.useState(false);
  const [text, setText] = React.useState("");
  const title = [disputeTitle(d), d.kind === "subscription" ? d.charge_for : null].filter(Boolean).join(" · ");
  const tag = dueTag(d);
  const owner = d.card_owner ? [d.card_owner.name, d.card_owner.role].filter(Boolean).join(", ") : null;
  const club = d.club ? [d.club.name, d.club.plan_name ? `on ${d.club.plan_name}${d.club.plan_since ? ` since ${monthLabel(d.club.plan_since)}` : ""}` : null].filter(Boolean).join(" · ") : null;
  const save = () => {
    if (!text.trim() || note.isPending) return;
    note.mutate({ id: d.id, text: text.trim() }, { onSuccess: () => (setText(""), setWriting(false)) });
  };
  return (
    <DcPanel className="min-w-0 flex-1">
      <div className="flex flex-col gap-3 border-b border-dc-line px-6 pt-5 pb-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="dc-title-m text-dc-ink">{title}</h2>
          {d.is_open && d.respond_by ? (
            <DcTag tone={tag?.tone === "bad" ? "bad" : "warn"} dot>
              Answer by {weekdayDay(d.respond_by)}
            </DcTag>
          ) : tag ? (
            <DcTag tone={tag.tone} dot>
              {tag.label}
            </DcTag>
          ) : null}
        </div>
        <p className="dc-small text-dc-text">
          Dispute {d.razorpay_dispute_id} · opened {shortDayLabel(d.opened_at)}
          {d.amount_deducted > 0 ? ` · ${rupees(d.amount_deducted)} held back from our settlement` : ""}
        </p>
      </div>
      <dl className="flex flex-col gap-3 border-b border-dc-line px-6 py-[18px]">
        <Fact label="Reason from the bank" value={d.reason || d.reason_code || "—"} />
        <Fact label="Charged" value={chargedLine(d)} />
        <Fact label="Club" value={club ?? "—"} />
        {owner ? <Fact label="Who signed up the card" value={owner} /> : null}
        {d.earlier_disputes != null ? <Fact label="Earlier disputes" value={d.earlier_disputes === 0 ? "None" : String(d.earlier_disputes)} /> : null}
      </dl>
      <div className="flex flex-col gap-2.5 border-b border-dc-line px-6 pt-[19px] pb-[19px]">
        <p className="dc-small-medium text-dc-ink">Notes</p>
        {d.notes.length === 0 && !writing ? <p className="dc-small text-dc-muted">No notes yet.</p> : null}
        {d.notes.map((n, i) => (
          <div key={i} className="flex flex-col gap-1 rounded-dc-lg bg-dc-sunken px-3.5 py-2.5">
            <p className="dc-caption text-dc-muted">
              {n.by_name ?? "An admin"} · {shortDayLabel(n.at)}
            </p>
            <p className="dc-body whitespace-pre-wrap text-dc-ink">{n.text}</p>
          </div>
        ))}
        {writing ? (
          <textarea
            autoFocus
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) save();
              if (e.key === "Escape") setWriting(false);
            }}
            rows={3}
            maxLength={2000}
            placeholder="What you found, who you spoke to…"
            aria-label="New note"
            className="dc-body w-full resize-none rounded-dc-lg border border-dc-field-line bg-dc-bg px-3.5 py-2.5 text-dc-ink outline-none placeholder:text-dc-muted focus:border-dc-ink"
          />
        ) : null}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
        {writing ? (
          <div className="flex gap-2">
            <LimitedButton cap="handle_disputes" tone="secondary" disabled={!text.trim() || note.isPending} onClick={save}>
              {note.isPending ? "Saving…" : "Save note"}
            </LimitedButton>
            <DcButton size="sm" tone="ghost" onClick={() => setWriting(false)}>
              Cancel
            </DcButton>
          </div>
        ) : (
          <LimitedButton cap="handle_disputes" tone="secondary" onClick={() => setWriting(true)}>
            Add a note
          </LimitedButton>
        )}
        <div className="flex items-center gap-2">
          <span className="dc-caption text-dc-muted">Evidence is sent from Razorpay</span>
          <DcButton size="sm" tone="accent" href={`https://dashboard.razorpay.com/app/disputes/${encodeURIComponent(d.razorpay_dispute_id)}`}>
            Open in Razorpay ↗
          </DcButton>
        </div>
      </div>
    </DcPanel>
  );
}

export function Disputes() {
  const params = useListParams({ pageSize: PAGE });
  const v = params.param("view");
  const view: DisputeView = DISPUTE_VIEWS.some((x) => x.id === v) ? (v as DisputeView) : "answer";
  const sort = params.param("sort");
  const query = disputeQuery(view, params.search, sort, params.offset, params.pageSize);
  const page = useDisputePage(query);
  const loaded = page.data?.items ?? [];
  const rows = loaded.filter((d) => stateOf(d) === view);
  const picked = rows.find((r) => String(r.id) === params.param("d")) ?? rows[0];
  const counts = page.data?.counts;
  const more = page.data ? params.page > 1 || params.offset + loaded.length < page.data.total : false;

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader title="Disputes" subtitle="Chargebacks raised by a payer’s bank · answer before the date or the money is lost" />
      <ViewChips
        views={DISPUTE_VIEWS.map((x) => ({ id: x.id, label: x.label, count: counts?.[x.id] ?? (x.id === view && page.data && !more ? rows.length : null) }))}
        value={view}
        onPick={(x) => params.setParam("view", x === "answer" ? undefined : x)}
      />
      {more || params.search ? (
        <DcSearchField value={params.searchInput} onChange={params.setSearchInput} placeholder="Dispute or payment id…" label="Search disputes" className="max-w-[380px]" />
      ) : null}
      <div className="flex flex-col items-start gap-4 lg:flex-row">
        <DcPanel className="w-full overflow-hidden lg:w-[380px] lg:shrink-0">
          {page.isError ? (
            <SectionError what="Disputes" error={page.error} onRetry={() => void page.refetch()} retrying={page.isFetching} />
          ) : !page.data ? (
            <SectionLoading rows={4} />
          ) : rows.length === 0 ? (
            <ListEmpty>{params.search ? "No dispute matches that id." : view === "answer" ? "No dispute needs an answer." : view === "waiting" ? "No dispute is waiting on the bank." : `No disputes ${view} yet.`}</ListEmpty>
          ) : (
            <ul>
              {rows.map((d, i) => {
                const tag = dueTag(d);
                const on = picked?.id === d.id;
                return (
                  <li key={d.id}>
                    <button
                      type="button"
                      onClick={() => params.setParam("d", String(d.id))}
                      aria-current={on || undefined}
                      className={cn("flex w-full flex-col gap-1.5 px-4 pt-3.5 text-left", i > 0 ? "h-[107px] border-t border-dc-line" : "h-[106px]", on ? "bg-dc-accent-soft" : "hover:bg-dc-subtle")}
                    >
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="dc-body-medium truncate text-dc-ink">{disputeTitle(d)}</span>
                        {d.respond_by && d.is_open ? <span className="dc-caption shrink-0 text-dc-muted">Due {weekdayDay(d.respond_by)}</span> : null}
                      </span>
                      {d.payer_says ? <span className="dc-small truncate text-dc-text">Payer says: “{d.payer_says}”</span> : null}
                      <span className="flex flex-wrap gap-1.5">
                        {tag ? (
                          <DcTag tone={tag.tone} dot>
                            {tag.label}
                          </DcTag>
                        ) : null}
                        <DcTag tone="neutral" dot={false}>{d.kind === "subscription" ? "Plan charge" : d.kind === "ticket" ? "Ticket" : "Payment"}</DcTag>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {page.data && more ? (
            <ListPager offset={params.offset} shown={loaded.length} total={page.data.total} hasPrev={params.page > 1} hasNext={params.offset + loaded.length < page.data.total} onPrev={() => params.setPage(params.page - 1)} onNext={() => params.setPage(params.page + 1)} busy={page.isPlaceholderData} />
          ) : null}
        </DcPanel>
        {picked ? <Reader key={picked.id} d={picked} /> : null}
      </div>
    </div>
  );
}

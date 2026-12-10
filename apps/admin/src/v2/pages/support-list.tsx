"use client";

/**
 * N1's case list (694:2669, left column): views with counts from the one
 * list call, search (number, name or words), topic, server paging. Each case
 * shows who, when, the subject, its channel and how close its reply time is.
 *
 * "Any channel" is sent as `channel=`; an older server ignores it, so the
 * rows of the page that came back are narrowed here as well.
 */

import * as React from "react";
import { DcPanel, DcSearchField, DcSelect, DcTag } from "@moa/dc";
import { cn } from "@moa/ui";

import { requesterLabel, type CaseRow } from "@/features/support";
import { CHANNEL_LABEL, channelLabel } from "@/features/support/schemas";
import { usePublicTopics } from "@/features/teamwork";
import { SectionError, SectionLoading } from "../ui/section";
import { ListEmpty, ListPager } from "../ui/table";

/** "Reply due in 40 min", "1 h late", "Due today", "Due tomorrow" (exported for tests). */
export function replyDue(c: Pick<CaseRow, "first_reply_due" | "resolution_due" | "status">, now = new Date()): { label: string; tone: "bad" | "warn" | "neutral" } | null {
  if (c.status === "resolved" || c.status === "closed") return null;
  if (c.status === "waiting") return { label: "Waiting on them", tone: "neutral" };
  const at = c.first_reply_due ?? c.resolution_due;
  if (!at) return null;
  const ms = new Date(at).getTime() - now.getTime();
  if (Number.isNaN(ms)) return null;
  const mins = Math.round(ms / 60_000);
  if (mins < 0) {
    const late = -mins;
    return { label: late < 60 ? `${late} min late` : late < 1440 ? `${Math.round(late / 60)} h late` : `${Math.round(late / 1440)} d late`, tone: "bad" };
  }
  if (mins < 120) return { label: `Reply due in ${mins} min`, tone: "warn" };
  const day = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const due = new Date(at);
  if (day(due) === day(now)) return { label: "Due today", tone: "neutral" };
  if (day(due) === day(new Date(now.getTime() + 86_400_000))) return { label: "Due tomorrow", tone: "neutral" };
  return { label: `Due ${due.toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" })}`, tone: "neutral" };
}

/** "9:42" today, "Yesterday", else "4 Dec". */
export function whenLabel(iso: string | null | undefined, now = new Date()): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const day = (x: Date) => x.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  if (day(d) === day(now)) return d.toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" });
  if (day(d) === day(new Date(now.getTime() - 86_400_000))) return "Yesterday";
  return d.toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" });
}

export function CaseList({
  query,
  picked,
  onPick,
  search,
  onSearch,
  topic,
  onTopic,
  channel,
  onChannel,
  offset,
  page,
  onPage,
}: {
  query: { data?: { items: CaseRow[]; total: number } | undefined; isError: boolean; error: unknown; isFetching: boolean; isPlaceholderData: boolean; refetch: () => unknown };
  picked: number | null;
  onPick: (id: number) => void;
  search: string;
  onSearch: (v: string) => void;
  topic: string | undefined;
  onTopic: (v: string | undefined) => void;
  channel: string | undefined;
  onChannel: (v: string | undefined) => void;
  offset: number;
  page: number;
  onPage: (p: number) => void;
}) {
  const topics = usePublicTopics();
  const rows = (query.data?.items ?? []).filter((c) => !channel || c.channel === channel);
  const total = query.data?.total ?? 0;
  return (
    <DcPanel className="w-full overflow-hidden lg:w-[380px] lg:shrink-0">
      <div className="flex flex-col gap-2 border-b border-dc-line p-3">
        <DcSearchField value={search} onChange={onSearch} placeholder="Case number, name or words" label="Search cases" className="w-full" />
        <div className="grid grid-cols-2 gap-2">
          <DcSelect label="Channel" value={channel ?? ""} options={[{ value: "", label: "Any channel" }, ...Object.entries(CHANNEL_LABEL).map(([value, label]) => ({ value, label }))]} onChange={(v) => onChannel(v || undefined)} />
          <DcSelect label="Topic" value={topic ?? ""} options={[{ value: "", label: "Any topic" }, ...(topics.data ?? []).map((t) => ({ value: t.key, label: t.label }))]} onChange={(v) => onTopic(v || undefined)} />
        </div>
      </div>
      {query.isError ? (
        <SectionError what="Cases" error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />
      ) : !query.data ? (
        <SectionLoading rows={5} />
      ) : rows.length === 0 ? (
        <ListEmpty>{search ? "No case matches that search." : "No cases here."}</ListEmpty>
      ) : (
        <ul>
          {rows.map((c) => {
            const due = replyDue(c);
            return (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => onPick(c.id)}
                  aria-current={picked === c.id || undefined}
                  className={cn(
                    "flex w-full flex-col gap-1.5 border-b border-dc-line py-3.5 pr-4 text-left",
                    picked === c.id ? "border-l-[3px] border-l-dc-accent-line bg-dc-accent-soft pl-4" : "pl-4 hover:bg-dc-subtle"
                  )}
                >
                  <span className="flex items-center gap-2">
                    <span className="dc-body-medium min-w-0 flex-1 truncate text-dc-ink">{c.requester.name || requesterLabel(c.requester)}</span>
                    <span className="dc-caption shrink-0 text-dc-muted">{whenLabel(c.created_at)}</span>
                  </span>
                  <span className="dc-small truncate text-dc-text">{c.subject || "(no subject)"}</span>
                  <span className="flex flex-wrap gap-1.5">
                    <DcTag tone="neutral" dot={false}>{channelLabel(c.channel)}</DcTag>
                    {due ? <DcTag tone={due.tone}>{due.label}</DcTag> : null}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {query.data && rows.length > 0 && (page > 1 || offset + (query.data?.items.length ?? 0) < total) ? (
        <ListPager offset={offset} shown={rows.length} total={total} hasPrev={page > 1} hasNext={offset + rows.length < total} onPrev={() => onPage(page - 1)} onNext={() => onPage(page + 1)} busy={query.isPlaceholderData} />
      ) : null}
    </DcPanel>
  );
}

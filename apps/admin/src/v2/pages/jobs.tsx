"use client";

/**
 * S3 Jobs (709:10566): KPIs waiting (oldest), running, stuck, failed today
 * and the Queues table from GET /admin/jobs-summary (backend batch 3,
 * D22; kept 15 s, polled every 30 s); "Need a look": the stuck, failed and
 * retrying jobs together (GET /admin/jobs/items?state= for each, newest 25
 * of each), with state, last error, tries x of y, Retry and Cancel.
 *
 * 11 Dec, to Figma. Proposed (batch 19): job title + context ("Send
 * certificate emails" / "DevFest Kochi · 288 guests"), summary
 * stuck_for_seconds and retried_ok_today, a label per queue. Assumed:
 * Running says "Normal" with a runner up ("No runner" without), Queues says
 * "Healthy" while the oldest wait is under 5 min, a queue is named from
 * its job names (email… → Emails) and same-named queues add up, Cancel
 * still asks first.
 */

import * as React from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { DcKpiCard, DcPanel, DcTag } from "@moa/dc";

import { STATE_WORDS, fetchJobs, useCancelJob, useRetryJob, type JobState } from "@/features/jobs";
import type { JobsSummary } from "../data/console";
import { useJobsSummary, waitLabel } from "../data/console";
import { useAdminCrumbs } from "../shell/admin-shell";
import { AdminConfirm } from "../ui/confirm";
import { KpiRow, PanelHead } from "../ui/detail";
import { num } from "../ui/list-screen";
import { AdminPageHeader } from "../ui/page-header";
import { LimitedButton } from "../ui/role-limit";
import { SectionError, SectionLoading } from "../ui/section";
import { ListEmpty, ListHead, ListRow, PersonCell } from "../ui/table";

const PAGE = 25;
/** Job 432 / State 100 / Last error 200 / Tries 70 / actions 170 at gap 12. */
const GRID = "gap-3 grid-cols-[minmax(0,432fr)_minmax(0,100fr)_minmax(0,200fr)_minmax(0,70fr)_minmax(0,170fr)]";
/** Queue 552 / Waiting 90 / Running 90 / Failed 90 / Oldest waiting 150 at gap 12. */
const Q_GRID = "gap-3 grid-cols-[minmax(0,552fr)_minmax(0,90fr)_minmax(0,90fr)_minmax(0,90fr)_minmax(0,150fr)]";
const ORDER: JobState[] = ["stuck", "dead", "failing"];

const AREAS: [RegExp, string][] = [
  [/mail|email/i, "Emails"],
  [/whatsapp|wa_/i, "WhatsApp"],
  [/certif/i, "Certificates"],
  [/payout|razorpay|settlement|money|revenue/i, "Money sync"],
  [/push|notif/i, "Pushes"],
  [/export/i, "Exports"],
  [/search|index/i, "Search"],
  [/remind/i, "Reminders"],
];

/** A queue's name in words (exported for tests). */
export function queueLabel(q: { name: string; label?: string | null }): string {
  if (q.label) return q.label;
  const hit = AREAS.find(([re]) => re.test(q.name));
  if (hit) return hit[1];
  const s = q.name.split(/[.:]/)[0]!.replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export interface QueueRow {
  label: string;
  waiting: number;
  running: number;
  failed: number;
  oldest: number | null;
}

/** Same-named queues added up, in the server's order (exported for tests). */
export function queueRows(queues: JobsSummary["queues"]): QueueRow[] {
  const out: QueueRow[] = [];
  for (const q of queues) {
    const label = queueLabel(q);
    let row = out.find((r) => r.label === label);
    if (!row) out.push((row = { label, waiting: 0, running: 0, failed: 0, oldest: null }));
    row.waiting += q.due ?? 0;
    row.running += q.running ?? 0;
    row.failed += q.dead ?? 0;
    if ((q.due ?? 0) > 0 && q.oldest_due_seconds != null) row.oldest = Math.max(row.oldest ?? 0, q.oldest_due_seconds);
  }
  return out;
}

function Kpis() {
  const s = useJobsSummary();
  const d = s.data;
  return (
    <KpiRow>
      <DcKpiCard label="Waiting" value={d ? num(d.waiting) : "—"} caption={d ? `Oldest ${waitLabel(d.oldest_waiting_seconds)}` : d === null ? "not on this server yet" : undefined} />
      <DcKpiCard label="Running" value={d ? num(d.running) : "—"} caption={d ? ((d.runners ?? 0) > 0 ? "Normal" : "No runner") : undefined} />
      <DcKpiCard label="Stuck" value={d ? num(d.stuck) : "—"} caption={d ? (d.stuck && d.stuck_for_seconds != null ? `For ${waitLabel(d.stuck_for_seconds)}` : d.stuck ? "lock ran out" : "None") : undefined} />
      <DcKpiCard label="Failed today" value={d ? num(d.failed_today) : "—"} caption={d ? (d.retried_ok_today != null ? `${num(d.retried_ok_today)} more retried fine` : "gave up, last 24 h") : undefined} />
    </KpiRow>
  );
}

function Queues() {
  const s = useJobsSummary();
  const rows = s.data ? queueRows(s.data.queues) : [];
  const healthy = s.data ? (s.data.oldest_waiting_seconds ?? 0) < 300 : null;
  return (
    <DcPanel>
      <PanelHead eyebrow="Queues" meta={healthy == null ? undefined : healthy ? "Healthy" : "Backed up"} />
      <ListHead grid={Q_GRID} className="gap-3">
        <span>Queue</span>
        <span className="text-right">Waiting</span>
        <span className="text-right">Running</span>
        <span className="text-right">Failed</span>
        <span>Oldest waiting</span>
      </ListHead>
      {s.isError ? (
        <SectionError what="The queues" error={s.error} onRetry={() => void s.refetch()} retrying={s.isFetching} />
      ) : s.isPending ? (
        <SectionLoading rows={3} />
      ) : s.data === null ? (
        <ListEmpty>Queue figures aren’t on this server yet (backend batch 3).</ListEmpty>
      ) : rows.length === 0 ? (
        <ListEmpty>No jobs queued.</ListEmpty>
      ) : (
        rows.map((q) => (
          <ListRow key={q.label} grid={Q_GRID} className="py-3">
            <span className="dc-small-medium truncate text-dc-ink">{q.label}</span>
            <span className="text-right">{num(q.waiting)}</span>
            <span className="text-right">{num(q.running)}</span>
            <span className="text-right">{num(q.failed)}</span>
            <span className="text-dc-text">{q.waiting > 0 ? waitLabel(q.oldest) : "—"}</span>
          </ListRow>
        ))
      )}
    </DcPanel>
  );
}

function useState3(state: JobState) {
  return useQuery({ queryKey: ["admin-v2", "jobs", "list", state, 0], queryFn: () => fetchJobs(state, 0, PAGE), placeholderData: keepPreviousData, staleTime: 15_000 });
}

export function Jobs() {
  const lists = { stuck: useState3("stuck"), dead: useState3("dead"), failing: useState3("failing") };
  const retry = useRetryJob();
  const cancel = useCancelJob();
  const [cancelling, setCancelling] = React.useState<{ id: number; name: string } | null>(null);
  useAdminCrumbs([{ label: "System" }, { label: "Jobs" }]);
  const failed = ORDER.map((s) => lists[s]).find((q) => q.isError);
  const ready = ORDER.every((s) => lists[s].data);
  const rows = ORDER.flatMap((s) => (lists[s].data?.items ?? []).map((j) => ({ ...j, state: j.state || s })));
  const counts = lists.stuck.data?.counts ?? lists.dead.data?.counts;
  const total = counts ? counts.stuck + counts.dead + counts.failing : null;
  const hidden = total != null ? total - rows.length : 0;

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader title="Jobs" subtitle="Work the platform does in the background · emails, certificates, reminders, payout sync" />
      <Kpis />
      <DcPanel>
        <PanelHead eyebrow="Need a look" meta={total != null ? num(total) : undefined} />
        <ListHead grid={GRID} className="gap-3">
          <span>Job</span>
          <span>State</span>
          <span>Last error</span>
          <span className="text-right">Tries</span>
          <span />
        </ListHead>
        {failed ? (
          <SectionError what="Jobs" error={failed.error} onRetry={() => ORDER.forEach((s) => void lists[s].refetch())} retrying={failed.isFetching} />
        ) : !ready ? (
          <SectionLoading rows={4} />
        ) : rows.length === 0 ? (
          <ListEmpty>Nothing stuck or failed. All good.</ListEmpty>
        ) : (
          rows.map((j) => (
            <ListRow key={j.id} grid={GRID} className="py-3">
              <PersonCell avatar="none" name={j.title ?? j.name} sub={j.context ?? `${j.title ? `${j.name} · ` : ""}#${j.id}`} />
              <span>
                <DcTag tone={j.state === "dead" ? "bad" : "warn"} dot>
                  {STATE_WORDS[j.state as JobState] ?? j.state}
                </DcTag>
              </span>
              <span className="line-clamp-2 text-dc-text" title={j.error ?? undefined}>
                {j.error || "—"}
              </span>
              <span className="text-right">
                {num(j.attempts)} of {num(j.max_attempts)}
              </span>
              <span className="flex items-center gap-3">
                <LimitedButton cap="see_internal" tone="secondary" disabled={retry.isPending} onClick={() => retry.mutate(j.id)}>
                  Retry
                </LimitedButton>
                <LimitedButton cap="see_internal" tone="ghost" onClick={() => setCancelling({ id: j.id, name: j.title ?? j.name })}>
                  Cancel
                </LimitedButton>
              </span>
            </ListRow>
          ))
        )}
        {ready && hidden > 0 ? <p className="dc-small -mt-px border-t border-dc-line px-5 py-3 text-dc-muted">{num(hidden)} more not shown · the newest {PAGE} of each state are here</p> : null}
      </DcPanel>
      <Queues />
      <AdminConfirm
        open={cancelling != null}
        onOpenChange={(v) => (v ? undefined : setCancelling(null))}
        spec={{ title: `Cancel job #${cancelling?.id ?? ""}?`, body: `${cancelling?.name ?? ""} won’t run again. Whatever it was sending isn’t sent.`, confirmLabel: "Cancel job", danger: true }}
        onConfirm={() => cancel.mutateAsync(cancelling!.id)}
      />
    </div>
  );
}

"use client";

/**
 * S3 Jobs (709:10566): KPIs waiting (oldest), running, stuck, failed today
 * and the Queues table from GET /admin/jobs-summary (backend batch 3,
 * D22; kept 15 s, polled every 30 s); "Need a look": the jobs that failed,
 * are retrying or are stuck, paged on the server (GET /admin/jobs/items
 * ?state=), with state, last error, tries x of y, Retry and Cancel… .
 *
 * Waits on deploy: the KPIs and Queues (batch 3; before, the tiles say
 * "not on this server yet" and the list still works).
 */

import * as React from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { DcKpiCard, DcPanel, DcPanelHeader, DcTag } from "@moa/dc";

import { STATE_WORDS, fetchJobs, useCancelJob, useRetryJob, type JobState } from "@/features/jobs";
import { useJobsSummary, waitLabel } from "../data/console";
import { useAdminCrumbs } from "../shell/admin-shell";
import { AdminConfirm } from "../ui/confirm";
import { KpiRow } from "../ui/detail";
import { ViewChips, dayLabel, num } from "../ui/list-screen";
import { AdminPageHeader } from "../ui/page-header";
import { LimitedButton } from "../ui/role-limit";
import { SectionError, SectionLoading } from "../ui/section";
import { ListEmpty, ListHead, ListPager, ListRow } from "../ui/table";

const PAGE = 25;
const GRID = "grid-cols-[minmax(0,1.6fr)_minmax(0,0.8fr)_minmax(0,0.6fr)_minmax(0,2.4fr)_minmax(0,1.2fr)]";
const Q_GRID = "grid-cols-[minmax(0,2fr)_repeat(5,minmax(0,0.8fr))]";

function Queues() {
  const s = useJobsSummary();
  return (
    <>
      <KpiRow>
        <DcKpiCard label="Waiting" value={s.data ? num(s.data.waiting) : "—"} caption={s.data ? `oldest ${waitLabel(s.data.oldest_waiting_seconds)}` : s.data === null ? "not on this server yet" : undefined} />
        <DcKpiCard label="Running" value={s.data ? num(s.data.running) : "—"} caption={s.data ? `${num(s.data.runners)} runners · ${s.data.mode ?? ""}` : undefined} />
        <DcKpiCard label="Stuck" value={s.data ? num(s.data.stuck) : "—"} caption="lock ran out or waiting 10+ min" />
        <DcKpiCard label="Failed today" value={s.data ? num(s.data.failed_today) : "—"} caption="gave up, last 24 h" />
      </KpiRow>
      <DcPanel>
        <DcPanelHeader eyebrow="Queues" meta="Every 30 s" />
        <ListHead grid={Q_GRID}>
          <span>Job</span>
          <span>Due</span>
          <span>Later</span>
          <span>Running</span>
          <span>Stuck</span>
          <span>Failed</span>
        </ListHead>
        {s.isError ? (
          <SectionError what="The queues" error={s.error} onRetry={() => void s.refetch()} retrying={s.isFetching} />
        ) : s.isPending ? (
          <SectionLoading rows={3} />
        ) : s.data === null ? (
          <ListEmpty>Queue figures aren’t on this server yet (backend batch 3).</ListEmpty>
        ) : s.data && s.data.queues.length === 0 ? (
          <ListEmpty>No jobs queued.</ListEmpty>
        ) : (
          s.data?.queues.map((q) => (
            <ListRow key={q.name} grid={Q_GRID}>
              <span className="dc-mono truncate">{q.name}</span>
              <span className="dc-mono">
                {num(q.due)}
                {q.oldest_due_seconds ? <span className="dc-caption text-dc-muted"> · {waitLabel(q.oldest_due_seconds)}</span> : null}
              </span>
              <span className="dc-mono">{num(q.scheduled)}</span>
              <span className="dc-mono">{num(q.running)}</span>
              <span className="dc-mono">{q.abandoned ? <DcTag tone="warn">{num(q.abandoned)}</DcTag> : "0"}</span>
              <span className="dc-mono">{q.dead ? <DcTag tone="bad">{num(q.dead)}</DcTag> : "0"}</span>
            </ListRow>
          ))
        )}
      </DcPanel>
    </>
  );
}

export function Jobs() {
  const [state, setState] = React.useState<JobState>("dead");
  const [offset, setOffset] = React.useState(0);
  const items = useQuery({ queryKey: ["admin-v2", "jobs", "list", state, offset], queryFn: () => fetchJobs(state, offset, PAGE), placeholderData: keepPreviousData, staleTime: 15_000 });
  const retry = useRetryJob();
  const cancel = useCancelJob();
  const [cancelling, setCancelling] = React.useState<{ id: number; name: string } | null>(null);
  useAdminCrumbs([{ label: "System" }, { label: "Jobs" }]);
  const rows = items.data?.items ?? [];
  const total = items.data?.total ?? null;
  const counts = items.data?.counts;

  return (
    <div className="flex flex-col gap-5 p-6">
      <AdminPageHeader title="Jobs" subtitle="Work the server does in the background: emails, pushes, exports, files" />
      <Queues />
      <DcPanel>
        <DcPanelHeader eyebrow="Need a look" />
        <div className="px-5 pt-3">
          <ViewChips
            views={(["dead", "failing", "stuck"] as const).map((s) => ({ id: s, label: STATE_WORDS[s], count: counts ? counts[s] : null }))}
            value={state}
            onPick={(v) => {
              setState(v);
              setOffset(0);
            }}
          />
        </div>
        <div className="mt-3">
          <ListHead grid={GRID}>
            <span>Job</span>
            <span>State</span>
            <span>Tries</span>
            <span>Last error</span>
            <span />
          </ListHead>
          {items.isError ? (
            <SectionError what="Jobs" error={items.error} onRetry={() => void items.refetch()} retrying={items.isFetching} />
          ) : !items.data ? (
            <SectionLoading rows={4} />
          ) : rows.length === 0 ? (
            <ListEmpty>Nothing {STATE_WORDS[state].toLowerCase()}. All good.</ListEmpty>
          ) : (
            rows.map((j) => (
              <ListRow key={j.id} grid={GRID}>
                <span className="min-w-0">
                  <span className="dc-mono block truncate">{j.name}</span>
                  <span className="dc-caption text-dc-muted">#{j.id} · {dayLabel(j.last_run_at ?? j.created_at)}</span>
                </span>
                <span>
                  <DcTag tone={j.state === "dead" ? "bad" : "warn"}>{STATE_WORDS[(j.state as JobState) ?? state] ?? j.state}</DcTag>
                </span>
                <span className="dc-mono">
                  {num(j.attempts)} of {num(j.max_attempts)}
                </span>
                <span className="dc-caption truncate text-dc-text" title={j.error ?? undefined}>
                  {j.error || "—"}
                </span>
                <span className="flex justify-end gap-2">
                  <LimitedButton cap="see_internal" disabled={retry.isPending} onClick={() => retry.mutate(j.id)}>
                    Retry
                  </LimitedButton>
                  <LimitedButton cap="see_internal" tone="ghost" danger onClick={() => setCancelling({ id: j.id, name: j.name })}>
                    Cancel…
                  </LimitedButton>
                </span>
              </ListRow>
            ))
          )}
        </div>
        {items.data && rows.length > 0 ? (
          <footer className="border-t border-dc-line px-5 py-3">
            <ListPager offset={offset} shown={rows.length} total={total} hasPrev={offset > 0} hasNext={total != null ? offset + rows.length < total : rows.length >= PAGE} onPrev={() => setOffset(Math.max(0, offset - PAGE))} onNext={() => setOffset(offset + PAGE)} busy={items.isPlaceholderData} />
          </footer>
        ) : null}
      </DcPanel>
      <AdminConfirm
        open={cancelling != null}
        onOpenChange={(v) => (v ? undefined : setCancelling(null))}
        spec={{ title: `Cancel job #${cancelling?.id ?? ""}?`, body: `${cancelling?.name ?? ""} won’t run again. Whatever it was sending isn’t sent.`, confirmLabel: "Cancel job", danger: true }}
        onConfirm={() => cancel.mutateAsync(cancelling!.id)}
      />
    </div>
  );
}

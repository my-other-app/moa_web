"use client";

/**
 * N5 Flagged content (703:7518) on GET /admin/reports: Open / Resolved
 * (open count), what was reported (thread, comment, person, club, profile),
 * server paging, the list and the reader side by side. The reader is
 * today's report card, already wired and tested: the reported words, who
 * wrote it and where, who reported it and why, "hidden from users" at 3
 * reports, a profile's links and projects, and Dismiss / Remove / Suspend
 * author through today's dialog (with its note).
 *
 * O6 (owner, 8 Dec), backend batch 3 (waits on deploy): "Hide while we
 * check" on an open thread or comment report (POST /admin/reports/{id}/hold;
 * deciding the report lifts it); the club's standing under the reader (Warn,
 * Block, Pause pushes, from the club page's panel) when the report names a
 * club. People can't report a club's pushes (as decided); pushes are paused
 * here instead.
 * Batch 4 C (waits on deploy): Reason filter (`reason`), "Earlier reports"
 * → every report on the author's things (`author_id`), `held` on each row and
 * `author_earlier {reports, upheld}`. An older server ignores the filters:
 * the list then says it can't filter yet rather than pass the rows off as
 * filtered. Batch 6 D11 (waits on deploy): "Club told 7 Dec" and "Club
 * removed it 8 Dec · person #12" under the report (an older server sends
 * neither and the lines stay away).
 */

import * as React from "react";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { DcPanel, DcPanelHeader, DcSelect, DcTag } from "@moa/dc";
import { useListParams } from "@moa/app-kit";
import { cn } from "@moa/ui";

import { ReportRow, TARGET_TYPES, isTargetType, reasonLabel, reasonTone, reportCountText, targetLabel, useOpenReportCount, useReports, type Report, type ReportStatus } from "@/features/reports";
import { REPORTS_KEY } from "@/features/reports/queries";
import { REPORT_REASONS, earlierReportsLabel } from "../data/batch4";
import { holdReport, holdable } from "../data/console";
import { clubSideLines } from "../data/batch6";
import { AdminConfirm } from "../ui/confirm";
import { ViewChips } from "../ui/list-screen";
import { AdminPageHeader } from "../ui/page-header";
import { LimitedButton, useCanV2 } from "../ui/role-limit";
import { ClubModerationPanel } from "./club-moderation";
import { SectionError, SectionLoading } from "../ui/section";
import { ListEmpty, ListPager } from "../ui/table";
import { whenLabel } from "./support-list";

const PAGE = 20;

/** The reason's tag colour on the v2 palette (exported for tests). */
export function reasonDcTone(reason: string): "bad" | "warn" | "info" | "neutral" {
  const t = reasonTone(reason);
  return t === "refuse" ? "bad" : t === "caution" ? "warn" : t === "info" ? "info" : "neutral";
}

function Row({ r, active, onPick }: { r: Report; active: boolean; onPick: () => void }) {
  return (
    <li>
      <button type="button" onClick={onPick} aria-current={active || undefined} className={cn("flex w-full flex-col gap-1.5 border-t border-dc-line px-4 py-3 text-left hover:bg-dc-subtle", active && "bg-dc-sunken")}>
        <span className="flex items-center gap-2">
          <span className="dc-small-medium min-w-0 flex-1 truncate text-dc-ink">{r.target_author?.name || r.club?.name || targetLabel(r.target_type)}</span>
          <span className="dc-caption text-dc-muted">{whenLabel(r.created_at)}</span>
        </span>
        <span className="dc-small truncate text-dc-text">{r.target_preview || "Nothing to show"}</span>
        <span className="flex flex-wrap gap-1.5">
          <DcTag tone={reasonDcTone(r.reason)}>{reasonLabel(r.reason)}</DcTag>
          <DcTag tone="neutral" dot={false}>{targetLabel(r.target_type)}</DcTag>
          {r.report_count > 1 ? <DcTag tone="warn" dot={false}>{reportCountText(r.report_count)}</DcTag> : null}
          {r.held ? <DcTag tone="info" dot={false}>Hidden while we check</DcTag> : null}
        </span>
      </button>
    </li>
  );
}

/** The club a report concerns: the club itself, or where the thread or comment was posted (exported for tests). */
export function reportClub(r: Pick<Report, "target_type" | "target_id" | "club" | "target_preview">): { id: number; name: string } | null {
  if (r.target_type === "club") {
    const id = Number(r.target_id);
    return Number.isInteger(id) && id > 0 ? { id, name: r.club?.name || r.target_preview || `Club #${id}` } : null;
  }
  return r.club ? { id: r.club.id, name: r.club.name } : null;
}

function HoldPanel({ r }: { r: Report }) {
  const qc = useQueryClient();
  const [asking, setAsking] = React.useState(false);
  const [held, setHeld] = React.useState(Boolean(r.held));
  const hold = useMutation({
    mutationFn: () => holdReport(r.id),
    onSuccess: () => {
      setHeld(true);
      void qc.invalidateQueries({ queryKey: REPORTS_KEY });
    },
  });
  const word = r.target_type === "comment" ? "comment" : "post";
  return (
    <DcPanel>
      <DcPanelHeader eyebrow="While we check" meta={held ? "Hidden" : undefined} />
      <div className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center">
        <p className="dc-small min-w-0 flex-1 text-dc-text">
          {held ? `The ${word} is hidden until you decide this report.` : `Hide the ${word} from everyone now; deciding the report brings it back or removes it.`}
        </p>
        {held ? (
          <DcTag tone="info">Hidden while we check</DcTag>
        ) : (
          <LimitedButton cap="moderate" onClick={() => setAsking(true)}>
            Hide while we check
          </LimitedButton>
        )}
      </div>
      <AdminConfirm
        open={asking}
        onOpenChange={setAsking}
        spec={{ title: `Hide this ${word} while you check?`, body: r.target_type === "comment" ? "Only its author still sees it. Dismiss the report to show it again." : "It leaves feeds, discover and the club’s public page. The club still sees it. Dismiss the report to show it again.", confirmLabel: "Hide it" }}
        onConfirm={() => hold.mutateAsync()}
      />
    </DcPanel>
  );
}

/** Rows the server ignored the filter for: an older server (exported for tests). */
export function filterIgnored(rows: readonly Pick<Report, "reason" | "target_author">[], reason: string, authorId: number | null): boolean {
  if (reason && rows.some((r) => r.reason !== reason)) return true;
  if (authorId != null && rows.some((r) => r.target_author?.id !== authorId)) return true;
  return false;
}

function Reader({ r, now, canModerate, onAuthor }: { r: Report; now: Date; canModerate: boolean; onAuthor: (id: number) => void }) {
  const club = reportClub(r);
  const open = r.status === "open";
  const earlier = earlierReportsLabel(r.author_earlier);
  const side = clubSideLines(r);
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-4">
      {earlier && r.target_author ? (
        <DcPanel className="flex flex-wrap items-center gap-2 px-5 py-3">
          <p className="dc-small min-w-0 flex-1 text-dc-text">
            {r.target_author.name || "The author"}: {earlier}.
          </p>
          <button type="button" className="dc-small-medium text-dc-ink underline-offset-4 hover:underline" onClick={() => onAuthor(r.target_author!.id)}>
            Earlier reports
          </button>
        </DcPanel>
      ) : null}
      <DcPanel>
        <ul aria-label="Report">
          <ReportRow key={r.id} report={r} now={now} canModerate={canModerate} />
        </ul>
        {side.told || side.action ? (
          <div className="flex flex-col gap-0.5 border-t border-dc-line px-5 py-3">
            {side.told ? <p className="dc-caption text-dc-muted">{side.told}</p> : null}
            {side.action ? (
              <p className="dc-caption text-dc-text">
                {side.action}
                {r.club_action_by != null ? (
                  <>
                    {" · "}
                    <Link href={`/v2/people/${r.club_action_by}`} className="underline-offset-4 hover:underline">
                      {r.club_action_by_user?.name || `person #${r.club_action_by}`}
                    </Link>
                  </>
                ) : null}
              </p>
            ) : null}
          </div>
        ) : null}
      </DcPanel>
      {open && holdable(r.target_type) && !r.target_removed ? <HoldPanel key={r.id} r={r} /> : null}
      {club ? (
        <div className="flex flex-col gap-2">
          <ClubModerationPanel key={club.id} clubId={club.id} clubName={club.name} />
          <Link href={`/v2/clubs/${club.id}`} className="dc-caption self-end text-dc-muted underline-offset-4 hover:underline">
            Open {club.name}
          </Link>
        </div>
      ) : null}
    </div>
  );
}

export function Flagged() {
  const params = useListParams({ pageSize: PAGE });
  const canModerate = useCanV2("moderate");
  const [now] = React.useState(() => new Date());
  const status: ReportStatus = params.param("status") === "resolved" ? "resolved" : "open";
  const rawType = params.param("type");
  const type = isTargetType(rawType) ? rawType : "";
  const rawReason = params.param("reason") ?? "";
  const reason = REPORT_REASONS.some((x) => x.value === rawReason) ? rawReason : "";
  const authorId = Number(params.param("author")) || null;
  const list = useReports({ status, targetType: type || undefined, reason: reason || undefined, authorId: authorId ?? undefined, offset: params.offset, limit: params.pageSize });
  const open = useOpenReportCount().data;
  const rows = list.data?.items ?? [];
  const total = list.data?.total ?? 0;
  const pickedId = Number(params.param("r")) || rows[0]?.id || null;
  const picked = rows.find((r) => r.id === pickedId) ?? rows[0] ?? null;
  const ignored = list.data ? filterIgnored(rows, reason, authorId) : false;

  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader title="Flagged content" subtitle={`${open != null ? `${open.toLocaleString("en-IN")} open · ` : ""}threads, comments, people, clubs and profiles reported in the app`} />
      <ViewChips
        views={[{ id: "open", label: "Open", count: open ?? null }, { id: "resolved", label: "Resolved" }]}
        value={status}
        onPick={(v) => {
          params.setParam("status", v === "resolved" ? "resolved" : undefined);
        }}
      />
      <div className="flex flex-col items-start gap-4 lg:flex-row">
        <DcPanel className="w-full lg:w-[380px] lg:shrink-0">
          <div className="grid grid-cols-2 gap-2 p-3">
            <DcSelect label="What" value={type} options={[{ value: "", label: "Anything" }, ...TARGET_TYPES.map((t) => ({ value: t, label: targetLabel(t) }))]} onChange={(v) => params.setParam("type", v || undefined)} />
            <DcSelect label="Reason" value={reason} options={REPORT_REASONS.map((x) => ({ value: x.value, label: x.label }))} onChange={(v) => params.setParam("reason", v || undefined)} />
          </div>
          {authorId != null ? (
            <div className="flex items-center gap-2 px-4 pb-2">
              <DcTag tone="neutral" dot={false}>One author’s reports</DcTag>
              <button type="button" className="dc-caption text-dc-muted underline-offset-4 hover:underline" onClick={() => params.setParam("author", undefined)}>
                Clear
              </button>
            </div>
          ) : null}
          {ignored ? <p className="dc-caption px-4 pb-2 text-dc-muted">This server can’t filter reports that way yet; showing every report.</p> : null}
          {list.isError && !list.data ? (
            <SectionError what="Reports" error={list.error} onRetry={() => void list.refetch()} retrying={list.isFetching} />
          ) : !list.data ? (
            <SectionLoading rows={5} />
          ) : rows.length === 0 ? (
            <ListEmpty>{status === "open" ? "Nothing flagged right now." : "No resolved reports yet."}</ListEmpty>
          ) : (
            <ul aria-label="Reports">
              {rows.map((r) => (
                <Row key={r.id} r={r} active={picked?.id === r.id} onPick={() => params.setParam("r", String(r.id))} />
              ))}
            </ul>
          )}
          {list.data && rows.length > 0 ? (
            <ListPager offset={params.offset} shown={rows.length} total={total} hasPrev={params.page > 1} hasNext={params.offset + rows.length < total} onPrev={() => params.setPage(params.page - 1)} onNext={() => params.setPage(params.page + 1)} busy={list.isPlaceholderData} />
          ) : null}
        </DcPanel>
        {picked ? (
          <Reader r={picked} now={now} canModerate={canModerate} onAuthor={(id) => params.setParam("author", String(id))} />
        ) : (
          <DcPanel className="min-w-0 flex-1">
            <p className="dc-small p-6 text-dc-muted">Pick a report.</p>
          </DcPanel>
        )}
      </div>
    </div>
  );
}

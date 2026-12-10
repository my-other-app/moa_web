"use client";

/**
 * N5 Flagged content (703:7518) on GET /admin/reports: Open / Resolved
 * (open count), search, Any type / Any reason, the list (newest picked by
 * default) and one reader panel beside it: what was reported and where,
 * what it answered, every reason given, the author (joined, earlier
 * reports), the club's moderators, and Dismiss / Hide while we check /
 * Suspend author… / Remove through today's resolve dialog (with its note).
 *
 * O6 (owner, 8 Dec), batch 3 (waits on deploy): "Hide while we check" on an
 * open thread or comment (POST /admin/reports/{id}/hold). A report about a
 * club itself shows the club's standing (Warn, Block, Pause pushes) under
 * the reader; for a post, the club's name links to its page where the same
 * standing lives (assumed: Figma draws nothing under the reader).
 * Batch 4 C: Reason filter, Earlier reports (`author_id`), `held`,
 * `author_earlier`; an older server ignores the filters and the list says
 * so. Batch 6 D11: club told / club's action. Proposed (read as optional):
 * `q`, `target_created_at`, `thread_title`, `reply_to`, `reasons`,
 * `author_joined_at`.
 */

import * as React from "react";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { DcChip, DcPanel, DcSearchField, DcSelect, DcTag } from "@moa/dc";
import { useListParams } from "@moa/app-kit";
import { cn } from "@moa/ui";

import {
  ProfilePanel,
  ResolveDialog,
  TARGET_TYPES,
  canRemoveContent,
  canSuspendAuthor,
  isProfileReport,
  isTargetType,
  reasonLabel,
  reasonTone,
  reportCountText,
  resolutionLabelFor,
  targetLabel,
  useOpenReportCount,
  useReports,
  type Report,
  type ReportStatus,
  type Resolution,
} from "@/features/reports";
import { REPORTS_KEY } from "@/features/reports/queries";
import { REPORT_REASONS } from "../data/batch4";
import { holdReport, holdable } from "../data/console";
import { shortDay } from "../data/batch6";
import { AdminConfirm } from "../ui/confirm";
import { AdminPageHeader } from "../ui/page-header";
import { LimitedButton, useCanV2 } from "../ui/role-limit";
import { ClubModerationPanel } from "./club-moderation";
import { SectionError, SectionLoading } from "../ui/section";
import { ListEmpty, ListPager } from "../ui/table";

const PAGE = 20;
const IST = "Asia/Kolkata";

/** The reason's tag colour on the v2 palette (exported for tests). */
export function reasonDcTone(reason: string): "bad" | "warn" | "info" | "neutral" {
  const t = reasonTone(reason);
  return t === "refuse" ? "bad" : t === "caution" ? "warn" : t === "info" ? "info" : "neutral";
}

/** "Comment by Vivek T.", "Profile: “cheap-tickets-kochi”", "Club: Quizzards" (exported for tests). */
export function reportTitle(r: Pick<Report, "target_type" | "target_author" | "club" | "profile" | "target_preview">): string {
  const who = r.target_author?.name;
  if (r.target_type === "comment" || r.target_type === "thread") return who ? `${targetLabel(r.target_type)} by ${who}` : targetLabel(r.target_type);
  if (r.target_type === "profile") return r.profile?.handle ? `Profile: “${r.profile.handle}”` : who ? `Profile of ${who}` : "Profile";
  if (r.target_type === "club") return `Club: ${r.club?.name || r.target_preview || "a club"}`;
  if (r.target_type === "user") return `Person: ${who || r.target_preview || "someone"}`;
  return targetLabel(r.target_type);
}

/** "Kochi Devs Collective › Threads › “Best laptop for ML?”": where a post sits (exported for tests). */
export function reportPlace(r: Pick<Report, "target_type" | "club" | "thread_title">): string | null {
  if (r.target_type !== "comment" && r.target_type !== "thread") return null;
  const parts = [r.club?.name, "Threads", r.target_type === "comment" && r.thread_title ? `“${r.thread_title}”` : null].filter(Boolean);
  return r.club?.name ? parts.join(" › ") : null;
}

/** The row's second line: where a comment sits, a thread's words, else what the reporter said (exported for tests). */
export function reportLine(r: Pick<Report, "target_type" | "club" | "thread_title" | "target_preview" | "note">): string {
  const place = reportPlace(r);
  if (r.target_type === "comment" && place) return `In ${place}`;
  if (r.target_type === "thread" || r.target_type === "comment") return r.target_preview ? `“${r.target_preview}”` : "";
  return r.note || r.target_preview || "";
}

function clock(iso: string, now: Date): string {
  const d = new Date(iso);
  const day = (x: Date) => x.toLocaleDateString("en-CA", { timeZone: IST });
  const hm = d.toLocaleTimeString("en-GB", { timeZone: IST, hour: "numeric", minute: "2-digit", hourCycle: "h23" });
  return day(d) === day(now) ? hm : `${hm} ${shortDay(iso) ?? ""}`.trim();
}

/** "Posted 9:05 today in …" or, from an older server, when it was reported (exported for tests). */
export function postedLine(r: Pick<Report, "target_type" | "club" | "thread_title" | "target_created_at" | "created_at">, now: Date): string {
  const place = reportPlace(r);
  const at = r.target_created_at;
  const when = at ? `${clock(at, now)}${new Date(at).toLocaleDateString("en-CA", { timeZone: IST }) === now.toLocaleDateString("en-CA", { timeZone: IST }) ? " today" : ""}` : null;
  if (when) return `Posted ${when}${place ? ` in ${place}` : ""}`;
  return `Reported ${clock(r.created_at, now)}${r.created_at && new Date(r.created_at).toLocaleDateString("en-CA", { timeZone: IST }) === now.toLocaleDateString("en-CA", { timeZone: IST }) ? " today" : ""}${place ? ` · in ${place}` : ""}`;
}

/** "Vivek T. · joined 2025 · 0 earlier reports" (exported for tests). */
export function authorLine(r: Pick<Report, "target_author" | "author_joined_at" | "author_earlier">): string | null {
  if (!r.target_author) return null;
  const year = r.author_joined_at ? new Date(r.author_joined_at).getFullYear() : null;
  const n = r.author_earlier?.reports;
  return [r.target_author.name || "Unnamed", year && !Number.isNaN(year) ? `joined ${year}` : null, n != null ? `${n} earlier ${n === 1 ? "report" : "reports"}` : null].filter(Boolean).join(" · ");
}

/** "Not acted yet · told 9:20" / "Removed it 8 Dec" (exported for tests). */
export function moderatorsLine(r: Pick<Report, "club_told_at" | "club_action" | "club_action_at">, now: Date): string {
  const did = r.club_action ? `${r.club_action === "removed" ? "Removed it" : r.club_action[0]!.toUpperCase() + r.club_action.slice(1)}${r.club_action_at ? ` ${clock(r.club_action_at, now)}` : ""}` : "Not acted yet";
  return r.club_told_at ? `${did} · told ${clock(r.club_told_at, now)}` : did;
}

function Row({ r, active, onPick }: { r: Report; active: boolean; onPick: () => void }) {
  const line = reportLine(r);
  return (
    <li>
      <button
        type="button"
        onClick={onPick}
        aria-current={active || undefined}
        className={cn("flex w-full flex-col gap-1.5 border-b border-dc-line px-4 py-3.5 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-dc-link", active ? "bg-dc-accent-soft" : "hover:bg-dc-subtle")}
      >
        <span className="flex w-full items-start justify-between gap-3">
          <span className="dc-body-medium min-w-0 truncate text-dc-ink">{reportTitle(r)}</span>
          <span className="dc-caption shrink-0 text-dc-muted">{reportCountText(Math.max(1, r.report_count))}</span>
        </span>
        {line ? <span className="dc-small line-clamp-2 text-dc-text">{line}</span> : null}
        <span className="flex flex-wrap gap-1.5">
          <DcTag tone={reasonDcTone(r.reason)}>{reasonLabel(r.reason)}</DcTag>
          <DcTag tone="neutral" dot={false}>
            {targetLabel(r.target_type)}
          </DcTag>
          {r.held ? (
            <DcTag tone="info" dot={false}>
              Hidden while we check
            </DcTag>
          ) : null}
          {r.target_removed ? (
            <DcTag tone="bad" dot={false}>
              {isProfileReport(r) ? "Hidden" : "Removed"}
            </DcTag>
          ) : null}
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

/** Rows the server ignored the filter for: an older server (exported for tests). */
export function filterIgnored(rows: readonly Pick<Report, "reason" | "target_author">[], reason: string, authorId: number | null): boolean {
  if (reason && rows.some((r) => r.reason !== reason)) return true;
  if (authorId != null && rows.some((r) => r.target_author?.id !== authorId)) return true;
  return false;
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="dc-body min-w-0 flex-1 text-dc-text">{label}</span>
      <span className="dc-body-medium text-right text-dc-ink">{children}</span>
    </div>
  );
}

function Reader({ r, now, canModerate, onAuthor }: { r: Report; now: Date; canModerate: boolean; onAuthor: (id: number) => void }) {
  const qc = useQueryClient();
  const open = r.status === "open";
  const club = reportClub(r);
  const [action, setAction] = React.useState<Resolution | null>(null);
  const [asking, setAsking] = React.useState(false);
  const [held, setHeld] = React.useState(Boolean(r.held));
  const hold = useMutation({
    mutationFn: () => holdReport(r.id),
    onSuccess: () => {
      setHeld(true);
      void qc.invalidateQueries({ queryKey: REPORTS_KEY });
    },
  });
  const thing = targetLabel(r.target_type).toLowerCase();
  const quoted = r.target_type === "thread" || r.target_type === "comment";
  const reasons = (r.reasons?.length ? r.reasons : [r.reason]).map(reasonLabel).join(" · ");
  const author = authorLine(r);
  const earlier = r.author_earlier?.reports ?? 0;
  const first = r.target_author?.name?.split(" ")[0] || "the author";
  const place = reportPlace(r);
  const posted = postedLine(r, now);
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-4">
      <DcPanel className="flex flex-col rounded-xl">
        <div className="flex flex-col gap-3 border-b border-dc-line px-6 py-5">
          <div className="flex items-start gap-3">
            <h2 className="dc-title-m min-w-0 flex-1 text-dc-ink">{reportTitle(r)}</h2>
            <DcTag tone={reasonDcTone(r.reason)}>{`${reportCountText(Math.max(1, r.report_count))} · ${reasonLabel(r.reason)}`}</DcTag>
          </div>
          <p className="dc-small text-dc-text">
            {club && place ? (
              <>
                {posted.slice(0, posted.indexOf(place))}
                <Link href={`/v2/clubs/${club.id}`} className="underline-offset-4 hover:underline">
                  {club.name}
                </Link>
                {place.slice(club.name.length)}
              </>
            ) : (
              posted
            )}
          </p>
        </div>
        <div className="flex flex-col gap-3 px-6 py-5">
          <div className="flex flex-col gap-1.5 rounded-xl bg-dc-sunken px-4 py-3.5">
            <p className="dc-caption text-dc-muted">Reported {thing}</p>
            <p className={cn("dc-body break-words whitespace-pre-line", r.target_removed ? "text-dc-text" : "text-dc-ink")}>
              {r.target_preview ? (quoted ? `“${r.target_preview}”` : r.target_preview) : "Nothing to show"}
            </p>
          </div>
          {r.reply_to?.preview ? (
            <p className="dc-small text-dc-text">
              Replying to {r.reply_to.name || "someone"}: “{r.reply_to.preview}”
            </p>
          ) : null}
          {isProfileReport(r) && r.profile ? <ProfilePanel profile={r.profile} hidden={r.profile.suspended} canModerate={canModerate} /> : null}
          {r.note && quoted ? <Fact label="Reporter added">“{r.note}”</Fact> : null}
          <Fact label="Reasons given">{reasons}</Fact>
          {author ? (
            <Fact label="Author">
              {earlier > 0 && r.target_author ? (
                <>
                  {author.slice(0, author.lastIndexOf(" · "))}
                  {" · "}
                  <button type="button" className="underline-offset-4 hover:underline" onClick={() => onAuthor(r.target_author!.id)}>
                    {author.slice(author.lastIndexOf(" · ") + 3)}
                  </button>
                </>
              ) : (
                author
              )}
            </Fact>
          ) : null}
          {r.club && r.target_type !== "club" ? <Fact label="Club moderators">{moderatorsLine(r, now)}</Fact> : null}
        </div>
        {open ? (
          <div className="flex flex-col gap-3 border-t border-dc-line px-6 py-[18px]">
            <div className="flex flex-wrap items-center gap-2">
              <LimitedButton cap="moderate" onClick={() => setAction("dismiss")}>
                Dismiss
              </LimitedButton>
              {holdable(r.target_type) && !r.target_removed ? (
                held ? (
                  <DcTag tone="info">Hidden while we check</DcTag>
                ) : (
                  <LimitedButton cap="moderate" onClick={() => setAsking(true)}>
                    Hide while we check
                  </LimitedButton>
                )
              ) : null}
              <span className="flex-1" />
              {canSuspendAuthor(r) ? (
                <LimitedButton cap="moderate" tone="ghost" onClick={() => setAction("suspend_author")}>
                  {isProfileReport(r) ? "Suspend account…" : "Suspend author…"}
                </LimitedButton>
              ) : null}
              {canRemoveContent(r) ? (
                <LimitedButton cap="moderate" danger onClick={() => setAction("remove_content")}>
                  {isProfileReport(r) ? "Hide profile" : `Remove ${thing}`}
                </LimitedButton>
              ) : null}
            </div>
            {canRemoveContent(r) ? (
              <p className="dc-caption text-dc-muted">
                {isProfileReport(r) ? "Hiding takes the profile, its vCard and its QR code down until an admin unhides it." : `Removing hides it for everyone and tells ${first} which rule it broke.`} Reporters get a “thanks, we acted” note.
              </p>
            ) : null}
          </div>
        ) : r.resolution ? (
          <div className="flex flex-col gap-1 border-t border-dc-line px-6 py-[18px]">
            <p className="dc-small-medium text-dc-ink">
              {resolutionLabelFor(r, r.resolution)}
              {r.resolved_at ? <span className="dc-small text-dc-muted"> · {clock(r.resolved_at, now)}</span> : null}
            </p>
            {r.resolution_note ? <p className="dc-small text-dc-text">“{r.resolution_note}”</p> : null}
          </div>
        ) : null}
      </DcPanel>
      {r.target_type === "club" && club ? <ClubModerationPanel key={club.id} clubId={club.id} clubName={club.name} /> : null}
      {action ? <ResolveDialog report={r} action={action} onClose={() => setAction(null)} /> : null}
      <AdminConfirm
        open={asking}
        onOpenChange={setAsking}
        spec={{ title: `Hide this ${thing} while you check?`, body: r.target_type === "comment" ? "Only its author still sees it. Dismiss the report to show it again." : "It leaves feeds, discover and the club’s public page. The club still sees it. Dismiss the report to show it again.", confirmLabel: "Hide it" }}
        onConfirm={() => hold.mutateAsync()}
      />
    </div>
  );
}

export function Flagged() {
  const params = useListParams({ pageSize: PAGE });
  const canModerate = useCanV2("moderate");
  const [now] = React.useState(() => new Date());
  const [search, setSearch] = React.useState("");
  const q = React.useDeferredValue(search.trim());
  const status: ReportStatus = params.param("status") === "resolved" ? "resolved" : "open";
  const rawType = params.param("type");
  const type = isTargetType(rawType) ? rawType : "";
  const rawReason = params.param("reason") ?? "";
  const reason = REPORT_REASONS.some((x) => x.value === rawReason) ? rawReason : "";
  const authorId = Number(params.param("author")) || null;
  const list = useReports({ status, targetType: type || undefined, reason: reason || undefined, authorId: authorId ?? undefined, q: q || undefined, offset: params.offset, limit: params.pageSize });
  const open = useOpenReportCount().data;
  const all = list.data?.items ?? [];
  /* An older server ignores q: keep the page's rows that match. */
  const needle = q.toLowerCase();
  const rows = needle ? all.filter((r) => [reportTitle(r), r.target_preview, r.club?.name, r.target_author?.name, r.thread_title].some((x) => x?.toLowerCase().includes(needle))) : all;
  const total = list.data?.total ?? 0;
  const pickedId = Number(params.param("r")) || rows[0]?.id || null;
  const picked = rows.find((r) => r.id === pickedId) ?? rows[0] ?? null;
  const ignored = list.data ? filterIgnored(rows, reason, authorId) : false;

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader title="Flagged content" subtitle={`${open != null ? `${open.toLocaleString("en-IN")} open ${open === 1 ? "report" : "reports"} · ` : ""}reporters are never named to the author`} />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Views">
        <DcChip on={status === "open"} label="Open" count={open != null ? open.toLocaleString("en-IN") : undefined} onClick={() => params.setParam("status", undefined)} />
        <DcChip on={status === "resolved"} label="Resolved" onClick={() => params.setParam("status", "resolved")} />
      </div>
      <div className="flex flex-col items-start gap-4 lg:flex-row">
        <DcPanel className="w-full rounded-xl lg:w-[380px] lg:shrink-0">
          <div className="flex flex-col gap-2 border-b border-dc-line p-3">
            <DcSearchField value={search} onChange={setSearch} placeholder="Words, author or club" label="Search reports" className="w-full" />
            <div className="flex gap-2">
              <DcSelect label="Type" className="w-auto min-w-0 flex-1" value={type} options={[{ value: "", label: "Any type" }, ...TARGET_TYPES.map((t) => ({ value: t, label: targetLabel(t) }))]} onChange={(v) => params.setParam("type", v || undefined)} />
              <DcSelect label="Reason" className="w-auto min-w-0 flex-1" value={reason} options={REPORT_REASONS.map((x) => ({ value: x.value, label: x.label }))} onChange={(v) => params.setParam("reason", v || undefined)} />
            </div>
          </div>
          {authorId != null ? (
            <div className="flex items-center gap-2 border-b border-dc-line px-4 py-2">
              <DcTag tone="neutral" dot={false}>
                One author’s reports
              </DcTag>
              <button type="button" className="dc-caption text-dc-muted underline-offset-4 hover:underline" onClick={() => params.setParam("author", undefined)}>
                Clear
              </button>
            </div>
          ) : null}
          {ignored ? <p className="dc-caption border-b border-dc-line px-4 py-2 text-dc-muted">This server can’t filter reports that way yet; showing every report.</p> : null}
          {list.isError && !list.data ? (
            <SectionError what="Reports" error={list.error} onRetry={() => void list.refetch()} retrying={list.isFetching} />
          ) : !list.data ? (
            <SectionLoading rows={5} />
          ) : rows.length === 0 ? (
            <ListEmpty>{q ? "No report matches that." : status === "open" ? "Nothing flagged right now." : "No resolved reports yet."}</ListEmpty>
          ) : (
            <ul aria-label="Reports" className="-mb-px">
              {rows.map((r) => (
                <Row key={r.id} r={r} active={picked?.id === r.id} onPick={() => params.setParam("r", String(r.id))} />
              ))}
            </ul>
          )}
          {list.data && rows.length > 0 && total > PAGE ? (
            <ListPager offset={params.offset} shown={rows.length} total={total} hasPrev={params.page > 1} hasNext={params.offset + all.length < total} onPrev={() => params.setPage(params.page - 1)} onNext={() => params.setPage(params.page + 1)} busy={list.isPlaceholderData} />
          ) : null}
        </DcPanel>
        {picked ? (
          <Reader key={picked.id} r={picked} now={now} canModerate={canModerate} onAuthor={(id) => params.setParam("author", String(id))} />
        ) : (
          <DcPanel className="min-w-0 flex-1 rounded-xl">
            <p className="dc-small p-6 text-dc-muted">Pick a report.</p>
          </DcPanel>
        )}
      </div>
    </div>
  );
}

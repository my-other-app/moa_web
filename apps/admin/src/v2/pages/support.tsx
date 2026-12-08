"use client";

/**
 * N1 Support cases — reading a case (694:2669) on /admin/support/cases:
 * views Mine / Unassigned / Waiting on them / All open / Resolved with the
 * list's own counts, the case list (support-list.tsx) and the reader side by
 * side; the reader is ?c= (or /v2/support/{id}). The reader keeps today's
 * working parts, already wired and tested: the thread, the composer (reply
 * from its preview, internal note, saved replies, files), the side panel
 * (status, priority, assignee, topic, tags, take) and the linked records;
 * Merge and Turn into a lead open today's dialogs.
 *
 * Waits on backend: "Any channel" filter, "3 past their reply time" in the
 * subtitle (no overdue count on the list), thread → case (batch 3 item).
 */

import * as React from "react";
import { useRouter } from "next/navigation";
import { useListParams } from "@moa/app-kit";
import { DcButton, DcPanel, DcTag } from "@moa/dc";

import { channelLabel } from "@/features/support/schemas";
import { CASE_TABS, CaseSidebar, Composer, LinkedPanel, LogCaseDialog, MergeDialog, TAB_LABEL, Thread, ToLeadDialog, canTake, canWork, requesterLabel, statusLabel, useCase, useCases, type CaseDetail, type CaseTab } from "@/features/support";
import { priorityLabel, usePublicTopics, useTeamRights } from "@/features/teamwork";
import { AskOwnerButton } from "../ui/ask-owner";
import { ViewChips } from "../ui/list-screen";
import { AdminPageHeader } from "../ui/page-header";
import { SectionError, SectionLoading } from "../ui/section";
import { CaseList, whenLabel } from "./support-list";

const VIEWS: CaseTab[] = ["mine", "unassigned", "waiting", "open", "resolved"];
const PAGE = 20;

function Reader({ id }: { id: number }) {
  const q = useCase(id);
  const rights = useTeamRights();
  const topics = usePublicTopics();
  const [merging, setMerging] = React.useState(false);
  const [leading, setLeading] = React.useState(false);
  if (q.isError) {
    return (
      <DcPanel className="min-w-0 flex-1">
        <SectionError what="This case" error={q.error} onRetry={() => void q.refetch()} retrying={q.isFetching} />
      </DcPanel>
    );
  }
  if (!q.data) {
    return (
      <DcPanel className="min-w-0 flex-1">
        <SectionLoading rows={6} />
      </DcPanel>
    );
  }
  const c: CaseDetail = q.data;
  const work = canWork(c, rights);
  const note = work || rights.support;
  const topic = topics.data?.find((t) => t.key === c.topic)?.label ?? c.topic;
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-4">
      <DcPanel className="flex flex-col gap-2 px-5 py-4">
        <div className="flex flex-wrap items-start gap-2">
          <h2 className="dc-title-m min-w-0 flex-1 text-dc-ink">
            #{c.number} · {c.subject || "(no subject)"}
          </h2>
          {work ? (
            <DcButton size="sm" onClick={() => setMerging(true)}>
              Merge
            </DcButton>
          ) : null}
          {note ? <AskOwnerButton caseId={c.id} /> : null}
          {rights.caseToLead && !c.lead_id ? (
            <DcButton size="sm" onClick={() => setLeading(true)}>
              Turn into a lead
            </DcButton>
          ) : null}
          {c.lead_id ? (
            <DcButton size="sm" href={`/v2/leads/${c.lead_id}`}>
              Its lead
            </DcButton>
          ) : null}
        </div>
        <p className="dc-small text-dc-muted">
          {[requesterLabel(c.requester), c.requester.email].filter(Boolean).join(" · ")} · came in by {channelLabel(c.channel).toLowerCase()} at {whenLabel(c.created_at)}
        </p>
        <div className="flex flex-wrap gap-1.5">
          <DcTag tone="neutral">{statusLabel(c.status)}</DcTag>
          {c.priority === "high" || c.priority === "urgent" ? <DcTag tone="bad">{priorityLabel(c.priority)} priority</DcTag> : null}
          {topic ? <DcTag tone="info">{topic}</DcTag> : null}
          {c.assignee?.id && c.assignee.id === rights.meId ? <DcTag tone="brand">Assigned to you</DcTag> : null}
          {c.merged_into_id ? (
            <DcButton size="sm" tone="ghost" href={`/v2/support/${c.merged_into_id}`}>
              Merged into another case →
            </DcButton>
          ) : null}
        </div>
      </DcPanel>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex min-w-0 flex-col gap-4">
          {c.purged_at ? <p className="dc-small text-dc-muted">This case’s messages were deleted after the retention period; its counts stay for the reports.</p> : <Thread messages={c.messages} />}
          {note && !c.purged_at ? <Composer key={`${c.id}-${work}`} caseId={c.id} canReply={work} notDelivered={c.flags.includes("not_delivered")} /> : null}
          {!rights.isPending && !work && canTake(c, rights) ? <p className="dc-small text-dc-muted">Take the case to answer it.</p> : null}
        </div>
        <div className="flex flex-col gap-4">
          <CaseSidebar c={c} />
          <LinkedPanel panel={c.panel} links={c.links} />
        </div>
      </div>
      {work ? <MergeDialog c={c} open={merging} onOpenChange={setMerging} /> : null}
      {rights.caseToLead ? <ToLeadDialog c={c} open={leading} onOpenChange={setLeading} /> : null}
    </div>
  );
}

export function SupportCases({ caseId }: { caseId?: number }) {
  const router = useRouter();
  const params = useListParams({ pageSize: PAGE });
  const rights = useTeamRights();
  const v = params.param("view");
  const tab: CaseTab = (CASE_TABS as readonly string[]).includes(v ?? "") ? (v as CaseTab) : "mine";
  const topic = params.param("topic");
  const list = useCases({ tab, topic, q: params.search || undefined, page: params.page, pageSize: params.pageSize });
  const [logging, setLogging] = React.useState(false);
  const counts = list.data?.counts;
  const picked = caseId ?? (Number(params.param("c")) || list.data?.items[0]?.id) ?? null;

  return (
    <div className="flex flex-col gap-5 p-6">
      <AdminPageHeader
        title="Support cases"
        subtitle={counts ? `${counts.open.toLocaleString("en-IN")} open · first reply goal: 4 working hours` : undefined}
        actions={rights.logCases ? <DcButton size="sm" onClick={() => setLogging(true)}>Log a case</DcButton> : null}
      />
      <ViewChips views={VIEWS.map((id) => ({ id, label: TAB_LABEL[id], count: counts ? (counts as Record<string, number>)[id] ?? null : null }))} value={tab} onPick={(x) => (caseId ? router.push(`/v2/support?view=${x}`) : params.setParam("view", x === "mine" ? undefined : x))} />
      <div className="flex flex-col items-start gap-4 lg:flex-row">
        <CaseList
          query={list}
          picked={picked}
          onPick={(id) => (caseId ? router.push(`/v2/support/${id}`) : params.setParam("c", String(id)))}
          search={params.searchInput}
          onSearch={params.setSearchInput}
          topic={topic}
          onTopic={(t) => params.setParam("topic", t)}
          offset={params.offset}
          page={params.page}
          onPage={params.setPage}
        />
        {picked ? <Reader key={picked} id={picked} /> : null}
      </div>
      <LogCaseDialog open={logging} onOpenChange={setLogging} />
    </div>
  );
}

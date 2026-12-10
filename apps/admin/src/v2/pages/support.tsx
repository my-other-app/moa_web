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
import { DcButton } from "@moa/dc";

import { CASE_TABS, LogCaseDialog, TAB_LABEL, useCases, type CaseTab } from "@/features/support";
import { useTeamRights } from "@/features/teamwork";
import { ViewChips } from "../ui/list-screen";
import { AdminPageHeader } from "../ui/page-header";
import { CaseList } from "./support-list";
import { Reader } from "./support-reader";

const VIEWS: CaseTab[] = ["mine", "unassigned", "waiting", "open", "resolved"];
const PAGE = 20;

export function SupportCases({ caseId }: { caseId?: number }) {
  const router = useRouter();
  const params = useListParams({ pageSize: PAGE });
  const rights = useTeamRights();
  const v = params.param("view");
  const tab: CaseTab = (CASE_TABS as readonly string[]).includes(v ?? "") ? (v as CaseTab) : "mine";
  const topic = params.param("topic");
  const channel = params.param("channel");
  const list = useCases({ tab, topic, channel, q: params.search || undefined, page: params.page, pageSize: params.pageSize });
  const [logging, setLogging] = React.useState(false);
  const counts = list.data?.counts;
  const picked = caseId ?? (Number(params.param("c")) || list.data?.items[0]?.id) ?? null;

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="Support cases"
        subtitle={counts ? [`${counts.open.toLocaleString("en-IN")} open`, counts.overdue ? `${counts.overdue.toLocaleString("en-IN")} past their reply time` : null, "first reply goal: 4 working hours"].filter(Boolean).join(" · ") : undefined}
        actions={rights.logCases ? <DcButton onClick={() => setLogging(true)}>Log a case</DcButton> : null}
      />
      <ViewChips views={VIEWS.map((id) => ({ id, label: TAB_LABEL[id], count: counts && id !== "resolved" ? (counts as Record<string, number>)[id] ?? null : null }))} value={tab} onPick={(x) => (caseId ? router.push(`/v2/support?view=${x}`) : params.setParam("view", x === "mine" ? undefined : x))} />
      <div className="flex flex-col items-start gap-4 lg:flex-row">
        <CaseList
          query={list}
          picked={picked}
          onPick={(id) => (caseId ? router.push(`/v2/support/${id}`) : params.setParam("c", String(id)))}
          search={params.searchInput}
          onSearch={params.setSearchInput}
          topic={topic}
          onTopic={(t) => params.setParam("topic", t)}
          channel={channel}
          onChannel={(x) => params.setParam("channel", x)}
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

"use client";

/**
 * S2 Activity log (709:10133) on GET /admin/audit-log (q, action, actor_id,
 * entity_type, sort, order; paged): search, any action, anyone (the admins
 * list), any record, newest / oldest; Export through the same list.
 * Waits on backend: "last N days" (no days param) and a server-side export
 * (G14); the export pages through the list up to its cap.
 */

import * as React from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api, useListParams } from "@moa/app-kit";
import { DcSearchField, DcSelect } from "@moa/dc";

import { useAdmins } from "@/features/admins";
import { useAuditActions, type AuditEntry } from "@/features/audit";
import { auditPageSchema } from "@/features/audit/schemas";
import { ListExport } from "../ui/export";
import { ListScreen, countEyebrow } from "../ui/list-screen";
import { ListRow, PersonCell } from "../ui/table";
import { joinedLabel } from "./people";

export interface ActivityQuery {
  q?: string | undefined;
  action?: string | undefined;
  actorId?: number | undefined;
  entityType?: string | undefined;
  order: "asc" | "desc";
  offset: number;
  limit: number;
}

export async function fetchActivity(query: ActivityQuery, signal?: AbortSignal) {
  const raw = await api.get<unknown>("/api/v1/admin/audit-log", {
    query: { q: query.q, action: query.action, actor_id: query.actorId, entity_type: query.entityType, sort: "date", order: query.order, offset: query.offset, limit: query.limit },
    signal,
  });
  return auditPageSchema.parse(raw);
}

export const RECORD_OPTIONS = [
  { value: "", label: "Any record" },
  { value: "user", label: "People" },
  { value: "club", label: "Clubs" },
  { value: "event", label: "Events" },
  { value: "organization", label: "Organisations" },
  { value: "payment", label: "Payments" },
  { value: "badge", label: "Badges" },
  { value: "admin", label: "Admins" },
  { value: "platform_setting", label: "Settings" },
];

/** "club.approve" → "Club approve". */
export function actionLabel(action: string): string {
  const s = action.replace(/[._]/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const GRID = "grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_minmax(0,1.2fr)_minmax(0,3fr)]";

export function Activity() {
  const params = useListParams({ pageSize: 50 });
  const actor = params.param("actor");
  const query: ActivityQuery = {
    q: params.search.trim() || undefined,
    action: params.param("action"),
    actorId: actor ? Number(actor) : undefined,
    entityType: params.param("record"),
    order: params.param("sort") === "oldest" ? "asc" : "desc",
    offset: params.offset,
    limit: params.pageSize,
  };
  const page = useQuery({ queryKey: ["audit-log", "v2", query], queryFn: ({ signal }) => fetchActivity(query, signal), placeholderData: keepPreviousData, staleTime: 30_000 });
  const actions = useAuditActions();
  const admins = useAdmins();
  const actionOptions = [{ value: "", label: "Any action" }, ...(actions.data ?? []).map((a) => ({ value: a, label: actionLabel(a) }))];
  const actorOptions = [{ value: "", label: "Anyone" }, ...(admins.data?.items ?? []).map((a) => ({ value: String(a.id), label: a.full_name || a.email || `#${a.id}` }))];

  return (
    <ListScreen<AuditEntry>
      title="Activity log"
      subtitle="Everything an admin changed, and who did it"
      actions={
        <ListExport<AuditEntry>
          filename="activity"
          columns={[
            { header: "When", value: (e) => e.created_at },
            { header: "Who", value: (e) => e.actor?.full_name || e.actor?.email || "" },
            { header: "Action", value: (e) => e.action },
            { header: "Record", value: (e) => [e.entity_type, e.entity_id].filter(Boolean).join(" #") },
            { header: "What", value: (e) => e.summary ?? "" },
            { header: "IP", value: (e) => e.ip_address ?? "" },
          ]}
          fetchPage={(offset, limit) => fetchActivity({ ...query, offset, limit })}
          disabled={page.data?.total === 0}
        />
      }
      filters={
        <>
          <DcSearchField value={params.searchInput} onChange={params.setSearchInput} placeholder="Who, what or why…" label="Search the log" className="min-w-60 flex-1" />
          <DcSelect label="Who" value={actor ?? ""} options={actorOptions} onChange={(v) => params.setParam("actor", v || undefined)} />
          <DcSelect label="Action" value={query.action ?? ""} options={actionOptions} onChange={(v) => params.setParam("action", v || undefined)} />
          <DcSelect label="Record" value={query.entityType ?? ""} options={RECORD_OPTIONS} onChange={(v) => params.setParam("record", v || undefined)} />
          <DcSelect
            label="Sort"
            value={query.order === "asc" ? "oldest" : "newest"}
            options={[
              { value: "newest", label: "Newest first" },
              { value: "oldest", label: "Oldest first" },
            ]}
            onChange={(v) => params.setParam("sort", v === "newest" ? undefined : v)}
          />
        </>
      }
      eyebrow={countEyebrow(page.data?.total, "change", "changes")}
      meta={query.order === "asc" ? "Oldest first" : "Newest first"}
      grid={GRID}
      head={["When", "Who", "Action", "What"]}
      query={page}
      what="The activity log"
      empty={params.search || query.action || actor || query.entityType ? "Nothing matches these filters." : "Nothing logged yet."}
      offset={params.offset}
      page={params.page}
      pageSize={params.pageSize}
      onPage={params.setPage}
      renderRow={(e) => (
        <ListRow key={e.id} grid={GRID}>
          <span>{joinedLabel(e.created_at)}</span>
          <PersonCell name={e.actor?.full_name || e.actor?.email || "System"} sub={e.ip_address} />
          <span className="dc-mono truncate">{e.action}</span>
          <div className="min-w-0">
            <p className="truncate">{e.summary || "—"}</p>
            {e.entity_type ? (
              <p className="dc-caption truncate text-dc-muted">
                {e.entity_type} {e.entity_id ? `#${e.entity_id}` : ""}
              </p>
            ) : null}
          </div>
        </ListRow>
      )}
    />
  );
}

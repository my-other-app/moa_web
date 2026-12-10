"use client";

/**
 * S2 Activity log (709:10133) on GET /admin/audit-log (q, actor_id,
 * entity_type, since; paged): search, last N days, anyone (the admins
 * list), any record; the rows in one panel per India day ("Today",
 * "Yesterday", "Fri 4 Dec"); Export through the same list.
 *
 * Proposed (batch 19): `since` (today's server ignores it and returns every
 * day), entity_label for the Record column, `days` (a count per day for the
 * panel's "42 changes"; without it the panel counts its loaded rows).
 * Assumed: no action or sort select (Figma has none; ?action= and
 * ?sort=oldest still work), "From" is the area the record belongs to.
 */

import * as React from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api, useListParams } from "@moa/app-kit";
import { DcSearchField, DcSelect } from "@moa/dc";

import { useAdmins } from "@/features/admins";
import type { AuditEntry } from "@/features/audit";
import { auditPageSchema } from "@/features/audit/schemas";
import { ListExport } from "../ui/export";
import { num, weekdayDay } from "../ui/list-screen";
import { AdminPageHeader } from "../ui/page-header";
import { SectionError, SectionLoading } from "../ui/section";
import { ListEmpty, ListHead, ListPanel, ListPager, ListRow, PersonCell } from "../ui/table";

export interface ActivityQuery {
  q?: string | undefined;
  action?: string | undefined;
  actorId?: number | undefined;
  entityType?: string | undefined;
  /** "YYYY-MM-DD", India: proposed (batch 19). */
  since?: string | undefined;
  order: "asc" | "desc";
  offset: number;
  limit: number;
}

export async function fetchActivity(query: ActivityQuery, signal?: AbortSignal) {
  const raw = await api.get<unknown>("/api/v1/admin/audit-log", {
    query: { q: query.q, action: query.action, actor_id: query.actorId, entity_type: query.entityType, since: query.since, sort: "date", order: query.order, offset: query.offset, limit: query.limit },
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
  { value: "support_case", label: "Support cases" },
  { value: "subscription", label: "Plans" },
  { value: "topic", label: "Topics" },
  { value: "badge", label: "Badges" },
  { value: "admin", label: "Admins" },
  { value: "platform_setting", label: "Settings" },
];

export const PERIODS = [
  { value: "1", label: "Today" },
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
  { value: "all", label: "All time" },
] as const;

/** "club.approve" → "Club approve". */
export function actionLabel(action: string): string {
  const s = action.replace(/[._]/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const AREA: Record<string, string> = {
  payment: "Payments",
  refund: "Payments",
  payout: "Payouts",
  support_case: "Support",
  case: "Support",
  club: "Clubs",
  club_application: "Clubs",
  topic: "Topics",
  interest: "Topics",
  subscription: "Plans",
  plan: "Plans",
  user: "People",
  event: "Events",
  organization: "Organisations",
  badge: "Badges",
  admin: "Admins",
  platform_setting: "Settings",
};

/** S2's From column: the part of the admin the record lives in (exported for tests). */
export function areaOf(entityType: string | null | undefined, action: string): string {
  const key = entityType ?? action.split(".")[0] ?? "";
  return AREA[key] ?? (key ? actionLabel(key) : "—");
}

/** S2's Record column (exported for tests). */
export function recordLabel(e: Pick<AuditEntry, "entity_label" | "entity_type" | "entity_id">): string {
  if (e.entity_label) return e.entity_label;
  if (!e.entity_type) return "—";
  return `${actionLabel(e.entity_type)}${e.entity_id ? ` #${e.entity_id}` : ""}`;
}

const istDay = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

/** "Today" / "Yesterday" / "Fri 4 Dec" for an India day "YYYY-MM-DD" (exported for tests). */
export function dayHeading(day: string, now = new Date()): string {
  const today = istDay(now.toISOString());
  if (day === today) return "Today";
  if (day === istDay(new Date(now.getTime() - 86_400_000).toISOString())) return "Yesterday";
  return weekdayDay(`${day}T12:00:00+05:30`);
}

/** "9:58", India (exported for tests). */
export function timeLabel(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit", hour12: false }).replace(/^0(\d)/, "$1");
}

/** The India date N-1 days before today, for ?since=. */
function sinceOf(period: string, now = new Date()): string | undefined {
  if (period === "all") return undefined;
  return istDay(new Date(now.getTime() - (Number(period) - 1) * 86_400_000).toISOString());
}

/** When 70 / Who 190 / What 432 / Record 180 / From 100 at gap 12. */
const GRID = "gap-3 grid-cols-[minmax(0,70fr)_minmax(0,190fr)_minmax(0,432fr)_minmax(0,180fr)_minmax(0,100fr)]";

export function Activity() {
  const params = useListParams({ pageSize: 50 });
  const actor = params.param("actor");
  const period = PERIODS.find((p) => p.value === params.param("days"))?.value ?? "7";
  const [now] = React.useState(() => new Date());
  const query: ActivityQuery = {
    q: params.search.trim() || undefined,
    action: params.param("action"),
    actorId: actor ? Number(actor) : undefined,
    entityType: params.param("record"),
    since: sinceOf(period, now),
    order: params.param("sort") === "oldest" ? "asc" : "desc",
    offset: params.offset,
    limit: params.pageSize,
  };
  const page = useQuery({ queryKey: ["audit-log", "v2", query], queryFn: ({ signal }) => fetchActivity(query, signal), placeholderData: keepPreviousData, staleTime: 30_000 });
  const admins = useAdmins();
  const actorOptions = [{ value: "", label: "Anyone" }, ...(admins.data?.items ?? []).map((a) => ({ value: String(a.id), label: a.full_name || a.email || `#${a.id}` }))];
  const rows = page.data?.items ?? [];
  const total = page.data?.total ?? null;
  const next = rows.length >= params.pageSize && (total == null || params.offset + rows.length < total);
  const groups: { day: string; rows: AuditEntry[] }[] = [];
  for (const e of rows) {
    const day = istDay(e.created_at);
    const last = groups[groups.length - 1];
    if (last && last.day === day) last.rows.push(e);
    else groups.push({ day, rows: [e] });
  }
  const dayCount = (day: string, shown: number) => page.data?.days?.find((d) => d.date === day)?.count ?? shown;
  const filtered = Boolean(params.search || query.action || actor || query.entityType);

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="Activity log"
        subtitle="Every change an admin makes · kept for 2 years · can’t be edited"
        actions={
          <ListExport<AuditEntry>
            filename="activity"
            columns={[
              { header: "When", value: (e) => e.created_at },
              { header: "Who", value: (e) => e.actor?.full_name || e.actor?.email || "" },
              { header: "What", value: (e) => e.summary ?? actionLabel(e.action) },
              { header: "Action", value: (e) => e.action },
              { header: "Record", value: (e) => recordLabel(e) },
              { header: "From", value: (e) => areaOf(e.entity_type, e.action) },
              { header: "IP", value: (e) => e.ip_address ?? "" },
            ]}
            fetchPage={(offset, limit) => fetchActivity({ ...query, offset, limit })}
            disabled={page.data?.total === 0}
          />
        }
      />
      <div className="flex flex-wrap items-center gap-2">
        <DcSearchField value={params.searchInput} onChange={params.setSearchInput} placeholder="Who, what, record or reason" label="Search the log" className="min-w-60 flex-1" />
        <DcSelect label="Period" value={period} options={[...PERIODS]} onChange={(v) => params.setParam("days", v === "7" ? undefined : v)} />
        <DcSelect label="Who" value={actor ?? ""} options={actorOptions} onChange={(v) => params.setParam("actor", v || undefined)} />
        <DcSelect label="Record" value={query.entityType ?? ""} options={RECORD_OPTIONS} onChange={(v) => params.setParam("record", v || undefined)} />
      </div>
      {page.isError ? (
        <ListPanel eyebrow="Activity">
          <SectionError what="The activity log" error={page.error} onRetry={() => void page.refetch()} retrying={page.isFetching} />
        </ListPanel>
      ) : !page.data ? (
        <ListPanel eyebrow="Activity">
          <SectionLoading rows={6} />
        </ListPanel>
      ) : rows.length === 0 ? (
        <ListPanel eyebrow="Activity">
          <ListEmpty>{filtered ? "Nothing matches these filters." : "No admin changed anything in this period."}</ListEmpty>
        </ListPanel>
      ) : (
        groups.map((g, i) => {
          const n = dayCount(g.day, g.rows.length);
          const last = i === groups.length - 1;
          return (
            <ListPanel
              key={g.day}
              eyebrow={dayHeading(g.day, now)}
              meta={`${num(n)} ${n === 1 ? "change" : "changes"}`}
              footer={
                last && (params.page > 1 || next) ? (
                  <ListPager offset={params.offset} shown={rows.length} total={total} hasPrev={params.page > 1} hasNext={next} onPrev={() => params.setPage(params.page - 1)} onNext={() => params.setPage(params.page + 1)} busy={page.isPlaceholderData} />
                ) : null
              }
            >
              <ListHead grid={GRID}>
                <span>When</span>
                <span>Who</span>
                <span>What</span>
                <span>Record</span>
                <span>From</span>
              </ListHead>
              {g.rows.map((e) => (
                <ListRow key={e.id} grid={GRID} className="py-3">
                  <span className="text-dc-text" title={new Date(e.created_at).toLocaleString("en-GB", { timeZone: "Asia/Kolkata" })}>
                    {timeLabel(e.created_at)}
                  </span>
                  <PersonCell avatar={32} name={e.actor?.full_name || e.actor?.email || "System"} />
                  <span className="truncate" title={e.ip_address ? `${e.action} · from ${e.ip_address}` : e.action}>
                    {e.summary || actionLabel(e.action)}
                  </span>
                  <span className="truncate text-dc-text">{recordLabel(e)}</span>
                  <span className="truncate text-dc-text">{areaOf(e.entity_type, e.action)}</span>
                </ListRow>
              ))}
            </ListPanel>
          );
        })
      )}
    </div>
  );
}

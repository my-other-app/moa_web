"use client";

/**
 * Lists inside a record page (a person's events, a club's history): a
 * panel that pages on the server, 10 at a time by default, with its own
 * offset (a page can hold several, so the offset isn't in the URL), the
 * previous page kept while the next loads, and X2's error, never "none".
 */

import * as React from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { fetchAuditLog } from "@/features/audit/api";
import { joinedLabel } from "../pages/people";
import { SectionError, SectionLoading } from "./section";
import { ListEmpty, ListHead, ListPager, ListPanel, ListRow, PersonCell } from "./table";

export interface SubPage<T> {
  items: T[];
  total: number | null;
}

export function PagedPanel<T>({
  eyebrow,
  meta,
  queryKey,
  fetch,
  grid,
  head,
  renderRow,
  empty,
  what,
  pageSize = 10,
  enabled = true,
}: {
  eyebrow: (total: number | null) => string;
  meta?: React.ReactNode;
  queryKey: readonly unknown[];
  fetch: (offset: number, limit: number, signal: AbortSignal) => Promise<SubPage<T>>;
  grid?: string;
  head?: React.ReactNode[];
  renderRow: (row: T) => React.ReactNode;
  empty: React.ReactNode;
  what: string;
  pageSize?: number;
  enabled?: boolean;
}) {
  const [offset, setOffset] = React.useState(0);
  const q = useQuery({
    queryKey: [...queryKey, { offset, limit: pageSize }],
    queryFn: ({ signal }) => fetch(offset, pageSize, signal),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    enabled,
  });
  const rows = q.data?.items ?? [];
  const total = q.data?.total ?? null;
  // A page shorter than the page size is the last one, whatever the total says (ListScreen's rule).
  const next = rows.length >= pageSize && (total == null || offset + rows.length < total);
  return (
    <ListPanel
      eyebrow={eyebrow(q.data ? total : null)}
      meta={meta}
      footer={
        q.data && !q.isError && rows.length > 0 && (offset > 0 || next) ? (
          <ListPager offset={offset} shown={rows.length} total={total} hasPrev={offset > 0} hasNext={next} onPrev={() => setOffset(Math.max(0, offset - pageSize))} onNext={() => setOffset(offset + pageSize)} busy={q.isPlaceholderData} />
        ) : null
      }
    >
      {grid && head ? (
        <ListHead grid={grid}>
          {head.map((h, i) => (
            <span key={i}>{h}</span>
          ))}
        </ListHead>
      ) : null}
      {q.isError ? (
        <SectionError what={what} error={q.error} onRetry={() => void q.refetch()} retrying={q.isFetching} />
      ) : !q.data ? (
        <SectionLoading rows={3} />
      ) : rows.length === 0 ? (
        <ListEmpty>{empty}</ListEmpty>
      ) : (
        rows.map(renderRow)
      )}
    </ListPanel>
  );
}

const HISTORY_GRID = "grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,3fr)]";

/** A record's History tab: its audit-log rows, newest first (System: owners, Finance, Content). */
export function RecordHistory({ entityType, entityId, label }: { entityType: string; entityId: string | number; label: string }) {
  return (
    <PagedPanel
      eyebrow={(t) => (t == null ? "History" : `${t.toLocaleString("en-IN")} ${t === 1 ? "change" : "changes"}`)}
      meta="Newest first"
      queryKey={["admin-v2", "history", entityType, String(entityId)]}
      fetch={async (offset, limit) => {
        const page = await fetchAuditLog({ entityType, entityId: String(entityId), order: "desc", sort: "date", offset, limit });
        return { items: page.items, total: page.total ?? null };
      }}
      grid={HISTORY_GRID}
      head={["When", "Who", "What"]}
      pageSize={20}
      what={`${label}'s history`}
      empty="Nothing logged for this record yet."
      renderRow={(e) => (
        <ListRow key={e.id} grid={HISTORY_GRID}>
          <span>{joinedLabel(e.created_at)}</span>
          <PersonCell name={e.actor?.full_name || e.actor?.email || "System"} />
          <span className="min-w-0">
            <span className="block truncate">{e.summary || e.action}</span>
            {typeof e.details?.reason === "string" || typeof e.details?.note === "string" ? <span className="dc-caption block truncate text-dc-muted">“{String(e.details?.reason ?? e.details?.note)}”</span> : null}
          </span>
        </ListRow>
      )}
    />
  );
}

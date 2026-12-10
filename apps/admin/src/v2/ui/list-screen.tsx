"use client";

/**
 * One W2 list screen (PL1's layout, shared by every list): page header,
 * view chips with counts, the filter row, then the table panel with its
 * count eyebrow, header row, rows and pager.
 *
 * States, per PARITY §5: loading bones, X2's "Couldn't load" (never
 * "nothing matches" on an error), a plain empty line, and the last page
 * kept on screen while the next one loads.
 */

import * as React from "react";
import { DcButton, DcChip } from "@moa/dc";

import { AdminPageHeader } from "./page-header";
import { SectionError, SectionLoading } from "./section";
import { ListEmpty, ListHead, ListPager, ListPanel } from "./table";

export interface ListQuery<T> {
  data?: { items: T[]; total?: number | null; capped?: boolean } | undefined;
  isError: boolean;
  error: unknown;
  isFetching: boolean;
  isPlaceholderData?: boolean;
  refetch: () => unknown;
}

export interface ViewChip<V extends string> {
  id: V;
  label: string;
  /** null while loading or when it can't be counted. */
  count?: number | null;
  /** A worded count in the count's place (S6's "2 failing"). */
  text?: string | null;
}

export function ViewChips<V extends string>({ views, value, onPick }: { views: readonly ViewChip<V>[]; value: V; onPick: (v: V) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Views">
      {views.map((v) => (
        <DcChip key={v.id} on={v.id === value} label={v.label} count={v.text ?? (v.count == null ? undefined : v.count.toLocaleString("en-IN"))} onClick={() => onPick(v.id)} />
      ))}
    </div>
  );
}

/** "186 clubs" from a total; the bare noun while the count is unknown. */
export function countEyebrow(total: number | null | undefined, one: string, many: string, capped = false): string {
  if (total == null) return many.charAt(0).toUpperCase() + many.slice(1);
  return `${total.toLocaleString("en-IN")}${capped ? "+" : ""} ${total === 1 ? one : many}`;
}

const MORE_STEP = 25;
const MORE_CAP = 100;

export function ListScreen<T>({
  title,
  subtitle,
  actions,
  views,
  filters,
  eyebrow,
  meta,
  grid,
  head,
  query,
  what,
  empty,
  offset,
  page,
  pageSize,
  onPage,
  renderRow,
  above,
  more,
  children,
}: {
  title: string;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  views?: React.ReactNode;
  filters?: React.ReactNode;
  eyebrow: string;
  meta?: React.ReactNode;
  grid: string;
  head: React.ReactNode[];
  query: ListQuery<T>;
  /** "Clubs": the subject of "… didn't load". */
  what: string;
  empty: React.ReactNode;
  offset: number;
  page: number;
  pageSize: number;
  onPage: (page: number) => void;
  renderRow: (row: T) => React.ReactNode;
  /** A bar between the filters and the table (bulk actions). */
  above?: React.ReactNode;
  /**
   * Figma's "Showing 5 of 64 · Load more" footer (OR1): Load more asks the
   * server for the first N+25 rows (one page, never the whole table); past
   * MORE_CAP rows the usual Previous / Next pager takes over.
   */
  more?: { onMore: (size: number) => void };
  /** Dialogs and drawers. */
  children?: React.ReactNode;
}) {
  const rows = query.data?.items ?? [];
  const total = query.data?.total ?? null;
  // A page shorter than the page size is the last one, whatever the total says.
  const next = rows.length >= pageSize && (total == null || offset + rows.length < total);
  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader title={title} subtitle={subtitle} actions={actions} />
      {views}
      {filters ? <div className="flex flex-wrap items-center gap-2">{filters}</div> : null}
      {above}
      <ListPanel
        eyebrow={eyebrow}
        meta={meta}
        footer={
          more && page === 1 && pageSize < MORE_CAP && query.data && !query.isError && rows.length > 0 && (total == null ? rows.length >= pageSize : total > rows.length) ? (
            <div className="flex items-center gap-2">
              <p className="dc-small flex-1 text-dc-muted" aria-live="polite">
                Showing {rows.length.toLocaleString("en-IN")}
                {total != null ? ` of ${total.toLocaleString("en-IN")}` : ""}
              </p>
              <DcButton size="sm" tone="ghost" disabled={query.isPlaceholderData} onClick={() => more.onMore(Math.min(MORE_CAP, Math.max(pageSize, rows.length) + MORE_STEP))}>
                {query.isPlaceholderData ? "Loading…" : "Load more"}
              </DcButton>
            </div>
          ) : // Figma draws no pager when everything fits on one page (CL1, S1).
          query.data && !query.isError && rows.length > 0 && (page > 1 || next) ? (
            <ListPager
              offset={offset}
              shown={rows.length}
              total={total}
              capped={query.data.capped}
              hasPrev={page > 1}
              hasNext={next}
              onPrev={() => onPage(page - 1)}
              onNext={() => onPage(page + 1)}
              busy={query.isPlaceholderData}
            />
          ) : null
        }
      >
        <ListHead grid={grid}>
          {head.map((h, i) => (
            <span key={i}>{h}</span>
          ))}
        </ListHead>
        {query.isError ? (
          <SectionError what={what} error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />
        ) : !query.data ? (
          <SectionLoading rows={6} />
        ) : rows.length === 0 ? (
          <ListEmpty>{empty}</ListEmpty>
        ) : (
          rows.map(renderRow)
        )}
      </ListPanel>
      {children}
    </div>
  );
}

/** Chrome's en-GB writes September "Sept"; Figma (and every other month) uses three letters. */
export const sep = (s: string): string => s.replace(/\bSept\b/, "Sep");

/** "12 Mar 2025" in India time; "—" when missing or unreadable. */
export function dayLabel(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return sep(d.toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" }));
}

/** "20 Nov" this year, else "20 Nov 2025" (Figma's "last 20 Nov", "Last paid 27 Nov"). */
export function shortDayLabel(iso: string | null | undefined, now = new Date()): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const year = (x: Date) => x.toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", year: "numeric" });
  return sep(d.toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", ...(year(d) === year(now) ? {} : { year: "numeric" }) }));
}

/** "Thu 10 Dec" in India (Figma's "Trial ends Thu 10 Dec", "Due Wed 9 Dec"). */
export function weekdayDay(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return sep(d.toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short" }).replace(",", ""));
}

/** "Jan 2025" (Figma's "since Jan 2025"). */
export function monthLabel(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return sep(d.toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", month: "short", year: "numeric" }));
}

export const num = (n: number | null | undefined): string => (n == null ? "—" : n.toLocaleString("en-IN"));

/** "₹1,23,456" (whole rupees; paise shown only when there are some). */
export function rupees(n: number | null | undefined): string {
  if (n == null) return "—";
  const whole = Math.round(n * 100) % 100 === 0;
  return `₹${n.toLocaleString("en-IN", { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 })}`;
}

/** The open-confirm state most rows need: which row, and which action. */
export function useRowAction<T, A extends string>() {
  const [state, setState] = React.useState<{ row: T; action: A } | null>(null);
  return {
    row: state?.row ?? null,
    action: state?.action ?? null,
    open: (row: T, action: A) => setState({ row, action }),
    close: () => setState(null),
    isOpen: (action: A) => state?.action === action,
  };
}

/**
 * For the few endpoints that return a small table whole (badges, topics,
 * avatars: PARITY §11.1 "small tables — fine"): filter and page in the
 * browser, in the same shape as a server page, so the screen code is the
 * same. Never used for a list that grows with users.
 */
export function localPage<T>(items: readonly T[] | undefined, keep: (row: T) => boolean, offset: number, limit: number, compare?: (a: T, b: T) => number): { items: T[]; total: number } | undefined {
  if (!items) return undefined;
  const kept = items.filter(keep);
  if (compare) kept.sort(compare);
  return { items: kept.slice(offset, offset + limit), total: kept.length };
}

/** Lower-cased words of a search all found in the text. */
export function matchesSearch(search: string, ...fields: (string | null | undefined)[]): boolean {
  const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const text = fields.filter(Boolean).join(" ").toLowerCase();
  return words.every((w) => text.includes(w));
}

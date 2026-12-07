"use client";

/**
 * Server-paged lists (QUALITY_BAR_SCALE Part E #1 and #8), for every v2
 * table: the page, search, sort and filters live in the URL (app-kit
 * useListParams), the server does the paging and searching, the previous
 * page stays on screen while the next loads, and a query's key names its
 * area, its kind and its exact params so a mutation invalidates only what
 * it touched.
 *
 * Never a whole-table load: `limit` is capped at 100 (the backend's cap),
 * and a list without a total reads `hasMore` from a full page.
 */

import { keepPreviousData, useQuery, type QueryKey } from "@tanstack/react-query";
import { useListParams } from "@moa/app-kit";

export const MAX_PAGE_SIZE = 100;

/** Query keys: qa.<area>.list(params) / .detail(id) / .counts(params). Always arrays, area first. */
export const qa = {
  list: (area: string, params: Record<string, unknown>) => ["admin-v2", area, "list", params] as const,
  detail: (area: string, id: string | number) => ["admin-v2", area, "detail", String(id)] as const,
  counts: (area: string, params: Record<string, unknown> = {}) => ["admin-v2", area, "counts", params] as const,
  /** Everything of one area (after a create or a bulk change). */
  area: (area: string) => ["admin-v2", area] as const,
  /** One record and every list it may sit in (after an edit to it). */
  touched: (area: string, id: string | number): QueryKey[] => [qa.detail(area, id), ["admin-v2", area, "list"], ["admin-v2", area, "counts"]],
};

export interface PageRequest {
  search: string;
  offset: number;
  limit: number;
  sort?: string;
  /** Filters, from the URL, unset ones left out. */
  filters: Record<string, string>;
}

export interface Page<T> {
  items: T[];
  /** Exact or estimated total; null when the endpoint gives none. */
  total: number | null;
}

/** Offset, page and size with the cap applied (exported for tests). */
export function pageRequest(page: number, pageSize: number, search: string, filters: Record<string, string | undefined>, sortKey = "sort"): PageRequest {
  const limit = Math.min(Math.max(1, pageSize), MAX_PAGE_SIZE);
  const clean: Record<string, string> = {};
  let sort: string | undefined;
  for (const [k, v] of Object.entries(filters)) {
    if (!v) continue;
    if (k === sortKey) sort = v;
    else clean[k] = v;
  }
  return { search: search.trim(), offset: (Math.max(1, page) - 1) * limit, limit, sort, filters: clean };
}

/** Whether a next page exists: from the total when given, else from a full page. */
export function hasMore(page: Page<unknown> | undefined, req: PageRequest): boolean {
  if (!page) return false;
  if (page.total != null) return req.offset + page.items.length < page.total;
  return page.items.length >= req.limit;
}

export function usePagedList<T>({
  area,
  fetch,
  filterKeys = [],
  pageSize = 25,
  enabled = true,
  staleTime = 30_000,
}: {
  area: string;
  fetch: (req: PageRequest, signal: AbortSignal) => Promise<Page<T>>;
  /** URL keys this list reads as filters (and "sort"). */
  filterKeys?: string[];
  pageSize?: number;
  enabled?: boolean;
  staleTime?: number;
}) {
  const params = useListParams({ pageSize });
  const filters = Object.fromEntries(filterKeys.map((k) => [k, params.param(k)]));
  const req = pageRequest(params.page, params.pageSize, params.search, filters);
  const query = useQuery({
    queryKey: qa.list(area, req as unknown as Record<string, unknown>),
    queryFn: ({ signal }) => fetch(req, signal),
    placeholderData: keepPreviousData,
    staleTime,
    enabled,
  });
  return {
    ...query,
    params,
    request: req,
    hasMore: hasMore(query.data, req),
    /** The rows on screen are the last page's while the new one loads. */
    stale: query.isPlaceholderData,
  };
}

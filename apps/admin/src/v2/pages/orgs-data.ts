"use client";

/**
 * OR1 Organisations on GET /orgs/admin/list (q, type, is_verified,
 * is_blocked; paged, admin-only). The old screen read /orgs/list, which
 * returns every row with no auth (PARITY S1); v2 never calls it.
 *
 * Backend batch 3 (waits on deploy): clubs / events / followers per row
 * (`clubs_count`, `events_count`, `followers_count`); null on an older
 * server, drawn "—". Sort (proposed, batch 19): `sort=clubs|name|created`
 * with `order`; an older server ignores it and keeps its name order.
 */

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { qk } from "@moa/api";
import { api } from "@moa/app-kit";

export const orgRowSchema = z.object({
  id: z.coerce.number(),
  name: z.string(),
  type: z.string().nullish(),
  address: z.string().nullish(),
  phone: z.string().nullish(),
  email: z.string().nullish(),
  website: z.string().nullish(),
  is_verified: z.boolean().catch(false).default(false),
  is_blocked: z.boolean().catch(false).default(false),
  clubs_count: z.number().nullish().catch(null),
  events_count: z.number().nullish().catch(null),
  followers_count: z.number().nullish().catch(null),
  // Batch 8 (short name / city) and proposed batch 19 (created_at, blocked_at):
  // OR1's "Kochi · since Jan 2025" / "Thrissur · blocked 2 Nov". Optional.
  city: z.string().nullish().catch(null),
  created_at: z.string().nullish().catch(null),
  blocked_at: z.string().nullish().catch(null),
});
export type OrgRow = z.infer<typeof orgRowSchema>;

const orgPageSchema = z.object({ items: z.array(orgRowSchema), total: z.number().nullish().transform((v) => v ?? null) });
export type OrgPage = z.infer<typeof orgPageSchema>;

export interface OrgQuery {
  q?: string | undefined;
  type?: string | undefined;
  isVerified?: boolean | undefined;
  isBlocked?: boolean | undefined;
  sort?: OrgSort | undefined;
  offset: number;
  limit: number;
}

export async function fetchOrgPage(query: OrgQuery, signal?: AbortSignal): Promise<OrgPage> {
  const raw = await api.get<unknown>("/api/v1/orgs/admin/list", {
    query: { q: query.q, type: query.type, is_verified: query.isVerified, is_blocked: query.isBlocked, ...(query.sort ? ORG_SORT_PARAMS[query.sort] : {}), offset: query.offset, limit: query.limit },
    signal,
  });
  return orgPageSchema.parse(raw);
}

/** Under qk.orgs.all, so today's block / create / delete mutations refresh it too. */
export function useOrgPage(query: OrgQuery, { enabled = true } = {}) {
  return useQuery({
    queryKey: [...qk.orgs.all, "admin-list", query],
    queryFn: ({ signal }) => fetchOrgPage(query, signal),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    enabled,
  });
}

export const ORG_VIEWS = [
  { id: "all", label: "All" },
  { id: "colleges", label: "Colleges" },
  { id: "companies", label: "Companies" },
  { id: "communities", label: "Communities" },
  { id: "blocked", label: "Blocked" },
] as const;
export type OrgView = (typeof ORG_VIEWS)[number]["id"];

export const ORG_TYPE_LABEL: Record<string, string> = {
  school: "School",
  university: "University",
  college: "College",
  company: "Company",
  ngo: "NGO",
  community: "Community",
  other: "Other",
};

export const ORG_TYPE_OPTIONS = [{ value: "", label: "Any type" }, ...Object.entries(ORG_TYPE_LABEL).map(([value, label]) => ({ value, label }))];

export const ORG_SORTS = [
  { value: "clubs", label: "Sort: most clubs", meta: "Most clubs first" },
  { value: "name", label: "Sort: name A–Z", meta: "Name A–Z" },
  { value: "newest", label: "Sort: newest", meta: "Newest first" },
] as const;
export type OrgSort = (typeof ORG_SORTS)[number]["value"];
const ORG_SORT_PARAMS: Record<OrgSort, { sort: string; order: string }> = {
  clubs: { sort: "clubs", order: "desc" },
  name: { sort: "name", order: "asc" },
  newest: { sort: "created", order: "desc" },
};
export function orgSortOf(v: string | undefined): OrgSort {
  return ORG_SORTS.some((s) => s.value === v) ? (v as OrgSort) : "clubs";
}

export function orgViewOf(v: string | undefined): OrgView {
  return ORG_VIEWS.some((x) => x.id === v) ? (v as OrgView) : "all";
}

/** A view's preset, then the type dropdown inside it (a view's type wins). */
export function orgQuery(view: OrgView, type: string | undefined, q: string, offset: number, limit: number, sort?: OrgSort): OrgQuery {
  const preset: Partial<OrgQuery> =
    view === "colleges" ? { type: "college" } : view === "companies" ? { type: "company" } : view === "communities" ? { type: "community" } : view === "blocked" ? { isBlocked: true } : {};
  return { q: q.trim() || undefined, type: preset.type ?? (type || undefined), isBlocked: preset.isBlocked, ...(sort ? { sort } : {}), offset, limit };
}

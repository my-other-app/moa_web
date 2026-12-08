"use client";

/**
 * PL1 People: views, filters and paging over GET /user/admin/list.
 * Views are URL presets (`view=`). Counts come from one GET
 * /user/admin/counts (backend batch 2, waits on deploy); on an older server,
 * one `limit=1` call each. "Signed up this week" filters with the counts'
 * own `joined_since` and is drawn only when that call exists.
 */

import * as React from "react";
import { useListParams } from "@moa/app-kit";

import { useUsers, type UserFilters } from "@/features/users";
import { usePeopleCounts, type PeopleCounts } from "./people-counts";

export const PEOPLE_VIEWS = [
  { id: "all", label: "All", filters: {} },
  { id: "suspended", label: "Suspended", filters: { isActive: false } },
  { id: "clubs", label: "Club logins", filters: { userType: "club" } },
  { id: "admins", label: "Admins", filters: { userType: "admin" } },
  { id: "week", label: "Signed up this week", filters: {} },
] as const satisfies readonly { id: string; label: string; filters: UserFilters }[];
export type PeopleView = (typeof PEOPLE_VIEWS)[number]["id"];

export const TYPE_OPTIONS = [
  { value: "", label: "Any type" },
  { value: "app_user", label: "App user" },
  { value: "club", label: "Club" },
  { value: "admin", label: "Admin" },
  { value: "guest", label: "Guest" },
] as const;

export const SIGN_IN_OPTIONS = [
  { value: "", label: "Any sign-in" },
  { value: "google", label: "Google" },
  { value: "apple", label: "Apple" },
  { value: "email", label: "Email" },
] as const;

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name", label: "Name A–Z" },
  { value: "email", label: "Email A–Z" },
] as const;
export type PeopleSort = (typeof SORT_OPTIONS)[number]["value"];

export const TYPE_LABEL: Record<string, string> = { app_user: "App user", club: "Club", admin: "Admin", guest: "Guest" };

const SORTS: Record<PeopleSort, { sort: string; order: string }> = {
  newest: { sort: "joined", order: "desc" },
  oldest: { sort: "joined", order: "asc" },
  name: { sort: "name", order: "asc" },
  email: { sort: "email", order: "asc" },
};

export function viewOf(v: string | undefined): PeopleView {
  return PEOPLE_VIEWS.some((x) => x.id === v) ? (v as PeopleView) : "all";
}
export function sortOf(v: string | undefined): PeopleSort {
  return SORT_OPTIONS.some((x) => x.value === v) ? (v as PeopleSort) : "newest";
}

/** The view's preset, then the dropdowns on top (a dropdown never widens a view). */
export function peopleFilters(view: PeopleView, type: string | undefined, signIn: string | undefined, sort: PeopleSort, search: string, joinedSince?: string): UserFilters {
  const preset: UserFilters = PEOPLE_VIEWS.find((v) => v.id === view)!.filters;
  return {
    search: search.trim() || undefined,
    userType: preset.userType ?? (type || undefined),
    provider: signIn || undefined,
    isActive: preset.isActive,
    ...(view === "week" && joinedSince ? { joinedSince } : {}),
    ...SORTS[sort],
  };
}

export const PEOPLE_PAGE_SIZE = 25;

/** The page and the four view counts. */
export function usePeople() {
  const params = useListParams({ pageSize: PEOPLE_PAGE_SIZE });
  const counts = usePeopleCounts();
  // The week view needs the server's cutoff; without it (older server, or still loading) it reads as All.
  const asked = viewOf(params.param("view"));
  const view = asked === "week" && !counts.data ? "all" : asked;
  const sort = sortOf(params.param("sort"));
  const type = params.param("type");
  const signIn = params.param("signin");
  const filters = peopleFilters(view, type, signIn, sort, params.search, counts.data?.joined_since);
  const page = useUsers({ ...filters, offset: params.offset, limit: params.pageSize });
  return { params, view, sort, type, signIn, filters, page, hasCounts: Boolean(counts.data) };
}

/** A view's number from the one counts call. */
export function countOf(view: PeopleView, c: PeopleCounts): number {
  return { all: c.all, suspended: c.suspended, clubs: c.clubs, admins: c.admins, week: c.joined_this_week }[view];
}

export function useViewCount(view: PeopleView): number | null {
  const counts = usePeopleCounts();
  // Fallback for a server without /counts: one limit=1 list call per view.
  const fallback = counts.data === null && view !== "week";
  const filters = peopleFilters(view, undefined, undefined, "newest", "");
  const q = useUsers({ ...filters, offset: 0, limit: 1 }, { enabled: fallback });
  return React.useMemo(() => {
    if (counts.data) return countOf(view, counts.data);
    return fallback && q.data ? (q.data.total ?? null) : null;
  }, [counts.data, fallback, q.data, view]);
}

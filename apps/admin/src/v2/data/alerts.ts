"use client";

/**
 * The bell (NT1) and Notifications — all (NT2) on backend batch 3's
 * per-admin bell (G4/D6, waits on deploy): GET /admin/my-alerts (keyset
 * `before`, own read state, muted kinds left out), unread count, read one,
 * read all (or one kind), and "Choose what I get" (GET/PUT prefs). Batch 4
 * A adds `owner_asked`, addressed to one owner only.
 *
 * On an older server /my-alerts is missing: the same screens read the
 * shared GET /admin/alerts (offset paging; read state shared by every
 * admin, as today) and "Choose what I get" is not drawn.
 */

import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { isRouteMissing } from "@moa/api";
import { api } from "@moa/app-kit";

import { fetchNotifications, markAllRead as markAllShared, markRead as markShared } from "@/features/notifications/api";
import { notificationHref, notificationSchema, type AdminNotification } from "@/features/notifications/schemas";

const MINE = "/api/v1/admin/my-alerts";
export const ALERTS_KEY = ["admin-v2", "alerts"] as const;

export type BellMode = "mine" | "shared";
export type BellAlert = AdminNotification & { read: boolean };

const mineItem = notificationSchema.extend({ read: z.boolean().catch(false) });
const minePage = z.object({
  items: z.array(mineItem),
  next_before: z.coerce.number().nullish(),
  unread: z.coerce.number().catch(0),
  // Proposed (NT1/NT2 "All 28"): every alert this admin can see; optional until the backend batch.
  total: z.coerce.number().nullish().catch(null),
  muted_kinds: z.array(z.string()).catch([]),
});

export interface BellPage {
  mode: BellMode;
  items: BellAlert[];
  unread: number;
  /** Every alert (All's count); null when the server doesn't say. */
  total: number | null;
  /** The next page's cursor: `before` (mine) or the next offset (shared); null at the end. */
  next: number | null;
  muted: string[];
}

export async function fetchBellPage(q: { unread: boolean; kind?: string | undefined; cursor: number | null; limit: number }): Promise<BellPage> {
  try {
    const raw = await api.get<unknown>(MINE, { query: { unread: q.unread || undefined, kind: q.kind, before: q.cursor ?? undefined, limit: q.limit } });
    const p = minePage.parse(raw);
    return { mode: "mine", items: p.items, unread: p.unread, total: p.total ?? null, next: p.next_before ?? null, muted: p.muted_kinds };
  } catch (e) {
    if (!isRouteMissing(e)) throw e;
  }
  const offset = q.cursor ?? 0;
  const p = await fetchNotifications({ unread: q.unread, kind: q.kind, offset, limit: q.limit });
  return { mode: "shared", items: p.items.map((n) => ({ ...n, read: Boolean(n.read_at) })), unread: p.unread, total: q.unread ? null : p.total, next: offset + p.items.length < p.total ? offset + p.items.length : null, muted: [] };
}

/** The bell's first page (NT1): newest 5 (Figma's panel), polled each minute. */
export function useBellPanel(unread: boolean, kind: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: [...ALERTS_KEY, "panel", unread, kind ?? ""],
    queryFn: () => fetchBellPage({ unread, kind, cursor: null, limit: 5 }),
    enabled,
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  });
}

/** The unread dot: my own count on a new server, the shared one before. */
export function useBellUnread() {
  return useQuery({
    queryKey: [...ALERTS_KEY, "unread"],
    queryFn: async () => {
      try {
        return z.object({ unread: z.coerce.number().catch(0) }).parse(await api.get<unknown>(`${MINE}/unread-count`)).unread;
      } catch (e) {
        if (!isRouteMissing(e)) throw e;
      }
      return z.object({ unread: z.coerce.number().catch(0) }).parse(await api.get<unknown>("/api/v1/admin/alerts/unread-count")).unread;
    },
    refetchInterval: 60_000,
    staleTime: 30_000,
  });
}

/** NT2: every alert, keyset pages of 30 (offset on an older server). */
export function useAllAlerts(unread: boolean, kind: string | undefined) {
  return useInfiniteQuery({
    queryKey: [...ALERTS_KEY, "all", unread, kind ?? ""],
    queryFn: ({ pageParam }) => fetchBellPage({ unread, kind, cursor: pageParam, limit: 30 }),
    initialPageParam: null as number | null,
    getNextPageParam: (last) => last.next,
  });
}

export function useAlertActions(mode: BellMode | undefined) {
  const qc = useQueryClient();
  const done = () => {
    void qc.invalidateQueries({ queryKey: ALERTS_KEY });
    void qc.invalidateQueries({ queryKey: ["admin", "notifications"] });
  };
  return {
    read: useMutation({
      mutationFn: async (id: string) => (mode === "shared" ? markShared(id) : api.post<unknown>(`${MINE}/${encodeURIComponent(id)}/read`)),
      onSuccess: done,
    }),
    readAll: useMutation({
      mutationFn: async (kind?: string) => (mode === "shared" ? markAllShared(kind) : api.post<unknown>(`${MINE}/read-all`, undefined, { query: { kind: kind || undefined } })),
      onSuccess: done,
    }),
  };
}

/* ── Choose what I get (NT2; mine only) ─────────────────────────────────── */

const prefsSchema = z.object({ muted_kinds: z.array(z.string()).catch([]), kinds: z.array(z.object({ kind: z.string(), description: z.string().nullish(), muted: z.boolean().catch(false) })).catch([]) });
export type AlertPrefs = z.infer<typeof prefsSchema>;

export function useAlertPrefs(enabled: boolean) {
  return useQuery({
    queryKey: [...ALERTS_KEY, "prefs"],
    queryFn: async () => {
      try {
        return prefsSchema.parse(await api.get<unknown>(`${MINE}/prefs`));
      } catch (e) {
        if (isRouteMissing(e)) return null;
        throw e;
      }
    },
    enabled,
    staleTime: 60_000,
  });
}

export function useSetMuted() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (muted: string[]) => prefsSchema.parse(await api.put<unknown>(`${MINE}/prefs`, { muted_kinds: muted })),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ALERTS_KEY }),
  });
}

/* ── Where a row leads, and its one action ──────────────────────────────── */

/** An alert's v2 page: an owner's ask to its case; the rest from today's map, moved under /v2 (exported for tests). */
export function alertHref(n: Pick<AdminNotification, "kind" | "club" | "subscription_id" | "data">): string | null {
  if (n.kind === "owner_asked") {
    const id = n.data?.case_id;
    return typeof id === "number" || typeof id === "string" ? `/v2/support/${id}` : "/v2/support";
  }
  if (n.kind === "job_stuck") return "/v2/jobs";
  if (n.kind === "webhook_failing") return "/v2/developers?tab=webhooks";
  const old = notificationHref(n);
  if (!old) return null;
  if (old === "/reports") return "/v2/flagged";
  if (old.startsWith("/subscriptions")) return "/v2/plans";
  if (old.startsWith("/payments")) return `/v2${old}`;
  if (old.startsWith("/clubs/") || old === "/jobs" || old === "/disputes") return `/v2${old}`;
  return old;
}

/** Figma's one action per row (exported for tests). */
export function alertAction(kind: string): string {
  if (kind === "owner_asked" || kind === "payment_disputed") return "Respond";
  if (kind === "job_dead" || kind === "job_stuck") return "View job";
  if (kind === "club_applied" || kind === "content_reported") return "Review";
  return "Open";
}

/** "Today" / "Yesterday" / "Mon 7 Dec" by India time, for NT2's groups (exported for tests). */
export function dayGroup(iso: string, now = new Date()): string {
  const fmt = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);
  const day = fmt(new Date(iso));
  if (day === fmt(now)) return "Today";
  if (day === fmt(new Date(now.getTime() - 86_400_000))) return "Yesterday";
  return new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" }).format(new Date(iso));
}

"use client";

/**
 * Backend batch 9 (feat/scale-clubs-v2, docs/scale/BATCH9.md item 7). Built,
 * not deployed: the read gives null on an older server ("waits on deploy").
 *
 * GET /events/admin/{id}/guest-fixes?kind&limit≤200&after (any admin):
 * {items, total, counts, next}. Without `kind` the server sends the first
 * `limit` of each kind and `next` is null; with `kind` it pages by keyset
 * on registration id (`after` = the last row's).
 */

import { useInfiniteQuery } from "@tanstack/react-query";
import { z } from "zod";
import { nullIfRouteMissing } from "@moa/api";
import { api } from "@moa/app-kit";

import { guestFixSchema } from "./batch6";

export const GUEST_FIX_KINDS = ["bounced_email", "unknown_college", "duplicate"] as const;
export type GuestFixKind = (typeof GUEST_FIX_KINDS)[number];

export const GUEST_FIX_WORDS: Record<GuestFixKind, string> = {
  bounced_email: "Email bounced",
  unknown_college: "Unknown college",
  duplicate: "Duplicate sign-ups",
};

export const guestFixPageSchema = z.object({
  items: z.array(guestFixSchema).catch([]),
  total: z.number().catch(0),
  counts: z.record(z.string(), z.number()).catch({}),
  next: z.union([z.string(), z.number()]).nullish().catch(null),
});
export type GuestFixPage = z.infer<typeof guestFixPageSchema>;

export async function fetchGuestFixes(eventId: number, q: { kind?: GuestFixKind | null; after?: string | number | null; limit?: number } = {}): Promise<GuestFixPage | null> {
  const raw = await nullIfRouteMissing(() =>
    api.get<unknown>(`/api/v1/events/admin/${eventId}/guest-fixes`, {
      query: { kind: q.kind || undefined, after: q.after ?? undefined, limit: q.limit ?? 20 },
    }),
  );
  return raw == null ? null : guestFixPageSchema.parse(raw);
}

/** All kinds (first page of each) or one kind, keyset-paged with Load more. */
export function useGuestFixPages(eventId: number, kind: GuestFixKind | null) {
  return useInfiniteQuery({
    queryKey: ["admin-v2", "events", "detail", String(eventId), "guest-fixes", kind ?? "all"],
    queryFn: ({ pageParam }) => fetchGuestFixes(eventId, { kind, after: pageParam, limit: kind ? 50 : 5 }),
    initialPageParam: null as string | number | null,
    getNextPageParam: (last) => (kind && last?.next != null ? last.next : undefined),
    staleTime: 60_000,
    retry: false,
  });
}

/** The kinds worth a "See all" link: more on the server than shown on the first page. */
export function moreByKind(page: GuestFixPage): { kind: GuestFixKind; count: number }[] {
  return GUEST_FIX_KINDS.map((kind) => ({ kind, count: page.counts[kind] ?? 0, shown: page.items.filter((i) => i.kind === kind).length }))
    .filter((k) => k.count > k.shown)
    .map(({ kind, count }) => ({ kind, count }));
}

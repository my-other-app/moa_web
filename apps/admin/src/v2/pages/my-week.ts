"use client";

/**
 * N2's "This week" panel: GET /admin/my-week (backend batch 3, G5/D8; not
 * deployed). The signed-in admin's own figures, Monday 00:00 IST onwards,
 * with last week beside them. An older server answers 404: the panel then
 * says it isn't on this server yet (null), never zeros.
 */

import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { nullIfRouteMissing } from "@moa/api";
import { api } from "@moa/app-kit";

const n = z.coerce.number().catch(0);
const weekSchema = z.object({
  cases_solved: n,
  first_reply_median_h: z.coerce.number().nullish(),
  follow_ups: z.object({ done: n, of: n }).catch({ done: 0, of: 0 }),
  leads_moved: n,
});
export const myWeekSchema = z.object({ from: z.string().nullish(), to: z.string().nullish(), this_week: weekSchema, last_week: weekSchema.nullish() });
export type MyWeek = z.infer<typeof myWeekSchema>;

export async function fetchMyWeek(): Promise<MyWeek | null> {
  return nullIfRouteMissing(async () => myWeekSchema.parse(await api.get<unknown>("/api/v1/admin/my-week")));
}

export function useMyWeek() {
  return useQuery({ queryKey: ["admin-v2", "my-week"], queryFn: fetchMyWeek, staleTime: 5 * 60_000, retry: false });
}

/** "2 h 10 min", "45 min"; "—" with no replies yet. */
export function replyTime(hours: number | null | undefined): string {
  if (hours == null) return "—";
  const mins = Math.round(hours * 60);
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

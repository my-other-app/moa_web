"use client";

/**
 * PL1's view counts in one call: GET /user/admin/counts (backend batch 2,
 * D17; kept 60 s on the server). `joined_since` is the server's own cutoff
 * for "this week", so the Signed up this week view filters by exactly the
 * instant its count used. null on a server without the call: the page
 * falls back to one limit=1 list call per view and hides the week view
 * (an older list ignores joined_since and would show everyone).
 */

import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { nullIfRouteMissing } from "@moa/api";
import { api } from "@moa/app-kit";

export const peopleCountsSchema = z.object({
  all: z.number(),
  suspended: z.number(),
  clubs: z.number(),
  admins: z.number(),
  app_users: z.number().nullish(),
  guests: z.number().nullish(),
  joined_this_week: z.number(),
  joined_since: z.string(),
  generated_at: z.string().nullish(),
});
export type PeopleCounts = z.infer<typeof peopleCountsSchema>;

export function usePeopleCounts() {
  return useQuery({
    queryKey: ["admin-v2", "people", "counts"],
    queryFn: () => nullIfRouteMissing(async () => peopleCountsSchema.parse(await api.get<unknown>("/api/v1/user/admin/counts"))),
    staleTime: 60_000,
    retry: 1,
  });
}

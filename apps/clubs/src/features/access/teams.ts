"use client";

import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { api } from "@moa/app-kit";
import { nullIfRouteMissing } from "@moa/api";
import { toast } from "@moa/ui";

/**
 * Named teams in a club (O26; BATCH6 E6, waits on deploy). Labels only:
 * a team carries no permissions (roles do). One team per person, the owner
 * included; `/clubs/access/me` then says "Owner · Core team". Owners and
 * admins write; everyone at the club reads. `null` from a server before it.
 */
export const teamSchema = z.object({ id: z.coerce.number(), name: z.string(), members: z.number().catch(0), has_owner: z.boolean().catch(false) });
export type Team = z.infer<typeof teamSchema>;
const pageSchema = z.object({ items: z.array(teamSchema).catch([]), next: z.string().nullish().transform((v) => v || null) });

const TEAMS_KEY = ["club-access", "teams"] as const;
const base = "/api/v1/clubs/access/teams";

export function useTeams(enabled = true) {
  return useInfiniteQuery({
    queryKey: TEAMS_KEY,
    queryFn: ({ pageParam }) => nullIfRouteMissing(async () => pageSchema.parse(await api.get<unknown>(base, { query: { limit: 100, after: pageParam ?? undefined } }))),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last?.next ?? undefined,
    enabled,
    staleTime: 30_000,
    retry: false,
  });
}

const errText = (e: unknown, fallback: string) =>
  e && typeof e === "object" && "code" in e && (e as { code?: string }).code === "TEAM_NAME_TAKEN" ? "A team already has that name." : e instanceof Error && e.message ? e.message : fallback;

/** Add, rename, delete, assign: each refreshes the teams, the team list and who is signed in (their line). */
export function useTeamActions() {
  const qc = useQueryClient();
  const refresh = () => void qc.invalidateQueries({ queryKey: ["club-access"] });
  const opts = (done: string, fail: string) => ({ onSuccess: () => { toast.success(done); refresh(); }, onError: (e: unknown) => toast.error(errText(e, fail)) });
  return {
    add: useMutation({ mutationFn: (name: string) => api.post<unknown>(base, { name: name.trim().slice(0, 60) }), ...opts("Team added", "The team wasn’t added.") }),
    rename: useMutation({ mutationFn: ({ id, name }: { id: number; name: string }) => api.patch<unknown>(`${base}/${id}`, { name: name.trim().slice(0, 60) }), ...opts("Team renamed", "The team wasn’t renamed.") }),
    remove: useMutation({ mutationFn: (id: number) => api.del<unknown>(`${base}/${id}`), ...opts("Team deleted; its people are on no team", "The team wasn’t deleted.") }),
    /** member_id null = the owner; team_id null = no team. */
    assign: useMutation({ mutationFn: (b: { member_id: number | null; team_id: number | null }) => api.put<unknown>(`${base}/assign`, b), ...opts("Team changed", "The team wasn’t changed.") }),
  };
}

"use client";

/**
 * S5 Trash's own reads and writes beyond today's clubs / events / orgs lists:
 * - badges and speakers in the Trash (G28: GET /admin/trash/{badges|speakers},
 *   keyset, with who deleted them); restore = POST …/{id}/restore;
 * - "Delete now…": a badge = DELETE /badges/admin/{id} (today's delete);
 *   clubs, events, organisations, speakers = DELETE /admin/trash/{kind}/{id}
 *   (proposed, batch 22: removes it for good). An older server answers 404
 *   and the row says so.
 * - deleted-by (D23) is read in batch6.ts; its proposed `how` / `reason`
 *   ("Rejected · “not a student club”") and `removed_for_good_at` are optional.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { ApiError, nullIfRouteMissing } from "@moa/api";
import { api } from "@moa/app-kit";
import { toast } from "@moa/ui";

const A = "/api/v1/admin";

export type TrashKindAll = "club" | "event" | "org" | "badge" | "speaker";

const who = z.object({ id: z.coerce.number().nullish(), name: z.string().nullish() }).nullish().catch(null);
const trashPage = z.object({
  items: z
    .array(
      z
        .object({
          id: z.coerce.number(),
          name: z.string().nullish(),
          display_name: z.string().nullish(),
          emoji: z.string().nullish(),
          headline: z.string().nullish(),
          deleted_at: z.string().nullish().catch(null),
          deleted_by: who,
          removed_for_good_at: z.string().nullish().catch(null),
        })
        .passthrough(),
    )
    .catch([]),
  next_before: z.string().nullish().catch(null),
});
export type TrashItem = z.infer<typeof trashPage>["items"][number];

/** Badges or speakers in the Trash (first 50); null on a server without G28. */
export function useTrashList(kind: "badges" | "speakers") {
  return useQuery({
    queryKey: ["admin-v2", "trash", kind],
    queryFn: () => nullIfRouteMissing(async () => trashPage.parse(await api.get<unknown>(`${A}/trash/${kind}`, { query: { limit: 50 } }))),
    retry: false,
  });
}

export function useTrashRestore() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ kind, id }: { kind: "badge" | "speaker"; id: number }) => api.post<unknown>(`${A}/trash/${kind}s/${id}/restore`),
    onSuccess: async () => {
      toast.success("Restored");
      await qc.invalidateQueries({ queryKey: ["admin-v2", "trash"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

/** Delete for good. A 404 on the proposed route means the server can't yet. */
export function useDeleteForGood() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ kind, id }: { kind: TrashKindAll; id: number }) => {
      try {
        if (kind === "badge") await api.del<unknown>(`/api/v1/badges/admin/${id}`);
        else await api.del<unknown>(`${A}/trash/${kind}/${id}`);
      } catch (e) {
        if (e instanceof ApiError && e.status === 404) throw new Error("Deleting for good isn’t on this server yet. It stays in the Trash.");
        throw e;
      }
    },
    onSuccess: async () => {
      toast.success("Deleted for good");
      await Promise.all([qc.invalidateQueries({ queryKey: ["admin-v2", "trash"] }), qc.invalidateQueries({ queryKey: ["clubs"] }), qc.invalidateQueries({ queryKey: ["events"] }), qc.invalidateQueries({ queryKey: ["orgs"] })]);
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

/** The row's line under its name: "Rejected · “not a student club”" / "Deleted" (exported for tests). */
export function trashLine(how: string | null | undefined, reason: string | null | undefined): string {
  return `${how === "rejected" ? "Rejected" : "Deleted"}${reason ? ` · “${reason}”` : ""}`;
}

/** Whole India days from now to `iso` (exported for tests). */
export function daysUntil(iso: string, now: Date): number {
  const day = (d: Date) => new Date(d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })).getTime();
  return Math.round((day(new Date(iso)) - day(now)) / 86_400_000);
}

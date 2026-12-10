"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { api } from "@moa/app-kit";
import { nullIfRouteMissing } from "@moa/api";

import { toastError } from "@/features/plan/errors";

/**
 * Ticket transfer (BATCH14 item 1, waits on deploy). A guest hands their
 * ticket to someone else once, before `cutoff_hours` ahead of the start; the
 * old code stops working at the door. The club turns it on or off per event
 * and sees each move. `null` from a server without it.
 */
const personSchema = z.object({ name: z.string().nullish(), email: z.string().nullish(), ticket_id: z.string().nullish() }).catch({});
export const transferSchema = z.object({
  id: z.string(),
  registration_id: z.string(),
  status: z.string(),
  from: personSchema,
  to: personSchema,
  created_at: z.string().nullish(),
  expires_at: z.string().nullish(),
  decided_at: z.string().nullish(),
});
export type Transfer = z.infer<typeof transferSchema>;

export const transferSettingsSchema = z.object({
  enabled: z.boolean().catch(true),
  cutoff_hours: z.number().catch(24),
  cutoff_at: z.string().nullish(),
});
export type TransferSettings = z.infer<typeof transferSettingsSchema>;

export const transfersSchema = z.object({ settings: transferSettingsSchema, items: z.array(transferSchema).catch([]) });
export type Transfers = z.infer<typeof transfersSchema>;

const base = (eventId: number) => `/api/v1/events/registration/${eventId}/transfers`;
const key = (eventId: number) => ["ticket-transfers", eventId] as const;

export function useTransfers(eventId: number) {
  return useQuery({
    queryKey: key(eventId),
    queryFn: () => nullIfRouteMissing(async () => transfersSchema.parse(await api.get<unknown>(base(eventId)))),
    staleTime: 30_000,
    retry: false,
  });
}

export function useSaveTransferSettings(eventId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { enabled: boolean; cutoff_hours: number }) => transferSettingsSchema.parse(await api.put<unknown>(`${base(eventId)}/settings`, body)),
    onSuccess: (settings) => qc.setQueryData<Transfers | null>(key(eventId), (old) => (old ? { ...old, settings } : old)),
    onError: (e) => toastError(e),
  });
}

/** The club's words for a transfer's status. */
export const TRANSFER_STATUS: Record<string, { label: string; tone: "good" | "warn" | "neutral" }> = {
  pending: { label: "Waiting for them", tone: "warn" },
  accepted: { label: "Moved", tone: "good" },
  cancelled: { label: "Called off", tone: "neutral" },
  expired: { label: "Expired", tone: "neutral" },
};

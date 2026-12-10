"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, isRouteMissing, qk } from "@moa/api";
import { staleTimes } from "@moa/app-kit";
import { toast } from "@moa/ui";

import { createBackup, deleteBackup, fetchBackups, setBackupPin } from "./api";

const key = ["admin", "backups"] as const;

export function useBackups() {
  return useQuery({
    queryKey: key,
    queryFn: fetchBackups,
    staleTime: staleTimes.volatile,
  });
}

export function useCreateBackup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (label?: string) => createBackup(label),
    onSuccess: async (backup) => {
      await queryClient.invalidateQueries({ queryKey: key });
      toast.success(`Snapshot taken — ${backup.label || backup.name}`);
    },
    onError: (error) => toast.error(error.message || "Could not take a snapshot"),
  });
}

export function useDeleteBackup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteBackup,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: key });
      toast.success("Snapshot deleted");
    },
    onError: (error) => toast.error(error.message || "Could not delete it"),
  });
}

/** Pin or unpin (D24); the dialog / button shows the error itself. */
export function useSetBackupPin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { name: string; pinned: boolean }) => setBackupPin(input.name, input.pinned),
    onSuccess: async (b) => {
      await queryClient.invalidateQueries({ queryKey: key });
      toast.success(b.pinned ? `Pinned ${b.name}: the nightly clean-up keeps it` : `Unpinned ${b.name}`);
    },
    onError: (error) => toast.error(isRouteMissing(error) || (error instanceof ApiError && error.status === 405) ? "Pinning isn’t on this server yet" : error.message || "Could not change the pin"),
  });
}

export { qk };

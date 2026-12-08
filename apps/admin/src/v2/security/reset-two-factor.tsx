"use client";

/**
 * "Lost both" (owner decision O5, backend batch 2, waits on deploy): an
 * owner turns off another admin's two-factor after their own step-up.
 * POST /admin/admins/{id}/reset-two-factor {reason (10–500), code (the
 * acting owner's current 6 digits)}. Never yourself (CANNOT_RESET_SELF);
 * STEP_UP_REQUIRED / STEP_UP_INVALID are the owner's own two-factor. Their
 * sessions and trusted computers end and they must set up two-factor again
 * before any admin page opens. Audit: admin.two_factor_reset with the reason.
 */

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@moa/api";
import { api } from "@moa/app-kit";

import { AdminConfirm } from "../ui/confirm";

const STEP_UP: Record<string, string> = {
  CANNOT_RESET_SELF: "You can’t reset your own two-factor. Ask another owner.",
  STEP_UP_REQUIRED: "Turn on two-factor for your own account first.",
  STEP_UP_INVALID: "That code didn’t match your authenticator app. Try the newest one.",
};

export function resetTwoFactorProblem(error: unknown): string {
  if (error instanceof ApiError && error.errorCode && STEP_UP[error.errorCode]) return STEP_UP[error.errorCode]!;
  return error instanceof Error && error.message ? error.message : "That didn’t work. Try again.";
}

export function useResetTwoFactor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason, code }: { id: number; reason: string; code: string }) => api.post<unknown>(`/api/v1/admin/admins/${id}/reset-two-factor`, { reason, code }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "admins"] }),
  });
}

export function ResetTwoFactorDialog({ open, onOpenChange, admin }: { open: boolean; onOpenChange: (v: boolean) => void; admin: { id: number; name: string } | null }) {
  const reset = useResetTwoFactor();
  return (
    <AdminConfirm
      open={open}
      onOpenChange={onOpenChange}
      spec={{
        title: `Reset ${admin?.name ?? "their"} two-factor?`,
        body: "Only when they’ve lost their phone and their backup codes, and you’ve checked it’s them. They’re signed out everywhere and must set up two-factor again. Your reason goes in the activity log.",
        confirmLabel: "Reset two-factor",
        danger: true,
        reason: { label: "How you checked it’s them", placeholder: "Video call on 8 Dec, matched their ID", min: 10 },
        field: { label: "Your own 6-digit code", placeholder: "123456", inputMode: "numeric", autoComplete: "one-time-code", valid: (v) => /^\d{6}$/.test(v.replace(/\s/g, "")) },
      }}
      onConfirm={async ({ reason, field }) => {
        try {
          await reset.mutateAsync({ id: admin!.id, reason, code: field.replace(/\s/g, "") });
        } catch (e) {
          throw new Error(resetTwoFactorProblem(e));
        }
      }}
    />
  );
}

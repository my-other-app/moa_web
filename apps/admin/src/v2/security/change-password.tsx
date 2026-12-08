"use client";

/**
 * SEC1 Password › Change: current password, a new one (at least the
 * admin minimum), typed twice. POST /auth/change-password bumps the
 * account's token version, so every session ends, this one too: after a
 * change the admin signs in again with the new password.
 */

import * as React from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, toast } from "@moa/ui";
import { DcButton } from "@moa/dc";

import { V2_PAGES } from "../nav";
import { AdminTextField } from "../ui/field";
import { MIN_ADMIN_PASSWORD, useChangePassword } from "./queries";

/** What's wrong with the new password, or null (exported for tests). */
export function newPasswordProblem(next: string, again: string, current: string): string | null {
  if (next.length < MIN_ADMIN_PASSWORD) return `Use at least ${MIN_ADMIN_PASSWORD} characters.`;
  if (next === current) return "Choose a password you haven’t used here.";
  if (again && again !== next) return "The two passwords don’t match.";
  return null;
}

export function ChangePasswordDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const router = useRouter();
  const qc = useQueryClient();
  const change = useChangePassword();
  const [current, setCurrent] = React.useState("");
  const [next, setNext] = React.useState("");
  const [again, setAgain] = React.useState("");
  const [problem, setProblem] = React.useState<string | null>(null);

  const [wasOpen, setWasOpen] = React.useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (open) {
      setCurrent("");
      setNext("");
      setAgain("");
      setProblem(null);
    }
  }

  const nextProblem = next ? newPasswordProblem(next, again, current) : null;
  const ready = current.length > 0 && next.length > 0 && again === next && !nextProblem;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready || change.isPending) return;
    setProblem(null);
    try {
      await change.mutateAsync({ old_password: current, new_password: next });
    } catch (error) {
      setProblem(error instanceof Error ? error.message : "Your password wasn’t changed. Try again.");
      return;
    }
    toast.success("Password changed. Sign in with the new one.");
    qc.clear();
    router.replace(V2_PAGES.login);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={(v) => (change.isPending ? undefined : onOpenChange(v))}>
      <DialogContent className="dc gap-0 overflow-hidden rounded-dc-xl border-dc-line bg-dc-bg p-0 text-dc-ink sm:max-w-[440px]">
        <form onSubmit={submit} className="flex flex-col gap-4 p-6" noValidate>
          <DialogHeader className="gap-1.5 text-left">
            <DialogTitle className="dc-title-m text-dc-ink">Change your password</DialogTitle>
            <DialogDescription className="dc-small text-dc-text">Every device is signed out after the change, this one too.</DialogDescription>
          </DialogHeader>
          <AdminTextField label="Current password" type="password" value={current} onChange={setCurrent} autoComplete="current-password" disabled={change.isPending} autoFocus />
          <AdminTextField label="New password" type="password" value={next} onChange={setNext} autoComplete="new-password" disabled={change.isPending} hint={`At least ${MIN_ADMIN_PASSWORD} characters`} />
          <AdminTextField label="New password again" type="password" value={again} onChange={setAgain} autoComplete="new-password" disabled={change.isPending} error={again ? nextProblem : null} />
          {problem ? (
            <p role="alert" className="dc-small rounded-dc-img border border-dc-bad-line bg-dc-bad-bg px-3 py-2 text-dc-bad-ink">
              {problem}
            </p>
          ) : null}
          <div className="flex justify-end gap-2 pt-1">
            <DcButton size="sm" tone="ghost" onClick={() => onOpenChange(false)} disabled={change.isPending}>
              Cancel
            </DcButton>
            <DcButton size="sm" tone="accent" type="submit" disabled={!ready || change.isPending}>
              {change.isPending ? "Changing…" : "Change password"}
            </DcButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

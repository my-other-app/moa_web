"use client";

/**
 * The create / record form dialog (Figma G53, M4's "Record a payout"):
 * 560 wide, 20 radius, title + line, the fields under a rule, and a footer
 * under a rule with "Logged as {me}", Cancel and the one primary button.
 * Centred over the content area at desktop sizes, as Figma draws it (the
 * sidebar is 264 + 16 gap: +140px), on a scrim of ink at 50%. One press
 * only; the dialog stays open with the server's words if the save fails.
 */

import * as React from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@moa/ui";
import { DcButton } from "@moa/dc";

import { useAdminMe } from "../shell/me";

export function AdminFormDialog({
  open,
  onOpenChange,
  title,
  body,
  confirmLabel,
  valid = true,
  onConfirm,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  body?: React.ReactNode;
  confirmLabel: string;
  valid?: boolean;
  onConfirm: () => Promise<void>;
  children: React.ReactNode;
}) {
  const me = useAdminMe();
  const [pending, setPending] = React.useState(false);
  const [problem, setProblem] = React.useState<string | null>(null);
  const busy = React.useRef(false);
  // A new opening starts without the last one's error.
  const [wasOpen, setWasOpen] = React.useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setProblem(null);
  }

  async function confirm(e: React.FormEvent) {
    e.preventDefault();
    if (busy.current || !valid) return;
    busy.current = true;
    setPending(true);
    setProblem(null);
    try {
      await onConfirm();
      onOpenChange(false);
    } catch (error) {
      setProblem(error instanceof Error && error.message ? error.message : "That didn’t work. Try again.");
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => (pending ? undefined : onOpenChange(v))}>
      <DialogContent
        showCloseButton={false}
        overlayClassName="bg-[rgb(17_24_39/0.5)]"
        className="dc gap-0 overflow-hidden rounded-dc-3xl border-dc-line !bg-dc-bg p-0 text-dc-ink shadow-[0_12px_32px_rgb(17_24_39/0.14)] sm:max-w-[560px] lg:top-[calc(50%-8px)] lg:left-[calc(50%+140px)]"
      >
        <form onSubmit={confirm} className="flex flex-col">
          <DialogHeader className="gap-1 px-6 pt-6 pb-3 text-left">
            <DialogTitle className="dc-title-m text-[16px] leading-[22px] font-semibold text-dc-ink">{title}</DialogTitle>
            {body ? <DialogDescription className="dc-small text-[13px] leading-[18px] text-dc-text">{body}</DialogDescription> : <DialogDescription className="sr-only">{title}</DialogDescription>}
          </DialogHeader>
          <div className="flex flex-col gap-3 border-t border-dc-line px-6 py-4">
            {children}
            {problem ? (
              <p role="alert" className="dc-small rounded-dc-img border border-dc-bad-line bg-dc-bad-bg px-3 py-2 text-dc-bad-ink">
                {problem}
              </p>
            ) : null}
          </div>
          <div className="flex items-center gap-2 border-t border-dc-line px-6 py-4">
            <p className="dc-caption min-w-0 flex-1 truncate text-dc-muted">{me ? `Logged as ${me.name}` : ""}</p>
            <DcButton onClick={() => onOpenChange(false)} disabled={pending}>
              Cancel
            </DcButton>
            <DcButton type="submit" tone="accent" disabled={!valid || pending}>
              {pending ? "Working…" : confirmLabel}
            </DcButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

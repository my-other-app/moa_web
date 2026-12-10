"use client";

/**
 * The confirm dialog (QUALITY_BAR_SCALE Part E #5; PARITY §5 "Confirm
 * dialogs"): plain, with a reason (≥ 3 characters, lands in the audit
 * log), or with a typed name for what can't be undone. One press only: the
 * confirm button is disabled while the action runs, and the dialog stays
 * open with the server's words if it fails. Radix gives the focus trap and
 * Esc; focus returns to the opener. Motion per MO1: fade + 96 → 100 %.
 */

import * as React from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, cn } from "@moa/ui";
import { DcButton } from "@moa/dc";

import { dangerButton } from "./role-limit";
import { AdminTextField } from "./field";

export interface ConfirmSpec {
  title: string;
  body?: React.ReactNode;
  confirmLabel: string;
  /** Red confirm button. */
  danger?: boolean;
  /** Ask why: the reason goes to the action (and the audit log). */
  reason?: { label: string; placeholder?: string; min?: number };
  /** Type this to confirm (a club's handle, "DELETE"). */
  typed?: { label: string; value: string };
  /** An extra field the action needs (a 6-digit code). */
  field?: { label: string; placeholder?: string; inputMode?: "numeric" | "text"; autoComplete?: string; valid: (v: string) => boolean };
  /** Fields the caller owns (a name and a file), drawn under the body. */
  content?: React.ReactNode;
  /** The caller's own fields are complete (default true). */
  valid?: boolean;
}

export interface ConfirmInput {
  reason: string;
  field: string;
}

/** Whether the confirm button may be pressed (exported for tests). */
export function confirmReady(spec: ConfirmSpec, input: { reason: string; typed: string; field: string }): boolean {
  if (spec.reason && input.reason.trim().length < (spec.reason.min ?? 3)) return false;
  if (spec.typed && input.typed.trim() !== spec.typed.value) return false;
  if (spec.field && !spec.field.valid(input.field.trim())) return false;
  return spec.valid !== false;
}

export function AdminConfirm({
  open,
  onOpenChange,
  spec,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  spec: ConfirmSpec;
  /** Resolve to close; throw (an ApiError) to stay open and show its message. */
  onConfirm: (input: ConfirmInput) => Promise<unknown>;
}) {
  const [reason, setReason] = React.useState("");
  const [typed, setTyped] = React.useState("");
  const [field, setField] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const [problem, setProblem] = React.useState<string | null>(null);
  const busy = React.useRef(false);

  // A fresh dialog every time it opens.
  const [wasOpen, setWasOpen] = React.useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (open) {
      setReason("");
      setTyped("");
      setField("");
      setProblem(null);
    }
  }

  const ready = confirmReady(spec, { reason, typed, field });

  async function confirm(event: React.FormEvent) {
    event.preventDefault();
    // Guard against a double press landing before React re-renders the disabled button.
    if (busy.current || !ready) return;
    busy.current = true;
    setPending(true);
    setProblem(null);
    try {
      await onConfirm({ reason: reason.trim(), field: field.trim() });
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
      <DialogContent className="dc gap-0 overflow-hidden rounded-dc-xl border-dc-line !bg-dc-bg p-0 text-dc-ink sm:max-w-[440px]">
        <form onSubmit={confirm} className="flex flex-col gap-4 p-6">
          <DialogHeader className="gap-1.5 text-left">
            <DialogTitle className="dc-title-m text-[16px] leading-[22px] font-semibold text-dc-ink">{spec.title}</DialogTitle>
            {spec.body ? <DialogDescription className="dc-small text-[13px] leading-[18px] text-dc-text">{spec.body}</DialogDescription> : <DialogDescription className="sr-only">{spec.title}</DialogDescription>}
          </DialogHeader>
          {spec.content}
          {spec.field ? (
            <AdminTextField label={spec.field.label} value={field} onChange={setField} placeholder={spec.field.placeholder} inputMode={spec.field.inputMode} autoComplete={spec.field.autoComplete} disabled={pending} autoFocus />
          ) : null}
          {spec.reason ? (
            <label className="flex flex-col gap-1.5">
              <span className="dc-small-medium text-dc-ink">{spec.reason.label}</span>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={spec.reason.placeholder}
                rows={3}
                maxLength={1000}
                disabled={pending}
                className="dc-body w-full resize-none rounded-dc-img border border-dc-field-line bg-dc-bg px-3.5 py-3 text-dc-ink outline-none placeholder:text-dc-muted focus:border-dc-ink focus:shadow-[0_0_0_3px_var(--dc-focus-halo)]"
              />
            </label>
          ) : null}
          {spec.typed ? <AdminTextField label={spec.typed.label} value={typed} onChange={setTyped} disabled={pending} autoComplete="off" /> : null}
          {problem ? (
            <p role="alert" className="dc-small rounded-dc-img border border-dc-bad-line bg-dc-bad-bg px-3 py-2 text-dc-bad-ink">
              {problem}
            </p>
          ) : null}
          <div className="flex justify-end gap-2 pt-1">
            <DcButton size="sm" tone="ghost" onClick={() => onOpenChange(false)} disabled={pending}>
              Cancel
            </DcButton>
            <DcButton size="sm" type="submit" tone={spec.danger ? "secondary" : "accent"} disabled={!ready || pending} className={cn(spec.danger && dangerButton)}>
              {pending ? "Working…" : spec.confirmLabel}
            </DcButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

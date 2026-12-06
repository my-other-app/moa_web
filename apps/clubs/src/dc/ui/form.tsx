"use client";

/**
 * Figma form parts: "Form Section Head" (a numbered circle, a title, a line),
 * "Field Preview" (label, a 1px box that turns into a 2px link-blue ring on
 * focus, a hint) and the choice card (accent-soft and a 2px primary border
 * when picked). Colour only from dc-* tokens.
 */

import * as React from "react";
import { cn } from "@moa/ui";

/** The box every text input, select and textarea shares. */
export const dcInput =
  "dc-small w-full rounded-dc-img border border-dc-line bg-dc-bg px-3 py-2.5 text-dc-ink outline-none transition-[border-color,box-shadow] placeholder:text-dc-muted hover:border-dc-line-hover focus:border-dc-info focus:shadow-[0_0_0_1px_var(--vf-info)] aria-[invalid=true]:border-dc-bad-ink disabled:opacity-60";

export function DcFormSection({ n, title, body, id, children, className }: { n?: number; title: string; body?: React.ReactNode; id?: string; children: React.ReactNode; className?: string }) {
  return (
    <section id={id} className={cn("flex scroll-mt-24 flex-col gap-3.5 rounded-dc-xl border border-dc-line bg-dc-bg p-4 sm:p-5", className)}>
      <header className="flex items-start gap-3">
        {n !== undefined ? <span className="dc-small-medium grid size-7 shrink-0 place-items-center rounded-full bg-dc-sunken text-dc-text">{n}</span> : null}
        <div className="flex min-w-0 flex-col gap-0.5 pt-0.5">
          <h2 className="dc-body-medium text-dc-ink">{title}</h2>
          {body ? <p className="dc-caption text-dc-text">{body}</p> : null}
        </div>
      </header>
      {children}
    </section>
  );
}

export function DcField({
  label,
  aside,
  hint,
  error,
  htmlFor,
  className,
  children,
}: {
  label: React.ReactNode;
  /** Right of the label: a counter, a "Write with AI". */
  aside?: React.ReactNode;
  hint?: React.ReactNode;
  error?: string;
  htmlFor?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <label htmlFor={htmlFor} className="dc-small-medium text-dc-ink">
          {label}
        </label>
        {aside}
      </div>
      {children}
      {error ? (
        <p role="alert" className="dc-caption text-dc-bad-ink">
          {error}
        </p>
      ) : hint ? (
        <p className="dc-caption text-dc-muted">{hint}</p>
      ) : null}
    </div>
  );
}

/** A light label tail: "About · the first two lines show on the card". */
export function DcLabelNote({ children }: { children: React.ReactNode }) {
  return <span className="dc-small font-normal text-dc-muted"> · {children}</span>;
}

export function DcChoiceCard({ on, title, body, icon: Icon, onClick, className }: { on: boolean; title: string; body?: React.ReactNode; icon?: React.ComponentType<{ className?: string; strokeWidth?: number }>; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        "flex min-w-0 flex-1 items-start gap-2.5 rounded-dc-lg px-3.5 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dc-link",
        on ? "border-2 border-dc-accent-line bg-dc-accent-soft px-[13px] py-[11px]" : "border border-dc-line bg-dc-bg hover:border-dc-line-hover",
        className
      )}
    >
      {Icon ? <Icon className={cn("mt-0.5 size-4 shrink-0", on ? "text-dc-ink" : "text-dc-muted")} strokeWidth={1.75} /> : null}
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="dc-small-medium text-dc-ink">{title}</span>
        {body ? <span className="dc-caption text-dc-text">{body}</span> : null}
      </span>
    </button>
  );
}

/** Figma "Toggle": a 44×24 track, accent when on, the ink knob sliding right. */
export function DcSwitch({ on, onChange, label, disabled, className }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean; className?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dc-info disabled:opacity-50",
        on ? "border-dc-accent-line bg-dc-accent" : "border-dc-line-hover bg-dc-line",
        className
      )}
    >
      <span aria-hidden="true" className={cn("absolute size-[18px] rounded-full transition-[left,background-color]", on ? "left-[22px] bg-dc-on-accent" : "left-[2px] bg-dc-bg shadow-[0_1px_2px_rgba(17,24,39,0.2)]")} />
    </button>
  );
}

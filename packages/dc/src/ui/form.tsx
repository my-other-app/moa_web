"use client";

/**
 * Figma form parts: "Form Section Head" (a numbered circle, a title, a line),
 * "Field Preview" (label, a 1px box that turns into a 2px link-blue ring on
 * focus, a hint) and the choice card (accent-soft and a 2px primary border
 * when picked). Colour only from dc-* tokens.
 */

import * as React from "react";
import { cn } from "@moa/ui";

/**
 * The box every text input and textarea shares: a --dc-field-line border
 * (darker than --dc-line), focus = ink border + the 3px field halo
 * (--dc-focus-halo, --dc-link at 18%), never an outline.
 */
export const dcInput =
  "dc-small w-full rounded-dc-img border border-dc-field-line bg-dc-bg px-3 py-2.5 text-dc-ink outline-none transition-[border-color,box-shadow] placeholder:text-dc-muted focus:border-dc-ink focus:shadow-[0_0_0_3px_var(--dc-focus-halo)] aria-[invalid=true]:border-dc-bad-ink disabled:bg-dc-sunken disabled:opacity-55";

/**
 * Figma "App Checkbox" (202:836): 18px, 1.5px --dc-field-line edge, radius 6;
 * checked = lime fill + ink edge + ink mark. Native input, so forms and
 * keyboards work as usual; `indeterminate` for a header that picks some rows.
 */
export const DcCheckbox = React.forwardRef<HTMLInputElement, Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> & { indeterminate?: boolean }>(function DcCheckbox({ indeterminate, className, ...rest }, ref) {
  const inner = React.useRef<HTMLInputElement>(null);
  React.useImperativeHandle(ref, () => inner.current as HTMLInputElement);
  React.useEffect(() => {
    if (inner.current) inner.current.indeterminate = Boolean(indeterminate);
  }, [indeterminate]);
  return (
    <input
      ref={inner}
      type="checkbox"
      className={cn(
        "dc-checkbox block size-[18px] shrink-0 cursor-pointer appearance-none rounded-dc-xs border-0 bg-dc-bg bg-center bg-no-repeat outline-none transition-colors checked:bg-dc-accent indeterminate:bg-dc-accent disabled:cursor-not-allowed disabled:opacity-55",
        className
      )}
      {...rest}
    />
  );
});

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

/** "YYYY-MM-DDTHH:mm" (a datetime-local value, local time) as Figma writes it: "Sat 19 Dec, 18:00". */
export function dcDateTimeText(v: string | null | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(v ?? "");
  if (!m) return "";
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const day = d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", "");
  return `${day}, ${m[4]}:${m[5]}`;
}

/**
 * A date and time field drawn as Figma's text box: the value reads "Sat 19 Dec, 18:00", an empty one shows
 * its placeholder ("Now") in muted. The native picker sits on top, invisible: a click, Enter or Space opens it.
 */
export function DcDateTimeInput({ id, value, onChange, placeholder, min, max, invalid, disabled, className }: { id?: string; value: string | null | undefined; onChange: (v: string) => void; placeholder?: string; min?: string; max?: string; invalid?: boolean; disabled?: boolean; className?: string }) {
  const ref = React.useRef<HTMLInputElement>(null);
  const text = dcDateTimeText(value);
  const open = () => {
    try {
      ref.current?.showPicker?.();
    } catch {
      /* Not allowed outside a user gesture: the native field still takes typing. */
    }
  };
  return (
    <span aria-invalid={invalid || undefined} className={cn(dcInput, "relative flex items-center focus-within:border-dc-ink focus-within:shadow-[0_0_0_3px_var(--dc-focus-halo)]", disabled && "bg-dc-sunken opacity-55", className)}>
      <span aria-hidden="true" className={cn("min-w-0 flex-1 truncate", text ? "text-dc-ink" : "text-dc-muted")}>
        {text || placeholder}
      </span>
      <input
        ref={ref}
        id={id}
        type="datetime-local"
        value={value ?? ""}
        min={min}
        max={max}
        aria-invalid={invalid || undefined}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        onClick={open}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            open();
          }
        }}
        className="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-default"
      />
    </span>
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
        "dc-switch relative inline-flex h-[26px] w-11 shrink-0 items-center rounded-full border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dc-info disabled:opacity-50",
        // Figma Switch: 44×26; off is the field-line grey (#878e99 / #565d65) with a white knob.
        on ? "border-dc-accent-line bg-dc-accent" : "border-dc-field-line bg-dc-field-line",
        className
      )}
    >
      {/* Figma knob: 20 across, 4 in from the edge (the 1px line counts), so 3 / 18 inside the border. */}
      <span aria-hidden="true" className={cn("dc-switch-knob absolute size-5 rounded-full", on ? "left-[18px] bg-dc-on-accent" : "left-[3px] bg-dc-bg shadow-[0_1px_2px_rgba(17,24,39,0.2)]")} />
    </button>
  );
}

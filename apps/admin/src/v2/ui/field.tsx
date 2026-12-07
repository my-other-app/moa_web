"use client";

/**
 * Figma "App Text Field" (289:1169): label 13/18 medium, 6 gap, a 14/20
 * input with 14 × 12 padding and a --dc-field-line edge (radius 10), and an
 * optional 12/16 hint that becomes the error. Disabled = sunken fill, muted
 * text. Focus = ink edge + the 3px field halo.
 */

import * as React from "react";
import { cn } from "@moa/ui";

export const adminInput =
  "dc-body w-full rounded-dc-img border border-dc-field-line bg-dc-bg px-3.5 py-3 text-dc-ink outline-none transition-[border-color,box-shadow] placeholder:text-dc-muted focus:border-dc-ink focus:shadow-[0_0_0_3px_var(--dc-focus-halo)] aria-[invalid=true]:border-dc-bad-ink disabled:bg-dc-sunken disabled:text-dc-muted";

export function AdminTextField({
  label,
  value,
  onChange,
  hint,
  error,
  type = "text",
  className,
  inputClassName,
  ...rest
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: React.ReactNode;
  error?: string | null;
  type?: string;
  className?: string;
  inputClassName?: string;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type">) {
  const id = React.useId();
  const note = error || hint;
  return (
    <div className={cn("flex w-full flex-col gap-1.5", className)}>
      <label htmlFor={id} className="dc-small-medium text-dc-ink">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? `${id}-note` : undefined}
        className={cn(adminInput, inputClassName)}
        {...rest}
      />
      {note ? (
        <p id={`${id}-note`} className={cn("dc-caption", error ? "text-dc-bad-ink" : "text-dc-muted")}>
          {note}
        </p>
      ) : null}
    </div>
  );
}

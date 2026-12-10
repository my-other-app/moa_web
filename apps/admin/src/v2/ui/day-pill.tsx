"use client";

/**
 * A day picked from Figma's App Select look ("From 1 Nov 2026", MS1's
 * range): the words show the day, the browser's own date picker sits on top
 * (invisible) so a click or the keyboard opens it. Clearing it returns the
 * empty words ("From the start").
 */

import * as React from "react";
import { ChevronDownIcon } from "lucide-react";
import { cn } from "@moa/ui";

import { sep } from "./list-screen";

/** "1 Nov 2026" for a yyyy-mm-dd day. */
export function dayWords(iso: string): string {
  const d = new Date(`${iso}T12:00:00+05:30`);
  if (Number.isNaN(d.getTime())) return iso;
  return sep(d.toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" }));
}

export function DayPill({ label, prefix, empty, value, onChange, min, max, invalid, className }: { label: string; prefix: string; empty: string; value: string | undefined; onChange: (v: string | undefined) => void; min?: string; max?: string; invalid?: boolean; className?: string }) {
  return (
    <label className={cn("relative inline-flex h-9 w-[180px] shrink-0 items-center rounded-dc-img border bg-dc-bg hover:border-dc-line-hover", invalid ? "border-dc-bad-ink" : "border-dc-line", className)}>
      <span className="sr-only">{label}</span>
      <span aria-hidden="true" className="dc-body pointer-events-none truncate pr-9 pl-3 text-dc-ink">
        {value ? `${prefix} ${dayWords(value)}` : empty}
      </span>
      <input
        type="date"
        value={value ?? ""}
        min={min}
        max={max}
        aria-invalid={invalid || undefined}
        onChange={(e) => onChange(e.target.value || undefined)}
        onClick={(e) => e.currentTarget.showPicker?.()}
        className="absolute inset-0 size-full cursor-pointer opacity-0"
      />
      <ChevronDownIcon className="pointer-events-none absolute right-3 size-4 text-dc-muted" strokeWidth={1.75} aria-hidden="true" />
    </label>
  );
}

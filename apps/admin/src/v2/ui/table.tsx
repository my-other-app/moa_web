"use client";

/**
 * The W2 list table (PL1 723:19624 and its siblings): a panel with a mono
 * eyebrow count and the sort on the right, a grey header row, 38px rows with
 * a two-line person cell, and a pager "1–6 of 31,486 · Previous · Next".
 * One grid template per table, shared by header and rows.
 */

import * as React from "react";
import { cn } from "@moa/ui";
import { DcAvatar, DcButton } from "@moa/dc";

export function initialsOf(name: string | null | undefined, fallback = "?"): string {
  const words = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return fallback;
  return ((words[0]![0] ?? "") + (words.length > 1 ? (words[words.length - 1]![0] ?? "") : "")).toUpperCase();
}

export function ListPanel({ eyebrow, meta, children, footer, className }: { eyebrow: string; meta?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode; className?: string }) {
  return (
    <section className={cn("overflow-hidden rounded-dc-xl border border-dc-line bg-dc-bg", className)}>
      <header className="flex h-[50px] items-center gap-3 border-b border-dc-line px-5">
        <p className="dc-eyebrow flex-1 text-dc-muted">{eyebrow}</p>
        {meta ? <p className="dc-small text-dc-muted">{meta}</p> : null}
      </header>
      {children}
      {/* -mt-px: the last row keeps its rule, which is also the footer's top (Figma draws one line). */}
      {footer ? <footer className="-mt-px border-t border-dc-line px-5 py-3">{footer}</footer> : null}
    </section>
  );
}

export function ListHead({ grid, children, className }: { grid: string; children: React.ReactNode; /** Figma's money tables use gap 12 (M4, MS1): "gap-3". */ className?: string }) {
  return (
    <div role="row" className={cn("dc-caption grid items-center gap-4 border-y border-dc-line bg-dc-sunken px-5 py-2 text-dc-muted", grid, className)}>
      {children}
    </div>
  );
}

export function ListRow({ grid, onOpen, label, children, className }: { grid: string; onOpen?: () => void; label?: string; children: React.ReactNode; className?: string }) {
  return (
    <div
      role="row"
      tabIndex={onOpen ? 0 : undefined}
      aria-label={label}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (onOpen && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onOpen();
        }
      }}
      className={cn(
        "dc-small grid items-center gap-4 border-b border-dc-line px-5 py-2.5 text-dc-ink last:border-b-0",
        onOpen && "cursor-pointer hover:bg-dc-subtle focus-visible:bg-dc-subtle focus-visible:outline-none",
        grid,
        className
      )}
    >
      {children}
    </div>
  );
}

export function PersonCell({ name, sub, initials, avatar = 24, spaced = false }: { name: string; sub?: string | null; initials?: string; /** S1 draws the 32px App Avatar (28 inside its ring). */ avatar?: 24 | 32 | "none"; /** Figma's 36-tall Person Cell (name, 2px, meta): B1, M4. */ spaced?: boolean }) {
  // Figma's Name Cell without a picture (M4, MS1, N1): name over meta, 2px apart, 36 tall.
  if (avatar === "none")
    return (
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="dc-small-medium truncate text-dc-ink">{name}</p>
        {sub ? <p className="dc-caption truncate text-dc-muted">{sub}</p> : null}
      </div>
    );
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <DcAvatar text={initials ?? initialsOf(name)} size={avatar} />
      <div className={cn("min-w-0", spaced && "flex flex-col gap-0.5")}>
        <p className="dc-small-medium truncate text-dc-ink">{name}</p>
        {sub ? <p className="dc-caption truncate text-dc-muted">{sub}</p> : null}
      </div>
    </div>
  );
}

/** "1–6 of 31,486" (or "10,000+" when the count stopped), Previous, Next. */
export function pagerLabel(offset: number, shown: number, total: number | null, capped = false): string {
  if (shown === 0) return "Nothing to show";
  const range = `${(offset + 1).toLocaleString("en-IN")}–${(offset + shown).toLocaleString("en-IN")}`;
  if (total == null) return range;
  return `${range} of ${total.toLocaleString("en-IN")}${capped ? "+" : ""}`;
}

export function ListPager({ offset, shown, total, capped, hasPrev, hasNext, onPrev, onNext, busy }: { offset: number; shown: number; total: number | null; capped?: boolean; hasPrev: boolean; hasNext: boolean; onPrev: () => void; onNext: () => void; busy?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <p className="dc-caption flex-1 text-dc-muted" aria-live="polite">
        {pagerLabel(offset, shown, total, capped)}
      </p>
      <DcButton size="sm" tone="ghost" disabled={!hasPrev || busy} onClick={onPrev}>
        Previous
      </DcButton>
      <DcButton size="sm" disabled={!hasNext || busy} onClick={onNext}>
        Next
      </DcButton>
    </div>
  );
}

export function ListEmpty({ children }: { children: React.ReactNode }) {
  return <p className="dc-small px-5 py-10 text-center text-dc-muted">{children}</p>;
}

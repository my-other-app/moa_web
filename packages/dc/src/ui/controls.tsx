"use client";

/**
 * Figma components for lists and filters: App Tab (underline tabs), App
 * Segmented, App Search Field, App Empty State, Date Tile, and the paging
 * footer. Same rules as primitives.tsx: component sizes from the frames,
 * colour only from dc-* tokens.
 */

import * as React from "react";
import Link from "next/link";
import { ChevronLeftIcon, ChevronRightIcon, SearchIcon, type LucideIcon } from "lucide-react";
import { cn } from "@moa/ui";

/* ── App Tab ──────────────────────────────────────────────────────────── */

/**
 * Arrow keys for a tablist or radiogroup (WAI-ARIA roving focus): Left/Right
 * (and Up/Down) move to the neighbour, Home/End to the ends, and the item
 * moved to is chosen, as a click would. Only the chosen item is in the Tab order.
 */
function onRovingKey(e: React.KeyboardEvent<HTMLElement>) {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key as string];
  if (step === undefined && e.key !== "Home" && e.key !== "End") return;
  const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>(":scope > [role=tab], :scope > [role=radio]"));
  if (items.length === 0) return;
  const at = items.indexOf(document.activeElement as HTMLElement);
  const next = e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : (Math.max(at, 0) + (step ?? 0) + items.length) % items.length;
  e.preventDefault();
  items[next]!.focus();
  items[next]!.click();
}

/** `count`: shown when it is above zero, or always when `showZero` (Figma: "Upcoming 0", but no count on an empty "Drafts"). */
export type DcTabItem<T extends string> = { value: T; label: string; count?: number | null; showZero?: boolean; href?: string };

/** Underline tabs: 14/20 medium, a mono count, a 2px indicator under the active one. Scrolls sideways on a phone. */
export function DcTabs<T extends string>({
  items,
  value,
  onChange,
  label,
  className,
}: {
  items: readonly DcTabItem<T>[];
  value: T;
  onChange?: (v: T) => void;
  label: string;
  className?: string;
}) {
  const anyOn = items.some((t) => t.value === value);
  return (
    <div role="tablist" aria-label={label} onKeyDown={onRovingKey} className={cn("-mb-px flex min-w-0 gap-5 overflow-x-auto [scrollbar-width:none]", className)}>
      {items.map((t, i) => {
        const on = t.value === value;
        const inner = (
          <>
            {/* Figma's tab text boxes are whole pixels, about 1px wider than Chrome's glyph run (F42.1: tabs 90 · 80 · 63 · 51 · 46); pr-px keeps each tab's box on the frame's. */}
            <span className="flex items-center gap-1.5 px-1 py-2.5 whitespace-nowrap">
              <span className={cn("dc-body-medium pr-px", on ? "text-dc-ink" : "text-dc-text group-hover:text-dc-ink")}>{t.label}</span>
              {t.count || (t.showZero && t.count === 0) ? <span className={cn("dc-mono pr-px", on ? "text-dc-text" : "text-dc-muted")}>{(t.count ?? 0).toLocaleString("en-IN")}</span> : null}
            </span>
            <span aria-hidden="true" className={cn("dc-tab-ind h-0.5 w-full rounded-dc-sm", on ? "bg-dc-indicator" : "bg-transparent")} />
          </>
        );
        const cls = "group flex shrink-0 flex-col items-start rounded-dc-xs outline-none focus-visible:outline-2 focus-visible:outline-dc-link";
        return t.href ? (
          <Link key={t.value} href={t.href} role="tab" aria-selected={on} tabIndex={on || (i === 0 && !anyOn) ? 0 : -1} className={cls}>
            {inner}
          </Link>
        ) : (
          <button key={t.value} type="button" role="tab" aria-selected={on} tabIndex={on || (i === 0 && !anyOn) ? 0 : -1} className={cls} onClick={() => onChange?.(t.value)}>
            {inner}
          </button>
        );
      })}
    </div>
  );
}

/* ── App Chip ─────────────────────────────────────────────────────────── */

/**
 * Figma "App Chip" (159:11910): a filter that is on or off. 32 tall, radius
 * 16, 12px sides, 13/18 medium, optional mono count; on = lime with an ink
 * edge. A link when `href` is given, else a toggle button.
 */
export function DcChip({ on, label, count, href, onClick, className }: { on: boolean; label: string; count?: React.ReactNode; href?: string; onClick?: () => void; className?: string }) {
  const cls = cn(
    "dc-small-medium inline-flex h-8 shrink-0 items-center gap-[7px] rounded-dc-xl border px-3 whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dc-link",
    on ? "border-dc-ink bg-dc-accent text-dc-on-accent" : "border-dc-line bg-dc-bg text-dc-ink hover:border-dc-line-hover",
    className
  );
  const inner = (
    <>
      {label}
      {count != null ? <span className={cn("dc-mono", on ? "text-dc-on-accent" : "text-dc-muted")}>{count}</span> : null}
    </>
  );
  return href ? (
    <Link href={href} aria-current={on ? "page" : undefined} className={cls}>
      {inner}
    </Link>
  ) : (
    <button type="button" aria-pressed={on} onClick={onClick} className={cls}>
      {inner}
    </button>
  );
}

/* ── App Segmented ────────────────────────────────────────────────────── */

export function DcSegmented<T extends string>({
  options,
  value,
  onChange,
  label,
  className,
}: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} onKeyDown={onRovingKey} className={cn("inline-flex h-9 shrink-0 items-center gap-0.5 rounded-dc-img bg-dc-sunken p-1", className)}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={cn(
              "dc-small-medium flex h-7 items-center justify-center rounded-dc border px-3 whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-dc-link",
              on ? "border-dc-accent-line bg-dc-accent text-dc-on-accent" : "border-transparent text-dc-text hover:text-dc-ink"
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/* ── App Search Field ─────────────────────────────────────────────────── */

export function DcSearchField({
  value,
  onChange,
  placeholder = "Search",
  label,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  label?: string;
  className?: string;
}) {
  return (
    <label className={cn("flex h-9 w-[280px] shrink-0 items-center gap-2 rounded-dc-2xl border border-dc-line bg-dc-sunken px-3 focus-within:border-dc-line-hover", className)}>
      <SearchIcon className="size-4 shrink-0 text-dc-muted" strokeWidth={1.75} aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label ?? placeholder}
        className="dc-body min-w-0 flex-1 bg-transparent text-dc-ink outline-none placeholder:text-dc-muted [&::-webkit-search-cancel-button]:hidden"
      />
    </label>
  );
}

/* ── App Empty State ──────────────────────────────────────────────────── */

export function DcEmptyState({
  icon: Icon,
  title,
  body,
  actions,
  className,
}: {
  icon: LucideIcon;
  title: string;
  body?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex w-full flex-col items-center gap-3 rounded-dc-xl border border-dashed border-dc-line bg-dc-bg px-5 py-10 text-center sm:p-12", className)}>
      <span className="grid size-12 place-items-center rounded-dc-lg bg-dc-sunken text-dc-ink">
        <Icon className="size-6" strokeWidth={1.5} aria-hidden="true" />
      </span>
      <p className="dc-title-m text-dc-ink">{title}</p>
      {body ? <p className="dc-body max-w-[420px] text-dc-text">{body}</p> : null}
      {actions ? <div className="flex flex-wrap items-center justify-center gap-2">{actions}</div> : null}
    </div>
  );
}

/* ── Date Tile ────────────────────────────────────────────────────────── */

export function DcDateTile({ day, month, className }: { day: string; month: string; className?: string }) {
  return (
    <span className={cn("flex h-16 w-14 shrink-0 flex-col items-center justify-center gap-0.5 rounded-dc-lg bg-dc-sunken", className)}>
      <span className="dc-metric-m text-dc-ink">{day}</span>
      <span className="dc-eyebrow text-dc-muted">{month}</span>
    </span>
  );
}

/* ── Paging footer ────────────────────────────────────────────────────── */

export function DcPager({
  page,
  pages,
  total,
  noun,
  onPage,
}: {
  page: number;
  pages: number;
  total: number;
  noun: [string, string];
  onPage: (p: number) => void;
}) {
  return (
    <div className="flex w-full items-center gap-3">
      <p className="dc-mono flex-1 text-dc-muted">
        {total.toLocaleString("en-IN")} {total === 1 ? noun[0] : noun[1]}
        {pages > 1 ? ` · page ${page} of ${pages}` : ""}
      </p>
      {pages > 1 ? (
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Previous page"
            disabled={page <= 1}
            onClick={() => onPage(page - 1)}
            className="grid size-8 place-items-center rounded-dc-img border border-dc-line bg-dc-bg text-dc-ink hover:border-dc-line-hover disabled:opacity-40"
          >
            <ChevronLeftIcon className="size-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Next page"
            disabled={page >= pages}
            onClick={() => onPage(page + 1)}
            className="grid size-8 place-items-center rounded-dc-img border border-dc-line bg-dc-bg text-dc-ink hover:border-dc-line-hover disabled:opacity-40"
          >
            <ChevronRightIcon className="size-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
}

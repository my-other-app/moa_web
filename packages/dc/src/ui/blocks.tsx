"use client";

/**
 * Panel bodies the event pages share: a bar chart (Figma "plot"), a labelled
 * proportion row (By door, Where sign-ups come from, the funnel), and a
 * checklist row (Get it ready to publish, Close out the event).
 */

import * as React from "react";
import Link from "next/link";
import { cn } from "@moa/ui";

import { DcDataBar, DcTag, type TagTone } from "./primitives";

/** Columns of one series (Figma plot: 110 high, 8px gaps). The highlighted bar (default: the tallest) is full colour; the rest muted. */
export function DcBars({ values, highlight, label, height = 110, className }: { values: number[]; highlight?: number; label: string; height?: number; className?: string }) {
  const max = Math.max(1, ...values);
  const hi = highlight ?? values.indexOf(Math.max(...values));
  return (
    <div role="img" aria-label={label} className={cn("flex w-full items-end gap-2", className)} style={{ height }}>
      {values.map((v, i) => (
        <span
          key={i}
          className={cn("min-w-0 flex-1 rounded-t-dc-sm", i === hi ? "bg-dc-chart" : "bg-dc-chart-muted")}
          style={{ height: `${Math.max(v > 0 ? 3 : 0, (v / max) * 100)}%` }}
        />
      ))}
    </div>
  );
}

export function DcAxis({ items }: { items: React.ReactNode[] }) {
  return (
    <div className="dc-mono flex w-full items-start justify-between gap-3 text-dc-muted">
      {items.map((t, i) => (
        <span key={i} className="whitespace-nowrap">
          {t}
        </span>
      ))}
    </div>
  );
}

/** Label + figure on one line, a bar under it, a caption under that. */
export function DcBarRow({ label, value, share, caption, tone = "data", muted }: { label: string; value: React.ReactNode; share: number; caption?: React.ReactNode; tone?: "data" | "good" | "info" | "warn" | "bad"; muted?: boolean }) {
  return (
    <div className="flex w-full flex-col gap-1.5">
      <div className="dc-small flex w-full items-start gap-2 text-dc-ink">
        <span className="dc-small-medium min-w-0 flex-1">{label}</span>
        <span className="dc-mono-medium shrink-0 whitespace-nowrap">{value}</span>
      </div>
      <DcDataBar share={share} tone={tone} className={muted ? "[&>span]:bg-dc-chart-muted" : undefined} />
      {caption ? <span className="dc-caption text-dc-muted">{caption}</span> : null}
    </div>
  );
}

export type CheckState = "done" | "doing" | "todo" | "blocked" | "unknown" | "optional";
const CHECK: Record<CheckState, { tone: TagTone; word: string }> = {
  done: { tone: "good", word: "Done" },
  doing: { tone: "warn", word: "In progress" },
  todo: { tone: "neutral", word: "Not started" },
  blocked: { tone: "neutral", word: "Cannot start yet" },
  unknown: { tone: "neutral", word: "Check" },
  optional: { tone: "neutral", word: "Optional" },
};

/** One step: title + one line, its state as a tag, and the button that moves it on. */
export function DcCheckRow({ title, body, state, tag, action, href }: { title: string; body: React.ReactNode; state: CheckState; tag?: string; action?: string; href?: string }) {
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 px-5 py-3.5">
      <div className="flex min-w-0 flex-1 basis-[220px] flex-col gap-0.5">
        <span className="dc-body-medium text-dc-ink">{title}</span>
        <span className="dc-small text-dc-text">{body}</span>
      </div>
      <DcTag tone={CHECK[state].tone} size="sm">
        {tag ?? CHECK[state].word}
      </DcTag>
      {action && href ? (
        <Link href={href} className="dc-small-medium inline-flex h-8 shrink-0 items-center rounded-dc-img border border-dc-line bg-dc-bg px-3 text-dc-ink hover:border-dc-line-hover">
          {action}
        </Link>
      ) : null}
    </li>
  );
}

/**
 * Figma Closeout Task (410:95197): a row 71 tall with a line above: title +
 * one line, the tag right-aligned in a 110 slot and the action in a 130 slot
 * (when there is one; otherwise the tag sits at the row's end). The
 * overview's checklists and Needs attention. `state` picks the tag like
 * DcCheckRow; `tag`/`tone` override it.
 */
export function DcTaskRow({ title, body, state, tag, tone, action }: { title: React.ReactNode; body: React.ReactNode; state?: CheckState; tag?: React.ReactNode; tone?: TagTone; action?: React.ReactNode }) {
  const t = state ? CHECK[state] : null;
  return (
    // Figma Task: one row from sm up (the text takes what the tag and action slots leave, and wraps); a phone stacks them.
    <li className="flex items-center gap-x-3.5 gap-y-2 border-t border-dc-line px-5 py-3.5 max-sm:flex-wrap">
      <div className="flex min-w-0 flex-1 flex-col gap-1 max-sm:basis-[220px]">
        {/* Figma: the title runs on past a squeezed text column; the detail wraps inside it, mid-word if it must. */}
        <span className="dc-body-medium whitespace-nowrap text-dc-ink">{title}</span>
        <span className="dc-small text-dc-text [overflow-wrap:anywhere]">{body}</span>
      </div>
      {/* Figma Task (410:95190): the tag sits in a 24-tall slot, so the 28-tall tag hangs 2px below the row centre. */}
      <span className="flex shrink-0 justify-end sm:h-6 sm:w-[110px] sm:items-start">
        <DcTag tone={tone ?? t?.tone ?? "neutral"}>{tag ?? t?.word}</DcTag>
      </span>
      {action ? <span className="flex shrink-0 justify-end sm:w-[130px]">{action}</span> : null}
    </li>
  );
}

export function DcList({ children }: { children: React.ReactNode }) {
  return <ul className="flex flex-col divide-y divide-dc-line">{children}</ul>;
}

"use client";

/**
 * W4 detail pages (P1, C1, E2, OR2, SPD1, LD1, B1): one scaffold so every
 * record page reads the same way, as the frames draw it.
 *
 *   header — back crumb, title, status tags, a subtitle; actions at the right
 *   banner — a coloured strip (waiting, suspended, warned, blocked)
 *   KPIs   — up to four tiles, 104 high
 *   tabs   — underline tabs; the tab lives in the URL (`?tab=`)
 *   body   — two columns (686 + 360 at 1440) or one
 *
 * A record that fails to load shows X2's card in place of the page, never
 * an empty page; a missing one (404) says so with a way back.
 */

import * as React from "react";
import Link from "next/link";
import { useListParams } from "@moa/app-kit";
import { ApiError } from "@moa/api";
import { cn } from "@moa/ui";
import { DcChip, DcPanel, DcPanelHeader } from "@moa/dc";

import { SectionError, SectionLoading } from "./section";

export function DetailHeader({ back, title, tags, subtitle, actions, center }: { back?: { href: string; label: string }; title: React.ReactNode; tags?: React.ReactNode; subtitle?: React.ReactNode; actions?: React.ReactNode; /** Figma's plain Page Header (OR2): actions centred on the 50px title block. */ center?: boolean }) {
  return (
    <header className="flex flex-col gap-3">
      {back ? (
        <Link href={back.href} className="dc-small-medium w-fit text-dc-link hover:underline">
          ← {back.label}
        </Link>
      ) : null}
      <div className={cn("flex flex-col gap-3 sm:flex-row sm:gap-2", center ? "sm:min-h-[50px] sm:items-center" : "sm:items-start")}>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[22px] leading-7 font-semibold tracking-[-0.11px] text-dc-ink">{title}</h1>
            {tags}
          </div>
          {subtitle ? <p className="dc-small text-dc-text">{subtitle}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </header>
  );
}

const BANNER = {
  warn: "border-dc-warn-line bg-dc-warn-bg text-dc-warn-ink",
  bad: "border-dc-bad-line bg-dc-bad-bg text-dc-bad-ink",
  info: "border-dc-line bg-dc-sunken text-dc-ink",
  accent: "border-dc-accent-line bg-dc-accent-soft text-dc-ink",
  /** S1's "Changing a role takes effect…": link-blue fill, no edge, ink title, text-colour caption. */
  link: "border-transparent bg-dc-link-soft text-dc-ink px-4 py-[13px]",
  /** C1's "Waiting for approval · 3 days": warm fill, no edge, ink title, text-colour caption. */
  pending: "border-transparent bg-dc-warn-bg text-dc-ink px-4 py-[13px]",
} as const;

export function DetailBanner({ tone, title, children, actions }: { tone: keyof typeof BANNER; title: React.ReactNode; children?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div role="status" className={cn("flex flex-col gap-2 rounded-dc-xl border px-5 py-3.5 sm:flex-row sm:items-center", BANNER[tone])}>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="dc-small-medium">{title}</p>
        {children ? <div className={tone === "pending" || tone === "link" ? "dc-caption text-dc-text" : "dc-small opacity-90"}>{children}</div> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

/** Figma tops the cards (S6); B1 draws them one height (`stretch`); AV1 draws three across (`cols`). */
export function KpiRow({ children, stretch = false, cols = 4 }: { children: React.ReactNode; stretch?: boolean; cols?: 3 | 4 }) {
  return <div className={cn("grid grid-cols-2 gap-2 sm:gap-4", cols === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4", stretch ? "items-stretch" : "items-start")}>{children}</div>;
}

/** The tab in the URL, kept to the known ones (unknown → the first). */
export function useDetailTab<T extends string>(tabs: readonly T[]): [T, (t: T) => void] {
  const params = useListParams({ pageSize: 25 });
  const raw = params.param("tab");
  const tab = (tabs as readonly string[]).includes(raw ?? "") ? (raw as T) : tabs[0]!;
  return [tab, (t: T) => params.setParam("tab", t === tabs[0] ? undefined : t)];
}

/** Figma's record tabs (C1, P1, E2): the view chips, counts in mono. */
export function DetailTabs<T extends string>({ items, value, onChange, label }: { items: readonly { value: T; label: string; count?: number | null }[]; value: T; onChange: (t: T) => void; label: string }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
      {items.map((t) => (
        // 12.5px sides: Figma's chips come out ~1px wider than the browser's text in half of them (C1 tabs).
        <DcChip key={t.value} on={t.value === value} label={t.label} count={t.count == null ? undefined : t.count.toLocaleString("en-IN")} onClick={() => onChange(t.value)} />
      ))}
    </div>
  );
}

const SIDE_W = { 340: "lg:w-[340px]", 360: "lg:w-[360px]", 380: "lg:w-[380px]", 400: "lg:w-[400px]", 440: "lg:w-[440px]" } as const;

/** 686 + 360 at 1440 (SPD1 draws 666 + 380, T1 706 + 340: `sideWidth`); stacked below lg. */
export function TwoColumns({ main, side, sideWidth = 360 }: { main: React.ReactNode; side: React.ReactNode; sideWidth?: keyof typeof SIDE_W }) {
  return (
    <div className="flex flex-col items-start gap-4 lg:flex-row">
      <div className="flex w-full min-w-0 flex-1 flex-col gap-4">{main}</div>
      <div className={cn("flex w-full flex-col gap-4 lg:shrink-0", SIDE_W[sideWidth])}>{side}</div>
    </div>
  );
}

/**
 * Figma's record-panel header (C1, P1): 50 high with its rule, the mono
 * eyebrow, then meta and a link on the right. Rows under it draw their own
 * top rule, so Figma's double line shows.
 */
export function PanelHead({ eyebrow, meta, action, href, onAction }: { eyebrow: string; meta?: React.ReactNode; action?: string; href?: string; onAction?: () => void }) {
  return (
    <header className="flex h-[50px] items-center gap-3 border-b border-dc-line px-5">
      <h2 className="dc-eyebrow min-w-0 flex-1 text-dc-muted">{eyebrow}</h2>
      {meta ? <span className="dc-small hidden whitespace-nowrap text-dc-muted sm:inline">{meta}</span> : null}
      {action && href ? (
        <Link href={href} className="dc-small-medium whitespace-nowrap text-dc-link hover:underline">
          {action}
        </Link>
      ) : action && onAction ? (
        <button type="button" onClick={onAction} className="dc-small-medium whitespace-nowrap text-dc-link hover:underline">
          {action}
        </button>
      ) : null}
    </header>
  );
}

export /** A 61px record row: title over a caption, something on the right (C1 / P1). */
function RecordRow({ title, line, href, children }: { title: React.ReactNode; line?: React.ReactNode; href?: string; children?: React.ReactNode }) {
  const text = (
    <>
      <p className="dc-small-medium truncate text-dc-ink">{title}</p>
      {line ? <p className="dc-caption truncate text-dc-muted">{line}</p> : null}
    </>
  );
  return (
    <div className="flex h-[61px] items-center gap-3 border-t border-dc-line px-5">
      {href ? (
        <Link href={href} className="min-w-0 flex-1 hover:underline">
          {text}
        </Link>
      ) : (
        <div className="min-w-0 flex-1">{text}</div>
      )}
      {children}
    </div>
  );
}

/** A "Details" panel (P1, C1): label left, value right, 41px rows ruled above; `after` closes the panel (C1's "Why they want a club"). */
export function Facts({ eyebrow = "Details", meta, rows, action, onAction, after }: { eyebrow?: string; meta?: React.ReactNode; rows: [React.ReactNode, React.ReactNode][]; action?: string; onAction?: () => void; after?: React.ReactNode }) {
  const shown = rows.filter(([, v]) => v !== null && v !== undefined && v !== "");
  return (
    <DcPanel>
      <PanelHead eyebrow={eyebrow} meta={meta} action={action} onAction={onAction} />
      <dl className="flex flex-col">
        {shown.map(([k, v], i) => (
          <div key={i} className="flex min-h-[41px] items-center gap-3 border-t border-dc-line px-5 py-2.5">
            <dt className="dc-body shrink-0 text-dc-text">{k}</dt>
            <dd className="dc-body-medium min-w-0 flex-1 text-right break-words text-dc-ink">{v}</dd>
          </div>
        ))}
      </dl>
      {after}
    </DcPanel>
  );
}

/** A panel of actions with an optional X1 reason line under them. */
export function ActionsPanel({ eyebrow, children, reason }: { eyebrow: string; children: React.ReactNode; reason?: React.ReactNode }) {
  return (
    <DcPanel>
      <DcPanelHeader eyebrow={eyebrow} />
      <div className="flex flex-wrap gap-2 px-5 py-4">{children}</div>
      {reason}
    </DcPanel>
  );
}

/**
 * The whole-record states: loading bones, "not found" for a 404, X2 for
 * anything else; the page only with data.
 */
export function DetailGate<T>({
  query,
  what,
  back,
  children,
}: {
  query: { data?: T | undefined; isError: boolean; error: unknown; isFetching: boolean; refetch: () => unknown };
  what: string;
  back: { href: string; label: string };
  children: (data: T) => React.ReactNode;
}) {
  if (query.data !== undefined) return <>{children(query.data)}</>;
  if (query.isError) {
    const missing = query.error instanceof ApiError && query.error.status === 404;
    return (
      <div className="flex flex-col gap-4">
        <Link href={back.href} className="dc-small-medium w-fit text-dc-link hover:underline">
          ← {back.label}
        </Link>
        <DcPanel>
          {missing ? (
            <p className="dc-body px-5 py-10 text-center text-dc-text">This {what.toLowerCase()} isn’t here any more. It may have been deleted.</p>
          ) : (
            <SectionError what={what} error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />
          )}
        </DcPanel>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <span className="block h-7 w-64 animate-pulse rounded-dc bg-dc-sunken" />
      <DcPanel>
        <SectionLoading rows={5} />
      </DcPanel>
    </div>
  );
}

/** A tab that is still today's screen inside the new frame (G49–G51 "keep, restyled"). */
export function LegacyTab({ children, note }: { children: React.ReactNode; note?: string }) {
  return (
    <div className="flex flex-col gap-2">
      {note ? <p className="dc-caption text-dc-muted">{note}</p> : null}
      <div className="rounded-dc-xl border border-dc-line bg-dc-bg p-4">{children}</div>
    </div>
  );
}

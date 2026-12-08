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
import { DcPanel, DcPanelHeader, DcTabs } from "@moa/dc";

import { SectionError, SectionLoading } from "./section";

export function DetailHeader({ back, title, tags, subtitle, actions }: { back?: { href: string; label: string }; title: React.ReactNode; tags?: React.ReactNode; subtitle?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <header className="flex flex-col gap-3">
      {back ? (
        <Link href={back.href} className="dc-small-medium w-fit text-dc-link hover:underline">
          ← {back.label}
        </Link>
      ) : null}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-2">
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
} as const;

export function DetailBanner({ tone, title, children, actions }: { tone: keyof typeof BANNER; title: React.ReactNode; children?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div role="status" className={cn("flex flex-col gap-2 rounded-dc-xl border px-5 py-3.5 sm:flex-row sm:items-center", BANNER[tone])}>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="dc-small-medium">{title}</p>
        {children ? <div className="dc-small opacity-90">{children}</div> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function KpiRow({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">{children}</div>;
}

/** The tab in the URL, kept to the known ones (unknown → the first). */
export function useDetailTab<T extends string>(tabs: readonly T[]): [T, (t: T) => void] {
  const params = useListParams({ pageSize: 25 });
  const raw = params.param("tab");
  const tab = (tabs as readonly string[]).includes(raw ?? "") ? (raw as T) : tabs[0]!;
  return [tab, (t: T) => params.setParam("tab", t === tabs[0] ? undefined : t)];
}

export function DetailTabs<T extends string>({ items, value, onChange, label }: { items: readonly { value: T; label: string; count?: number | null }[]; value: T; onChange: (t: T) => void; label: string }) {
  return (
    <div className="border-b border-dc-line">
      <DcTabs items={items} value={value} onChange={onChange} label={label} />
    </div>
  );
}

/** 686 + 360 at 1440; stacked below lg. */
export function TwoColumns({ main, side }: { main: React.ReactNode; side: React.ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-4 lg:flex-row">
      <div className="flex w-full min-w-0 flex-1 flex-col gap-4">{main}</div>
      <div className="flex w-full flex-col gap-4 lg:w-[360px] lg:shrink-0">{side}</div>
    </div>
  );
}

/** A "Details" panel: label / value pairs, a rule between rows. */
export function Facts({ eyebrow = "Details", rows, action, onAction }: { eyebrow?: string; rows: [React.ReactNode, React.ReactNode][]; action?: string; onAction?: () => void }) {
  const shown = rows.filter(([, v]) => v !== null && v !== undefined && v !== "");
  return (
    <DcPanel>
      <DcPanelHeader eyebrow={eyebrow} action={action} onAction={onAction} />
      <dl className="flex flex-col">
        {shown.map(([k, v], i) => (
          <div key={i} className="flex gap-3 border-t border-dc-line px-5 py-2.5 first:border-t-0">
            <dt className="dc-small w-32 shrink-0 text-dc-muted">{k}</dt>
            <dd className="dc-small min-w-0 flex-1 break-words text-dc-ink">{v}</dd>
          </div>
        ))}
      </dl>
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
      <div className="flex flex-col gap-4 p-6">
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
    <div className="flex flex-col gap-4 p-6">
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

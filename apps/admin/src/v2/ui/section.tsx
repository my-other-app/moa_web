"use client";

/**
 * X2 "a section couldn't load" (711:12307): one panel fails, the rest of the
 * page stays. The panel keeps its header; the body says what didn't load,
 * gives a reference the developers can find (the Sentry event, tagged
 * `ref`), and Try again refetches only that query.
 *
 * Rule (PARITY §5): a failed query never renders as empty or zero. Pages
 * pass the query to <Section> and get their render only with data.
 */

import * as React from "react";
import * as Sentry from "@sentry/nextjs";
import type { UseQueryResult } from "@tanstack/react-query";
import { cn } from "@moa/ui";
import { DcButton, DcPanel, DcPanelHeader, DcTag } from "@moa/dc";

/** "R-7F3K2": the first five characters of the event id, upper case; a local one when Sentry is off. */
export function referenceFor(eventId: string | undefined | null): string {
  const clean = (eventId ?? "").replace(/[^0-9a-f]/gi, "").toUpperCase();
  if (clean.length >= 5) return `R-${clean.slice(0, 5)}`;
  return `R-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
}

/** Reports the error once and returns its reference. */
export function useErrorReference(error: unknown): string | null {
  return React.useMemo(() => (error ? reportOnce(error) : null), [error]);
}

const reported = new WeakMap<object, string>();

/** One Sentry report per error object, however often it renders. */
function reportOnce(error: unknown): string {
  const known = typeof error === "object" && error ? reported.get(error) : undefined;
  if (known) return known;
  const r = referenceFor(Sentry.captureException(error));
  Sentry.setTag("ref", r);
  if (typeof error === "object" && error) reported.set(error, r);
  return r;
}

/** The body of a failed panel (X2's "error" frame: 20 padding, gap 10). */
export function SectionError({ what, error, onRetry, retrying, className }: { what: string; error: unknown; onRetry?: () => void; retrying?: boolean; className?: string }) {
  const ref = useErrorReference(error);
  return (
    <div role="alert" className={cn("flex flex-col items-start gap-2.5 p-5", className)}>
      <DcTag tone="bad">Couldn’t load</DcTag>
      <p className="dc-body text-dc-ink">{what} didn’t load. The rest of the page is fine.</p>
      {ref ? <p className="dc-caption text-dc-muted">If it keeps happening, share reference {ref} with the developers.</p> : null}
      {onRetry ? (
        <DcButton size="sm" onClick={onRetry} disabled={retrying}>
          {retrying ? "Trying…" : "Try again"}
        </DcButton>
      ) : null}
    </div>
  );
}

/** A loading body: bones the height of a few rows, never a zero. */
export function SectionLoading({ rows = 3 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex h-[61px] items-center gap-3 border-t border-dc-line px-5 first:border-t-0">
          <span className="block h-4 w-2/5 animate-pulse rounded-dc bg-dc-sunken" />
          <span className="flex-1" />
          <span className="block h-7 w-16 animate-pulse rounded-dc-img bg-dc-sunken" />
        </div>
      ))}
    </div>
  );
}

/**
 * A panel bound to one query: header always; then loading bones, the X2
 * error, or the content.
 */
export function Section<T>({
  eyebrow,
  meta,
  action,
  href,
  onAction,
  query,
  what,
  rows,
  className,
  children,
}: {
  eyebrow: string;
  meta?: React.ReactNode | ((data: T) => React.ReactNode);
  action?: string;
  href?: string;
  onAction?: () => void;
  query: Pick<UseQueryResult<T>, "data" | "error" | "isPending" | "isError" | "refetch" | "isFetching">;
  /** "The money summary": the subject of "… didn’t load". */
  what: string;
  rows?: number;
  className?: string;
  children: (data: T) => React.ReactNode;
}) {
  const ok = !query.isPending && !query.isError && query.data !== undefined;
  const shownMeta = ok && typeof meta === "function" ? (meta as (d: T) => React.ReactNode)(query.data as T) : typeof meta === "function" ? undefined : meta;
  return (
    <DcPanel className={className}>
      <DcPanelHeader eyebrow={eyebrow} meta={shownMeta} action={action} href={href} onAction={onAction} />
      {query.isError ? (
        <SectionError what={what} error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />
      ) : query.isPending ? (
        <SectionLoading rows={rows} />
      ) : (
        children(query.data as T)
      )}
    </DcPanel>
  );
}

/** One panel row (Figma "row": 20 sides, 12 tall padding, 12 gap, a rule above). */
export function SectionRow({ title, meta, children, className }: { title: React.ReactNode; meta?: React.ReactNode; children?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center gap-3 border-t border-dc-line px-5 py-3", className)}>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="dc-small-medium truncate text-dc-ink">{title}</p>
        {meta ? <p className="dc-caption truncate text-dc-muted">{meta}</p> : null}
      </div>
      {children}
    </div>
  );
}

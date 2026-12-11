"use client";

/** The frame every Closeout sub-page shares: crumbs, the event header, a title row. */

import * as React from "react";
import type { EventSummary } from "@moa/app-kit";

import type { EventDetail } from "@/features/events";

import { DcEventHeader, stageOf, useDcEvent, type StageKey } from "../event/event-frame";
import { V2 } from "../shell/nav";
import { useDcPage } from "../shell/dc-shell";
import { DcErrorState, DcSkeletonPage, useIsClient } from "@moa/dc";

export const OVERLAY = "dc border-dc-line bg-dc-bg text-dc-ink";
export const DANGER = "border-dc-bad-ink bg-dc-bad-ink text-white";
export const n = (v: number) => v.toLocaleString("en-IN");
export const plural = (k: number, one: string, many = `${one}s`) => (k === 1 ? one : many);
const INR = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
export const rupees = (v: number) => (v < 0 ? `−${INR.format(-v)}` : INR.format(v));

export type CloseoutCtx = { detail: EventDetail; summary: EventSummary | undefined; stage: StageKey; now: number };

/** `quiet` (default): the page has its own primary, so the header's action is outlined. Feedback and Money have none (Figma F9.5, F9.6). */
export function CloseoutFrame({ eventId, crumb, quiet = true, children }: { eventId: number; crumb: string; quiet?: boolean; children: (ctx: CloseoutCtx) => React.ReactNode }) {
  const { detail, summary } = useDcEvent(eventId);
  const client = useIsClient();
  const [now] = React.useState(() => Date.now());
  const d = detail.data;
  useDcPage({
    crumbs: [{ label: "Events", href: `${V2}/events` }, { label: d?.name ?? "Event", href: `${V2}/events/${eventId}` }, { label: crumb }],
    eventId,
  });
  if (detail.isError) return <DcErrorState onRetry={() => detail.refetch()} />;
  if (!d || !client) return <DcSkeletonPage />;
  const stage = stageOf(d, summary.data);
  return (
    <div className="flex flex-col gap-5">
      <DcEventHeader detail={d} summary={summary.data} stage={stage} now={now} quiet={quiet} />
      {children({ detail: d, summary: summary.data, stage, now })}
    </div>
  );
}

export function CloseoutTitle({ title, subtitle, actions }: { title: string; subtitle: React.ReactNode; actions?: React.ReactNode }) {
  return (
    // Figma Page Header: 50 tall, actions centred on the title block.
    <div className="flex min-h-[50px] flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-1">
        <h2 className="dc-title-l text-dc-ink">{title}</h2>
        <p className="dc-small text-dc-text">{subtitle}</p>
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

/** `roomy`: Figma's banner instance (14 inside, 2 between the lines), as F9.1 draws it (64 tall with the line). */
export function Note({ tone = "info", title, body, action, roomy }: { tone?: "info" | "warn" | "good" | "plain"; title: string; body?: React.ReactNode; action?: React.ReactNode; roomy?: boolean }) {
  const box = { info: "border-dc-info-line bg-dc-link-soft", warn: "border-dc-warn-line bg-dc-warn-bg", good: "border-dc-good-line bg-dc-good-bg", plain: "border-dc-line bg-dc-sunken" }[tone];
  return (
    <div className={`flex flex-wrap items-center justify-between gap-3 rounded-dc-lg border px-4 ${roomy ? "py-[13px]" : "py-3"} ${box}`}>
      <span className={`flex min-w-0 flex-1 basis-[240px] flex-col ${roomy ? "gap-0.5" : ""}`}>
        <span className="dc-small-medium text-dc-ink">{title}</span>
        {body ? <span className="dc-caption text-dc-text">{body}</span> : null}
      </span>
      {action}
    </div>
  );
}

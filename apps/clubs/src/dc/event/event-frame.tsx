"use client";

/**
 * What every event page shares (Figma "Event Header" + "Pipeline Stage"):
 * the event's stage, worked out once; a compact header with the poster, name,
 * one line of when/where, the stage badge, ONE stage-aware primary action and
 * the ⋯ menu; and the grey stage strip under it.
 *
 * Primary by stage — Draft: Publish · Published: Share event link ·
 * Live: Open door mode · Ended (O21): Finish closeout · Closed: Closeout report · Cancelled: Refunds and notices.
 */

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "@moa/ui";

import { useAccess } from "@/features/access";
import { useEventSummary, type EventSummary } from "@/features/console";
import { CancelEventDialog } from "@/features/event-cancel";
import { usePublishEvent } from "@/features/event-form";

import { DcPublishDialog } from "./flow-dialogs";
import { publicUrl, useEventDetail, type EventDetail } from "@/features/events";

import { V2 } from "../shell/nav";
import { DcEventMenu } from "../ui/event-menu";
import { DcButton, DcStatusBadge, DcTag, type EventStage, type TagTone } from "@moa/dc";
import { cn } from "@moa/ui";

export type StageKey = "draft" | "published" | "live" | "closed" | "cancelled";

const TZ_DEFAULT = "Asia/Kolkata";
const DAY = 86_400_000;

type StageSummary = Pick<EventSummary, "status" | "door_open"> & { stage?: string | null; ends_at?: string };

/**
 * O21 "Ended": the end has passed but closeout isn't done (status still
 * published or live, door shut). The server says so in `stage` (batch 3);
 * until that is deployed it is worked out from the summary's end.
 */
export function isEnded(detail: Pick<EventDetail, "status">, summary: StageSummary | undefined, now = Date.now()): boolean {
  if (summary?.stage) return summary.stage === "ended";
  const status = summary?.status ?? detail.status;
  if (status !== "published" && status !== "live") return false;
  if (summary?.door_open) return false;
  const end = summary?.ends_at ? Date.parse(summary.ends_at) : NaN;
  return Number.isFinite(end) && end < now;
}

/**
 * The stage the pages are drawn for: the server's status, with an open door
 * counting as live. An ended event (O21) is drawn after the event, like a
 * closed one; only the header tells the two apart.
 */
export function stageOf(detail: Pick<EventDetail, "status">, summary: StageSummary | undefined): StageKey {
  const status = summary?.status ?? detail.status;
  if (status === "cancelled") return "cancelled";
  if (status === "draft") return "draft";
  if (status === "closed" || status === "archived") return "closed";
  if (isEnded(detail, summary)) return "closed";
  if (status === "live" || summary?.door_open) return "live";
  return "published";
}

export function fmt(iso: string | null | undefined, tz: string, o: Intl.DateTimeFormatOptions): string {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleString("en-IN", { timeZone: tz, ...o });
}
/** "Sun 20 Dec" */
export const dayLabel = (iso: string | null | undefined, tz = TZ_DEFAULT) =>
  iso ? `${fmt(iso, tz, { weekday: "short" })} ${fmt(iso, tz, { day: "numeric" })} ${fmt(iso, tz, { month: "short" })}` : "";
/** "09:00" */
export const clock = (iso: string | null | undefined, tz = TZ_DEFAULT) => fmt(iso, tz, { hour: "2-digit", minute: "2-digit", hour12: false });

export function daysTo(iso: string | null | undefined, now: number): number | null {
  if (!iso) return null;
  const t = new Date(iso).getTime();
  return Number.isNaN(t) ? null : Math.ceil((t - now) / DAY);
}

function posterSrc(poster: EventDetail["poster"]): string | null {
  return poster?.thumbnail ?? poster?.medium ?? poster?.original ?? null;
}

/** The event's own data, shared by every event page (one request each, cached). */
export function useDcEvent(eventId: number) {
  const detail = useEventDetail(eventId);
  const summary = useEventSummary(eventId);
  return { detail, summary };
}

/* ── Event Header ─────────────────────────────────────────────────────── */

/**
 * `quiet`: the page has its own primary (Setup's Save, Closeout's Close the
 * event), so the header's action drops to the outlined button: one lime
 * primary per screen (Figma F8.2, F9.2).
 */
export function DcEventHeader({ detail, summary, stage, now, quiet }: { detail: EventDetail; summary: EventSummary | undefined; stage: StageKey; now: number; quiet?: boolean }) {
  const router = useRouter();
  const { can } = useAccess();
  const publish = usePublishEvent(detail.id);
  const [cancelOpen, setCancelOpen] = React.useState(false);
  const [publishOpen, setPublishOpen] = React.useState(false);
  const tz = summary?.timezone || TZ_DEFAULT;
  const start = summary?.starts_at ?? detail.event_datetime;
  const end = summary?.ends_at ?? null;
  const base = `${V2}/events/${detail.id}`;
  const cohost = detail.viewer_role === "cohost";

  const isToday = start ? dayLabel(start, tz) === dayLabel(new Date(now).toISOString(), tz) : false;
  const when = start ? `${stage === "cancelled" ? "Was " : ""}${isToday && stage !== "cancelled" ? "Today" : dayLabel(start, tz)}${stage !== "cancelled" ? ` · ${clock(start, tz)}${end ? `–${clock(end, tz)}` : ""}` : ""}` : "Date to be set";
  const place = detail.is_online ? "Online" : detail.location_name;
  const days = daysTo(start, now);
  // F9.2: in the last hour of a live event the line counts down to the end.
  const toEnd = end ? new Date(end).getTime() - now : null;
  const closesIn = toEnd !== null && toEnd > 0 && toEnd <= 3_600_000 ? Math.ceil(toEnd / 60_000) : null;
  const tail =
    stage === "draft"
      ? "not published yet"
      : stage === "live"
        ? closesIn !== null
          ? `doors close in ${closesIn} min`
          : summary?.door_open
            ? "door open"
            : "on now"
        : stage === "published"
          ? detail.published_at && dayLabel(detail.published_at, tz) === dayLabel(new Date(now).toISOString(), tz)
            ? "published today"
            : days !== null && days > 0
            ? `${days} ${days === 1 ? "day" : "days"} to go`
            : null
          : stage === "cancelled"
            ? "cancelled"
            : stage === "closed" && (detail.cohosts?.length ?? 0) > 0
            ? `with ${detail.cohosts!.map((c) => c.name).join(", ")}`
            : null;
  const ended = stage === "closed" && isEnded(detail, summary, now);
  // Figma F8.5/F10.5/F2.5 (badge Ended, closeout not done): "Sun 20 Dec · ended 18:20 · Technopark Phase 3 · 288 came".
  // A closed-out event keeps its times and co-hosts (F1.4, F4.4, F21.4).
  const endedAt = summary?.ended_at ?? end;
  const line = ended && start
    ? [dayLabel(start, tz), endedAt ? `ended ${clock(endedAt, tz)}` : null, place, summary ? `${summary.checked_in.toLocaleString("en-IN")} came` : null].filter(Boolean).join(" · ")
    : [when, place, tail].filter(Boolean).join(" · ");
  // F1.6: an event an integration made with a test key reads "Hidden" and offers a guest preview (waits on the API's `is_test`).
  const test = Boolean((detail as EventDetail & { is_test?: boolean | null }).is_test);
  const badge: EventStage = test ? "Test" : ended ? "Ended" : stage === "draft" ? "Draft" : stage === "live" ? "Live" : stage === "closed" ? "Closed" : stage === "cancelled" ? "Cancelled" : "Upcoming";
  const src = posterSrc(detail.poster);

  async function share() {
    try {
      await navigator.clipboard.writeText(publicUrl(detail));
      toast.success("Event link copied", { description: publicUrl(detail) });
    } catch {
      window.open(publicUrl(detail), "_blank", "noopener,noreferrer");
    }
  }

  const tone = quiet ? "secondary" : "accent";
  const primary = test ? (
    <DcButton tone="secondary" onClick={() => window.open(publicUrl(detail), "_blank", "noopener,noreferrer")}>
      Preview as a guest
    </DcButton>
  ) : stage === "draft" ? (
      can.edit_events && !cohost ? (
        <DcButton tone={tone} disabled={publish.isPending} onClick={() => setPublishOpen(true)}>
          {publish.isPending ? "Publishing…" : "Publish"}
        </DcButton>
      ) : null
    ) : stage === "published" ? (
      <DcButton tone={tone} onClick={share}>
        Share event link
      </DcButton>
    ) : stage === "live" ? (
      <DcButton tone={tone} href={`/gate/${detail.id}`}>
        Open door mode
      </DcButton>
    ) : ended ? (
      <DcButton tone={tone} href={`${base}/closeout`}>
        Finish closeout
      </DcButton>
    ) : stage === "closed" ? (
      <DcButton tone={tone} href={`${base}/closeout`}>
        Closeout report
      </DcButton>
    ) : (
      <DcButton tone={tone} href={`${base}/guests?view=refunds`}>
        Refunds and notices
      </DcButton>
    );

  return (
    <>
      <header className="flex flex-wrap items-center gap-x-3.5 gap-y-3 py-2.5">
        <span className="relative h-[52px] w-11 shrink-0 overflow-hidden rounded-dc bg-dc-hero">
          {src ? (
            // eslint-disable-next-line @next/next/no-img-element -- remote poster from the API, sized by the box
            <img src={src} alt="" className="size-full object-cover" />
          ) : (
            <span aria-hidden="true" className="absolute top-1/2 left-1/2 size-4 -translate-1/2 rounded-full bg-dc-accent" />
          )}
        </span>
        {/* Figma Event Header (210:828): the stage badge sits in the title row, then one action and ⋯. */}
        <div className="flex min-w-0 flex-1 basis-[240px] flex-col gap-1">
          <div className="flex min-w-0 items-center gap-2.5">
            <h1 className="dc-title-m min-w-0 flex-1 truncate text-dc-ink">{detail.name}</h1>
            <DcStatusBadge stage={badge} className="shrink-0" />
          </div>
          <p className="dc-small truncate text-dc-muted">{line}</p>
        </div>
        <div className="flex shrink-0 items-center gap-3.5 max-sm:w-full max-sm:justify-end">
          {primary}
          <DcEventMenu
            outline
            event={{ id: detail.id, name: detail.name, slug: detail.slug, event_datetime: detail.event_datetime, viewer_role: detail.viewer_role, club: detail.club, registration_count: summary?.registered, requests_pending: summary?.requests_pending }}
            onCancel={can.cancel_events && stage !== "cancelled" && stage !== "closed" ? () => setCancelOpen(true) : undefined}
            onDeleted={() => router.push(`${V2}/events`)}
          />
        </div>
      </header>
      <div aria-hidden="true" className="h-px w-full bg-dc-line" />
      {cohost ? (
        <div className="rounded-dc-lg border border-dc-info-line bg-dc-link-soft px-4 py-3">
          <p className="dc-small-medium text-dc-ink">You’re a co-host{detail.club?.name ? ` · ${detail.club.name} hosts this event` : ""}</p>
          <p className="dc-caption text-dc-text">You can work on everything here except refunds, cancelling, deleting or duplicating it, clearing its guest data now and who co-hosts. Those stay with the host.</p>
        </div>
      ) : null}
      {publishOpen ? <DcPublishDialog detail={detail} onClose={() => setPublishOpen(false)} /> : null}
      {cancelOpen ? <CancelEventDialog eventId={detail.id} eventName={detail.name} open={cancelOpen} onOpenChange={setCancelOpen} /> : null}
    </>
  );
}

/* ── Pipeline Stage strip ─────────────────────────────────────────────── */

export function DcStageStrip({ tone, tag, text, right, className }: { tone: TagTone; tag: string; text: React.ReactNode; right?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex min-h-[52px] w-full flex-wrap items-center gap-x-3 gap-y-1.5 rounded-dc-lg bg-dc-sunken px-4 py-3", className)}>
      <DcTag tone={tone}>{tag}</DcTag>
      <p className="dc-small min-w-0 flex-1 basis-[220px] text-dc-text">{text}</p>
      {right ? <p className="dc-small-medium shrink-0 whitespace-nowrap text-dc-ink">{right}</p> : null}
    </div>
  );
}

/** A warning band (clock notices, the test-event band): amber, title + body + one action. */
export function DcNoticeBand({ title, body, action, tone = "warn", className }: { title: string; body: React.ReactNode; action?: React.ReactNode; tone?: "warn" | "bad"; className?: string }) {
  return (
    <div className={cn("flex w-full flex-col gap-3 rounded-dc-lg border px-4 py-3.5 sm:flex-row sm:items-center", tone === "bad" ? "border-dc-bad-line bg-dc-bad-bg" : "border-dc-warn-line bg-dc-warn-bg", className)}>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="dc-small-medium text-dc-ink">{title}</p>
        <p className="dc-caption text-dc-text">{body}</p>
      </div>
      {action}
    </div>
  );
}

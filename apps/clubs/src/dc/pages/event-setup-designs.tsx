"use client";

/**
 * Setup › Designs & look (Figma F16.1).
 *
 * The ticket, ID card, certificate and programme this event uses, each with
 * where it comes from: the club's design, this event's own copy, or the
 * starter because nothing is saved yet. Editing opens the current designer
 * (the canvas and the 35 ready designs are not redrawn here; PARITY G48).
 *
 * The per-audience variants (speakers, staff) live in the designer too; this
 * page shows what "Everyone" gets.
 */

import * as React from "react";
import Image from "next/image";

import { useAgenda } from "@/features/agenda";
import { thumbnailOf, useLayout, type DesignKind, type LayerDesign } from "@/features/designer";
import type { EventDetail } from "@/features/events";

import { DcEventHeader, stageOf, useDcEvent } from "../event/event-frame";
import { V2 } from "../shell/nav";
import { useDcPage } from "../shell/dc-shell";
import { DcButton, DcPanel, DcTag, type TagTone } from "../ui/primitives";
import { DcErrorState, DcSkeletonPage } from "../ui/states";
import { useIsClient } from "../ui/use-client";

type Kind = Exclude<DesignKind, "poster">;
const KINDS: { kind: Kind; label: string; use: string }[] = [
  { kind: "ticket", label: "Ticket", use: "Sent with every ticket email and shown in the app." },
  { kind: "badge", label: "ID card", use: "Printed at check-in and from Guests › ID cards." },
  { kind: "certificate", label: "Certificate", use: "Sent to everyone who came, and checkable online." },
  { kind: "agenda", label: "Programme", use: "The kiosk screen and the A4 download." },
];

export function DcEventSetupDesigns({ eventId }: { eventId: number }) {
  const { detail, summary } = useDcEvent(eventId);
  const client = useIsClient();
  const [now] = React.useState(() => Date.now());
  const d = detail.data;
  useDcPage({
    crumbs: [{ label: "Events", href: `${V2}/events` }, { label: d?.name ?? "Event", href: `${V2}/events/${eventId}` }, { label: "Designs & look" }],
    eventId,
  });
  if (detail.isError) return <DcErrorState onRetry={() => detail.refetch()} />;
  if (!d || !client) return <DcSkeletonPage />;
  const stage = stageOf(d, summary.data);
  return (
    <div className="flex flex-col gap-5">
      <DcEventHeader detail={d} summary={summary.data} stage={stage} now={now} />
      <div className="flex flex-col gap-1">
        <h2 className="dc-title-l text-dc-ink">Designs &amp; look</h2>
        <p className="dc-small text-dc-text">The ticket, ID card, certificate and programme this event uses</p>
      </div>
      <div className="flex flex-col gap-0.5 rounded-dc-lg border border-dc-info-line bg-dc-link-soft px-4 py-3.5">
        <p className="dc-small-medium text-dc-ink">Editing here makes this event&apos;s own copy</p>
        <p className="dc-caption text-dc-text">
          Other events keep the club&apos;s. Colours and the logo come from the club&apos;s profile; club-wide designs are in{" "}
          <a href="/templates" className="text-dc-link hover:underline">
            Templates
          </a>
          .
        </p>
      </div>
      <div className="flex flex-col gap-4">
        {KINDS.map((k) => (
          <DesignCard key={k.kind} detail={d} {...k} />
        ))}
      </div>
    </div>
  );
}

function sourceOf(l: LayerDesign): { tag: string; tone: TagTone; line: string } {
  if (l.fromStarter) return { tag: "Starter — not saved", tone: "warn", line: "Nothing is saved for the club or this event yet, so it uses the starter." };
  if (l.isOwn) return { tag: "This event's own", tone: "good", line: "Edited for this event. Other events keep the club's." };
  return { tag: "Club's design", tone: "neutral", line: "" };
}

function DesignCard({ detail, kind, label, use }: { detail: EventDetail; kind: Kind; label: string; use: string }) {
  const layout = useLayout({ kind: "event", eventId: detail.id }, kind, "event_default");
  const href = `/events/${detail.id}/design?kind=${kind}`;
  const l = layout.data;
  const choice = l ? (l.active === "preset" ? (l.preset ?? l.presetDefault) : null) : null;
  const info = choice ? l?.catalogue.find((c) => c.id === choice.id) : undefined;
  const thumb = info ? thumbnailOf(info) : null;
  const name = l ? (info ? info.name : l.fromStarter ? "Starter layout" : "Custom design") : "";
  const src = l ? sourceOf(l) : null;
  const line = src?.line ? `${use} ${src.line}` : use;

  return (
    <DcPanel className="grid gap-5 p-5 md:grid-cols-[320px_minmax(0,1fr)]">
      <a href={href} className="relative grid aspect-[16/10] place-items-center overflow-hidden rounded-dc-lg bg-dc-sunken" aria-label={`Edit the ${label.toLowerCase()}`}>
        {thumb ? (
          <Image src={thumb} alt="" fill sizes="320px" className="object-contain p-4" unoptimized />
        ) : (
          <span className="flex w-[78%] flex-col gap-1.5 rounded-dc border border-dc-line bg-dc-bg p-3 text-left shadow-sm">
            <span className="dc-mono rounded-[3px] px-2 py-1 text-[11px] tracking-[0.12em] text-white uppercase" style={{ background: l?.brand.primary ?? "#0f766e" }}>{detail.name.slice(0, 22)}</span>
            <span className="dc-small text-dc-ink">{label === "Programme" ? "09:00 Doors · 09:30 Keynote" : "Guest name"}</span>
            <span className="dc-caption text-dc-text">{l?.brand.orgName || "Your club"}</span>
            <span className="size-6 bg-dc-ink" aria-hidden="true" />
          </span>
        )}
      </a>
      <div className="flex min-w-0 flex-col gap-3 py-1">
        <div className="flex flex-wrap items-start gap-3">
          <span className="dc-eyebrow min-w-0 flex-1 pt-1 text-dc-muted">{label}</span>
          {src ? (
            <DcTag tone={src.tone} dot={src.tone !== "neutral"}>
              {src.tag}
            </DcTag>
          ) : null}
        </div>
        {layout.isError ? (
          <p className="dc-small text-dc-text">Couldn&apos;t read this design. Open the designer to check it.</p>
        ) : (
          <>
            <p className="dc-body-medium text-dc-ink">
              {name || "…"}
              {l && l.version > 0 ? <span className="text-dc-muted"> · v{l.version}</span> : null}
            </p>
            <p className="dc-small text-dc-text">
              {line}
              {kind === "agenda" ? <Sessions eventId={detail.id} /> : null}
            </p>
          </>
        )}
        <div className="flex flex-wrap gap-2 pt-1">
          <DcButton href={href}>{l?.fromStarter ? "Choose a design" : l?.isOwn ? "Edit" : "Edit for this event"}</DcButton>
        </div>
      </div>
    </DcPanel>
  );
}

/** " Sessions come from Agenda (6)." — the programme draws the event's own running order. */
function Sessions({ eventId }: { eventId: number }) {
  const agenda = useAgenda(eventId);
  if (!agenda.data) return null;
  return (
    <>
      {" "}Sessions come from{" "}
      <a href={`${V2}/events/${eventId}/setup/agenda`} className="text-dc-link hover:underline">
        Agenda ({agenda.data.items.length})
      </a>
      .
    </>
  );
}

"use client";

/**
 * Switch event from the breadcrumb (Figma F30.2): the event's crumb opens a
 * list of the club's events — search, status, "you are here" — and All
 * events. Switching club stays in the sidebar's club switcher.
 */

import * as React from "react";
import Link from "next/link";
import { ChevronDownIcon } from "lucide-react";
import { cn, Popover, PopoverContent, PopoverTrigger } from "@moa/ui";

import { useClubEvents, type ClubEvent } from "@/features/events";

import { DcTag, type TagTone } from "../ui/primitives";
import { V2 } from "./nav";

const dayFmt = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short" });
const STATUS: Partial<Record<ClubEvent["status"], [string, TagTone]>> = {
  draft: ["Draft", "neutral"],
  published: ["Upcoming", "info"],
  live: ["Live", "bad"],
  closed: ["Closed", "warn"],
  archived: ["Closed", "warn"],
  cancelled: ["Cancelled", "neutral"],
};

export function DcEventJump({ label, eventId }: { label: string; eventId: string }) {
  const [open, setOpen] = React.useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className="dc-body flex min-w-0 items-center gap-1 rounded-dc-img text-dc-text hover:text-dc-ink focus-visible:outline-2 focus-visible:outline-dc-link">
        <span className="truncate">{label}</span>
        <ChevronDownIcon className="size-3.5 shrink-0 text-dc-muted" strokeWidth={1.75} aria-hidden="true" />
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={10} className="dc w-[min(360px,calc(100vw-24px))] rounded-dc-xl border border-dc-line bg-dc-bg p-0 text-dc-ink shadow-lg">
        {open ? <List eventId={Number(eventId)} onPick={() => setOpen(false)} /> : null}
      </PopoverContent>
    </Popover>
  );
}

function List({ eventId, onPick }: { eventId: number; onPick: () => void }) {
  const [text, setText] = React.useState("");
  const [q, setQ] = React.useState("");
  React.useEffect(() => {
    const t = setTimeout(() => setQ(text.trim()), 200);
    return () => clearTimeout(t);
  }, [text]);
  const events = useClubEvents({ search: q || undefined, scope: "all", sort: "latest", offset: 0, limit: 8 });
  const rows = events.data?.items ?? [];
  return (
    <>
      <input autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="Jump to an event…" aria-label="Jump to an event" className="dc-small w-full border-b border-dc-line bg-transparent px-4 py-3 text-dc-ink outline-none placeholder:text-dc-muted" />
      <ul className="max-h-[340px] overflow-y-auto py-1">
        {rows.map((e) => {
          const here = e.id === eventId;
          const [tag, tone] = STATUS[e.status] ?? ["", "neutral"];
          const when = e.event_datetime ? dayFmt.format(new Date(e.event_datetime)) : "No date yet";
          return (
            <li key={e.id}>
              <Link href={`${V2}/events/${e.id}`} onClick={onPick} aria-current={here ? "page" : undefined} className={cn("flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-dc-subtle", here && "bg-dc-accent-soft")}>
                <span className="flex min-w-0 flex-col">
                  <span className="dc-small-medium truncate text-dc-ink">{e.name}</span>
                  <span className="dc-caption truncate text-dc-text">
                    {when}
                    {here ? " · you are here" : e.registration_count ? ` · ${e.registration_count.toLocaleString("en-IN")} signed up` : ""}
                  </span>
                </span>
                {tag ? (
                  <DcTag tone={tone} size="sm" dot={tone === "bad"}>
                    {tag}
                  </DcTag>
                ) : null}
              </Link>
            </li>
          );
        })}
        {!events.isPending && !rows.length ? <li className="dc-small px-4 py-3 text-dc-muted">No events match.</li> : null}
      </ul>
      <Link href={`${V2}/events`} onClick={onPick} className="dc-small-medium block border-t border-dc-line px-4 py-3 text-dc-link hover:underline">
        All events ›
      </Link>
    </>
  );
}

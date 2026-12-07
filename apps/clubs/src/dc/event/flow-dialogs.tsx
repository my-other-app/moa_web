"use client";

/**
 * The event flows as the redesign draws them (Figma F22.4, F22.6, F22.7):
 * publish (a check of what's ready, then publish), duplicate (a new draft,
 * what comes along), reopen closeout (what reopening does and doesn't do).
 *
 * Cancel (F22.5) keeps the current dialog until refunds are signed off
 * (PARITY G130). Not in the product (G127–G129): who can find it, telling
 * followers on publish, scheduling a publish, a ticket-types copy.
 */

import * as React from "react";
import { useRouter } from "next/navigation";
import { cn, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, toast } from "@moa/ui";

import { useUpdateCloseoutSettings } from "@/features/closeout";
import { usePublishEvent, useDuplicateEvent } from "@/features/event-form";
import type { EventDetail } from "@/features/events";

import { V2 } from "../shell/nav";
import { DcField, DcSwitch, dcInput } from "../ui/form";
import { DcButton, DcTag } from "../ui/primitives";
import { dayLabel } from "./event-frame";

export const DIALOG = "dc border-dc-line bg-dc-bg p-0 text-dc-ink gap-0 overflow-hidden";
const pad = (v: number) => String(v).padStart(2, "0");
const n = (v: number) => v.toLocaleString("en-IN");

function Head({ title, body }: { title: string; body: React.ReactNode }) {
  return (
    <DialogHeader className="gap-1 px-6 pt-6 pb-4 text-left">
      <DialogTitle className="dc-title-m text-dc-ink">{title}</DialogTitle>
      <DialogDescription className="dc-small text-dc-text">{body}</DialogDescription>
    </DialogHeader>
  );
}

function Line({ title, body, right }: { title: string; body?: React.ReactNode; right?: React.ReactNode }) {
  return (
    <li className="flex items-center justify-between gap-4 border-t border-dc-line px-6 py-3">
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="dc-small-medium text-dc-ink">{title}</span>
        {body ? <span className="dc-caption text-dc-text">{body}</span> : null}
      </span>
      {right ? <span className="flex shrink-0 items-center gap-2">{right}</span> : null}
    </li>
  );
}

function Foot({ note, children }: { note: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dc-line px-6 py-4">
      <span className="dc-caption text-dc-muted">{note}</span>
      <span className="flex items-center gap-2">{children}</span>
    </div>
  );
}

/* ── F22.4 Publish ────────────────────────────────────────────────────── */

export function DcPublishDialog({ detail, onClose }: { detail: EventDetail; onClose: () => void }) {
  const publish = usePublishEvent(detail.id);
  const setup = `${V2}/events/${detail.id}/setup`;
  const when = detail.event_datetime ? `${dayLabel(detail.event_datetime)} · ${new Date(detail.event_datetime).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false })}` : null;
  const place = detail.is_online ? "Online" : detail.location_name;
  const rows = [
    { key: "where", title: "Date and venue", body: [when ?? "No date yet", place ?? "No venue yet"].join(" · "), ok: Boolean(when && place), href: setup, required: true },
    {
      key: "tickets",
      title: "Tickets",
      body: [detail.max_participants ? `${n(detail.max_participants)} places` : "No limit on places", detail.has_fee ? `₹${n(detail.reg_fee ?? 0)}` : "free"].join(" · "),
      ok: true,
      href: `${setup}/tickets`,
    },
    { key: "form", title: "Sign-up form", body: detail.requires_approval ? "You review each sign-up" : "Tickets go out as people sign up", ok: true, href: `${setup}/form` },
    { key: "poster", title: "Poster", body: detail.poster ? "Added" : "Optional — a plain card shows until you add one", ok: Boolean(detail.poster), href: `${setup}/designs`, optional: true },
  ];
  const blocked = rows.some((r) => r.required && !r.ok);
  return (
    <Dialog open onOpenChange={(o) => !o && !publish.isPending && onClose()}>
      <DialogContent className={cn(DIALOG, "sm:max-w-[580px]")}>
        <Head title="Publish the event?" body="People can find it and sign up as soon as it’s published." />
        <ul>
          {rows.map((r) => (
            <Line
              key={r.key}
              title={r.title}
              body={r.body}
              right={
                <>
                  <DcTag tone={r.ok ? "good" : r.optional ? "warn" : "bad"} size="sm">
                    {r.ok ? "Ready" : "Missing"}
                  </DcTag>
                  {!r.ok ? (
                    <DcButton size="sm" href={r.href}>
                      {r.optional ? "Add" : "Fix"}
                    </DcButton>
                  ) : null}
                </>
              }
            />
          ))}
        </ul>
        <Foot note="You can unpublish any time">
          <DcButton tone="ghost" onClick={onClose} disabled={publish.isPending}>
            Not yet
          </DcButton>
          <DcButton tone="accent" disabled={blocked || publish.isPending} onClick={() => publish.mutate(undefined, { onSuccess: onClose })}>
            {publish.isPending ? "Publishing…" : "Publish now"}
          </DcButton>
        </Foot>
      </DialogContent>
    </Dialog>
  );
}

/* ── F22.6 Duplicate ──────────────────────────────────────────────────── */

const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function DcDuplicateDialog({ event, onClose }: { event: { id: number; name: string; event_datetime?: string | null }; onClose: () => void }) {
  const router = useRouter();
  const duplicate = useDuplicateEvent(event.id);
  const was = event.event_datetime ? new Date(event.event_datetime) : null;
  const [name, setName] = React.useState(`${event.name} (copy)`);
  const [date, setDate] = React.useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return isoDay(d);
  });
  const [time, setTime] = React.useState(was ? `${pad(was.getHours())}:${pad(was.getMinutes())}` : "10:00");
  const [copy, setCopy] = React.useState({ copy_merch: true, copy_doors: true, copy_team: false, copy_agenda: false });
  const ok = name.trim().length >= 3 && date && time;
  const go = () =>
    duplicate.mutate({ name: name.trim(), event_datetime: new Date(`${date}T${time}`).toISOString(), ...copy }, { onSuccess: (made) => (onClose(), router.push(`${V2}/events/${made.id}`)) });
  const toggles: [keyof typeof copy, string, string][] = [
    ["copy_doors", "Door and card rules", "Who gets in where, and what their card says"],
    ["copy_merch", "Merch and swag", "The same items, counts start again"],
    ["copy_team", "Team and roles", "Volunteers and door staff are asked again"],
    ["copy_agenda", "Agenda", "Times move with the new date"],
  ];
  return (
    <Dialog open onOpenChange={(o) => !o && !duplicate.isPending && onClose()}>
      <DialogContent className={cn(DIALOG, "sm:max-w-[580px]")}>
        <Head title="Duplicate this event" body="Makes a new draft. Guests, answers and money are never copied." />
        <div className="grid gap-3 px-6 pb-4 sm:grid-cols-[1fr_150px_132px]">
          <DcField label="Name" htmlFor="dup-name">
            <input id="dup-name" value={name} onChange={(e) => setName(e.target.value)} className={dcInput} maxLength={100} />
          </DcField>
          <DcField label="Date" htmlFor="dup-date">
            <input id="dup-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className={dcInput} />
          </DcField>
          <DcField label="Starts" htmlFor="dup-time">
            <input id="dup-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} className={dcInput} />
          </DcField>
        </div>
        <p className="dc-eyebrow border-t border-dc-line px-6 py-2.5 text-dc-muted">Bring along</p>
        <ul>
          <Line title="Price, places, sign-up form and settings" body="Designs, emails and ID cards too" right={<DcTag tone="neutral" dot={false} size="sm">Always</DcTag>} />
          {toggles.map(([k, title, body]) => (
            <Line key={k} title={title} body={body} right={<DcSwitch on={copy[k]} onChange={(v) => setCopy((c) => ({ ...c, [k]: v }))} label={title} />} />
          ))}
          <Line title="Guests and their answers" body="Never copied, nor the venue" right={<DcTag tone="neutral" dot={false} size="sm">Locked</DcTag>} />
        </ul>
        <Foot note="Opens as a draft">
          <DcButton tone="ghost" onClick={onClose} disabled={duplicate.isPending}>
            Cancel
          </DcButton>
          <DcButton tone="accent" disabled={!ok || duplicate.isPending} onClick={go}>
            {duplicate.isPending ? "Duplicating…" : "Duplicate as draft"}
          </DcButton>
        </Foot>
      </DialogContent>
    </Dialog>
  );
}

/* ── F22.7 Reopen closeout ────────────────────────────────────────────── */

export function DcReopenDialog({ eventId, clearOn, onClose }: { eventId: number; clearOn: string | null; onClose: () => void }) {
  const update = useUpdateCloseoutSettings(eventId);
  return (
    <Dialog open onOpenChange={(o) => !o && !update.isPending && onClose()}>
      <DialogContent className={cn(DIALOG, "sm:max-w-[480px]")}>
        <Head title="Reopen closeout?" body="The event moves back to Live, so the closeout pages can change again: certificates, results, money and guest data." />
        <ul>
          <Line title="Guests aren’t told" body="Nothing is sent when you reopen" />
          <Line title="It stays Live until you close it" body="The status no longer moves by itself; close it again from the checklist" />
          {clearOn ? <Line title={`Personal details still clear on ${clearOn}`} body="Unless you change it in Guest data" /> : null}
        </ul>
        <Foot note="Close it again from the checklist">
          <DcButton tone="ghost" onClick={onClose} disabled={update.isPending}>
            Cancel
          </DcButton>
          <DcButton tone="accent" disabled={update.isPending} onClick={() => update.mutate({ status: "live" }, { onSuccess: () => (toast.success("Moved back to Live"), onClose()) })}>
            {update.isPending ? "Reopening…" : "Reopen"}
          </DcButton>
        </Foot>
      </DialogContent>
    </Dialog>
  );
}

"use client";

/**
 * Event day › Door (Figma F5.1, F5.2, F5.4).
 *
 * One page that follows the event:
 * - before (F5.1): the doors and their gate links, how the door behaves
 *   (opens and shuts itself / always open / shut, the desk and phone-number
 *   switches) and the volunteers with their door and duties;
 * - live (F5.2): who's in, the pace, who's still to come, walk-ups, arrivals
 *   per 15 minutes, the load on each door, and every admission (with undo);
 * - after (F5.4): the door report: came, first in, the busiest quarter hour,
 *   no-shows, arrivals through the day and who ran the door.
 * Door mode on a phone (F5.3) is the gate screen at /gate/{id}.
 *
 * On the team, gate-settings and check-in APIs and the event summary. Not in
 * the product (PARITY G91–G92, D14–D15): a scanner test and leaving test
 * scans out, a logged "let in again", an opening time of the door's own, when
 * a volunteer was invited.
 */

import * as React from "react";
import Link from "next/link";
import { DownloadIcon, MoreHorizontalIcon, ScanLineIcon } from "lucide-react";
import { downloadCsv, fetchAllPages, timestampedName, toCsv, type CsvColumn, type EventSummary } from "@moa/app-kit";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  cn,
  toast,
} from "@moa/ui";

import { useAccess } from "@/features/access";
import {
  DOOR_KIND_META,
  GateLinkDialog,
  PURPOSE_META,
  VIA_LABEL,
  fetchCheckInLog,
  isEntrance,
  useCheckInLog,
  useCreateDoor,
  useDeleteDoor,
  useRevokeGateLink,
  useTeam,
  useUndoCheckIn,
  useUpdateGateSettings,
  type CheckInRow,
  type Door,
  type DoorKind,
  type GateSettings,
  type Team,
} from "@/features/doors";
import { useTemplates } from "@/features/emails";
import type { EventDetail } from "@/features/events";

import { DcEventHeader, stageOf, useDcEvent, type StageKey } from "../event/event-frame";
import { V2 } from "../shell/nav";
import { useDcPage } from "../shell/dc-shell";
import { DcBarRow, DcBars, DcSegmented, DcChoiceCard, DcSwitch, dcInput, DcAvatar, DcButton, DcKpiCard, DcPanel, DcPanelHeader, DcSelect, DcTag, DcErrorState, DcSkeletonPage, useIsClient } from "@moa/dc";

const n = (v: number) => v.toLocaleString("en-IN");
const QUARTER = 15 * 60_000;
/** O14: the door opens this many minutes before the start unless the event sets its own. */
const OPEN_BEFORE_DEFAULT = 30;
const DANGER = "border-dc-bad-ink bg-dc-bad-ink text-white";
const OVERLAY = "dc border-dc-line bg-dc-bg text-dc-ink";

/** Times in the event's own zone. */
function clocks(tz: string) {
  const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: tz });
  const dayTime = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: tz });
  return { time: (v: string | number | Date) => time.format(new Date(v)), dayTime: (v: string | number | Date) => dayTime.format(new Date(v)) };
}
const short = (name: string | null | undefined) => {
  const [first, last] = (name ?? "").trim().split(/\s+/);
  return first ? (last ? `${first} ${last[0]}.` : first) : "Someone";
};
/** F5.1: "Invited 2 days ago" when the server says when; else "Invited". */
const invitedText = (iso: string | null | undefined) => {
  if (!iso) return "Invited";
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  return days <= 0 ? "Invited today" : days === 1 ? "Invited yesterday" : `Invited ${days} days ago`;
};
const initials = (name: string | null | undefined) =>
  (name ?? "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("") || "?";

export function DcEventDoor({ eventId }: { eventId: number }) {
  const { detail, summary } = useDcEvent(eventId);
  const client = useIsClient();
  const [now] = React.useState(() => Date.now());
  const d = detail.data;
  const stage = d ? stageOf(d, summary.data) : null;
  useDcPage({
    crumbs: [{ label: "Events", href: `${V2}/events` }, { label: d?.name ?? "Event", href: `${V2}/events/${eventId}` }, { label: stage === "closed" ? "Door report" : "Door" }],
    eventId,
  });
  if (detail.isError) return <DcErrorState onRetry={() => detail.refetch()} />;
  if (!d || !client || !stage) return <DcSkeletonPage />;
  return (
    <div className="flex flex-col gap-5">
      <DcEventHeader detail={d} summary={summary.data} stage={stage} now={now} />
      <Body detail={d} summary={summary.data} stage={stage} now={now} />
    </div>
  );
}

function Body({ detail: d, summary: s, stage, now }: { detail: EventDetail; summary: EventSummary | undefined; stage: StageKey; now: number }) {
  const team = useTeam(d.id);
  if (team.isError) return <DcErrorState onRetry={() => team.refetch()} />;
  if (!team.data || !s) return <div className="h-64 animate-pulse rounded-dc-xl bg-dc-sunken" />;
  if (stage === "live") return <DoorLive eventId={d.id} s={s} team={team.data} now={now} />;
  if (stage === "closed" || stage === "cancelled") return <DoorReport eventId={d.id} s={s} team={team.data} />;
  return <DoorSetup eventId={d.id} s={s} team={team.data} />;
}

function Title({ title, subtitle, action }: { title: string; subtitle: React.ReactNode; action?: React.ReactNode }) {
  return (
    // Figma F5.x: the action sits centred on the title block.
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-1">
        <h2 className="dc-title-l text-dc-ink">{title}</h2>
        <p className="dc-small text-dc-text">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}

/* ── Before: set the door up (F5.1) ───────────────────────────────────── */

function DoorSetup({ eventId, s, team }: { eventId: number; s: EventSummary; team: Team }) {
  const { can } = useAccess();
  const edit = Boolean(can.edit_events);
  const { time } = clocks(s.timezone);
  const st = team.settings;
  const entrances = team.doors.filter((x) => isEntrance(x) && x.active).length;
  const approved = team.volunteers.filter((v) => v.is_approved).length;
  const opens = new Date(s.starts_at).getTime() - (st.open_before_minutes ?? OPEN_BEFORE_DEFAULT) * 60_000;
  const shuts = new Date(s.ends_at).getTime() + st.close_after_minutes * 60_000;
  const state =
    st.door_mode === "closed" ? "Shut — nobody is admitted" : st.door_mode === "open" ? "Open to anyone with a ticket" : `Shut until the morning · opens itself ${weekday(opens, s.timezone)} ${time(opens)}`;
  return (
    <div className="flex flex-col gap-5">
      <Title
        title="Door"
        subtitle={`${state} · ${n(entrances)} ${entrances === 1 ? "door" : "doors"} · ${n(approved)} of ${n(team.volunteers.length)} volunteers confirmed${s.test_scans?.count ? ` · ${n(s.test_scans.count)} test ${s.test_scans.count === 1 ? "scan" : "scans"}, nobody let in` : ""}`}
        action={<DcButton href={`/gate/${eventId}?test=1`} size="sm" className="h-9" icon={ScanLineIcon}>Test the scanner</DcButton>}
      />
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <DoorsPanel eventId={eventId} team={team} edit={edit} />
        <Behaviour eventId={eventId} settings={st} edit={edit} window={`${time(opens)} → ${time(shuts)}`} />
      </div>
      <Volunteers eventId={eventId} team={team} />
    </div>
  );
}

function DoorsPanel({ eventId, team, edit }: { eventId: number; team: Team; edit: boolean }) {
  const [linkFor, setLinkFor] = React.useState<Door | null>(null);
  const [adding, setAdding] = React.useState(false);
  const [removing, setRemoving] = React.useState<Door | null>(null);
  const revoke = useRevokeGateLink(eventId);
  const doors = team.doors.filter((x) => x.active);
  return (
    <DcPanel className="overflow-hidden">
      <DcPanelHeader
        eyebrow="Doors"
        meta={`${n(doors.filter(isEntrance).length)} entrances`}
        action={edit ? "Add a door" : undefined}
        onAction={() => setAdding(true)}
      />
      {doors.length ? (
        <ul className="divide-y divide-dc-line">
          {doors.map((x) => {
            const who = x.purpose ? "admits nobody" : x.volunteers.length ? x.volunteers.map((v) => short(v.name)).join(", ") : "nobody yet";
            const link = x.link ? (x.link.expired ? { tone: "bad" as const, word: "Link expired" } : { tone: "info" as const, word: "Gate link ready" }) : { tone: "warn" as const, word: "No link" };
            return (
              <li key={x.id} className="grid grid-cols-[minmax(0,1fr)_32px] items-center gap-x-3 gap-y-2 px-5 py-3.5 md:min-h-[61px] md:grid-cols-[minmax(0,1fr)_130px_62px_150px_32px] md:gap-x-3.5 md:py-[12px] md:first:min-h-[62px]">
                <span className="dc-small-medium min-w-0 truncate text-dc-ink">{x.name}</span>
                <span className="max-md:col-start-1 max-md:row-start-2 max-md:flex max-md:flex-wrap max-md:items-center max-md:gap-2">
                  <DcTag tone="neutral" dot={false}>
                    {x.purpose === "station" ? "Quest station" : x.purpose ? PURPOSE_META[x.purpose].label : DOOR_KIND_META[x.kind].label}
                  </DcTag>
                  <span className="md:hidden">
                    <DcTag tone={link.tone}>{link.word}</DcTag>
                  </span>
                </span>
                <span className="dc-small text-dc-text max-md:col-start-1 max-md:row-start-3">{who}</span>
                <span className="max-md:hidden">
                  <DcTag tone={link.tone}>{link.word}</DcTag>
                </span>
                {edit ? (
                  <RowMenu
                    label={x.name}
                    items={[
                      { label: x.link && !x.link.expired ? "New gate link…" : "Make a gate link…", onSelect: () => setLinkFor(x) },
                      ...(x.link && !x.link.expired ? [{ label: "Turn the link off", onSelect: () => revoke.mutate(x.id, { onSuccess: () => toast.success(`${x.name}'s link is off`) }) }] : []),
                      { label: "Remove door", onSelect: () => setRemoving(x), danger: true },
                    ]}
                  />
                ) : (
                  <span />
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="dc-small px-5 py-6 text-dc-muted">No doors yet. Add the entrance volunteers will scan at.</p>
      )}
      <GateLinkDialog eventId={eventId} door={linkFor} onClose={() => setLinkFor(null)} className={OVERLAY} />
      {adding ? <AddDoor eventId={eventId} onClose={() => setAdding(false)} /> : null}
      {removing ? <RemoveDoor eventId={eventId} door={removing} onClose={() => setRemoving(null)} /> : null}
    </DcPanel>
  );
}

const KINDS: { value: DoorKind; label: string }[] = [
  { value: "door", label: "Door" },
  { value: "desk", label: "Desk" },
  { value: "kiosk", label: "Kiosk station" },
];

function AddDoor({ eventId, onClose }: { eventId: number; onClose: () => void }) {
  const create = useCreateDoor(eventId);
  const [name, setName] = React.useState("");
  const [kind, setKind] = React.useState<DoorKind>("door");
  return (
    <Dialog open onOpenChange={(o) => !o && !create.isPending && onClose()}>
      <DialogContent className={cn(OVERLAY, "sm:max-w-[440px]")}>
        <DialogHeader>
          <DialogTitle>Add a door</DialogTitle>
          <DialogDescription>{DOOR_KIND_META[kind].note}</DialogDescription>
        </DialogHeader>
        <label className="flex flex-col gap-1.5">
          <span className="dc-small-medium text-dc-ink">Name</span>
          <input className={dcInput} value={name} maxLength={60} placeholder="Registration" onChange={(e) => setName(e.target.value)} autoFocus />
        </label>
        <DcSegmented label="What it is" options={KINDS} value={kind} onChange={setKind} />
        {create.isError ? <p className="dc-small text-dc-bad-ink">{create.error instanceof Error ? create.error.message : "It wasn’t added."}</p> : null}
        <DialogFooter>
          <DcButton tone="ghost" onClick={onClose} disabled={create.isPending}>
            Cancel
          </DcButton>
          <DcButton tone="accent" disabled={!name.trim() || create.isPending} onClick={() => create.mutate({ name: name.trim(), kind }, { onSuccess: () => (toast.success(`${name.trim()} added`), onClose()) })}>
            {create.isPending ? "Adding…" : "Add door"}
          </DcButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RemoveDoor({ eventId, door, onClose }: { eventId: number; door: Door; onClose: () => void }) {
  const remove = useDeleteDoor(eventId);
  return (
    <Dialog open onOpenChange={(o) => !o && !remove.isPending && onClose()}>
      <DialogContent className={cn(OVERLAY, "sm:max-w-[440px]")}>
        <DialogHeader>
          <DialogTitle>Remove {door.name}?</DialogTitle>
          <DialogDescription>
            Its gate link stops working{door.volunteers.length ? ` and ${door.volunteers.map((v) => short(v.name)).join(", ")} can scan at any door` : ""}.{door.check_ins ? ` The ${n(door.check_ins)} check-ins made here stay.` : ""}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DcButton tone="ghost" onClick={onClose} disabled={remove.isPending}>
            Keep it
          </DcButton>
          <DcButton tone="dark" className={DANGER} disabled={remove.isPending} onClick={() => remove.mutate(door.id, { onSuccess: onClose })}>
            {remove.isPending ? "Removing…" : "Remove door"}
          </DcButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const OPEN_BEFORE = [15, 30, 60, 120].map((v) => ({ value: v, label: v < 60 ? `${v} min` : `${v / 60} h` }));
const CLOSE_AFTER = [0, 15, 30, 60, 120].map((v) => ({ value: v, label: v ? (v < 60 ? `${v} min` : `${v / 60} h`) : "At the end" }));

function Behaviour({ eventId, settings: st, edit, window }: { eventId: number; settings: GateSettings; edit: boolean; window: string }) {
  const update = useUpdateGateSettings(eventId);
  const set = (body: Partial<GateSettings>) => update.mutate(body, { onError: (e) => toast.error(e instanceof Error ? e.message : "It wasn’t saved") });
  const busy = !edit || update.isPending;
  const [times, setTimes] = React.useState(false);
  const modes: { value: GateSettings["door_mode"]; title: string; body: string }[] = [
    { value: "auto", title: "Opens and shuts itself", body: `${window} (${st.close_after_minutes ? `${st.close_after_minutes} min after the end` : "at the end"})` },
    { value: "open", title: "Always open", body: "anyone with a ticket, any time" },
    { value: "closed", title: "Shut", body: "nobody is admitted" },
  ];
  return (
    <DcPanel className="overflow-hidden">
      <DcPanelHeader eyebrow="How the door behaves" action={edit && st.door_mode === "auto" ? (times ? "Done" : "Change times") : undefined} onAction={() => setTimes(!times)} />
      <div className="flex flex-col gap-3.5 p-5">
        {modes.map((m) => (
          // Figma F5.1's cards are 56px (58 chosen): 10px padding, not the default 12.
          <DcChoiceCard key={m.value} className="py-2.5" on={st.door_mode === m.value} title={m.title} body={m.body} onClick={() => !busy && st.door_mode !== m.value && set({ door_mode: m.value })} />
        ))}
        {st.door_mode === "auto" && times ? (
          // O13 (owner, 8 Dec): one setting, "opens __ min before · shuts __ min after", default 30/30. Figma draws no control, so it opens from "Change times".
          <div className="dc-small flex flex-wrap items-center gap-2 text-dc-ink">
            <span>Opens</span>
            <DcSelect label="Opens before the start" value={st.open_before_minutes ?? OPEN_BEFORE_DEFAULT} options={OPEN_BEFORE} onChange={(v) => !busy && set({ open_before_minutes: Number(v) })} />
            <span>before · shuts</span>
            <DcSelect label="Shuts after the end" value={st.close_after_minutes} options={CLOSE_AFTER} onChange={(v) => !busy && set({ close_after_minutes: Number(v) })} />
            <span>after</span>
          </div>
        ) : null}
        <SwitchRow label="A desk registration is admitted at once" on={st.spot_registration_checks_in} disabled={busy} onChange={(v) => set({ spot_registration_checks_in: v })} />
        <SwitchRow label="Ask for a mobile number at the door" on={st.capture_contact_at_gate} disabled={busy} onChange={(v) => set({ capture_contact_at_gate: v, ...(v ? {} : { require_contact_at_gate: false }) })} />
      </div>
    </DcPanel>
  );
}

function SwitchRow({ label, on, disabled, onChange }: { label: string; on: boolean; disabled: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="dc-small text-dc-ink">{label}</span>
      <DcSwitch on={on} label={label} disabled={disabled} onChange={onChange} />
    </div>
  );
}

function Volunteers({ eventId, team }: { eventId: number; team: Team }) {
  const doorName = new Map(team.doors.map((x) => [x.id, x.name]));
  const approved = team.volunteers.filter((v) => v.is_approved).length;
  return (
    <DcPanel className="overflow-hidden">
      <DcPanelHeader eyebrow="Volunteers" meta={`${n(approved)} of ${n(team.volunteers.length)} confirmed`} action="Invite" href={`${V2}/events/${eventId}/setup/team`} />
      {team.volunteers.length ? (
        <ul className="divide-y divide-dc-line">
          {team.volunteers.map((v) => {
            const duties = [v.can_check_in && "Check-in", v.can_walkup && "walk-ups", v.can_merch && "swag"].filter(Boolean).join(" · ").replace(/^./, (c) => c.toUpperCase()) || "No duties yet";
            return (
              <li key={v.id} className="grid grid-cols-[32px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-5 py-3 md:grid-cols-[32px_160px_150px_minmax(0,1fr)_170px] md:gap-x-3.5 md:py-2.5 md:first:pt-[11px]">
                <DcAvatar text={initials(v.name ?? v.email)} size={32} />
                <span className="dc-small min-w-0 truncate text-dc-ink">{v.name ? short(v.name) : v.email}</span>
                <span className="dc-small text-dc-text max-md:col-start-2 max-md:row-start-2">{v.door_id ? (doorName.get(v.door_id) ?? "A removed door") : "Any door"}</span>
                <span className="dc-small text-dc-text max-md:col-start-2 max-md:row-start-3">{duties}</span>
                <span className="max-md:col-start-3 max-md:row-start-1">
                  <DcTag tone={v.confirmed_at || v.is_approved ? "good" : "warn"}>{v.confirmed_at || v.is_approved ? "Confirmed" : invitedText(v.invited_at)}</DcTag>
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="dc-small px-5 py-6 text-dc-muted">No volunteers yet. Invite the people who’ll scan tickets at the door.</p>
      )}
    </DcPanel>
  );
}

/* ── Live: the door is open (F5.2) ────────────────────────────────────── */

function DoorLive({ eventId, s, team, now }: { eventId: number; s: EventSummary; team: Team; now: number }) {
  const { can } = useAccess();
  const { time } = clocks(s.timezone);
  const update = useUpdateGateSettings(eventId);
  const templates = useTemplates(eventId);
  const [shutting, setShutting] = React.useState(false);
  const st = team.settings;
  const a = s.analytics;
  const buckets = a.arrivals;
  // While the newest quarter is still filling, "Last 15 minutes" is the last complete one (owner, 11 Dec).
  const newest = buckets.at(-1);
  const last = newest && now < new Date(newest.starts_at).getTime() + QUARTER && buckets.length > 1 ? buckets.at(-2) : newest;
  const notIn = Math.max(0, s.registered - s.checked_in);
  const walkups = a.via.filter((v) => v.via === "walkup").reduce((t, v) => t + v.admits, 0);
  const reminder = templates.data?.journey.find((j) => j.stage === "REMINDER" && j.template.enabled && j.dueAt && new Date(j.dueAt).getTime() > now);
  const shuts = new Date(s.ends_at).getTime() + st.close_after_minutes * 60_000;
  // The door's own opening time when the server sends it (Figma "Open since 08:30"); else the first admission.
  const since = a.timing.door_opened_at ?? a.timing.first_admit_at;
  const peak = buckets.reduce((hi, b, i) => (b.admits > (buckets[hi]?.admits ?? -1) ? i : hi), 0);
  const subtitle = s.door_open
    ? [since ? `Open since ${time(since)}` : "Open", "updates every 15 s", st.door_mode === "auto" ? `shuts itself at ${time(shuts)}` : null].filter(Boolean).join(" · ")
    : "Shut — nobody is being admitted";
  return (
    <div className="flex flex-col gap-5">
      <Title
        title="Door"
        subtitle={subtitle}
        action={
          can.edit_events ? (
            s.door_open ? (
              <DcButton size="sm" className="h-9" onClick={() => setShutting(true)}>Shut the door now</DcButton>
            ) : (
              <DcButton tone="accent" size="sm" className="h-9" disabled={update.isPending} onClick={() => update.mutate({ door_mode: "open" }, { onSuccess: () => toast.success("The door is open") })}>
                Open the door
              </DcButton>
            )
          ) : undefined
        }
      />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <DcKpiCard label="In the house" value={n(s.checked_in)} caption={`${s.registered ? Math.round((s.checked_in / s.registered) * 100) : 0}% of ${n(s.registered)}`} />
        <DcKpiCard label="Last 15 minutes" value={n(last?.admits ?? 0)} caption={last?.admits ? `about ${Math.max(1, Math.round(last.admits / 15))} a minute` : "nobody yet"} />
        <DcKpiCard label="Not in yet" value={n(notIn)} caption={reminder?.dueAt ? `reminder at ${time(reminder.dueAt)}` : `of ${n(s.registered)} registered`} />
        <DcKpiCard label="Walk-ups" value={n(walkups)} caption="registered at the desk" />
      </div>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_330px]">
        <DcPanel className="overflow-hidden">
          <DcPanelHeader eyebrow="Arrivals per 15 minutes" meta={buckets[0] ? `${time(since ?? buckets[0].starts_at)} → now` : undefined} />
          <div className="p-5">
            {buckets.length ? <DcBars values={buckets.map((b) => b.admits)} highlight={peak} label="Arrivals per 15 minutes" height={110} /> : <p className="dc-small py-8 text-dc-muted">Nobody has come in yet.</p>}
          </div>
        </DcPanel>
        <ByDoor s={s} team={team} walkups={walkups} />
      </div>
      <Admissions eventId={eventId} tz={s.timezone} canUndo={Boolean(can.edit_events)} />
      {shutting ? <ShutDoor onClose={() => setShutting(false)} pending={update.isPending} onShut={() => update.mutate({ door_mode: "closed" }, { onSuccess: () => (toast.success("The door is shut"), setShutting(false)) })} notIn={notIn} /> : null}
    </div>
  );
}

function ByDoor({ s, team, walkups }: { s: EventSummary; team: Team; walkups: number }) {
  const rows = s.analytics.by_door;
  const top = Math.max(0, ...rows.map((r) => r.admits));
  return (
    <DcPanel className="overflow-hidden">
      <DcPanelHeader eyebrow="By door" />
      <div className="flex flex-col gap-3.5 p-5">
        {rows.length ? (
          rows.map((r) => {
            // Everyone who scanned here, the owner included (owner, 11 Dec), when the server sends it; else the door's volunteers.
            const byWho = r.scanners?.length
              ? r.scanners.filter((x) => x.admits > 0).map((x) => ({ name: x.name, count: x.admits }))
              : team.volunteers.filter((v) => r.door_id && v.door_id === r.door_id && v.check_ins > 0).map((v) => ({ name: v.name, count: v.check_ins }));
            const caption = byWho.length ? byWho.map((v) => `${short(v.name ?? "Someone")} ${n(v.count)}`).join(" · ") : r.kind === "desk" && walkups ? `${n(walkups)} walk-ups${r.lost_tickets ? ` · ${n(r.lost_tickets)} lost tickets` : ""}` : undefined;
            return <DcBarRow key={r.door_id ?? r.name} label={r.name} value={`${n(r.admits)} · ${Math.round(r.share_pct)}%`} share={r.share_pct / 100} tone="data" muted={r.admits !== top} caption={caption} />;
          })
        ) : (
          <p className="dc-small text-dc-muted">No admissions yet.</p>
        )}
      </div>
    </DcPanel>
  );
}

const COLUMNS: CsvColumn<CheckInRow>[] = [
  { header: "Name", value: (r) => r.name },
  { header: "Ticket", value: (r) => r.ticket_id },
  { header: "Door", value: (r) => r.door.name },
  { header: "How", value: (r) => VIA_LABEL[r.via] ?? r.via },
  { header: "Checked in", value: (r) => r.checked_in_at },
  { header: "By", value: (r) => r.by.name ?? (r.by.kind === "KIOSK" ? "Self check-in" : "") },
];

async function exportAll(eventId: number) {
  try {
    const { rows } = await fetchAllPages<CheckInRow>(async (offset, limit) => {
      const res = await fetchCheckInLog({ eventId, order: "oldest", page: Math.floor(offset / limit) + 1, pageSize: limit });
      return { items: res.items, total: res.total };
    });
    downloadCsv(timestampedName(`check-ins-${eventId}`), toCsv(rows, COLUMNS));
    toast.success(`${n(rows.length)} admissions exported`);
  } catch (e) {
    toast.error(e instanceof Error ? e.message : "The export didn’t work");
  }
}

function methodLabel(via: string) {
  if (via === "gate") return "QR scan";
  if (via === "walkup") return "Walk-up · new ticket";
  return VIA_LABEL[via] ?? via;
}

function Admissions({ eventId, tz, canUndo }: { eventId: number; tz: string; canUndo: boolean }) {
  const log = useCheckInLog({ eventId, order: "newest", page: 1, pageSize: 20 });
  const undo = useUndoCheckIn(eventId);
  const [undoing, setUndoing] = React.useState<CheckInRow | null>(null);
  const { time } = clocks(tz);
  const rows = log.data?.items ?? [];
  return (
    <DcPanel className="overflow-hidden">
      <DcPanelHeader
        eyebrow="Every admission"
        meta="live"
        action="Export"
        onAction={() => void exportAll(eventId)}
      />
      {rows.length ? (
        // Figma F5.2: rows 52 + the line, the list's own top line under the header's (2px there); a guest let in again sits on the warn tint.
        <ul className="divide-y divide-dc-line border-t border-dc-line">
          {rows.map((r) => (
            <li key={r.id} className={cn("grid grid-cols-[48px_minmax(0,1fr)_32px] items-center gap-x-3 gap-y-0.5 px-5 py-3", r.again && "bg-dc-warn-bg", "md:grid-cols-[60px_minmax(0,200px)_minmax(0,150px)_minmax(0,1fr)_minmax(0,140px)_32px] md:gap-x-3.5")}>
              <span className="dc-small-medium text-dc-ink tabular-nums">{time(r.checked_in_at)}</span>
              <span className="dc-small min-w-0 truncate text-dc-text">{r.name}</span>
              <span className="dc-small text-dc-text max-md:col-start-2 max-md:row-start-2">{r.door.name}</span>
              <span className="dc-small text-dc-text max-md:hidden">{r.again ? "Already in — let in again" : methodLabel(r.via)}</span>
              <span className="dc-small text-dc-text max-md:hidden">{r.by.name ? short(r.by.name) : r.by.kind === "KIOSK" ? "Kiosk" : "—"}</span>
              {canUndo ? <RowMenu label={r.name} items={[{ label: "Undo check-in…", onSelect: () => setUndoing(r), danger: true }]} /> : <span />}
            </li>
          ))}
        </ul>
      ) : (
        <p className="dc-small px-5 py-6 text-dc-muted">{log.isLoading ? "Loading…" : "Nobody has been admitted yet."}</p>
      )}
      {log.data && log.data.total > rows.length ? <p className="dc-caption border-t border-dc-line px-5 py-3 text-dc-muted">The latest {n(rows.length)} of {n(log.data.total)} · Export has every one</p> : null}
      {undoing ? (
        <Dialog open onOpenChange={(o) => !o && !undo.isPending && setUndoing(null)}>
          <DialogContent className={cn(OVERLAY, "sm:max-w-[440px]")}>
            <DialogHeader>
              <DialogTitle>Undo {undoing.name}’s check-in?</DialogTitle>
              <DialogDescription>They count as not in yet, and their ticket scans again at the door.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DcButton tone="ghost" onClick={() => setUndoing(null)} disabled={undo.isPending}>
                Keep it
              </DcButton>
              <DcButton tone="dark" className={DANGER} disabled={undo.isPending} onClick={() => undo.mutate(undoing.registration_id, { onSuccess: () => (toast.success("Check-in undone"), setUndoing(null)) })}>
                {undo.isPending ? "Undoing…" : "Undo check-in"}
              </DcButton>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
    </DcPanel>
  );
}

function ShutDoor({ onClose, onShut, pending, notIn }: { onClose: () => void; onShut: () => void; pending: boolean; notIn: number }) {
  return (
    <Dialog open onOpenChange={(o) => !o && !pending && onClose()}>
      <DialogContent className={cn(OVERLAY, "sm:max-w-[440px]")}>
        <DialogHeader>
          <DialogTitle>Shut the door now?</DialogTitle>
          <DialogDescription>Nobody else is admitted until you open it again{notIn ? ` — ${n(notIn)} people with a ticket aren’t in yet` : ""}. It stays shut; it won’t open itself.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DcButton tone="ghost" onClick={onClose} disabled={pending}>
            Keep it open
          </DcButton>
          <DcButton tone="dark" className={DANGER} disabled={pending} onClick={onShut}>
            {pending ? "Shutting…" : "Shut the door"}
          </DcButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ── After: the door report (F5.4) ────────────────────────────────────── */

function DoorReport({ eventId, s, team }: { eventId: number; s: EventSummary; team: Team }) {
  const { time } = clocks(s.timezone);
  const shuts = new Date(s.ends_at).getTime() + team.settings.close_after_minutes * 60_000;
  const how = team.settings.door_mode === "auto" ? `The door shut itself at ${time(shuts)}` : team.settings.door_mode === "closed" ? "The door is shut" : "The door is still open";
  const log = useCheckInLog({ eventId, order: "newest", page: 1, pageSize: 1 });
  const a = s.analytics;
  const t = a.timing;
  const noShows = Math.max(0, s.registered - s.checked_in);
  const buckets = a.arrivals;
  const peak = buckets.reduce((hi, b, i) => (b.admits > (buckets[hi]?.admits ?? -1) ? i : hi), 0);
  // The chart spans the door's day: to when it shut itself, else the end of the last quarter with an arrival.
  const chartEnd = buckets.length ? new Date(buckets.at(-1)!.starts_at).getTime() + QUARTER : 0;
  return (
    <div className="flex flex-col gap-5">
      <Title
        title="Door report"
        subtitle={`${how} · ${n(s.checked_in)} came · ${n(noShows)} no-shows`}
        action={
          <DcButton size="sm" className="h-9" icon={DownloadIcon} onClick={() => void exportAll(eventId)}>
            Export
          </DcButton>
        }
      />
      {s.test_scans?.count ? <TestScans count={s.test_scans.count} first={s.test_scans.first_at ?? null} last={s.test_scans.at ?? null} tz={s.timezone} /> : null}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <DcKpiCard label="Came" value={n(s.checked_in)} caption={`${s.registered ? Math.round((s.checked_in / s.registered) * 100) : 0}% of ${n(s.registered)} confirmed`} />
        <DcKpiCard label="First in" value={t.first_admit_at ? time(t.first_admit_at) : "—"} caption={t.door_opened_at ? `doors opened ${time(t.door_opened_at)}` : t.last_admit_at ? `last in ${time(t.last_admit_at)}` : "nobody came in"} />
        <DcKpiCard label="Busiest 15 minutes" value={n(t.peak_admits)} caption={t.peak_starts_at ? `${time(t.peak_starts_at)} – ${time(new Date(t.peak_starts_at).getTime() + QUARTER)}` : "—"} />
        <DcKpiCard label="No-shows" value={n(noShows)} caption={<Link href={`${V2}/events/${eventId}/messages`} className="hover:text-dc-ink">message them →</Link>} />
      </div>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_330px]">
        <DcPanel className="overflow-hidden">
          <DcPanelHeader eyebrow="Arrivals through the day" meta={buckets.length ? `${time(buckets[0]!.starts_at)} → ${time(team.settings.door_mode === "auto" ? Math.max(shuts, chartEnd) : chartEnd)}` : undefined} />
          <div className="p-5">
            {buckets.length ? <DcBars values={buckets.map((b) => b.admits)} highlight={peak} label="Arrivals through the day" height={110} className="gap-1" /> : <p className="dc-small py-8 text-dc-muted">Nobody came in through the door.</p>}
          </div>
        </DcPanel>
        <WhoRan facets={log.data?.facets} team={team} />
      </div>
    </div>
  );
}

function WhoRan({ facets, team }: { facets: { total: number; staff: { id: number; name: string | null; count: number }[]; methods: { via: string; count: number }[] } | undefined; team: Team }) {
  if (!facets) return <div className="h-48 animate-pulse rounded-dc-xl bg-dc-sunken" />;
  const total = Math.max(1, facets.total);
  const staff = [...facets.staff].sort((x, y) => y.count - x.count);
  const byHand = facets.methods.filter((m) => m.via === "desk").reduce((t, m) => t + m.count, 0);
  const kiosk = facets.methods.filter((m) => m.via === "kiosk").reduce((t, m) => t + m.count, 0);
  const top = staff[0];
  const topShare = top ? top.count / total : 0;
  const vol = top ? team.volunteers.find((v) => v.user_id === top.id || v.id === top.id) : undefined;
  const desks = team.doors.filter((x) => x.kind === "desk" && x.active);
  const deskName = desks.length === 1 ? desks[0]!.name : "At the desk";
  const door = vol?.door_id ? team.doors.find((x) => x.id === vol.door_id)?.name : undefined;
  return (
    <DcPanel className="overflow-hidden">
      <div className="flex flex-col gap-3 p-5">
        <h2 className="dc-eyebrow text-dc-muted">Who ran the door</h2>
        {staff.map((p, i) => (
          <div key={p.id} className="flex items-center justify-between gap-3">
            <span className="dc-small-medium text-dc-ink">{short(p.name)}</span>
            {/* O15 (owner, 8 Dec): "scans" on the first row only, as Figma. */}
            <span className="dc-mono text-dc-text">
              {n(p.count)}{i === 0 ? " scans" : ""} · {Math.round((p.count / total) * 100)}%
            </span>
          </div>
        ))}
        {byHand ? (
          <div className="flex items-center justify-between gap-3">
            <span className="dc-small-medium text-dc-ink">{deskName}</span>
            <span className="dc-mono text-dc-text">{n(byHand)} by hand</span>
          </div>
        ) : null}
        {kiosk ? (
          <div className="flex items-center justify-between gap-3">
            <span className="dc-small-medium text-dc-ink">Self check-in</span>
            <span className="dc-mono text-dc-text">{n(kiosk)} at a kiosk</span>
          </div>
        ) : null}
        {!staff.length && !byHand && !kiosk ? <p className="dc-small text-dc-muted">Nobody scanned at the door.</p> : null}
        {top && staff.length >= 1 && topShare >= 0.75 && facets.total >= 50 ? (
          // Figma F5.4: the advice is caption type.
          <p className="dc-caption text-dc-warn-ink">
            One volunteer did {Math.round(topShare * 100)}% of the scanning — add a second scanner{door ? ` at ${door}` : ""} next time.
          </p>
        ) : null}
      </div>
    </DcPanel>
  );
}

/** F5.4 (BATCH14): scans made in test mode are left out of every figure; "Show them" says when they were made. */
function TestScans({ count, first, last, tz }: { count: number; first: string | null; last: string | null; tz: string }) {
  const [open, setOpen] = React.useState(false);
  const day = (iso: string) => new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: tz }).format(new Date(iso));
  const { time } = clocks(tz);
  const when = last ? ` on ${day(last)} at ${time(last)}` : "";
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-h-10 rounded-dc-img border border-dc-link-blue bg-dc-link-soft px-[15px] py-[10px]">
      <p className="dc-small min-w-0 flex-1 text-dc-ink">
        {n(count)} test {count === 1 ? "scan" : "scans"}{when} {count === 1 ? "was" : "were"} left out of the numbers and charts.
        {open && first && last && first !== last ? <span className="text-dc-text"> The first was on {day(first)} at {time(first)}. Nobody was let in by them.</span> : open ? <span className="text-dc-text"> Nobody was let in by {count === 1 ? "it" : "them"}.</span> : null}
      </p>
      <button type="button" className="dc-small-medium text-dc-link hover:underline" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {open ? "Hide" : "Show them"}
      </button>
    </div>
  );
}

/* ── Shared ───────────────────────────────────────────────────────────── */

function RowMenu({ label, items }: { label: string; items: { label: string; onSelect: () => void; danger?: boolean }[] }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-label={`More for ${label}`} className="-my-0.5 grid size-8 place-items-center justify-self-end rounded-dc-img text-dc-text hover:bg-dc-sunken hover:text-dc-ink">
          <MoreHorizontalIcon className="size-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[200px]">
        {items.map((it) => (
          <DropdownMenuItem key={it.label} onSelect={it.onSelect} className={it.danger ? "text-destructive" : undefined}>
            {it.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function weekday(ms: number, tz: string) {
  return new Intl.DateTimeFormat("en-IN", { weekday: "short", timeZone: tz }).format(new Date(ms));
}

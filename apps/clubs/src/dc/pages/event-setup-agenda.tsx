"use client";

/**
 * Setup › Agenda (Figma F17.1–F17.3, F17.7).
 *
 * The running order the event page, the app, the kiosk and the printed
 * programme read, day by day: time, session and its speakers, room, and a
 * menu per row. Sessions save at once through the agenda's own API (as
 * today); the event's speakers are the event form's, edited in a side sheet
 * and saved with the event through the form host.
 *
 * Added here from the design: a room left free for the rest of the day is
 * said (F17.1); the session sheet warns when its room is already busy and
 * offers a free one (F17.3); on the day, "Shift later sessions" moves every
 * session after now by the minutes it is running over, and can be undone
 * (F17.7) — each a PATCH the agenda already takes.
 *
 * Not in the product (PARITY G28–G33): session kinds, a per-session
 * "show on programme screens" switch, call for talks, the speaker's own
 * link, slides and recordings.
 */

import * as React from "react";
import { MoreHorizontalIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  cn,
  toast,
} from "@moa/ui";

import { useAccess } from "@/features/access";
import {
  agendaDay,
  agendaTime,
  dayOf,
  programmePdfUrl,
  useAgenda,
  useCreateAgendaItem,
  useDeleteAgendaItem,
  useUpdateAgendaItem,
  type Agenda,
  type AgendaItem,
  type AgendaItemInput,
} from "@/features/agenda";
import { PeopleStep } from "@/features/event-form";
import type { EventDetail } from "@/features/events";
import { openPdf } from "@/features/idcards";

import { DcEventFormHost, useDcEventForm } from "../event/event-form-host";
import { DcEventHeader, stageOf, useDcEvent, type StageKey } from "../event/event-frame";
import { V2 } from "../shell/nav";
import { useDcPage } from "../shell/dc-shell";
import { DcField, DcLabelNote, dcInput } from "../ui/form";
import { DcAvatar, DcButton, DcPanel, DcPanelHeader, DcTag } from "../ui/primitives";
import { DcErrorState, DcSkeletonPage } from "../ui/states";
import { useIsClient } from "../ui/use-client";

const MIN = 60_000;
const ms = (iso: string) => new Date(iso).getTime();
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

/* ── Page ─────────────────────────────────────────────────────────────── */

export function DcEventSetupAgenda({ eventId, open }: { eventId: number; open?: "session" }) {
  const { detail, summary } = useDcEvent(eventId);
  const client = useIsClient();
  const [now] = React.useState(() => Date.now());
  const d = detail.data;
  useDcPage({
    crumbs: [{ label: "Events", href: `${V2}/events` }, { label: d?.name ?? "Event", href: `${V2}/events/${eventId}` }, { label: "Agenda" }],
    eventId,
  });
  if (detail.isError) return <DcErrorState onRetry={() => detail.refetch()} />;
  if (!d || !client) return <DcSkeletonPage />;
  const stage = stageOf(d, summary.data);
  return (
    <div className="flex flex-col gap-5">
      <DcEventHeader detail={d} summary={summary.data} stage={stage} now={now} />
      <DcEventFormHost eventId={eventId}>
        <AgendaBody detail={d} stage={stage} now={now} startOpen={open} />
      </DcEventFormHost>
    </div>
  );
}

/** A room left empty for the rest of the day after its last session, two hours or more (F17.1). */
function freeRoom(items: AgendaItem[], tz: string): { room: string; from: string; to: string } | null {
  const dayEnd = Math.max(...items.map((i) => ms(i.ends_at ?? i.starts_at)));
  const rooms = new Map<string, number>();
  for (const i of items) {
    const room = i.location?.trim();
    if (room) rooms.set(room, Math.max(rooms.get(room) ?? 0, ms(i.ends_at ?? i.starts_at)));
  }
  if (rooms.size < 2) return null;
  // A room that held a talk says more than the foyer emptying after doors.
  const led = (r: string) => items.some((i) => i.location?.trim() === r && (i.speakers?.length || i.speaker?.trim()));
  const [room, end] =
    [...rooms.entries()].filter(([r, e]) => dayEnd - e >= 120 * MIN).sort((a, b) => Number(led(b[0])) - Number(led(a[0])) || a[1] - b[1] || b[0].localeCompare(a[0]))[0] ?? [];
  if (!room || !end) return null;
  return { room, from: agendaTime(new Date(end).toISOString(), tz), to: agendaTime(new Date(dayEnd).toISOString(), tz) };
}

function AgendaBody({ detail, stage, now, startOpen }: { detail: EventDetail; stage: StageKey; now: number; startOpen?: "session" }) {
  const { eventId } = useDcEventForm();
  const { can } = useAccess();
  const agenda = useAgenda(eventId);
  const [sheet, setSheet] = React.useState<{ editing: AgendaItem | null } | null>(startOpen === "session" ? { editing: null } : null);
  const [speakersOpen, setSpeakersOpen] = React.useState(false);
  const [shiftOpen, setShiftOpen] = React.useState(false);
  const [printing, setPrinting] = React.useState(false);
  const a = agenda.data;
  const items = React.useMemo(() => [...(a?.items ?? [])].sort((x, y) => ms(x.starts_at) - ms(y.starts_at) || x.sort_order - y.sort_order), [a]);

  if (agenda.isPending) return <DcSkeletonPage />;
  if (agenda.isError || !a) return <DcErrorState onRetry={() => agenda.refetch()} />;

  const tz = a.timezone;
  const rooms = new Set(items.map((i) => i.location?.trim()).filter(Boolean));
  const speakerCount = (detail.speakers ?? []).length;
  const current = items.find((i) => i.ends_at && ms(i.starts_at) <= now && now < ms(i.ends_at)) ?? null;
  const firstDay = items.length ? items.filter((i) => dayOf(i.starts_at, tz) === dayOf(items[0]!.starts_at, tz)) : [];
  const free = firstDay.length > 2 && stage !== "live" ? freeRoom(firstDay, tz) : null;
  const sub =
    stage === "live" && current
      ? `Now: ${current.title} · ${Math.max(1, Math.round((ms(current.ends_at!) - now) / MIN))} min left · screens and the event page follow this order`
      : [
          items.length ? `${items.length} ${items.length === 1 ? "session" : "sessions"}` : "No sessions yet",
          rooms.size ? `${rooms.size} ${rooms.size === 1 ? "room" : "rooms"}` : null,
          speakerCount ? `${speakerCount} ${speakerCount === 1 ? "speaker" : "speakers"}` : null,
          "shown on the event page and the programme screens",
        ]
          .filter(Boolean)
          .join(" · ");
  const byDay = new Map<string, AgendaItem[]>();
  for (const i of items) {
    const k = dayOf(i.starts_at, tz);
    byDay.set(k, [...(byDay.get(k) ?? []), i]);
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="dc-title-l text-dc-ink">Agenda</h2>
          <p className="dc-small text-dc-text">{sub}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {stage === "live" && can.edit_events && items.some((i) => ms(i.starts_at) > now) ? (
            <DcButton tone="accent" onClick={() => setShiftOpen(true)}>
              Shift later sessions
            </DcButton>
          ) : items.length ? (
            <>
              <DcButton
                disabled={printing}
                onClick={() => {
                  setPrinting(true);
                  openPdf(programmePdfUrl(eventId));
                  setTimeout(() => setPrinting(false), 1500);
                }}
              >
                Preview programme
              </DcButton>
              {can.edit_events ? (
                <DcButton tone="accent" icon={PlusIcon} onClick={() => setSheet({ editing: null })}>
                  Add session
                </DcButton>
              ) : null}
            </>
          ) : null}
        </div>
      </div>

      {free ? (
        <div className="flex flex-col gap-0.5 rounded-dc-lg border border-dc-info-line bg-dc-link-soft px-4 py-3.5">
          <p className="dc-small-medium text-dc-ink">
            {free.room} is free from {free.from} to {free.to}
          </p>
          <p className="dc-caption text-dc-text">Nothing is booked there after its last session. Leave it, or add a session.</p>
        </div>
      ) : !a.has_programme && items.length ? (
        <div className="flex flex-col gap-3 rounded-dc-lg bg-dc-sunken px-4 py-3.5 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p className="dc-small-medium text-dc-ink">No programme design yet</p>
            <p className="dc-caption text-dc-text">The printed programme uses the starter layout, and the kiosk shows a plain banner until you design one.</p>
          </div>
          <DcButton size="sm" href={`/events/${eventId}/design?kind=agenda`}>
            Design it
          </DcButton>
        </div>
      ) : null}

      <div className={cn("grid grid-cols-1 items-start gap-4", stage !== "live" && "xl:grid-cols-[minmax(0,1fr)_340px]")}>
        <div className="flex min-w-0 flex-col gap-4">
          {items.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-dc-xl border border-dashed border-dc-line px-5 py-12 text-center">
              <p className="dc-title-m text-dc-ink">The agenda is empty</p>
              <p className="dc-body max-w-[420px] text-dc-text">Add the first session: doors, a keynote, lunch. Guests see it on the event page, in the app, on the kiosk and in the printed programme.</p>
              {can.edit_events ? (
                <DcButton tone="accent" icon={PlusIcon} onClick={() => setSheet({ editing: null })}>
                  Add session
                </DcButton>
              ) : null}
            </div>
          ) : (
            [...byDay.entries()].map(([day, list]) => (
              <DayTable key={day} agenda={a} list={list} live={stage === "live"} now={now} currentId={current?.id ?? null} onEdit={(it) => setSheet({ editing: it })} />
            ))
          )}
          <p className="dc-caption text-dc-muted">Times are typed in your browser&apos;s zone and shown to guests in the event&apos;s ({tz}).</p>
        </div>
        {stage !== "live" ? <SpeakersPanel items={items} onEdit={() => setSpeakersOpen(true)} /> : null}
      </div>

      {sheet ? <SessionSheet key={sheet.editing?.id ?? "new"} agenda={a} items={items} detail={detail} editing={sheet.editing} onClose={() => setSheet(null)} /> : null}
      <SpeakersSheet open={speakersOpen} onOpenChange={setSpeakersOpen} />
      {shiftOpen ? <ShiftDialog items={items} now={now} tz={tz} onClose={() => setShiftOpen(false)} /> : null}
    </div>
  );
}

/* ── Running order ────────────────────────────────────────────────────── */

const TH = "dc-caption px-3 py-2.5 text-left font-normal uppercase tracking-[0.02em] text-dc-text first:pl-5 last:pr-5";

function DayTable({ agenda, list, live, now, currentId, onEdit }: { agenda: Agenda; list: AgendaItem[]; live: boolean; now: number; currentId: string | null; onEdit: (i: AgendaItem) => void }) {
  const tz = agenda.timezone;
  return (
    <DcPanel>
      <DcPanelHeader eyebrow={live ? "Running order" : agendaDay(list[0]!.starts_at, tz)} meta={live ? "Now and next" : `${list.length} ${list.length === 1 ? "session" : "sessions"}`} />
      <table className="w-full border-collapse max-md:block">
        <thead className="border-b border-dc-line bg-dc-subtle max-md:hidden">
          <tr>
            <th className={cn(TH, "w-[150px]")}>Time</th>
            <th className={TH}>Session</th>
            <th className={cn(TH, "w-[150px]")}>Room</th>
            <th className={cn(TH, "w-14")}>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-dc-line max-md:block">
          {list.map((it) => {
            const on = it.id === currentId;
            const past = it.ends_at ? ms(it.ends_at) < now : false;
            const people = it.speakers?.length ? it.speakers.map((s) => s.name) : it.speaker?.trim() ? [it.speaker.trim()] : [];
            return (
              <tr key={it.id} className={cn("max-md:grid max-md:grid-cols-[1fr_auto] max-md:gap-x-3 max-md:gap-y-1.5 max-md:px-4 max-md:py-3", on && "bg-dc-accent-soft", live && past && !on && "opacity-60")}>
                <td className="dc-mono px-3 py-3.5 pl-5 whitespace-nowrap text-dc-text max-md:p-0">
                  {agendaTime(it.starts_at, tz)}
                  {it.ends_at ? ` – ${agendaTime(it.ends_at, tz)}` : ""}
                </td>
                <td className="px-3 py-3.5 max-md:col-span-2 max-md:row-start-2 max-md:p-0">
                  <span className="flex flex-col gap-2">
                    <span className="flex flex-wrap items-center gap-2">
                      <button type="button" onClick={() => onEdit(it)} className="dc-small-medium text-left text-dc-ink hover:underline">
                        {it.title}
                      </button>
                      {on ? (
                        <DcTag tone="good" size="sm">
                          On now
                        </DcTag>
                      ) : null}
                    </span>
                    {people.length ? (
                      <span className="flex flex-wrap items-center gap-3">
                        {people.map((p) => (
                          <span key={p} className="flex items-center gap-2">
                            <DcAvatar text={initials(p)} size={24} />
                            <span className="dc-small text-dc-ink">{p}</span>
                          </span>
                        ))}
                      </span>
                    ) : null}
                  </span>
                </td>
                <td className="px-3 py-3.5 max-md:col-span-2 max-md:p-0">
                  {it.location?.trim() ? (
                    <DcTag tone="neutral" dot={false}>
                      {it.location}
                    </DcTag>
                  ) : null}
                </td>
                <td className="px-3 py-3.5 pr-5 text-right max-md:col-start-2 max-md:row-start-1 max-md:p-0">
                  <SessionMenu item={it} onEdit={() => onEdit(it)} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </DcPanel>
  );
}

const ITEM = "dc-body gap-2.5 rounded-dc px-2.5 py-2 text-dc-ink focus:bg-dc-sunken focus:text-dc-ink [&_svg]:text-dc-muted";

function SessionMenu({ item, onEdit }: { item: AgendaItem; onEdit: () => void }) {
  const { eventId } = useDcEventForm();
  const { can } = useAccess();
  const remove = useDeleteAgendaItem(eventId);
  const [confirm, setConfirm] = React.useState(false);
  if (!can.edit_events) return null;
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" aria-label={`More for ${item.title}`} className="inline-grid size-8 place-items-center rounded-dc-img text-dc-ink hover:bg-dc-sunken data-[state=open]:bg-dc-sunken">
            <MoreHorizontalIcon className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="dc w-48 rounded-dc-lg border border-dc-line bg-dc-bg p-1">
          <DropdownMenuItem className={ITEM} onClick={onEdit}>
            <PencilIcon className="size-4" strokeWidth={1.75} /> Edit
          </DropdownMenuItem>
          <DropdownMenuSeparator className="bg-dc-line" />
          <DropdownMenuItem className={cn(ITEM, "text-dc-live focus:text-dc-live [&_svg]:text-dc-live")} onClick={() => setConfirm(true)}>
            <Trash2Icon className="size-4" strokeWidth={1.75} /> Remove
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent className="dc rounded-dc-modal border-dc-line bg-dc-bg">
          <AlertDialogHeader>
            <AlertDialogTitle className="dc-title-m text-dc-ink">Remove “{item.title}”?</AlertDialogTitle>
            <AlertDialogDescription className="dc-body text-dc-text">It leaves the event page, the app, the kiosk and the printed programme straight away.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="dc-body-medium h-9 rounded-dc-img border-dc-line bg-dc-bg text-dc-ink">Keep it</AlertDialogCancel>
            <AlertDialogAction className="dc-body-medium h-9 rounded-dc-img bg-dc-live text-white hover:opacity-90" onClick={() => remove.mutate(item.id)}>
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/* ── Speakers ─────────────────────────────────────────────────────────── */

function SpeakersPanel({ items, onEdit }: { items: AgendaItem[]; onEdit: () => void }) {
  const { can } = useAccess();
  // As saved: the form's copy, which carries the line and bio the detail leaves out.
  const list = useDcEventForm().form.formState.defaultValues?.speakers ?? [];
  const sessionOf = (id?: number) => (id ? items.find((i) => i.event_speaker_ids?.includes(id))?.title : undefined);
  const missing = list.filter((s) => s?.name && !s.bio?.trim());
  return (
    <div className="flex flex-col gap-4">
      <DcPanel>
        <header className="flex min-h-[50px] items-center gap-3 border-b border-dc-line px-5 py-4">
          <h2 className="dc-eyebrow min-w-0 flex-1 text-dc-muted">Speakers</h2>
          {list.length ? <span className="dc-small text-dc-muted">{list.length}</span> : null}
          {can.edit_events ? (
            <button type="button" onClick={onEdit} className="dc-small-medium text-dc-link hover:underline">
              {list.length ? "Edit speakers" : "Add speaker"}
            </button>
          ) : null}
        </header>
        {list.length === 0 ? (
          <p className="dc-small px-5 py-5 text-dc-text">No speakers yet. Add them here, then pick them on each session.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-dc-line">
            {list.map((s) => {
              if (!s?.name) return null;
              const line = [s.designation?.trim() || s.talk_title?.trim() || sessionOf(s.id) || null, s.speaker_profile_id ? "from the club's list" : null].filter(Boolean).join(" · ");
              return (
                <li key={s.id ?? s.name} className="flex items-center gap-3 px-5 py-3">
                  <DcAvatar text={initials(s.name)} size={32} />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="dc-small-medium truncate text-dc-ink">{s.name}</span>
                    {line ? <span className="dc-caption truncate text-dc-text">{line}</span> : null}
                  </span>
                  <DcTag tone={s.bio?.trim() ? "good" : "warn"} size="sm">
                    {s.bio?.trim() ? "Ready" : "No bio yet"}
                  </DcTag>
                </li>
              );
            })}
          </ul>
        )}
      </DcPanel>
      {missing.length ? (
        <div className="flex flex-col gap-3 rounded-dc-lg bg-dc-warn-bg px-4 py-3.5 sm:flex-row sm:items-center xl:flex-col xl:items-start">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p className="dc-small-medium text-dc-ink">{missing.length === 1 ? `${missing[0]!.name ?? "A speaker"} has no bio yet` : `${missing.length} speakers have no bio yet`}</p>
            <p className="dc-caption text-dc-text">Their sessions show without one until you add it.</p>
          </div>
          {can.edit_events ? (
            <DcButton size="sm" onClick={onEdit}>
              Add it
            </DcButton>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** The event's speakers, as the form edits them (search the club's past speakers, or add someone new). Saved with the event. */
function SpeakersSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { save, saving, form } = useDcEventForm();
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="dc flex w-full flex-col gap-0 border-dc-line bg-dc-bg p-0 sm:max-w-[520px]">
        <SheetHeader className="border-b border-dc-line px-6 py-5">
          <SheetTitle className="dc-title-m text-dc-ink">Speakers</SheetTitle>
          <SheetDescription className="dc-small text-dc-text">Their photo, line and bio copy onto this event. Pick from the club&apos;s past speakers, or add someone new.</SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-6 py-5">
          <PeopleStep />
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-dc-line px-6 py-4">
          <DcButton tone="ghost" onClick={() => onOpenChange(false)}>
            Close
          </DcButton>
          <DcButton
            tone="accent"
            disabled={saving || !form.formState.isDirty}
            onClick={() => {
              save();
              onOpenChange(false);
            }}
          >
            {saving ? "Saving…" : "Save speakers"}
          </DcButton>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/* ── Add or edit a session (F17.3) ────────────────────────────────────── */

const pad = (x: number) => String(x).padStart(2, "0");
/** "2026-12-20" and "09:30" in the browser's zone, as the inputs hold them. */
function partsOf(iso: string | null | undefined): { day: string; time: string } {
  if (!iso) return { day: "", time: "" };
  const d = new Date(iso);
  return { day: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, time: `${pad(d.getHours())}:${pad(d.getMinutes())}` };
}
const isoOf = (day: string, time: string) => (day && time ? new Date(`${day}T${time}`).toISOString() : null);

function SessionSheet({ agenda, items, detail, editing, onClose }: { agenda: Agenda; items: AgendaItem[]; detail: EventDetail; editing: AgendaItem | null; onClose: () => void }) {
  const { eventId } = useDcEventForm();
  const create = useCreateAgendaItem(eventId);
  const update = useUpdateAgendaItem(eventId);
  const tz = agenda.timezone;
  const last = items[items.length - 1];
  const seed = editing?.starts_at ?? last?.ends_at ?? detail.event_datetime ?? new Date().toISOString();
  const [title, setTitle] = React.useState(editing?.title ?? "");
  const [day, setDay] = React.useState(partsOf(seed).day);
  const [start, setStart] = React.useState(partsOf(seed).time);
  const [end, setEnd] = React.useState(editing ? partsOf(editing.ends_at).time : "");
  const [room, setRoom] = React.useState(editing?.location ?? "");
  const [about, setAbout] = React.useState(editing?.description ?? "");
  const [typed, setTyped] = React.useState(editing?.speaker ?? "");
  const eventSpeakers = (detail.speakers ?? []).map((s) => ({ id: s.id, name: s.name }));
  const linkable = Boolean(items.some((i) => i.event_speaker_ids !== undefined) || (detail.speakers ?? []).some((s) => s.speaker_profile_id !== undefined));
  const picking = linkable && eventSpeakers.length > 0;
  const [ids, setIds] = React.useState<number[]>(editing?.event_speaker_ids ?? []);
  const showTyped = !picking || Boolean(editing?.speaker?.trim() && !editing.event_speaker_ids?.length);
  const [error, setError] = React.useState<string | null>(null);
  const busy = create.isPending || update.isPending;

  const startsAt = isoOf(day, start);
  const endsAt = isoOf(day, end);
  // The room is taken at that time by another session (F17.3 "Busy — Hacking runs there 13:00–17:00").
  const clash =
    room.trim() && startsAt
      ? items.find((i) => i.id !== editing?.id && i.location?.trim().toLowerCase() === room.trim().toLowerCase() && ms(i.starts_at) < (endsAt ? ms(endsAt) : ms(startsAt) + 30 * MIN) && ms(startsAt) < ms(i.ends_at ?? i.starts_at))
      : undefined;
  const otherRooms = [...new Set(items.map((i) => i.location?.trim()).filter((r): r is string => Boolean(r) && r!.toLowerCase() !== room.trim().toLowerCase()))];
  const freeOne =
    clash && startsAt
      ? otherRooms.find((r) => !items.some((i) => i.id !== editing?.id && i.location?.trim() === r && ms(i.starts_at) < (endsAt ? ms(endsAt) : ms(startsAt) + 30 * MIN) && ms(startsAt) < ms(i.ends_at ?? i.starts_at)))
      : undefined;

  const submit = () => {
    if (!title.trim()) return setError("Give the session a title.");
    if (!startsAt) return setError("When does it start?");
    if (endsAt && ms(endsAt) <= ms(startsAt)) return setError("A session must end after it starts.");
    setError(null);
    const body: AgendaItemInput = {
      starts_at: startsAt,
      ends_at: endsAt,
      title: title.trim(),
      speaker: showTyped ? typed.trim() || null : null,
      location: room.trim() || null,
      description: about.trim() || null,
      ...(picking ? { event_speaker_ids: ids } : {}),
    };
    if (editing) update.mutate({ id: editing.id, body }, { onSuccess: () => (toast.success("Session saved"), onClose()) });
    else create.mutate(body, { onSuccess: () => (toast.success("Session added"), onClose()) });
  };

  return (
    <Sheet open onOpenChange={(o) => (o ? null : onClose())}>
      <SheetContent side="right" className="dc flex w-full flex-col gap-0 border-dc-line bg-dc-bg p-0 sm:max-w-[470px]">
        <SheetHeader className="border-b border-dc-line px-6 py-5">
          <SheetTitle className="dc-title-m text-dc-ink">{editing ? "Edit the session" : "Add a session"}</SheetTitle>
          <SheetDescription className="dc-small text-dc-text">{day ? `${agendaDay(startsAt ?? seed, tz)} · ` : ""}shows on the event page and the programme screens</SheetDescription>
        </SheetHeader>
        <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-5">
          <DcField label="Title" htmlFor="s-title">
            <input id="s-title" className={dcInput} value={title} maxLength={160} onChange={(e) => setTitle(e.target.value)} placeholder="Lightning talks — 5 minutes each" />
          </DcField>
          <div className="grid gap-3 sm:grid-cols-[1.3fr_1fr_1fr]">
            <DcField label="Day" htmlFor="s-day">
              <input id="s-day" type="date" className={dcInput} value={day} onChange={(e) => setDay(e.target.value)} />
            </DcField>
            <DcField label="Starts" htmlFor="s-start">
              <input id="s-start" type="time" className={dcInput} value={start} onChange={(e) => setStart(e.target.value)} />
            </DcField>
            <DcField label={<>Ends<DcLabelNote>optional</DcLabelNote></>} htmlFor="s-end">
              <input id="s-end" type="time" className={dcInput} value={end} onChange={(e) => setEnd(e.target.value)} />
            </DcField>
          </div>
          <DcField label={<>Room<DcLabelNote>optional</DcLabelNote></>} htmlFor="s-room" error={clash ? `Busy — ${clash.title} runs there ${agendaTime(clash.starts_at, tz)}${clash.ends_at ? `–${agendaTime(clash.ends_at, tz)}` : ""}` : undefined}>
            <input id="s-room" list="s-rooms" className={cn(dcInput, clash && "border-dc-bad-ink")} value={room} maxLength={120} onChange={(e) => setRoom(e.target.value)} placeholder="Main hall" />
            <datalist id="s-rooms">
              {[...new Set(items.map((i) => i.location?.trim()).filter(Boolean))].map((r) => (
                <option key={r} value={r!} />
              ))}
            </datalist>
          </DcField>
          {clash && freeOne ? (
            <div className="flex items-center gap-3 rounded-dc-lg border border-dc-info-line bg-dc-link-soft px-4 py-3">
              <p className="dc-small-medium min-w-0 flex-1 text-dc-ink">{freeOne} is free then</p>
              <DcButton size="sm" onClick={() => setRoom(freeOne)}>
                Use {freeOne}
              </DcButton>
            </div>
          ) : clash ? (
            <p className="dc-caption text-dc-text">Parallel sessions in one room are allowed; they show side by side.</p>
          ) : null}
          {picking ? (
            <div className="flex flex-col gap-2">
              <span className="dc-small-medium text-dc-ink">Speakers</span>
              <div className="flex flex-wrap gap-2">
                {eventSpeakers.map((s) => {
                  const on = ids.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setIds((cur) => (on ? cur.filter((x) => x !== s.id) : [...cur, s.id]))}
                      className={cn("flex items-center gap-2 rounded-dc-img border py-1 pr-3 pl-1", on ? "border-dc-accent-line bg-dc-accent-soft" : "border-dc-line bg-dc-bg hover:border-dc-line-hover")}
                    >
                      <DcAvatar text={initials(s.name)} size={24} />
                      <span className="dc-small text-dc-ink">{s.name}</span>
                    </button>
                  );
                })}
              </div>
              <p className="dc-caption text-dc-muted">Speakers are added under Speakers, beside the agenda.</p>
            </div>
          ) : null}
          {showTyped ? (
            <DcField label={<>{picking ? "Speaker as typed" : "Speaker"}<DcLabelNote>{picking ? "older session" : "optional"}</DcLabelNote></>} htmlFor="s-speaker">
              <input id="s-speaker" className={dcInput} value={typed} maxLength={120} onChange={(e) => setTyped(e.target.value)} placeholder="Ananya Iyer" />
            </DcField>
          ) : null}
          <DcField label={<>Description<DcLabelNote>optional</DcLabelNote></>} htmlFor="s-about">
            <textarea id="s-about" rows={3} className={cn(dcInput, "resize-y")} value={about} maxLength={1000} onChange={(e) => setAbout(e.target.value)} placeholder="Capped at 40. Mentor tickets have priority." />
          </DcField>
          {error ? (
            <p role="alert" className="dc-small text-dc-bad-ink">
              {error}
            </p>
          ) : null}
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-dc-line px-6 py-4">
          <DcButton tone="ghost" onClick={onClose}>
            Cancel
          </DcButton>
          <DcButton tone="accent" disabled={busy} onClick={submit}>
            {busy ? "Saving…" : editing ? "Save session" : "Add session"}
          </DcButton>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/* ── Running late (F17.7) ─────────────────────────────────────────────── */

function ShiftDialog({ items, now, tz, onClose }: { items: AgendaItem[]; now: number; tz: string; onClose: () => void }) {
  const { eventId } = useDcEventForm();
  const update = useUpdateAgendaItem(eventId);
  const [minutes, setMinutes] = React.useState(10);
  const [busy, setBusy] = React.useState(false);
  const later = items.filter((i) => ms(i.starts_at) > now);
  const move = async (by: number, list: AgendaItem[]) => {
    for (const i of list) {
      await update.mutateAsync({ id: i.id, body: { starts_at: new Date(ms(i.starts_at) + by * MIN).toISOString(), ends_at: i.ends_at ? new Date(ms(i.ends_at) + by * MIN).toISOString() : null } });
    }
  };
  const go = async () => {
    setBusy(true);
    try {
      await move(minutes, later);
      const moved = later;
      toast.success(`${moved.length} ${moved.length === 1 ? "session" : "sessions"} moved ${minutes} min later`, {
        description: `From ${agendaTime(new Date(ms(moved[0]!.starts_at) + minutes * MIN).toISOString(), tz)}. Screens and the event page follow.`,
        action: { label: "Undo", onClick: () => void move(-minutes, moved.map((m) => ({ ...m, starts_at: new Date(ms(m.starts_at) + minutes * MIN).toISOString(), ends_at: m.ends_at ? new Date(ms(m.ends_at) + minutes * MIN).toISOString() : null }))) },
      });
      onClose();
    } catch {
      setBusy(false);
    }
  };
  return (
    <AlertDialog open onOpenChange={(o) => (o ? null : onClose())}>
      <AlertDialogContent className="dc rounded-dc-modal border-dc-line bg-dc-bg">
        <AlertDialogHeader>
          <AlertDialogTitle className="dc-title-m text-dc-ink">Running over?</AlertDialogTitle>
          <AlertDialogDescription className="dc-body text-dc-text">
            Every session still to start — {later.length} of them — moves later by the same minutes. The event page, the app and the programme screens follow.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="flex flex-wrap gap-2">
          {[5, 10, 15, 30].map((m) => (
            <button key={m} type="button" aria-pressed={minutes === m} onClick={() => setMinutes(m)} className={cn("dc-small-medium h-9 rounded-dc-img border px-3", minutes === m ? "border-dc-accent-line bg-dc-accent text-dc-on-accent" : "border-dc-line bg-dc-bg text-dc-ink")}>
              {m} min
            </button>
          ))}
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel className="dc-body-medium h-9 rounded-dc-img border-dc-line bg-dc-bg text-dc-ink">Cancel</AlertDialogCancel>
          <DcButton tone="accent" disabled={busy || !later.length} onClick={() => void go()}>
            {busy ? "Moving…" : `Move ${later.length} later`}
          </DcButton>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

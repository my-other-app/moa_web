"use client";

/**
 * Setup › Team & roles (Figma F13.1, F13.2, F13.5).
 *
 * Who can work on this event, as the product has it: the club's own team
 * (every event, managed in the club's settings), the clubs co-hosting this
 * event (their owner and admins work on it, without money or deleting), and
 * this event's door volunteers. "Add people" adds volunteers one by one, or
 * invites a club to co-host.
 *
 * Not in the product (PARITY G43–G47): a person (not a club) as co-organiser,
 * bulk invites by email or phone, access only on the day, who's working now
 * (F13.3), and "access ended" after the event (F13.4).
 */

import * as React from "react";
import { ArrowRightIcon, MoreHorizontalIcon, PlusIcon, SearchIcon, Trash2Icon, XIcon } from "lucide-react";
import { COHOST_STATUS_LABEL, isLiveCohost, type CohostInvite } from "@moa/app-kit";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  cn,
} from "@moa/ui";

import { useAccess, useAccessList, type MemberRow } from "@/features/access";
import { NOTE_MAX, expiresText, slotsText, useCohostSearch, useCohosts, useEndCohost, useInviteCohost, type ClubPick } from "@/features/cohosts";
import type { EventDetail } from "@/features/events";
import { addVolunteerSchema, useAddVolunteer, useRemoveVolunteer, useVolunteers, type Volunteer } from "@/features/volunteers";

import { DcEventHeader, stageOf, useDcEvent } from "../event/event-frame";
import { V2 } from "../shell/nav";
import { useDcPage } from "../shell/dc-shell";
import { DcChoiceCard, DcField, DcLabelNote, dcInput } from "../ui/form";
import { DcAvatar, DcButton, DcPanel, DcTag } from "../ui/primitives";
import { DcErrorState, DcSkeletonPage } from "../ui/states";
import { useIsClient } from "../ui/use-client";

const initials = (name: string) =>
  name
    .replace(/@.*/, "")
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "?";
const volunteerName = (v: Volunteer) => v.full_name?.trim() || v.name?.trim() || v.email_id || v.email || "Volunteer";
const volunteerEmail = (v: Volunteer) => v.email_id || v.email || "";

function seen(iso: string | null, now: number): string {
  if (!iso) return "Hasn't signed in yet";
  const days = Math.floor((now - new Date(iso).getTime()) / 86_400_000);
  return days <= 0 ? "Signed in today" : days === 1 ? "Last active yesterday" : days < 30 ? `Last active ${days} days ago` : "Last active over a month ago";
}

/* ── Page ─────────────────────────────────────────────────────────────── */

export function DcEventSetupTeam({ eventId, open }: { eventId: number; open?: "volunteers" | "cohost" }) {
  const { detail, summary } = useDcEvent(eventId);
  const client = useIsClient();
  const [now] = React.useState(() => Date.now());
  const d = detail.data;
  useDcPage({
    crumbs: [{ label: "Events", href: `${V2}/events` }, { label: d?.name ?? "Event", href: `${V2}/events/${eventId}` }, { label: "Team & roles" }],
    eventId,
  });
  if (detail.isError) return <DcErrorState onRetry={() => detail.refetch()} />;
  if (!d || !client) return <DcSkeletonPage />;
  const stage = stageOf(d, summary.data);
  return (
    <div className="flex flex-col gap-5">
      <DcEventHeader detail={d} summary={summary.data} stage={stage} now={now} />
      <Body detail={d} now={now} startOpen={open} />
    </div>
  );
}

type Adding = "volunteers" | "cohost";

function Body({ detail, now, startOpen }: { detail: EventDetail; now: number; startOpen?: Adding }) {
  const eventId = detail.id;
  const { can } = useAccess();
  const team = useAccessList();
  const cohosts = useCohosts(eventId);
  const volunteers = useVolunteers(eventId);
  const [adding, setAdding] = React.useState<Adding | null>(startOpen ?? null);
  const [allOpen, setAllOpen] = React.useState(false);

  const members = (team.data?.members ?? []).filter((m) => m.status === "active");
  const invitedMembers = (team.data?.members ?? []).filter((m) => m.status === "invited");
  const invites = (cohosts.data?.items ?? []).filter((i) => isLiveCohost(i.status));
  const accepted = invites.filter((i) => i.status === "accepted");
  const pending = invites.filter((i) => i.status === "invited");
  const vols = volunteers.data ?? [];
  const isHost = cohosts.data ? cohosts.data.viewer_role !== "cohost" : true;
  const canCohost = Boolean(cohosts.data?.can_manage);
  const canAdd = can.edit_events;
  const fromClub = (team.data ? 1 : 0) + members.length;

  const sub = [
    team.data ? `${fromClub} from the club` : null,
    cohosts.data ? `${accepted.length} ${accepted.length === 1 ? "co-host club" : "co-host clubs"}` : null,
    `${vols.length} door ${vols.length === 1 ? "volunteer" : "volunteers"}`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="dc-title-l text-dc-ink">Team &amp; roles</h2>
          <p className="dc-small text-dc-text">{sub}</p>
        </div>
        {canAdd ? (
          <DcButton tone="accent" icon={PlusIcon} onClick={() => setAdding("volunteers")}>
            Add people
          </DcButton>
        ) : null}
      </div>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-4">
          {team.data ? (
            <DcPanel>
              <PanelHead title="From the club" meta="Every event" link={team.data.can_manage ? { href: "/access", label: "Club settings" } : undefined} />
              <ul className="flex flex-col divide-y divide-dc-line">
                <PersonRow name={team.data.owner_email ?? "The club's account"} line="Club owner" role="Owner" />
                {members.map((m) => (
                  <PersonRow key={m.id} name={m.full_name || m.email} line={seen(m.last_seen_at, now)} role={m.role_label} />
                ))}
              </ul>
              {invitedMembers.length ? (
                <p className="dc-small border-t border-dc-line bg-dc-subtle px-5 py-3 text-dc-text">
                  {invitedMembers.length} {invitedMembers.length === 1 ? "invite" : "invites"} to the club not accepted yet — {invitedMembers.map((m: MemberRow) => m.full_name || m.email).join(", ")}
                </p>
              ) : null}
            </DcPanel>
          ) : team.isPending ? null : (
            <DcPanel>
              <PanelHead title="From the club" meta="Every event" />
              <p className="dc-small px-5 py-4 text-dc-text">The club&apos;s team is managed by its owner and admins.</p>
            </DcPanel>
          )}

          <DcPanel>
            <PanelHead title="Only for this event" meta={isHost ? undefined : `Hosted by ${cohosts.data?.host.name ?? "another club"}`} />
            <ul className="flex flex-col divide-y divide-dc-line">
              {accepted.map((i) => (
                <CohostRow key={i.id} eventId={eventId} invite={i} canManage={canCohost} now={now} />
              ))}
              {vols.length ? (
                <li className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                  <DcAvatar text={initials(volunteerName(vols[0]!))} size={32} />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="dc-small-medium text-dc-ink">
                      {vols.length} door {vols.length === 1 ? "volunteer" : "volunteers"}
                    </span>
                    <span className="dc-caption truncate text-dc-text">
                      {vols.slice(0, 3).map(volunteerName).join(", ")}
                      {vols.length > 3 ? ` and ${vols.length - 3} more` : ""}
                    </span>
                  </span>
                  <DcTag tone="neutral" dot={false}>
                    Door
                  </DcTag>
                  <DcButton size="sm" onClick={() => setAllOpen(true)}>
                    See all
                  </DcButton>
                </li>
              ) : null}
              {!accepted.length && !vols.length ? (
                <li className="flex flex-col gap-3 px-5 py-5 sm:flex-row sm:items-center">
                  <p className="dc-small min-w-0 flex-1 text-dc-text">Nobody yet. Add door volunteers to check people in, or invite a club to run it with you.</p>
                  {canAdd ? (
                    <DcButton size="sm" onClick={() => setAdding("volunteers")}>
                      Add volunteers
                    </DcButton>
                  ) : null}
                </li>
              ) : null}
            </ul>
            {pending.length ? (
              <div className="flex flex-col gap-2 border-t border-dc-line bg-dc-subtle px-5 py-3">
                {pending.map((i) => (
                  <CohostRow key={i.id} eventId={eventId} invite={i} canManage={canCohost} now={now} compact />
                ))}
              </div>
            ) : null}
          </DcPanel>
        </div>

        <RolesPanel roles={team.data?.roles ?? []} />
      </div>

      {adding ? (
        <AddSheet
          eventId={eventId}
          start={adding}
          canCohost={canCohost && isHost}
          slots={cohosts.data ? slotsText(cohosts.data.slots_left, cohosts.data.limit) : null}
          onClose={() => setAdding(null)}
        />
      ) : null}
      <VolunteersSheet eventId={eventId} list={vols} open={allOpen} onOpenChange={setAllOpen} canEdit={canAdd} onAdd={() => (setAllOpen(false), setAdding("volunteers"))} />
    </div>
  );
}

/* ── Rows ─────────────────────────────────────────────────────────────── */

function PanelHead({ title, meta, link }: { title: string; meta?: string; link?: { href: string; label: string } }) {
  return (
    <header className="flex min-h-[50px] flex-wrap items-center gap-x-3 gap-y-1 border-b border-dc-line px-5 py-4">
      <h3 className="dc-eyebrow min-w-0 flex-1 text-dc-muted">{title}</h3>
      {meta ? <span className="dc-small text-dc-muted">{meta}</span> : null}
      {link ? (
        <a href={link.href} className="dc-small-medium inline-flex items-center gap-1 text-dc-link hover:underline">
          {link.label} <ArrowRightIcon className="size-3.5" aria-hidden="true" />
        </a>
      ) : null}
    </header>
  );
}

function PersonRow({ name, line, role }: { name: string; line: string; role: string }) {
  return (
    <li className="flex items-center gap-3 px-5 py-3">
      <DcAvatar text={initials(name)} size={32} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="dc-small-medium truncate text-dc-ink">{name}</span>
        <span className="dc-caption truncate text-dc-text">{line}</span>
      </span>
      <DcTag tone="neutral" dot={false}>
        {role}
      </DcTag>
    </li>
  );
}

const ITEM = "dc-body gap-2.5 rounded-dc px-2.5 py-2 text-dc-ink focus:bg-dc-sunken focus:text-dc-ink [&_svg]:text-dc-muted";

function CohostRow({ eventId, invite, canManage, now, compact }: { eventId: number; invite: CohostInvite; canManage: boolean; now: number; compact?: boolean }) {
  const end = useEndCohost(eventId);
  const invited = invite.status === "invited";
  const action = invited ? "Cancel the invite" : "End co-hosting";
  if (compact) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <p className="dc-small min-w-0 flex-1 text-dc-text">
          <span className="dc-small-medium text-dc-ink">{invite.club.name}</span> hasn&apos;t accepted yet
          {invite.expires_at ? ` · ${expiresText(invite.expires_at, new Date(now))}` : ""}
        </p>
        {canManage ? (
          <DcButton size="sm" disabled={end.isPending} onClick={() => end.mutate(invite.id)}>
            {action}
          </DcButton>
        ) : null}
      </div>
    );
  }
  return (
    <li className="flex flex-wrap items-center gap-3 px-5 py-3.5">
      <DcAvatar text={initials(invite.club.name)} size={32} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="dc-small-medium truncate text-dc-ink">{invite.club.name}</span>
        <span className="dc-caption truncate text-dc-text">Co-host club · its owner and admins work on this event</span>
      </span>
      <DcTag tone="neutral" dot={false}>
        {invite.status === "accepted" ? "Co-host" : COHOST_STATUS_LABEL[invite.status]}
      </DcTag>
      {canManage ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" aria-label={`More for ${invite.club.name}`} className="inline-grid size-8 place-items-center rounded-dc-img text-dc-ink hover:bg-dc-sunken data-[state=open]:bg-dc-sunken">
              <MoreHorizontalIcon className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="dc w-48 rounded-dc-lg border border-dc-line bg-dc-bg p-1">
            <DropdownMenuItem className={cn(ITEM, "text-dc-live focus:text-dc-live [&_svg]:text-dc-live")} onClick={() => end.mutate(invite.id)}>
              <XIcon className="size-4" strokeWidth={1.75} /> {action}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </li>
  );
}

/* ── Roles ────────────────────────────────────────────────────────────── */

const EVENT_ROLES = [
  { label: "Co-host club", description: "Their owner and admins work on this event: everything except money, deleting it and other co-hosts." },
  { label: "Door volunteer", description: "Checks people in on the day from their phone. Sees names and tickets; contacts stay hidden." },
];

function RolesPanel({ roles }: { roles: { label: string; description: string }[] }) {
  const list = [{ label: "Owner", description: "Everything, including who can sign in and money." }, ...roles, ...EVENT_ROLES];
  return (
    <DcPanel>
      <PanelHead title="What each role can do" />
      <dl className="flex flex-col gap-4 px-5 py-5">
        {list.map((r) => (
          <div key={r.label} className="flex flex-col gap-0.5">
            <dt className="dc-small-medium text-dc-ink">{r.label}</dt>
            <dd className="dc-caption text-dc-text">{r.description}</dd>
          </div>
        ))}
      </dl>
    </DcPanel>
  );
}

/* ── Add people (F13.2, F13.5) ────────────────────────────────────────── */

function AddSheet({ eventId, start, canCohost, slots, onClose }: { eventId: number; start: Adding; canCohost: boolean; slots: string | null; onClose: () => void }) {
  const [what, setWhat] = React.useState<Adding>(canCohost ? start : "volunteers");
  return (
    <Sheet open onOpenChange={(o) => (o ? null : onClose())}>
      <SheetContent side="right" className="dc flex w-full flex-col gap-0 border-dc-line bg-dc-bg p-0 sm:max-w-[470px]">
        <SheetHeader className="border-b border-dc-line px-6 py-5">
          <SheetTitle className="dc-title-m text-dc-ink">Add people for this event</SheetTitle>
          <SheetDescription className="dc-small text-dc-text">The club&apos;s own team works on every event; add them in Club settings.</SheetDescription>
        </SheetHeader>
        {canCohost ? (
          <div className="grid grid-cols-2 gap-3 px-6 pt-5">
            <DcChoiceCard on={what === "volunteers"} title="Door volunteers" body="Check people in on the day" onClick={() => setWhat("volunteers")} />
            <DcChoiceCard on={what === "cohost"} title="A club to co-host" body={slots ?? "They run it with you"} onClick={() => setWhat("cohost")} />
          </div>
        ) : null}
        {what === "volunteers" ? <AddVolunteers eventId={eventId} onClose={onClose} /> : <InviteClub eventId={eventId} onClose={onClose} />}
      </SheetContent>
    </Sheet>
  );
}

function AddVolunteers({ eventId, onClose }: { eventId: number; onClose: () => void }) {
  const add = useAddVolunteer(eventId);
  const [form, setForm] = React.useState({ full_name: "", email_id: "", phone: "" });
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [added, setAdded] = React.useState<string[]>([]);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const submit = () => {
    const parsed = addVolunteerSchema.safeParse(form);
    if (!parsed.success) return setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
    setErrors({});
    add.mutate(parsed.data, {
      onSuccess: () => {
        setAdded((a) => [...a, parsed.data.full_name]);
        setForm({ full_name: "", email_id: "", phone: "" });
      },
    });
  };
  return (
    <>
      <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-5">
        <DcField label="Name" htmlFor="v-name" error={errors.full_name}>
          <input id="v-name" className={dcInput} value={form.full_name} onChange={set("full_name")} placeholder="Kiran V." autoFocus />
        </DcField>
        <DcField label="Email" htmlFor="v-email" hint="They sign in with this email to open door mode" error={errors.email_id}>
          <input id="v-email" type="email" className={dcInput} value={form.email_id} onChange={set("email_id")} placeholder="kiran@example.com" />
        </DcField>
        <DcField label={<>Phone<DcLabelNote>optional</DcLabelNote></>} htmlFor="v-phone" error={errors.phone}>
          <input id="v-phone" type="tel" className={dcInput} value={form.phone} onChange={set("phone")} placeholder="+91 90000 00012" />
        </DcField>
        {added.length ? (
          <div className="rounded-dc-lg bg-dc-good-bg px-4 py-3">
            <p className="dc-small-medium text-dc-ink">Added: {added.join(", ")}</p>
            <p className="dc-caption text-dc-text">Add the next one, or close when you&apos;re done.</p>
          </div>
        ) : null}
      </div>
      <div className="flex items-center justify-end gap-2 border-t border-dc-line px-6 py-4">
        <DcButton tone="ghost" onClick={onClose}>
          {added.length ? "Done" : "Cancel"}
        </DcButton>
        <DcButton tone="accent" disabled={add.isPending} onClick={submit}>
          {add.isPending ? "Adding…" : added.length ? "Add another" : "Add volunteer"}
        </DcButton>
      </div>
    </>
  );
}

function InviteClub({ eventId, onClose }: { eventId: number; onClose: () => void }) {
  const [q, setQ] = React.useState("");
  const [picked, setPicked] = React.useState<ClubPick | null>(null);
  const [note, setNote] = React.useState("");
  const search = useCohostSearch(eventId, q);
  const invite = useInviteCohost(eventId);
  const items = search.data ?? [];
  return (
    <>
      <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-5">
        <p className="dc-small text-dc-text">They run this event with you and it shows on both clubs&apos; pages.</p>
        <label className="relative block">
          <span className="sr-only">Find a club</span>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-dc-muted" aria-hidden="true" />
          <input className={cn(dcInput, "pl-9")} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search clubs by name or @handle" autoFocus />
        </label>
        {items.length ? (
          <div className="flex flex-col gap-2" role="radiogroup" aria-label="Clubs">
            {items.map((c) => {
              const free = c.state === "invitable";
              return (
                <DcChoiceCard
                  key={c.club_id}
                  on={picked?.club_id === c.club_id}
                  title={c.name}
                  body={free ? (c.slug ? `@${c.slug}` : "Can be invited") : c.state === "invited" ? "Already invited" : c.state === "cohosting" ? "Already co-hosting" : "The host"}
                  onClick={() => (free ? setPicked(c) : undefined)}
                  className={cn(!free && "opacity-60")}
                />
              );
            })}
          </div>
        ) : q.trim().length >= 2 && !search.isFetching ? (
          <p className="dc-small text-dc-text">No club matches “{q.trim()}”.</p>
        ) : null}
        {picked ? (
          <DcField label={<>A note to them<DcLabelNote>optional</DcLabelNote></>} htmlFor="c-note">
            <textarea id="c-note" rows={3} maxLength={NOTE_MAX} className={cn(dcInput, "resize-y")} value={note} onChange={(e) => setNote(e.target.value)} placeholder="We'd love you to run the hackathon track with us." />
          </DcField>
        ) : null}
        <div className="rounded-dc-lg bg-dc-sunken px-4 py-3">
          <p className="dc-small-medium text-dc-ink">They have to accept</p>
          <p className="dc-caption text-dc-text">Their owner and admins get an email and see it on their Events page. Money and ticket prices stay with you.</p>
        </div>
      </div>
      <div className="flex items-center justify-end gap-2 border-t border-dc-line px-6 py-4">
        <DcButton tone="ghost" onClick={onClose}>
          Cancel
        </DcButton>
        <DcButton
          tone="accent"
          disabled={!picked || invite.isPending}
          onClick={() => picked && invite.mutate({ club_id: picked.club_id, name: picked.name, note: note.trim() || undefined }, { onSuccess: onClose })}
        >
          {invite.isPending ? "Sending…" : "Send invite"}
        </DcButton>
      </div>
    </>
  );
}

function VolunteersSheet({ eventId, list, open, onOpenChange, canEdit, onAdd }: { eventId: number; list: Volunteer[]; open: boolean; onOpenChange: (o: boolean) => void; canEdit: boolean; onAdd: () => void }) {
  const remove = useRemoveVolunteer(eventId);
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="dc flex w-full flex-col gap-0 border-dc-line bg-dc-bg p-0 sm:max-w-[470px]">
        <SheetHeader className="border-b border-dc-line px-6 py-5">
          <SheetTitle className="dc-title-m text-dc-ink">Door volunteers</SheetTitle>
          <SheetDescription className="dc-small text-dc-text">
            {list.length} for this event · doors, links and what each can do are in <a className="text-dc-link hover:underline" href={`/events/${eventId}/team`}>Event day › Door team</a>
          </SheetDescription>
        </SheetHeader>
        <ul className="flex flex-1 flex-col divide-y divide-dc-line overflow-y-auto">
          {list.map((v) => (
            <li key={v.id ?? volunteerEmail(v)} className="flex items-center gap-3 px-6 py-3">
              <DcAvatar text={initials(volunteerName(v))} size={32} />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="dc-small-medium truncate text-dc-ink">{volunteerName(v)}</span>
                <span className="dc-caption truncate text-dc-text">{[volunteerEmail(v), v.phone].filter(Boolean).join(" · ")}</span>
              </span>
              {canEdit && volunteerEmail(v) ? (
                <button
                  type="button"
                  aria-label={`Remove ${volunteerName(v)}`}
                  disabled={remove.isPending}
                  onClick={() => remove.mutate(volunteerEmail(v))}
                  className="inline-grid size-8 place-items-center rounded-dc-img text-dc-muted hover:bg-dc-sunken hover:text-dc-live"
                >
                  <Trash2Icon className="size-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
              ) : null}
            </li>
          ))}
        </ul>
        {canEdit ? (
          <div className="flex justify-end border-t border-dc-line px-6 py-4">
            <DcButton tone="accent" icon={PlusIcon} onClick={onAdd}>
              Add volunteers
            </DcButton>
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

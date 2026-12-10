"use client";

/**
 * Setup › Features (Figma F27.1, F27.2).
 *
 * The switches an event really has, in one list: review each sign-up, the
 * waiting list, guests giving a ticket back, the "High demand" tag,
 * merchandise at sign-up, swag at the door, registrations paid elsewhere.
 * They are the event form's fields and save with the event (the Save bar);
 * the waiting list saves at once, as it does today. Paid tickets are set on
 * Tickets & pricing, and need a payments account first (F27.2).
 *
 * What the product keeps on for every event (door mode, ID cards, the live
 * room, games, certificates, feedback) is listed as always there, with its
 * page: there is no switch to hide them, and the menu doesn't follow
 * switches (PARITY G51, G52).
 */

import * as React from "react";
import { useFormState } from "react-hook-form";
import { cn } from "@moa/ui";

import { useAccess } from "@/features/access";
import { useGateway } from "@/features/payments";
import { useEventPlan, useFeatureGate } from "@/features/plan";
import { useHoldOutcomes, useRequestCounts, useRequestsOnServer } from "@/features/requests";
import { useWaitlist, useWaitlistSettings } from "@/features/ticketing";

import { DcEventFormHost, useDcEventForm } from "../event/event-form-host";
import { DcEventHeader, stageOf, useDcEvent } from "../event/event-frame";
import { V2 } from "../shell/nav";
import { TRANSFER_STATUS, useSaveTransferSettings, useTransfers } from "@/features/ticket-transfer";
import { useDcPage } from "../shell/dc-shell";
import { DcSwitch, DcButton, DcPanel, DcSelect, DcTag, DcErrorState, DcSkeletonPage, useIsClient } from "@moa/dc";

export function DcEventSetupFeatures({ eventId }: { eventId: number }) {
  const { detail, summary } = useDcEvent(eventId);
  const client = useIsClient();
  const [now] = React.useState(() => Date.now());
  const d = detail.data;
  useDcPage({
    crumbs: [{ label: "Events", href: `${V2}/events` }, { label: d?.name ?? "Event", href: `${V2}/events/${eventId}` }, { label: "Features" }],
    eventId,
  });
  if (detail.isError) return <DcErrorState onRetry={() => detail.refetch()} />;
  if (!d || !client) return <DcSkeletonPage />;
  const stage = stageOf(d, summary.data);
  return (
    <div className="flex flex-col gap-5">
      <DcEventHeader detail={d} summary={summary.data} stage={stage} now={now} quiet />
      <DcEventFormHost eventId={eventId}>
        <Body />
      </DcEventFormHost>
    </div>
  );
}

type Flag = "requires_approval" | "allow_self_cancel" | "high_demand_label" | "merch_enabled" | "swag_enabled" | "external_payments_allowed";

function Body() {
  const { eventId, values } = useDcEventForm();
  const base = `${V2}/events/${eventId}`;
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="dc-title-l text-dc-ink">Features</h2>
        <p className="dc-small text-dc-text">What this event does beyond a simple sign-up — switch on only what you need</p>
      </div>

      <Group title="Sign-up">
        <ReviewRow />
        <HoldRow />
        <WaitlistRow />
        <PaidRow />
        <FlagRow name="allow_self_cancel" title="Guests can give a ticket back" body="A link in their emails cancels a free ticket before the event starts, so the place frees up" adds="Frees places for the waiting list" />
        <TransferRow />
        <FlagRow name="high_demand_label" title="“High demand” tag" body="Shown on the event page when places go fast — never a number" adds="On the public page only" />
        {values.has_fee ? (
          <FlagRow name="external_payments_allowed" title="Registrations paid elsewhere" body="Your own system can send people who paid outside MyOtherApp, through the API" adds="For clubs with API access" />
        ) : null}
      </Group>

      <Group title="On the day">
        <FlagRow name="merch_enabled" title="Merchandise at sign-up" body="People pick the club's items when they sign up and pay once with the ticket" adds="Adds a Merchandise tab" lock="merch" />
        <FlagRow name="swag_enabled" title="Swag at the door" body="Free things, counted out at the door by who gets what" adds="Adds a Swag tab" lock="swag" />
        <Always title="Door mode" body="Volunteers check people in on their phones" href={`/events/${eventId}/team`} />
        <Always title="ID cards" body="Print a card at check-in or in bulk" href={`/events/${eventId}/idcards`} />
        <Always title="Live room" body="Q&A, polls, quizzes and updates to guests' phones" href={`/events/${eventId}/live`} />
        <Always title="Games" body="Hero cards and the scavenger hunt" href={`/events/${eventId}/games`} />
        <Always title="Quests" body="Tasks and milestones that earn swag" href={`/events/${eventId}/quests`} />
      </Group>

      <Group title="After">
        <Always title="Certificates" body="For everyone who came, checkable online" href={`/events/${eventId}/certificates`} />
        <Always title="Feedback" body="Ratings and comments from people who came" href={`${base}/closeout`} />
      </Group>
    </div>
  );
}

const CUTOFFS = [0, 6, 12, 24, 48, 72].map((v) => ({ value: v, label: v ? `${v} h before` : "Until the start" }));

/**
 * Ticket transfer (BATCH14 item 1, waits on deploy; no Figma frame). A guest
 * may hand their ticket on once, up to the cutoff; hidden on a server without
 * it. The latest moves are listed under the row.
 */
function TransferRow() {
  const { eventId } = useDcEventForm();
  const q = useTransfers(eventId);
  const save = useSaveTransferSettings(eventId);
  const t = q.data;
  if (!t) return null;
  const s = t.settings;
  const moved = t.items.filter((x) => x.status === "accepted").length;
  return (
    <Row
      title="Guests can pass a ticket on"
      body="Once, to someone else's email, until the cutoff. The old ticket stops working at the door"
      adds={moved ? `${moved} moved so far` : "No money moves"}
      control={
        <span className="flex items-center gap-3">
          {s.enabled ? <DcSelect label="Transfers close" value={s.cutoff_hours} options={CUTOFFS} onChange={(v) => save.mutate({ enabled: true, cutoff_hours: Number(v) })} /> : null}
          <DcSwitch label="Guests can pass a ticket on" on={s.enabled} disabled={save.isPending} onChange={(v) => save.mutate({ enabled: v, cutoff_hours: s.cutoff_hours })} />
        </span>
      }
      note={
        t.items.length ? (
          <ul className="flex flex-col gap-1">
            {t.items.slice(0, 5).map((x) => {
              const st = TRANSFER_STATUS[x.status] ?? { label: x.status, tone: "neutral" as const };
              return (
                <li key={x.id} className="dc-caption flex items-center gap-2 text-dc-text">
                  <span className="min-w-0 flex-1 truncate">
                    {x.from.name ?? x.from.email ?? "A guest"} → {x.to.name ?? x.to.email ?? "someone"}
                  </span>
                  <DcTag tone={st.tone} size="sm">
                    {st.label}
                  </DcTag>
                </li>
              );
            })}
          </ul>
        ) : null
      }
    />
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <DcPanel>
      <header className="flex min-h-[50px] items-center border-b border-dc-line px-5 py-2.5">
        <h3 className="dc-eyebrow text-dc-muted">{title}</h3>
      </header>
      <ul className="flex flex-col divide-y divide-dc-line">{children}</ul>
    </DcPanel>
  );
}

function Row({ title, body, adds, note, control }: { title: string; body: string; adds?: React.ReactNode; note?: React.ReactNode; control: React.ReactNode }) {
  return (
    <li className="flex flex-col gap-2 px-5 py-3.5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-1 md:grid-cols-[minmax(0,1fr)_240px_auto]">
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="dc-small-medium text-dc-ink">{title}</span>
          <span className="dc-caption text-dc-text">{body}</span>
        </span>
        <span className="dc-caption text-dc-muted max-md:col-span-2 max-md:row-start-2">{adds}</span>
        <span className="flex justify-end max-md:col-start-2 max-md:row-start-1">{control}</span>
      </div>
      {note}
    </li>
  );
}

function FlagRow({ name, title, body, adds, lock, note }: { name: Flag; title: string; body: string; adds?: string; lock?: string; note?: React.ReactNode }) {
  const { form, values, eventId } = useDcEventForm();
  const { can } = useAccess();
  const plan = useEventPlan(eventId);
  const locked = lock ? plan.featureLock(lock) : null;
  const gate = useFeatureGate(lock ?? "", { eventId });
  const value = values[name];
  // Undefined: the event's detail didn't say (an older server). Nothing is shown, and nothing sent.
  if (value === undefined) return null;
  return (
    <Row
      title={title}
      body={locked ? `${body} · not on your plan` : body}
      adds={adds}
      note={note}
      control={
        can.edit_events ? (
          <DcSwitch on={Boolean(value)} label={title} onChange={(v) => (locked && v ? gate.prompt() : form.setValue(name, v, { shouldDirty: true }))} />
        ) : (
          <DcTag tone={value ? "good" : "neutral"} size="sm">
            {value ? "On" : "Off"}
          </DcTag>
        )
      }
    />
  );
}

function ReviewRow() {
  const { eventId, form, values } = useDcEventForm();
  const onServer = useRequestsOnServer(eventId);
  const counts = useRequestCounts(eventId);
  const { defaultValues } = useFormState({ control: form.control });
  if (onServer !== true) return null;
  const wasOn = defaultValues?.requires_approval === true;
  const pending = counts.data?.counts.pending ?? 0;
  const note =
    !wasOn && values.requires_approval ? (
      <p className="dc-caption text-dc-text">Anyone on the waiting list moves into Review, and gets the “Thanks for registering” email once.</p>
    ) : wasOn && values.requires_approval === false ? (
      <p className={cn("dc-caption", pending ? "rounded-dc bg-dc-warn-bg px-3 py-2 text-dc-ink" : "text-dc-text")}>
        {pending
          ? `${pending} ${pending === 1 ? "registration is" : "registrations are"} under review and stay there until you confirm or decline them; new people get their ticket straight away.`
          : "Once saved, new people get their ticket straight away."}
      </p>
    ) : null;
  return <FlagRow name="requires_approval" title="Review each sign-up" body="You confirm each registration before they get a ticket" adds="Adds Guests › Review" note={note} />;
}

/**
 * O22 decide-then-send (BATCH4 3a, waits on deploy): with review on, a
 * confirm or decline is kept private until "Send outcomes" on the Review
 * queue. Saves straight away. Hidden on a server without the setting.
 */
function HoldRow() {
  const { eventId, form } = useDcEventForm();
  const { can } = useAccess();
  const counts = useRequestCounts(eventId);
  const hold = useHoldOutcomes(eventId);
  const { defaultValues } = useFormState({ control: form.control });
  const page = counts.data;
  if (!page || !page.holdKnown || defaultValues?.requires_approval !== true) return null;
  const on = page.hold_outcomes;
  const unsent = page.unsent;
  return (
    <Row
      title="Decide first, tell people later"
      body={on ? "Confirms and declines stay private until you press Send outcomes on the Review queue" : "Each confirm or decline tells the person at once"}
      adds={unsent ? `Saves straight away · ${unsent} ${unsent === 1 ? "decision" : "decisions"} not sent yet` : "Saves straight away"}
      control={can.edit_events ? <DcSwitch on={on} label="Decide first, tell people later" disabled={hold.isPending} onChange={(v) => hold.mutate(v)} /> : null}
    />
  );
}

function WaitlistRow() {
  const { eventId } = useDcEventForm();
  const { can } = useAccess();
  const list = useWaitlist(eventId);
  const settings = useWaitlistSettings(eventId);
  const gate = useFeatureGate("waitlist", { eventId });
  if (list.data === null || list.isError) return null;
  const s = list.data?.settings;
  const allowed = s?.allowed !== false && !gate.locked;
  return (
    <Row
      title="Waiting list"
      body={allowed ? "When a ticket type is full, people can queue for a freed place" : "When a ticket type is full, people can queue · not on your plan"}
      adds="Saves straight away"
      control={can.edit_events ? <DcSwitch on={Boolean(s?.enabled)} label="Waiting list" disabled={!s || settings.isPending} onChange={(v) => (allowed ? settings.mutate({ enabled: v }) : gate.prompt())} /> : null}
    />
  );
}

/** Paid tickets: set on Tickets & pricing; a payments account comes first (F27.2). */
function PaidRow() {
  const { eventId, values } = useDcEventForm();
  const gateway = useGateway();
  const g = gateway.data as { available?: boolean; connected?: boolean } | undefined;
  const needsAccount = Boolean(g?.available && !g.connected);
  return (
    <Row
      title="Paid tickets"
      body={values.has_fee ? "People pay when they sign up; refunds from Guests" : "Charge for tickets and give refunds"}
      adds={needsAccount && !values.has_fee ? <span className="text-dc-warn-ink">Connect payments first</span> : "Set on Tickets & pricing"}
      control={
        <span className="flex items-center gap-2">
          <DcTag tone={values.has_fee ? "good" : "neutral"} size="sm">
            {values.has_fee ? "On" : "Off"}
          </DcTag>
          <DcButton size="sm" href={needsAccount && !values.has_fee ? "/payments" : `${V2}/events/${eventId}/setup/tickets`}>
            {needsAccount && !values.has_fee ? "Connect" : "Open"}
          </DcButton>
        </span>
      }
    />
  );
}

function Always({ title, body, href }: { title: string; body: string; href: string }) {
  return (
    <Row
      title={title}
      body={body}
      adds="Always there for every event"
      control={
        <DcButton size="sm" href={href}>
          Open
        </DcButton>
      }
    />
  );
}

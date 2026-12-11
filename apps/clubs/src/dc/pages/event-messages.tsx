"use client";

/**
 * Messages › Compose & sent (Figma F4.1–F4.4, F4.7).
 *
 * Before and after the day: the journey emails still to come (the event's
 * journey templates with their due time, on or off), what this event has
 * sent and how much of it got through, and New message (F4.2): a panel
 * docked beside the lists (a sheet below xl) to write one email to everyone,
 * to those inside or not yet in, by email and, when asked, as an app push.
 *
 * On the day (F4.3/F4.7): Send an update first: a short live update (schedule,
 * room, general) pushed to phones and shown as the event page's banner and
 * the big screen's ticker, to everyone registered or only to those inside,
 * with a phone preview and today's updates beneath.
 *
 * All of it on the current APIs: messages (one email to an audience, sent at
 * once), journey templates, push announcements, live updates.
 * Not in the product (PARITY G79–G84): WhatsApp on a message, "Waiting for
 * review" as an audience, saved drafts, read rates, a "Food & breaks" kind,
 * an AI assistant's draft waiting for approval.
 */

import * as React from "react";
import { PanelLeftCloseIcon, SendIcon } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Sheet, SheetContent, SheetTitle, cn, toast } from "@moa/ui";

import { useAccess } from "@/features/access";
import { useSendAnnouncement, usePushAudience } from "@/features/announcements";
import { newClientRef, emailTemplateFieldsSchema, useCreateTemplate, useAfterEvent, useAudienceCount, useEmailContext, useMessages, useSaveTemplate, useSendMessage, useTemplates, type JourneyStage, type Message } from "@/features/emails";
import { useCertificateSummary } from "@/features/certificates";
import type { EventDetail } from "@/features/events";
import { UPDATE_CHANNELS, UPDATE_KINDS, useUpdateMutations, useUpdateReach, useUpdates, type LiveUpdate, type UpdateChannel } from "@/features/live";

import { DcEventHeader, stageOf, useDcEvent, type StageKey } from "../event/event-frame";
import { V2 } from "../shell/nav";
import { useDcPage } from "../shell/dc-shell";
import { dcInput, DcCheckbox, DcSwitch, DcButton, DcKpiCard, DcPanel, DcPanelHeader, DcTag, DcErrorState, DcSkeletonPage, useIsClient, useMedia, type TagTone } from "@moa/dc";
import Link from "next/link";

const n = (v: number) => v.toLocaleString("en-IN");
const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);
const whenFmt = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short" });
const hm = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
const dayFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
const at = (iso: string) => `${whenFmt.format(new Date(iso))} · ${hm.format(new Date(iso))}`;

type Who = "ALL" | "CHECKED_IN" | "NOT_CHECKED_IN" | "CONFIRMED" | "WAITING_FOR_REVIEW";
/** The app push has no confirmed / waiting audience: those go by email only. */
// A push goes to registrations, and every registration holds a ticket (requests waiting for review are not registrations), so Confirmed is "all" (F4.2: Confirmed by email + app).
const PUSH_AUDIENCE: Partial<Record<Who, "all" | "attendees" | "non_attendees">> = { ALL: "all", CONFIRMED: "all", CHECKED_IN: "attendees", NOT_CHECKED_IN: "non_attendees" };
const WHO_LABEL: Record<string, string> = { ALL: "Everyone registered", CHECKED_IN: "Checked in", NOT_CHECKED_IN: "Not checked in", CONFIRMED: "Confirmed", WAITING_FOR_REVIEW: "Waiting for review" };
const JOURNEY_TO: Record<string, string> = { ALL: "everyone registered", CHECKED_IN: "everyone who came", NOT_CHECKED_IN: "confirmed, not checked in", CONFIRMED: "confirmed", WAITING_FOR_REVIEW: "people waiting for review" };
const JOURNEY_WHEN: Record<string, string> = { INVITE: "with the ticket", REQUEST_RECEIVED: "on registering", PRE_EVENT: "the day before", REMINDER: "as doors open", POST_EVENT: "after the close" };
/** Journey emails that go one by one as people arrive at a step: the When column says so (Figma F4.1). */
const RUNNING_WHEN: Record<string, string> = { INVITE: "as confirmed", REQUEST_RECEIVED: "as they register" };

/** `update`: a half-written day update to open with (the preview shows Figma F4.3's). */
export function DcEventMessages({ eventId, compose, update }: { eventId: number; compose?: boolean | ComposeDraft; update?: string }) {
  const { detail, summary } = useDcEvent(eventId);
  const client = useIsClient();
  const { can } = useAccess();
  const [now] = React.useState(() => Date.now());
  const d = detail.data;
  // Figma F4.4: once the event is over this page is "After the event", and the menu marks Automatic emails (owner, 11 Dec).
  const closed = d ? stageOf(d, summary.data) === "closed" : false;
  useDcPage({
    crumbs: [{ label: "Events", href: `${V2}/events` }, { label: d?.name ?? "Event", href: `${V2}/events/${eventId}` }, { label: "Messages" }],
    eventId,
    menuAs: closed ? `${V2}/events/${eventId}/messages/automatic` : null,
  });
  if (detail.isError) return <DcErrorState onRetry={() => detail.refetch()} />;
  if (!d || !client) return <DcSkeletonPage />;
  const stage = stageOf(d, summary.data);
  return (
    <Body head={<DcEventHeader detail={d} summary={summary.data} stage={stage} now={now} quiet={Boolean(can.edit_events) && stage !== "live" && stage !== "closed"} />} detail={d} stage={stage} now={now} initialCompose={compose} update={update} />
  );
}

function Body({ head, detail: d, stage, now, initialCompose, update }: { head: React.ReactNode; detail: EventDetail; stage: StageKey; now: number; initialCompose?: boolean | ComposeDraft; update?: string }) {
  if (stage === "closed") return <AfterEvent head={head} detail={d} initialCompose={Boolean(initialCompose)} />;
  return <Sent head={head} detail={d} stage={stage} now={now} initialCompose={initialCompose} update={update} />;
}

function Sent({ head, detail: d, stage, now, initialCompose, update }: { head: React.ReactNode; detail: EventDetail; stage: StageKey; now: number; initialCompose?: boolean | ComposeDraft; update?: string }) {
  const eventId = d.id;
  const { can } = useAccess();
  const [composing, setComposing] = React.useState(Boolean(initialCompose));
  const draft = typeof initialCompose === "object" ? initialCompose : undefined;
  const messages = useMessages(eventId, 1, 20);
  const templates = useTemplates(eventId);
  const live = stage === "live";
  const after = stage === "closed";
  const items = (messages.data?.items ?? []).filter((m) => m.kind !== "TEST");
  const sends = items.reduce((a, m) => a + m.recipients, 0);
  const sent = items.reduce((a, m) => a + m.sentCount, 0);
  // BATCH6 E4: delivered of sent when every message carries it; else sent of the sends.
  const heard = items.length > 0 && items.every((m) => m.deliveredCount !== null);
  const delivered = heard ? items.reduce((a, m) => a + (m.deliveredCount ?? 0), 0) : sent;
  const failed = items.reduce((a, m) => a + m.failedCount, 0);
  const journey = templates.data?.journey ?? [];
  // Custom emails on a timer (before the start / after the end) are coming up too, beside the journey's (Figma F4.1 "Your certificate").
  const startMs = d.event_datetime ? new Date(d.event_datetime).getTime() : null;
  const timed: JourneyStage[] = startMs === null ? [] : (templates.data?.custom ?? []).flatMap((t) => {
    const m = t.trigger.minutes ?? 0;
    if (t.trigger.mode === "BEFORE_START") return [{ stage: t.stage, label: t.name, description: "", template: t, dueAt: new Date(startMs - m * 60_000).toISOString(), lastMessage: null }];
    if (t.trigger.mode === "AFTER_END") return [{ stage: t.stage, label: t.name, description: "", template: t, dueAt: new Date(startMs + (d.duration ?? 0) * 3_600_000 + m * 60_000).toISOString(), lastMessage: null }];
    return [];
  });
  const coming = [...journey, ...timed]
    .filter((j) => (after ? j.stage === "POST_EVENT" || j.stage === "CUSTOM" : j.stage !== "INVITE") && (!j.lastMessage || !j.template.enabled) && (!j.dueAt || new Date(j.dueAt).getTime() > now))
    .sort((x, y) => (x.dueAt ? new Date(x.dueAt).getTime() : Infinity) - (y.dueAt ? new Date(y.dueAt).getTime() : Infinity));
  const byTemplate = new Map<string, JourneyStage>([
    ...(templates.data?.custom ?? []).map((t) => [t.id, { stage: t.stage, label: t.name, description: "", template: t, dueAt: null, lastMessage: null }] as const),
    ...journey.map((j) => [j.template.id, j] as const),
  ]);
  const canSend = Boolean(can.edit_events);
  const wide = useMedia("(min-width: 1280px)");
  const upd = useUpdates(eventId, live);
  const left = upd.data?.pushes_left_today ?? null;
  const limit = upd.data?.pushes_limit ?? null;
  // F4.3: on the day the page is the update composer and what went out today; a full message still opens from ?compose.
  const dayOnly = live && !composing;

  // F4.1: with the server's totals, "9 sent · 1,120 sends to 333 guests · 98% delivered"; before it, this page's.
  const sum = messages.data?.summary ?? null;
  const mon = messages.data?.thisMonth ?? null;
  const subtitle = sum && sum.messages
    ? `${n(sum.messages)} sent · ${n(sum.sends)} sends to ${n(sum.guests)} guests · ${sum.deliveredPct}% delivered${coming.length ? ` · ${coming.length} coming up` : ""}`
    : items.length
    ? `${n(items.length)} sent · ${n(sends)} sends · ${heard ? pct(delivered, sent) : pct(sent, sends)}% delivered${coming.length ? ` · ${coming.length} coming up` : ""}`
    : "Nothing sent yet";

  const side = composing && wide;
  const lists = (
    <div className={cn("flex min-w-0 flex-col gap-5", side && "pt-5 pr-7 pb-8")}>
      {head}
      {/* Figma F4.1: the action is 36 tall, centred on the title block. */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="dc-title-l text-dc-ink">{after ? "After the event" : "Messages"}</h2>
          <p className="dc-small text-dc-text">{after ? `What guests hear from you once it’s over · ${subtitle}` : live ? `On the day, short updates go to phones first${left !== null && limit !== null ? ` · ${n(left)} of ${n(limit)} pushes left today` : ""}` : subtitle}</p>
        </div>
        {canSend && !dayOnly ? (
          <DcButton tone={live || composing ? "secondary" : "accent"} size="sm" className="h-9" icon={SendIcon} onClick={() => setComposing(true)}>
            New message
          </DcButton>
        ) : null}
      </div>
      {live ? <SendUpdate eventId={eventId} canSend={canSend} messages={items} now={now} pushesLeft={left} initialText={update} /> : null}

      {dayOnly ? null : (
      <>
      <div className={cn("grid items-start gap-4", !composing && "lg:grid-cols-[minmax(0,1fr)_300px]")}>
        <DcPanel>
          <DcPanelHeader eyebrow={after ? "After-event journey" : "Coming up — journey emails"} meta={`${coming.length} scheduled`} action="Journey →" href={`${V2}/events/${eventId}/messages/automatic`} />
          {templates.isPending ? (
            <div className="m-4 h-24 animate-pulse rounded-dc bg-dc-sunken" />
          ) : coming.length ? (
            <ul className="divide-y divide-dc-line">
              {coming.map((j) => (
                <JourneyRow key={j.template.id} eventId={eventId} j={j} canEdit={canSend} />
              ))}
            </ul>
          ) : (
            <p className="dc-small px-5 py-6 text-dc-text">{after ? "No after-event email is set up." : "Nothing on a timer. Journey emails you switch on show here with when they go."}</p>
          )}
        </DcPanel>
        {!composing ? (
          <DcPanel className="max-lg:hidden">
            {/* F4.1 (owner, 10 Dec): the club's month, exactly as Figma; BATCH17 `thisMonth` ("—" from a server without it). */}
            <DcPanelHeader eyebrow="This month" />
            <dl className="flex flex-col gap-3 px-5 pt-[19px] pb-5">
              <Kv label="Sends" value={mon ? n(mon.sends) : "—"} />
              <Kv label="Delivered" value={mon?.deliveredPct != null ? `${mon.deliveredPct}%` : "—"} />
              <Kv label="Read (app + WhatsApp)" value={mon?.readPct != null ? `${mon.readPct}%` : "—"} />
              <Kv label="Did not arrive" value={mon ? n(mon.failed) : "—"} bad={(mon?.failed ?? 0) > 0} href={mon?.failed ? `${V2}/events/${eventId}/messages/log` : undefined} />
            </dl>
          </DcPanel>
        ) : null}
      </div>

      <DcPanel className="overflow-hidden">
        <DcPanelHeader eyebrow="Sent" meta="newest first" />
        {messages.isError ? (
          <DcErrorState onRetry={() => messages.refetch()} />
        ) : items.length === 0 && messages.isSuccess ? (
          <p className="dc-small px-5 py-6 text-dc-text">Messages you send, and journey emails as they go, are listed here with how many arrived.</p>
        ) : (
          <table className="w-full table-fixed border-collapse">
            <thead className="border-b border-dc-line bg-dc-sunken max-md:hidden">
              <tr className="dc-eyebrow text-left text-dc-muted">
                <th className="py-2.5 pr-3 pl-5 font-normal">Message</th>
                <th className={cn("w-[182px] py-2.5 pr-3 font-normal", composing ? "hidden" : "max-xl:hidden")}>To</th>
                <th className={cn("py-2.5 pr-3 font-normal max-sm:hidden", composing ? "w-[170px]" : "w-[212px]")}>Reached</th>
                <th className={cn("w-[130px] py-2.5 pr-5 font-normal", composing ? "hidden" : "max-lg:hidden")}>When</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dc-line">
              {items.map((m) => (
                <SentRow key={m.id} m={m} j={m.templateId ? byTemplate.get(m.templateId) : undefined} now={now} composing={composing} />
              ))}
            </tbody>
          </table>
        )}
      </DcPanel>
      </>
      )}
    </div>
  );

  return (
    <>
      {/* F4.2: the composer is a 440-wide column the full height of the page, beside the event header too; it bleeds over the content's padding (pt-5 pr-7 pb-8). */}
      <div className={cn("grid gap-5", side && "-mt-5 -mr-7 -mb-8 grid-cols-[minmax(0,1fr)_440px] gap-0")}>
        {lists}
        {composing ? (
          <>
            {wide ? (
              <aside className="border-l border-dc-line px-6 pt-5 pb-8">
                <Compose eventId={eventId} live={live} draft={draft} onClose={() => setComposing(false)} />
              </aside>
            ) : (
              <Sheet open onOpenChange={(o) => !o && setComposing(false)}>
                <SheetContent side="right" className="dc w-full overflow-y-auto border-dc-line bg-dc-bg p-0 text-dc-ink sm:max-w-[440px]">
                  <SheetTitle className="sr-only">New message</SheetTitle>
                  <Compose eventId={eventId} live={live} draft={draft} onClose={() => setComposing(false)} />
                </SheetContent>
              </Sheet>
            )}
          </>
        ) : null}
      </div>
    </>
  );
}

function Kv({ label, value, bad, href }: { label: string; value: string; bad?: boolean; href?: string }) {
  const v = <span className={cn("dc-mono text-[13px] font-medium", bad ? "text-dc-warn-ink" : "text-dc-ink")}>{value}</span>;
  return (
    <div className="flex h-5 items-center justify-between gap-3">
      <dt className="dc-small text-dc-text">{label}</dt>
      <dd>{href ? <a href={href} className="hover:underline">{v}</a> : v}</dd>
    </div>
  );
}

function JourneyRow({ eventId, j, canEdit }: { eventId: number; j: JourneyStage; canEdit: boolean }) {
  const save = useSaveTemplate({ kind: "event", eventId });
  const on = j.template.enabled;
  // Figma F4.1: "to 182 registered", "to confirmed, not checked in", "to everyone who came".
  const everyone = useAudienceCount(eventId, { who: "ALL", roles: [] }, j.template.audience.who === "ALL");
  const who = j.template.audience.who === "ALL" && everyone.data ? `${n(everyone.data.recipients)} registered` : (JOURNEY_TO[j.template.audience.who] ?? "everyone registered");
  return (
    <li className="grid items-center gap-x-3.5 gap-y-1 px-5 py-3 sm:min-h-[61px] sm:grid-cols-[150px_minmax(0,1fr)_auto]">
      <span className="dc-mono text-[12px] text-dc-text">{j.dueAt ? at(j.dueAt) : (JOURNEY_WHEN[j.stage] ?? "—")}</span>
      <span className="flex min-w-0 flex-col">
        <span className="dc-small-medium truncate leading-[18px] text-dc-ink">{j.template.subject || j.label}</span>
        <span className="dc-caption mt-0.5 truncate text-dc-text">to {who}</span>
      </span>
      <span className="justify-self-start sm:justify-self-end">
      {on ? (
        <DcTag tone="info">Scheduled</DcTag>
      ) : canEdit ? (
        <button
          type="button"
          disabled={save.isPending}
          onClick={() => {
            const fields = emailTemplateFieldsSchema.parse({ ...j.template, enabled: true });
            save.mutate({ templateId: j.template.id, fields }, { onSuccess: () => toast.success(`${j.label} is on`) });
          }}
          className="rounded-dc-full focus-visible:outline-2 focus-visible:outline-dc-link disabled:opacity-60"
        >
          {/* Figma F4.1: the neutral tag, which turns the email on. */}
          <DcTag tone="neutral" className="cursor-pointer hover:text-dc-ink">Off — turn on</DcTag>
        </button>
      ) : (
        <DcTag tone="neutral">Off</DcTag>
      )}
      </span>
    </li>
  );
}

function SentRow({ m, j, now, composing }: { m: Message; j?: JourneyStage; now: number; composing: boolean }) {
  // BATCH6 E4: a server that hears back says what arrived (delivered of sent); before it, sent of the audience.
  const p = m.deliveredCount !== null ? pct(m.deliveredCount, m.sentCount) : pct(m.sentCount, m.recipients);
  const bounced = m.bouncedCount ?? 0;
  const created = new Date(m.createdAt);
  const today = new Date(now).toDateString() === created.toDateString();
  // Figma F4.1: "Journey · with the ticket / on registering / sent by hand"; a running send says when it goes ("as confirmed").
  const stage = m.stage ?? j?.stage ?? null;
  const byHand = (m.triggerMode ?? j?.template.trigger.mode) === "MANUAL" && stage === "CUSTOM";
  const how = m.kind === "TEMPLATE" ? `Journey · ${byHand ? "sent by hand" : stage ? (JOURNEY_WHEN[stage] ?? j?.label.toLowerCase() ?? "automatic") : "automatic"}` : `Written here${m.createdByName ? ` by ${m.createdByName}` : ""}`;
  const running = m.kind === "TEMPLATE" && stage ? RUNNING_WHEN[stage] : undefined;
  return (
    <tr>
      <td className="h-[60px] py-3 pr-3 pl-5">
        <p className="dc-small-medium truncate leading-[18px] text-dc-ink">{m.subject || "(no subject)"}</p>
        <p className="dc-caption mt-0.5 truncate text-dc-text">{how}</p>
      </td>
      <td className={cn("dc-small py-3 pr-3 text-dc-text", composing ? "hidden" : "max-xl:hidden")}>{WHO_LABEL[m.audience] ?? "Picked guests"}</td>
      <td className="pt-4 pr-3 align-top max-sm:hidden">
        {/* F4.2: beside the composer the column is narrow; Figma lets the line run on under the panel's edge rather than cut it. */}
        <p className={cn("dc-mono text-[12px] text-dc-text", composing ? "whitespace-nowrap" : "truncate")}>
          {m.status === "SENDING" ? `sending · ${n(m.sentCount)} of ${n(m.recipients)}` : `${n(m.sentCount)} of ${n(m.recipients)} · ${p}% delivered${bounced ? ` · ${n(bounced)} bounced` : ""}`}
        </p>
        <div className={cn("mt-[3px] h-1 rounded-full bg-dc-sunken", composing && "w-[150px]")}>
          {/* Figma F4.1: the bar is how many it went to (182 of 182 fills it); the text carries the delivered %. */}
          <div className="h-1 rounded-full bg-dc-chart" style={{ width: `${pct(m.sentCount, m.recipients)}%` }} />
        </div>
      </td>
      <td className={cn("dc-mono pt-[13px] pr-5 pb-3 text-[12px] text-dc-text", composing ? "hidden" : "max-lg:hidden")}>{running ?? (today ? `Today ${hm.format(created)}` : dayFmt.format(created))}</td>
    </tr>
  );
}

// ─── After the event (F4.4) ─────────────────────────────────────────────

type AfterRow = { key: string; when: string; title: string; caption: string; tag: [string, TagTone]; action?: React.ReactNode; sent: boolean };

/**
 * F4.4 (owner, 10 Dec: build it as Figma draws it): one "After-event journey" panel —
 * the thank-you as sent, the event's unsent custom emails as drafts, the certificate
 * email waiting on certificates, and a suggested note to the no-shows — then four
 * figures. Data: BATCH17 `GET /messages/after` (null from a server without it), the
 * journey templates, the certificate summary and the event summary.
 */
function AfterEvent({ head, detail: d, initialCompose }: { head: React.ReactNode; detail: EventDetail; initialCompose?: boolean }) {
  const eventId = d.id;
  const { can } = useAccess();
  const canSend = Boolean(can.edit_events);
  const after = useAfterEvent(eventId);
  const templates = useTemplates(eventId);
  const certs = useCertificateSummary(eventId);
  const { summary } = useDcEvent(eventId);
  const [composeTo, setComposeTo] = React.useState<Who | null>(initialCompose ? "ALL" : null);
  const wide = useMedia("(min-width: 1280px)");
  const a = after.data ?? null;
  const came = a?.checkedIn ?? summary.data?.checked_in ?? 0;
  const noShows = Math.max(0, (summary.data?.registered ?? 0) - (summary.data?.checked_in ?? 0));
  const byId = new Map((templates.data?.custom ?? []).map((t) => [t.id, t] as const));
  const post = templates.data?.journey.find((j) => j.stage === "POST_EVENT");
  const toWho = (who: string | undefined) => (who === "CHECKED_IN" ? `${n(came)} who came` : who === "NOT_CHECKED_IN" ? `${n(noShows)} no-shows` : who === "ALL" ? `${n(summary.data?.registered ?? 0)} registered` : JOURNEY_TO[who ?? "ALL"] ?? "everyone registered");
  const lower = (t: string) => (/^[A-Z][a-z]/.test(t) ? t[0]!.toLowerCase() + t.slice(1) : t);
  const btn = "dc-small-medium inline-flex h-8 items-center rounded-dc-img border border-dc-line bg-dc-bg px-3 text-dc-ink hover:border-dc-line-hover focus-visible:outline-2 focus-visible:outline-dc-link";

  const rows: AfterRow[] = [];
  if (a?.thankYou) {
    const t = new Date(a.thankYou.sentAt);
    rows.push({ key: "thanks", when: `${dayFmt.format(t)} · ${hm.format(t)}`, title: post?.template.subject ?? "Thank you", caption: `to ${n(a.thankYou.recipients)} who came · ${n(a.replies)} ${a.replies === 1 ? "reply" : "replies"} so far`, tag: ["Sent", "good"], sent: true });
  } else if (post) {
    rows.push({ key: "thanks", when: post.dueAt ? `${dayFmt.format(new Date(post.dueAt))} · ${hm.format(new Date(post.dueAt))}` : "After", title: post.template.subject, caption: `to ${toWho(post.template.audience.who)}`, tag: post.template.enabled ? ["Scheduled", "info"] : ["Off", "neutral"], sent: false });
  }
  for (const dr of a?.drafts ?? []) {
    const t = byId.get(dr.templateId);
    const sub = dr.subject && dr.subject !== dr.name ? ` · ${lower(dr.subject)}` : "";
    rows.push({
      key: dr.templateId, when: "Draft", title: dr.name, caption: `to ${toWho(t?.audience.who ?? "CHECKED_IN")}${sub}`, tag: ["Ready to send", "warn"], sent: false,
      action: canSend ? <Link className={btn} href={`${V2}/events/${eventId}/messages/automatic/${dr.templateId}`}>Review</Link> : undefined,
    });
  }
  const issued = certs.data?.issued ?? 0;
  const canGet = Math.max(0, (certs.data?.attended ?? 0) - issued);
  if (certs.data && issued === 0 && canGet > 0) {
    rows.push({
      key: "cert", when: "Waiting", title: "Your certificate", caption: `to ${n(canGet)} who came · goes out when certificates are issued`, tag: ["Needs certificates", "neutral"], sent: false,
      action: canSend ? <Link className={btn} href={`${V2}/events/${eventId}/closeout/certificates`}>Issue first</Link> : undefined,
    });
  }
  if (noShows > 0 && !(a?.drafts ?? []).some((dr) => byId.get(dr.templateId)?.audience.who === "NOT_CHECKED_IN")) {
    rows.push({
      key: "missed", when: "Suggested", title: "Sorry we missed you", caption: `to ${n(noShows)} no-shows · recording + the next event`, tag: ["Suggested", "info"], sent: false,
      action: canSend ? <button type="button" className={btn} onClick={() => setComposeTo("NOT_CHECKED_IN")}>Write it</button> : undefined,
    });
  }
  const sentRows = rows.filter((r) => r.sent).length;
  const pctOf = (v: number, of: number) => (of > 0 ? Math.round((v / of) * 100) : 0);

  const compose = composeTo ? <Compose eventId={eventId} live={false} after initialWho={composeTo} onClose={() => setComposeTo(null)} /> : null;
  return (
    <div className={cn("grid gap-5", composeTo && wide && "-mt-5 -mr-7 -mb-8 grid-cols-[minmax(0,1fr)_440px] gap-0")}>
      <div className={cn("flex min-w-0 flex-col gap-5", composeTo && wide && "pt-5 pr-7 pb-8")}>
        {head}
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="dc-title-l text-dc-ink">After the event</h2>
          <p className="dc-small text-dc-text">What guests hear from you once it’s over{rows.length ? ` · ${n(sentRows)} sent, ${n(rows.length - sentRows)} to go` : ""}</p>
        </div>
        <DcPanel>
          <DcPanelHeader eyebrow="After-event journey" meta={rows.length ? `${n(sentRows)} of ${n(rows.length)} sent` : undefined} />
          {after.isError ? (
            <DcErrorState onRetry={() => after.refetch()} />
          ) : after.isPending || templates.isPending ? (
            <div className="m-4 h-24 animate-pulse rounded-dc bg-dc-sunken" />
          ) : rows.length ? (
            <ul className="divide-y divide-dc-line">
              {rows.map((r) => (
                <li key={r.key} className="grid items-center gap-x-3.5 gap-y-1 px-5 py-3 sm:min-h-[61px] sm:grid-cols-[120px_minmax(0,1fr)_auto_120px]">
                  <span className="dc-mono text-[12px] text-dc-text">{r.when}</span>
                  <span className="flex min-w-0 flex-col">
                    <span className="dc-small-medium truncate leading-[18px] text-dc-ink">{r.title}</span>
                    <span className="dc-caption mt-0.5 truncate text-dc-text">{r.caption}</span>
                  </span>
                  <span className="justify-self-start sm:justify-self-end">
                    <DcTag tone={r.tag[1]}>{r.tag[0]}</DcTag>
                  </span>
                  <span className="justify-self-start sm:justify-self-end">{r.action}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="dc-small px-5 py-6 text-dc-text">No after-event email is set up. Switch on the thank-you under Journey, or write one to the people who came.</p>
          )}
        </DcPanel>
        {a ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <DcKpiCard label="Feedback replies" value={n(a.replies)} caption={`${pctOf(a.replies, came)}% of ${n(came)}${a.replies < came / 2 ? " · send a nudge?" : ""}`} />
            <DcKpiCard label="Recommend score" value={a.recommend ? `${a.recommend.score > 0 ? "+" : ""}${a.recommend.score}` : "—"} caption={a.recommend ? `${a.recommend.wouldRecommendPct}% would recommend` : "no answers yet"} />
            <DcKpiCard label="Certificates sent" value={n(issued)} caption={issued ? `of ${n(certs.data?.attended ?? 0)} who came` : `${n(canGet)} can get one`} />
            <DcKpiCard label="Unsubscribed" value={n(a.unsubscribed)} caption={a.thankYou ? "after the thank-you" : a.unsubscribedSince ? `since ${dayFmt.format(new Date(a.unsubscribedSince))}` : "since the event"} />
          </div>
        ) : null}
      </div>
      {composeTo ? (
        wide ? (
          <aside className="border-l border-dc-line px-6 pt-5 pb-8">{compose}</aside>
        ) : (
          <Sheet open onOpenChange={(o) => !o && setComposeTo(null)}>
            <SheetContent side="right" className="dc w-full overflow-y-auto border-dc-line bg-dc-bg p-0 text-dc-ink sm:max-w-[440px]">
              <SheetTitle className="sr-only">New message</SheetTitle>
              {compose}
            </SheetContent>
          </Sheet>
        )
      ) : null}
    </div>
  );
}

// ─── New message (F4.2) ─────────────────────────────────────────────────

/** A message half written: what New message opens with (the dev preview draws Figma F4.2's). */
export type ComposeDraft = { who?: Who; push?: boolean; subject?: string; body?: string };

function Compose({ eventId, live, after, initialWho, draft, onClose }: { eventId: number; live: boolean; after?: boolean; initialWho?: Who; draft?: ComposeDraft; onClose: () => void }) {
  const [who, setWho] = React.useState<Who>(initialWho ?? draft?.who ?? "ALL");
  const [email, setEmail] = React.useState(true);
  const [push, setPush] = React.useState(Boolean(draft?.push));
  const [subject, setSubject] = React.useState(draft?.subject ?? "");
  const [body, setBody] = React.useState(draft?.body ?? "");
  const saveDraft = useCreateTemplate({ kind: "event", eventId });
  const [ticket, setTicket] = React.useState(false);
  const [review, setReview] = React.useState(false);
  const [ref, setRef] = React.useState(newClientRef);
  const area = React.useRef<HTMLTextAreaElement>(null);
  const ctx = useEmailContext({ kind: "event", eventId });
  const all = useAudienceCount(eventId, { who: "ALL", roles: [] });
  const inside = useAudienceCount(eventId, { who: "CHECKED_IN", roles: [] }, live);
  const outside = useAudienceCount(eventId, { who: "NOT_CHECKED_IN", roles: [] }, live || Boolean(after));
  const confirmed = useAudienceCount(eventId, { who: "CONFIRMED", roles: [] });
  const waiting = useAudienceCount(eventId, { who: "WAITING_FOR_REVIEW", roles: [] });
  const reach = usePushAudience(eventId);
  const sendMail = useSendMessage(eventId);
  const sendPush = useSendAnnouncement();
  const count = { ALL: all, CHECKED_IN: inside, NOT_CHECKED_IN: outside, CONFIRMED: confirmed, WAITING_FOR_REVIEW: waiting }[who].data?.recipients ?? null;
  const pushTo = PUSH_AUDIENCE[who];
  const pushReach = pushTo ? (reach.data?.by_audience[pushTo].reachable ?? null) : null;
  const tokens = (ctx.data?.tokens ?? []).filter((t) => ["first_name", "event_name", "ticket_link", "event_date"].includes(t.key));
  const ok = subject.trim().length > 0 && body.trim().length > 0 && (email || (push && Boolean(pushTo)));
  const busy = sendMail.isPending || sendPush.isPending;
  // BATCH4 item 1 (waits on deploy): "Waiting for review" is sendable, one email per waiting request; they have no ticket yet, so no PDF.
  const waitingOnly = who === "WAITING_FOR_REVIEW";

  const insert = (key: string) => {
    const el = area.current;
    const token = `{{${key}}}`;
    if (!el) return setBody((b) => b + token);
    const s = el.selectionStart ?? body.length;
    const e = el.selectionEnd ?? body.length;
    setBody(body.slice(0, s) + token + body.slice(e));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + token.length, s + token.length);
    });
  };

  const send = async () => {
    try {
      if (email) await sendMail.mutateAsync({ subject: subject.trim(), body, audience: { who, roles: [] }, attachments: { ticketPdf: ticket && !waitingOnly, certificatePdf: false }, clientRef: ref });
      if (push && pushTo) {
        // A push can't carry tokens: they're taken out of its text.
        const plain = body.replace(/\{\{[^}]+\}\}/g, "").replace(/\s+/g, " ").trim().slice(0, 1000);
        await sendPush.mutateAsync({ eventId, input: { title: subject.trim().slice(0, 120), body: plain, audience: pushTo } });
      }
      setReview(false);
      setSubject("");
      setBody("");
      setRef(newClientRef());
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "It didn’t send");
    }
  };

  // G81: a draft is a custom email of the event's, sent by hand and switched off, as the after-event drafts are (F4.4).
  const keep = () =>
    saveDraft.mutate(
      {
        fields: emailTemplateFieldsSchema.parse({
          name: subject.trim().slice(0, 80) || "Draft message",
          subject: subject.trim() || "A note about {{event_name}}",
          design: { blocks: body.split(/\n{2,}/).filter((t) => t.trim()).map((text, i) => ({ kind: "paragraph", id: `pa-d${i}`, text })) },
          attachments: { ticketPdf: ticket && !waitingOnly, certificatePdf: false },
          audience: { who, roles: [] },
          trigger: { mode: "MANUAL" },
          enabled: false,
        }),
        stage: "CUSTOM",
      },
      { onSuccess: () => (toast.success("Saved as a draft under Automatic emails"), onClose()) }
    );

  // Figma F4.2 "composer": one column, 16 between every part (bar 36, eyebrows, cards, fields).
  return (
    <div className="flex flex-col gap-4 p-5 xl:p-0">
      <header className="flex h-9 items-center gap-2">
        <h3 className="dc-title-m flex-1 text-dc-ink">New message</h3>
        <button type="button" onClick={onClose} aria-label="Close" className="grid size-9 place-items-center rounded-dc-img text-dc-muted hover:bg-dc-sunken hover:text-dc-ink">
          <PanelLeftCloseIcon className="size-[18px]" strokeWidth={1.5} />
        </button>
      </header>
      <p className="dc-eyebrow text-dc-muted">Who gets it</p>
      {/* F4.2 (O19): Everyone · Confirmed · Waiting for review · Not in yet; "Inside" joins them on the day. */}
      <AudienceCard who={who} setWho={setWho} value="ALL" title="Everyone registered" note="confirmed and waiting" count={all.data?.recipients ?? null} />
      <AudienceCard who={who} setWho={setWho} value="CONFIRMED" title="Confirmed" note="have a ticket" count={confirmed.data?.recipients ?? null} />
      <AudienceCard who={who} setWho={setWho} value="WAITING_FOR_REVIEW" title="Waiting for review" note="not decided yet" count={waiting.data?.recipients ?? null} />
      {live ? <AudienceCard who={who} setWho={setWho} value="CHECKED_IN" title="Inside" note="checked in at the door" count={inside.data?.recipients ?? null} /> : null}
      <AudienceCard who={who} setWho={setWho} value="NOT_CHECKED_IN" title={after ? "Did not come" : "Not in yet"} note={live ? "have a ticket, not checked in" : after ? "had a ticket, never checked in" : "available on the event day"} count={outside.data?.recipients ?? null} disabled={!live && !after} />
      <p className="dc-eyebrow text-dc-muted">Channels</p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <label className="dc-small flex items-center gap-2 text-dc-ink">
          <DcSwitch on={email} onChange={setEmail} label="Email" /> Email
        </label>
        <label className="dc-small flex items-center gap-2 text-dc-ink" title={pushReach != null ? `${n(pushReach)} of them have the app` : undefined}>
          <DcSwitch on={push && Boolean(pushTo)} onChange={setPush} label="App push" disabled={!pushTo} /> App
        </label>
        {/* G79: a message can't go by WhatsApp yet (asked of the backend); the switch shows the channel, off. */}
        <label className="dc-small flex items-center gap-2 text-dc-ink" title="WhatsApp on a message is coming">
          <DcSwitch on={false} onChange={() => toast("WhatsApp on a message is coming. Email and app push send now.")} label="WhatsApp" /> WhatsApp
        </label>
      </div>
      <p className="dc-eyebrow text-dc-muted" id="compose-subject">Subject</p>
      <input aria-labelledby="compose-subject" value={subject} maxLength={200} onChange={(e) => setSubject(e.target.value)} className={cn(dcInput, "h-10 py-0")} placeholder="e.g. Workshop tracks: pick yours by Friday" />
      <p className="dc-eyebrow text-dc-muted" id="compose-message">Message</p>
      <textarea aria-labelledby="compose-message" ref={area} value={body} onChange={(e) => setBody(e.target.value)} className={cn(dcInput, "h-[140px] resize-none [scrollbar-width:none]")} placeholder={"Hi {{first_name}},\n\n…"} />
      {tokens.length ? (
        <div className="flex flex-wrap gap-1.5">
          {tokens.map((t) => (
            <button key={t.key} type="button" onClick={() => insert(t.key)} title={t.label} className="dc-mono h-6 rounded-dc-xs bg-dc-sunken px-2 text-dc-text hover:text-dc-ink">
              {`{{${t.key}}}`}
            </button>
          ))}
        </div>
      ) : null}
      {email && !waitingOnly ? (
        <label className="dc-small flex items-center gap-2 text-dc-ink">
          <DcCheckbox checked={ticket} onChange={(e) => setTicket(e.target.checked)} /> Attach each guest’s ticket PDF
        </label>
      ) : null}
      <footer className="flex flex-wrap items-center gap-2 border-t border-dc-line pt-3.5">
        <span className="dc-small-medium flex-1 text-dc-ink">
          {count != null ? `Reaches ${n(count)} guests` : "Counting…"} · {[email && "email", push && pushTo && "app"].filter(Boolean).join(" + ") || "pick a channel"}
        </span>
        <DcButton tone="ghost" size="sm" disabled={!subject.trim() || !body.trim() || saveDraft.isPending} onClick={keep}>
          {saveDraft.isPending ? "Saving…" : "Save draft"}
        </DcButton>
        <DcButton tone="accent" size="sm" disabled={!ok || busy} onClick={() => setReview(true)}>
          Review
        </DcButton>
      </footer>

      <Dialog open={review} onOpenChange={(o) => !busy && setReview(o)}>
        <DialogContent className="dc border-dc-line bg-dc-bg text-dc-ink sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle>Send “{subject.trim()}”?</DialogTitle>
            <DialogDescription>
              {`To ${WHO_LABEL[who]?.toLowerCase()}${count != null ? ` (${n(count)})` : ""} by ${[email && "email", push && `app push${pushReach != null ? ` (${n(pushReach)} with the app)` : ""}`].filter(Boolean).join(" and ")}. It goes now and can’t be unsent.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DcButton tone="ghost" disabled={busy} onClick={() => setReview(false)}>
              Back
            </DcButton>
            <DcButton tone="accent" icon={SendIcon} disabled={busy} onClick={() => void send()}>
              {busy ? "Sending…" : "Send now"}
            </DcButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AudienceCard({ who, setWho, value, title, note, count, disabled }: { who: Who; setWho: (w: Who) => void; value: Who; title: string; note: string; count: number | null; disabled?: boolean }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => setWho(value)}
      className={cn(
        // Figma F4.2: 10/14 inside the line, a 2px accent line when picked (58 tall, 60 picked).
        "flex w-full items-center gap-2.5 rounded-dc-lg px-3.5 py-2.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60",
        who === value && !disabled ? "border-2 border-dc-accent-line bg-dc-accent-soft" : "border border-dc-line bg-dc-bg hover:border-dc-line-hover",
      )}
    >
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="dc-small-medium text-dc-ink">{title}</span>
        <span className="dc-caption text-dc-muted">{note}</span>
      </span>
      <span className="dc-mono text-dc-text">{disabled ? "—" : count == null ? "…" : `${n(count)} guests`}</span>
    </button>
  );
}

// ─── Send an update (F4.3 / F4.7) ───────────────────────────────────────

const AUDIENCE_SHORT: Record<string, string> = { checked_in: "in the house", not_checked_in: "not in yet", registered: "everyone", CHECKED_IN: "in the house", NOT_CHECKED_IN: "not in yet", ALL: "everyone", CONFIRMED: "confirmed" };
/** Figma F4.3 sizes each chip to its label rounded up to whole pixels; the browser's unrounded text lands 1px short a chip. */
const CHIP_W: Record<LiveUpdate["kind"], number> = { schedule: 132, room: 110, food: 115, general: 74 };
const CHANNEL_LABEL: Record<UpdateChannel, string> = { push: "App push", whatsapp: "WhatsApp", email: "Email" };

/** One line of "Sent today": a live update or a message that went out today (F4.3). */
type TodayRow = { id: string; at: string; title: string; meta: string; bounced: number };

export function todayRows(updates: LiveUpdate[], messages: Message[], now: number): TodayRow[] {
  const day = new Date(now).toDateString();
  const kindLabel = (k: LiveUpdate["kind"]) => UPDATE_KINDS.find((x) => x.value === k)?.label ?? "Update";
  const rows: TodayRow[] = [
    ...updates.map((u) => ({
      id: `u-${u.id}`,
      at: u.sent_at,
      title: u.title && u.text !== u.title ? `${u.title}: ${u.text}` : u.text,
      meta: [`${kindLabel(u.kind)}`, `${AUDIENCE_SHORT[u.audience] ?? u.audience} ${n(u.recipients)}`, u.read_pct != null ? `read ${Math.round(u.read_pct)}%` : null].filter(Boolean).join(" · "),
      bounced: u.bounced ?? 0,
    })),
    ...messages.map((m) => ({
      id: `m-${m.id}`,
      at: m.createdAt,
      title: m.subject ?? (m.body.split("\n")[0] || "Message"),
      meta: [m.kind === "TEMPLATE" ? "Journey email" : "Message", `${AUDIENCE_SHORT[m.audience] ?? m.audience.toLowerCase().replace(/_/g, " ")} ${n(m.recipients)}`, m.bouncedCount ? `${n(m.bouncedCount)} bounced` : null].filter(Boolean).join(" · "),
      bounced: m.bouncedCount ?? 0,
    })),
  ];
  return rows.filter((r) => new Date(r.at).toDateString() === day).sort((x, y) => new Date(y.at).getTime() - new Date(x.at).getTime());
}

/**
 * F4.3: a short update to phones first. Food & breaks, Not in yet, WhatsApp/email,
 * read % and the daily push limit are backend asks (G79/G82/G83): read when the
 * server sends them; the controls show regardless and the server refuses what it can't do.
 */
function SendUpdate({ eventId, canSend, messages, now, pushesLeft, initialText }: { eventId: number; canSend: boolean; messages: Message[]; now: number; pushesLeft: number | null; initialText?: string }) {
  const updates = useUpdates(eventId);
  const { push } = useUpdateMutations(eventId);
  const [kind, setKind] = React.useState<LiveUpdate["kind"]>("schedule");
  const [text, setText] = React.useState(initialText ?? "");
  const [audience, setAudience] = React.useState<LiveUpdate["audience"]>("checked_in");
  const [channels, setChannels] = React.useState<Record<UpdateChannel, boolean>>({ push: true, whatsapp: true, email: false });
  const a = updates.data?.audience;
  const meta = UPDATE_KINDS.find((k) => k.value === kind)!;
  const counts: Record<LiveUpdate["audience"], number | null> = {
    checked_in: a?.checked_in ?? null,
    // Not in yet: the server's count, else everyone less those inside.
    not_checked_in: a ? (a.not_checked_in ?? a.registered - a.checked_in) : null,
    registered: a?.registered ?? null,
  };
  const reach = counts[audience];
  const on = UPDATE_CHANNELS.filter((c) => channels[c]);
  // Per channel: GET /updates/reach (batch 13); the page's `reach` from a server without the route.
  const reachQ = useUpdateReach(eventId, audience, on);
  const by = reachQ.data?.reach ?? updates.data?.reach?.[audience] ?? null;
  const parts = by ? on.flatMap((c) => (by[c] != null ? [`${n(by[c]!)} by ${c === "push" ? "app" : CHANNEL_LABEL[c]}`] : [])) : on.length === 1 && on[0] === "push" ? ["by app push"] : [];
  const today = todayRows(updates.data?.items ?? [], messages, now);
  const out = pushesLeft === 0 && channels.push;
  return (
    <div className="flex flex-col gap-5">
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <DcPanel>
          <DcPanelHeader eyebrow="Send an update" />
          <div className="flex flex-col gap-3.5 p-5">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Kind of update">
              {UPDATE_KINDS.map((k) => (
                <button
                  key={k.value}
                  type="button"
                  aria-pressed={kind === k.value}
                  onClick={() => setKind(k.value)}
                  style={{ minWidth: CHIP_W[k.value] }}
                  className={cn("dc-small-medium inline-flex h-8 items-center justify-center rounded-full border px-3 text-dc-ink", kind === k.value ? "border-dc-ink bg-dc-accent" : "border-dc-line bg-dc-bg hover:border-dc-line-hover")}
                >
                  {k.label}
                </button>
              ))}
            </div>
            <textarea value={text} maxLength={280} onChange={(e) => setText(e.target.value)} placeholder={meta.placeholder} aria-label="Update" className={cn(dcInput, "h-[72px] resize-none rounded-dc py-2.5")} />
            <p className="dc-eyebrow text-dc-muted">Who gets it</p>
            <div className="inline-flex gap-0.5 self-start rounded-dc bg-dc-sunken p-1" role="radiogroup" aria-label="Who gets it">
              {(["checked_in", "not_checked_in", "registered"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={audience === v}
                  onClick={() => setAudience(v)}
                  className={cn("dc-small-medium h-7 rounded-lg border px-3", audience === v ? "border-dc-accent-line bg-dc-accent text-dc-on-accent" : "border-transparent text-dc-text hover:text-dc-ink")}
                >
                  {v === "checked_in" ? "In the house" : v === "not_checked_in" ? "Not in yet" : "Everyone"}
                  {counts[v] !== null ? ` · ${n(counts[v]!)}` : ""}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-4">
              {UPDATE_CHANNELS.map((c) => (
                <label key={c} className="dc-small inline-flex items-center gap-2 text-dc-ink">
                  <DcSwitch on={channels[c]} onChange={(v) => setChannels((x) => ({ ...x, [c]: v }))} label={CHANNEL_LABEL[c]} />
                  {CHANNEL_LABEL[c]}
                </label>
              ))}
            </div>
            <div className="flex min-h-[45px] flex-wrap items-center gap-2 border-t border-dc-line pt-3">
              {/* Owner 11 Dec: the reach line opens the full page (F4.7), with how it reaches them by channel. */}
              <Link
                href={`${V2}/events/${eventId}/messages/update?audience=${audience}${text.trim() ? `&message=${encodeURIComponent(text.trim())}` : ""}`}
                title="Choose the channels on the full page"
                className="dc-small-medium min-w-0 flex-1 text-dc-ink hover:underline"
              >
                {out ? "No pushes left today — send by WhatsApp or email, or tomorrow" : reach === null ? "Reaches …" : [`Reaches ${n(reach)}`, ...parts].join(" · ")}
              </Link>
              {canSend ? (
                <DcButton
                  tone="accent"
                  size="sm"
                  icon={SendIcon}
                  disabled={!text.trim() || on.length === 0 || push.isPending}
                  onClick={() => push.mutate({ kind, text: text.trim(), audience, channels: on }, { onSuccess: () => setText("") })}
                >
                  Send now
                </DcButton>
              ) : null}
            </div>
          </div>
        </DcPanel>
        <DcPanel className="self-start">
          <DcPanelHeader eyebrow="On their phones" />
          <div className="flex flex-col gap-3.5 p-5">
            <div className="flex flex-col gap-1.5 rounded-[14px] bg-dc-hero px-3.5 py-3">
              <p className="dc-eyebrow text-dc-hero-muted">Myotherapp · now</p>
              <p className="dc-small-medium text-dc-accent">{meta.label}</p>
              <p className="dc-small break-words text-dc-on-dark">{text.trim() || meta.placeholder.replace(/^e\.g\. /, "")}</p>
            </div>
            <p className="dc-caption text-dc-muted">Also shows as a banner on the event page and the big screen ticker.</p>
          </div>
        </DcPanel>
      </div>
      <DcPanel className="overflow-hidden">
        <DcPanelHeader eyebrow="Sent today" meta={String(today.length)} />
        {today.length ? (
          <ul className="divide-y divide-dc-line">
            {today.map((r) => (
              <li key={r.id} className="grid min-h-[61px] items-center gap-x-3.5 gap-y-1 px-5 py-3 sm:grid-cols-[120px_minmax(0,1fr)_auto]">
                <span className="dc-mono text-[12px] leading-4 text-dc-text">{hm.format(new Date(r.at))}</span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="dc-small-medium truncate text-dc-ink">{r.title}</span>
                  <span className="dc-caption truncate text-dc-muted">{r.meta}</span>
                </span>
                <DcTag className="justify-self-start" tone={r.bounced ? "warn" : "good"}>{r.bounced ? `${n(r.bounced)} bounced` : "Delivered"}</DcTag>
              </li>
            ))}
          </ul>
        ) : (
          <p className="dc-small px-5 py-6 text-dc-text">Nothing sent today yet.</p>
        )}
      </DcPanel>
    </div>
  );
}

"use client";

/**
 * Messages › Automatic emails (Figma F10.1, F10.3–F10.5).
 *
 * Every email that goes out by itself, in the order guests get them:
 * - When someone registers: the registration review emails (thanks for
 *   registering, confirmed, pay for your ticket, not confirmed, closed
 *   before review), when the event reviews registrations, and the ticket
 *   email (the journey's Invite);
 * - Before the day: the day before (Pre-event);
 * - On the day: doors are open (Reminder, to people not inside yet);
 * - After: thank you (Post-event) and the certificate email.
 *
 * Each row: on or off (journey emails; review emails are always on while the
 * event reviews registrations), when and to whom, how it went, the channel,
 * whose words (the event's own or the club's default), and a menu: edit (the
 * current editor until F10.2 is rebuilt), send to people who missed it (F10.3,
 * the review emails' send-again, with its count and a confirm step).
 * On the day, an email going out leads with its progress (F10.4); after,
 * the page is a record of what went out (F10.5).
 *
 * Not in the product (PARITY G88–G90): WhatsApp on these emails, scheduling a
 * send-again, WhatsApp credits and their warning (F10.6).
 */

import * as React from "react";
import { MoreHorizontalIcon } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, cn, toast } from "@moa/ui";

import { useAccess } from "@/features/access";
import {
  REVIEW_RESEND_WHO,
  emailTemplateFieldsSchema,
  newClientRef,
  useResendReviewEmail,
  useReviewEmails,
  useReviewResendCount,
  useSaveTemplate,
  useTemplates,
  type JourneyStage,
  type ReviewEmail,
} from "@/features/emails";
import type { EventDetail } from "@/features/events";

import { DcEventHeader, stageOf, useDcEvent, type StageKey } from "../event/event-frame";
import { V2 } from "../shell/nav";
import { useDcPage } from "../shell/dc-shell";
import { DcSwitch } from "../ui/form";
import { DcButton, DcPanel, DcPanelHeader, DcTag } from "../ui/primitives";
import { DcErrorState, DcSkeletonPage } from "../ui/states";
import { useIsClient } from "../ui/use-client";

const n = (v: number) => v.toLocaleString("en-IN");
const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);
const when = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false });
const WHO: Record<string, string> = { ALL: "everyone with a ticket", CHECKED_IN: "people who came", NOT_CHECKED_IN: "people not inside yet" };

/** The review stages, in the order a registration moves, with what they say on the page. */
const REVIEW_ROWS: { stage: string; title: string; note: string }[] = [
  { stage: "REQUEST_RECEIVED", title: "Thanks for registering", note: "As soon as someone registers · to that person" },
  { stage: "REQUEST_APPROVED", title: "You’re confirmed", note: "When you confirm someone · with their ticket" },
  { stage: "REQUEST_APPROVED_PAY", title: "Pay for your ticket", note: "When you confirm someone for a paid ticket · with the pay link" },
  { stage: "REQUEST_DECLINED", title: "Not confirmed", note: "When you decline someone and leave “Email them” on" },
  { stage: "REQUEST_LAPSED", title: "Expired · not paid in time", note: "If a confirmed place isn’t paid by its pay-by time" },
  { stage: "REQUEST_UNANSWERED", title: "Closed before review", note: "If the event ends while someone is still waiting · once each" },
];

/** A switch that can't be turned off reads as on, not as greyed out. */
/** Phone: switch · text · menu, with the channel under the text. Wider: the Figma columns. */
const ROW = "grid grid-cols-[44px_minmax(0,1fr)_32px] items-start gap-x-3 gap-y-1 px-5 py-4 md:items-center md:gap-x-3.5";
const CHANNEL = "dc-small text-dc-text max-md:col-start-2 max-md:row-start-2 max-md:text-dc-muted";
const LOCKED = "disabled:opacity-100 disabled:cursor-default";

type Row =
  | { kind: "journey"; group: Group; title: string; j: JourneyStage }
  | { kind: "review"; group: Group; title: string; note: string; r: ReviewEmail }
  | { kind: "certificate"; group: Group };
type Mode = "plan" | "live" | "after";
type Group = "register" | "before" | "day" | "after";
const GROUP_LABEL: Record<Group, string> = { register: "When someone registers", before: "Before the day", day: "On the day", after: "After" };
const JOURNEY_GROUP: Record<string, Group> = { INVITE: "register", PRE_EVENT: "before", REMINDER: "day", POST_EVENT: "after" };
const JOURNEY_TITLE: Record<string, string> = { INVITE: "Your ticket", PRE_EVENT: "The day before", REMINDER: "Doors are open", POST_EVENT: "Thank you" };

export function DcEventAutomaticEmails({ eventId, resend }: { eventId: number; resend?: string }) {
  const { detail, summary } = useDcEvent(eventId);
  const client = useIsClient();
  const [now] = React.useState(() => Date.now());
  const d = detail.data;
  useDcPage({
    crumbs: [{ label: "Events", href: `${V2}/events` }, { label: d?.name ?? "Event", href: `${V2}/events/${eventId}` }, { label: "Automatic emails" }],
    eventId,
  });
  if (detail.isError) return <DcErrorState onRetry={() => detail.refetch()} />;
  if (!d || !client) return <DcSkeletonPage />;
  const stage = stageOf(d, summary.data);
  return (
    <div className="flex flex-col gap-5">
      <DcEventHeader detail={d} summary={summary.data} stage={stage} now={now} />
      <Body detail={d} stage={stage} now={now} initialResend={resend ?? null} />
    </div>
  );
}

function Body({ detail: d, stage, now, initialResend }: { detail: EventDetail; stage: StageKey; now: number; initialResend: string | null }) {
  const eventId = d.id;
  const { can } = useAccess();
  const templates = useTemplates(eventId);
  const review = useReviewEmails(eventId);
  const [resendStage, setResendStage] = React.useState<string | null>(initialResend);
  const paid = Boolean((d as { has_fee?: boolean }).has_fee);
  const after = stage === "closed";
  const mode: Mode = after ? "after" : stage === "live" ? "live" : "plan";
  const compact = mode !== "plan";
  const [shown, setShown] = React.useState<Group[]>([]);

  if (templates.isError) return <DcErrorState onRetry={() => templates.refetch()} />;
  if (!templates.data) return <div className="h-64 animate-pulse rounded-dc-xl bg-dc-sunken" />;

  const rows: Row[] = [];
  const byStage = new Map((review.data ?? []).map((r) => [r.stage, r]));
  for (const x of REVIEW_ROWS) {
    const r = byStage.get(x.stage as ReviewEmail["stage"]);
    if (r && !(x.stage === "REQUEST_LAPSED" && !paid)) rows.push({ kind: "review", group: "register", title: r.label?.trim() || x.title, note: x.note, r });
  }
  for (const j of templates.data.journey) rows.push({ kind: "journey", group: JOURNEY_GROUP[j.stage] ?? "after", title: JOURNEY_TITLE[j.stage] ?? j.label, j });
  rows.push({ kind: "certificate", group: "after" });
  const order: Group[] = ["register", "before", "day", "after"];
  rows.sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group));
  // The ticket email sits with the confirm emails, in the order a guest gets them.
  const invite = rows.findIndex((r) => r.kind === "journey" && r.j.stage === "INVITE");
  if (invite >= 0) {
    const [row] = rows.splice(invite, 1);
    const at = rows.findIndex((r) => r.kind === "review" && r.r.stage === "REQUEST_APPROVED_PAY");
    rows.splice(at >= 0 ? at : rows.filter((r) => r.group === "register").length, 0, row!);
  }

  const journey = templates.data.journey;
  const reviewRows = rows.filter((r): r is Extract<Row, { kind: "review" }> => r.kind === "review");
  const notNeeded = reviewRows.filter((r) => r.r.stage === "REQUEST_APPROVED_PAY" && !paid).length;
  const on = journey.filter((j) => j.template.enabled).length + reviewRows.length - notNeeded + 1;
  const off = journey.filter((j) => !j.template.enabled).length;
  const going = journey.find((j) => j.lastMessage?.status === "SENDING");
  const sentRows = journey.filter((j) => j.lastMessage).length + (review.data ?? []).filter((r) => r.lastResend).length;
  const passed = (j: JourneyStage) => j.dueAt != null && new Date(j.dueAt).getTime() < now;
  const toGo = journey.filter((j) => j.template.enabled && (!j.lastMessage || j.lastMessage.status === "SENDING") && !passed(j)).length + (going ? 1 : 0);
  // Live and after, a group that's done folds into one line on its heading.
  const done = (r: Row) => (r.kind === "review" ? true : r.kind === "journey" ? r.j.lastMessage?.status === "SENT" || (!r.j.template.enabled && passed(r.j)) : false);
  const folds = (g: Group, list: Row[]) => compact && !shown.includes(g) && list.every(done) && (mode === "after" ? g !== "after" : g === "register");
  const summary = (g: Group, list: Row[]) => {
    const js = list.filter((r): r is Extract<Row, { kind: "journey" }> => r.kind === "journey");
    if (g === "register") {
      const m = js.find((r) => r.j.stage === "INVITE")?.j.lastMessage;
      return `${n(list.length)} emails${m ? ` · ${n(m.sentCount)} tickets sent · ${pct(m.sentCount, m.recipients)}% arrived` : ""}`;
    }
    return js.map((r) => (r.j.lastMessage ? `${r.title} · ${n(r.j.lastMessage.sentCount)} sent · ${pct(r.j.lastMessage.sentCount, r.j.lastMessage.recipients)}% arrived` : `${r.title} · skipped, it was off`)).join(" · ");
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="dc-title-l text-dc-ink">Automatic emails</h2>
          <p className="dc-small text-dc-text">{after ? `Final · ${n(sentRows)} went out${off ? `, ${n(off)} ${off === 1 ? "was" : "were"} skipped` : ""}` : mode === "live" ? `${toGo ? `${n(toGo)} still to go out` : "Nothing else to go out today"} · ${n(on)} on${off ? `, ${n(off)} off` : ""}` : `They go out by themselves · ${n(on)} on${off ? `, ${n(off)} off` : ""}${notNeeded ? `, ${n(notNeeded)} not needed for a free event` : ""}`}</p>
        </div>
        <DcButton href={after ? `${V2}/events/${eventId}/messages/log` : "/emails"}>{after ? "Delivery log" : "Club defaults"}</DcButton>
      </div>

      {going?.lastMessage ? (
        <div className="rounded-dc-lg border border-dc-info-line bg-dc-link-soft px-4 py-3">
          <p className="dc-body-medium text-dc-ink">“{JOURNEY_TITLE[going.stage] ?? going.label}” is going out now</p>
          <p className="dc-small text-dc-text">
            {n(going.lastMessage.sentCount)} of {n(going.lastMessage.recipients)} sent · to {WHO[going.template.audience.who] ?? "everyone with a ticket"}
          </p>
          <div className="mt-2 h-1.5 max-w-[360px] rounded-full bg-dc-bg">
            <div className="h-1.5 rounded-full bg-dc-good-ink" style={{ width: `${pct(going.lastMessage.sentCount, going.lastMessage.recipients)}%` }} />
          </div>
        </div>
      ) : null}

      {mode === "after" ? (
        <div className="rounded-dc-lg bg-dc-sunken px-4 py-3">
          <p className="dc-body-medium text-dc-ink">Locked now the event is over</p>
          <p className="dc-small text-dc-text">Emails whose time has passed can’t go out any more. Certificates still go out when you issue them.</p>
        </div>
      ) : null}

      <DcPanel className="overflow-hidden">
        <DcPanelHeader eyebrow={after ? "What went out" : "In the order guests get them"} meta={`${rows.length} emails`} />
        {order.map((g) => {
          const list = rows.filter((r) => r.group === g);
          if (!list.length) return null;
          const folded = folds(g, list);
          const canFold = compact && list.every(done) && (mode === "after" ? g !== "after" : g === "register");
          return (
            <section key={g}>
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-y border-dc-line bg-dc-sunken px-5 py-2.5 first:border-t-0">
                <h3 className="dc-eyebrow text-dc-muted">{GROUP_LABEL[g]}</h3>
                {canFold ? (
                  <button type="button" aria-expanded={!folded} onClick={() => setShown((s) => (folded ? [...s, g] : s.filter((x) => x !== g)))} className="dc-small text-dc-text hover:text-dc-ink">
                    {folded ? summary(g, list) : "Fold"}
                  </button>
                ) : null}
              </div>
              {folded ? null : (
                <ul className="divide-y divide-dc-line">
                  {list.map((r, i) => (
                    <EmailRow key={i} eventId={eventId} row={r} paid={paid} now={now} mode={mode} canEdit={Boolean(can.edit_events)} onResend={(s) => setResendStage(s)} />
                  ))}
                </ul>
              )}
            </section>
          );
        })}
        {mode === "after" ? null : <p className="dc-caption border-t border-dc-line px-5 py-3 text-dc-muted">Change one here and only this event changes. Other events keep the club’s default. Sending to people who missed one is in each email’s ··· menu, with a confirm step.</p>}
      </DcPanel>

      {resendStage ? <ResendDialog eventId={eventId} stage={resendStage} title={REVIEW_ROWS.find((x) => x.stage === resendStage)?.title ?? "this email"} onClose={() => setResendStage(null)} /> : null}
    </div>
  );
}

function EmailRow({ eventId, row, paid, now, mode, canEdit, onResend }: { eventId: number; row: Row; paid: boolean; now: number; mode: Mode; canEdit: boolean; onResend: (stage: string) => void }) {
  const save = useSaveTemplate({ kind: "event", eventId });
  const compact = mode !== "plan";
  const grid = compact ? "md:grid-cols-[44px_minmax(0,1fr)_96px_auto] xl:grid-cols-[44px_minmax(0,1fr)_150px_140px]" : "md:grid-cols-[44px_minmax(0,1fr)_120px_124px_32px]";
  if (row.kind === "certificate") {
    return (
      <li className={cn(ROW, grid)}>
        <DcSwitch on label="Certificate email" disabled className={LOCKED} onChange={() => undefined} />
        <div className="flex min-w-0 flex-col">
          <span className="dc-body-medium text-dc-ink">Certificate</span>
          <span className="dc-small text-dc-text">When you issue certificates · to people who earn one</span>
          <span className="dc-small text-dc-muted">{mode === "after" ? "Issued from Closeout › Certificates" : mode === "live" ? "After you close the event" : "Set up in Closeout › Certificates"}</span>
        </div>
        <span className={CHANNEL}>Email</span>
        {compact ? null : <span className="max-md:hidden" />}
        {mode === "after" ? (
          <DcButton size="sm" href={`/events/${eventId}/certificates`} className="max-md:col-span-2 max-md:col-start-2 max-md:justify-self-start md:justify-self-end">
            Open Certificates
          </DcButton>
        ) : (
          <RowMenu label="Certificate" items={[{ label: "Open Certificates", href: `/events/${eventId}/certificates` }]} />
        )}
      </li>
    );
  }
  if (row.kind === "review") {
    const r = row.r;
    const notNeeded = r.stage === "REQUEST_APPROVED_PAY" && !paid;
    const last = r.lastResend;
    return (
      <li className={cn(ROW, grid, notNeeded && "opacity-60")}>
        <DcSwitch on={!notNeeded} label={`${row.title}: always on`} disabled className={notNeeded ? undefined : LOCKED} onChange={() => undefined} />
        <div className="flex min-w-0 flex-col">
          <span className="dc-body-medium text-dc-ink">{row.title}</span>
          <span className="dc-small text-dc-text">{notNeeded ? "Only for paid tickets — this event is free" : row.note}</span>
          <span className="dc-small text-dc-muted">
            {notNeeded ? "Not needed" : last ? `Last sent again: ${n(last.sent)} of ${n(last.recipients)}${last.status === "sending" ? " · sending" : ""}` : "Always on while you review registrations"}
          </span>
        </div>
        <span className={CHANNEL}>{notNeeded ? "—" : "Email"}</span>
        {compact ? null : <span className="max-md:hidden">{notNeeded ? null : <DcTag tone="neutral" dot={false}>{r.source === "event" ? "Event’s own" : "Club’s default"}</DcTag>}</span>}
        {notNeeded ? (
          <span className="max-md:hidden" />
        ) : (
          <RowMenu
            label={row.title}
            items={[
              { label: "Edit", href: `${V2}/events/${eventId}/messages/automatic/review/${r.stage.toLowerCase()}` },
              ...(r.resendable && canEdit ? [{ label: `Send to people who missed it${r.eligible ? ` (${n(r.eligible)})` : ""}`, onSelect: () => onResend(r.stage) }] : []),
            ]}
          />
        )}
      </li>
    );
  }
  const j = row.j;
  const t = j.template;
  const m = j.lastMessage;
  const due = j.dueAt ? new Date(j.dueAt) : null;
  const status = m
    ? m.status === "SENDING"
      ? `Sending now · ${n(m.sentCount)} of ${n(m.recipients)}`
      : `${n(m.sentCount)} sent · ${pct(m.sentCount, m.recipients)}% arrived${m.failedCount ? ` · ${n(m.failedCount)} didn’t` : ""}`
    : !t.enabled
      ? due && due.getTime() < now
        ? "Skipped — it was off"
        : "Off — it won’t go out. Most clubs keep this on."
      : due
        ? `Goes out ${when.format(due)}`
        : j.stage === "INVITE"
          ? "With each ticket"
          : "Not sent yet";
  return (
    <li className={cn(ROW, grid)}>
      <DcSwitch
        on={t.enabled}
        label={row.title}
        disabled={!canEdit || save.isPending || (mode === "after" && !(due && due.getTime() > now))}
        onChange={(v) => save.mutate({ templateId: t.id, fields: emailTemplateFieldsSchema.parse({ ...t, enabled: v }) }, { onSuccess: () => toast.success(`${row.title} is ${v ? "on" : "off"}`) })}
      />
      <div className="flex min-w-0 flex-col">
        <span className="dc-body-medium text-dc-ink">{row.title}</span>
        <span className="dc-small text-dc-text">
          {j.stage === "INVITE" ? "When someone gets a ticket — you confirm them, or add them yourself" : `${due ? when.format(due) : (j.description || "On its timer")} · to ${WHO[t.audience.who] ?? "everyone with a ticket"}`}
        </span>
        <span className={cn("dc-small", !t.enabled && !m ? "text-dc-ink" : "text-dc-muted")}>{status}</span>
        {m?.status === "SENDING" ? (
          <div className="mt-1.5 h-1 max-w-[240px] rounded-full bg-dc-sunken">
            <div className="h-1 rounded-full bg-dc-good-ink" style={{ width: `${pct(m.sentCount, m.recipients)}%` }} />
          </div>
        ) : null}
      </div>
      <span className={CHANNEL}>Email</span>
      {compact ? null : (
        <span className="max-md:hidden">
          <DcTag tone="neutral" dot={false}>{t.sourceId ? "Club’s default" : "Event’s own"}</DcTag>
        </span>
      )}
      <RowMenu label={row.title} items={[{ label: "Edit", href: `${V2}/events/${eventId}/messages/automatic/${encodeURIComponent(t.id)}` }]} />
    </li>
  );
}

function RowMenu({ label, items }: { label: string; items: { label: string; href?: string; onSelect?: () => void }[] }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-label={`More for ${label}`} className="grid size-8 place-items-center rounded-dc-img text-dc-text hover:bg-dc-sunken hover:text-dc-ink max-md:col-start-3 max-md:row-start-1 max-md:-mt-1 md:justify-self-end">
          <MoreHorizontalIcon className="size-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[220px]">
        {items.map((it) =>
          it.href ? (
            <DropdownMenuItem key={it.label} asChild>
              <a href={it.href}>{it.label}</a>
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem key={it.label} onSelect={it.onSelect}>
              {it.label}
            </DropdownMenuItem>
          ),
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** F10.3: who'd get a review email again, then send it. */
function ResendDialog({ eventId, stage, title, onClose }: { eventId: number; stage: string; title: string; onClose: () => void }) {
  const count = useReviewResendCount(eventId, stage, true);
  const resend = useResendReviewEmail(eventId);
  const [ref] = React.useState(newClientRef);
  const eligible = count.data?.eligible ?? null;
  const who = REVIEW_RESEND_WHO[stage as keyof typeof REVIEW_RESEND_WHO] ?? "everyone it applies to";
  return (
    <Dialog open onOpenChange={(o) => !o && !resend.isPending && onClose()}>
      <DialogContent className="dc border-dc-line bg-dc-bg text-dc-ink sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>
            Send “{title}” {eligible != null ? `to ${n(eligible)} ${eligible === 1 ? "person" : "people"}` : "again"}?
          </DialogTitle>
          <DialogDescription>It goes to {who}, each once, by email. It can’t be unsent.</DialogDescription>
        </DialogHeader>
        <div className="divide-y divide-dc-line rounded-dc-lg border border-dc-line">
          <div className="flex items-center justify-between px-4 py-3">
            <span className="dc-small text-dc-ink">Would get it now</span>
            <span className="dc-mono text-[13px] text-dc-ink">{eligible == null ? "…" : n(eligible)}</span>
          </div>
          {count.data?.withoutEmail ? (
            <div className="flex items-center justify-between px-4 py-3">
              <span className="dc-small text-dc-muted">No email address — skipped</span>
              <span className="dc-mono text-[13px] text-dc-muted">{n(count.data.withoutEmail)}</span>
            </div>
          ) : null}
        </div>
        {resend.isError ? <p className="dc-small text-dc-bad-ink">{resend.error instanceof Error ? resend.error.message : "It didn’t send."}</p> : null}
        <DialogFooter>
          <DcButton tone="ghost" disabled={resend.isPending} onClick={onClose}>
            Cancel
          </DcButton>
          <DcButton tone="accent" disabled={!eligible || resend.isPending} onClick={() => resend.mutate({ stage, clientRef: ref }, { onSuccess: onClose })}>
            {resend.isPending ? "Sending…" : `Send to ${eligible == null ? "…" : n(eligible)}`}
          </DcButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

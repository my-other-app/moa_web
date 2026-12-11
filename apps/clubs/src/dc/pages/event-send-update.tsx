"use client";

/**
 * Messages › Send an update, by channel (Figma F4.7; owner 11 Dec: the full
 * page opened from F4.3's inline composer).
 *
 * Who gets it (everyone with a ticket, only those inside, only those not here
 * yet), a title and a message, and how it reaches them: each person once, on
 * the fastest channel they have (app push, else WhatsApp, else email), with
 * the counts from GET /updates/reach (batch 13) as channels are switched.
 *
 * Batch 25: the title goes as its own field (≤80); the server heads the push
 * "{event}: {title}". A message left empty sends the title as the text.
 */

import * as React from "react";
import { cn } from "@moa/ui";

import { useAccess } from "@/features/access";
import { UPDATE_CHANNELS, useUpdateMutations, useUpdateReach, useUpdates, type LiveUpdate, type UpdateChannel } from "@/features/live";

import { DcEventHeader, stageOf, useDcEvent } from "../event/event-frame";
import { V2 } from "../shell/nav";
import { useDcPage } from "../shell/dc-shell";
import { dcInput, DcButton, DcField, DcPanel, DcPanelHeader, DcSwitch, DcErrorState, DcSkeletonPage, useIsClient } from "@moa/dc";

const n = (v: number) => v.toLocaleString("en-IN");

type Audience = LiveUpdate["audience"];
const WHO: { value: Audience; title: string; note: string }[] = [
  { value: "registered", title: "Everyone with a ticket", note: "Inside or not." },
  { value: "checked_in", title: "Only people inside", note: "Checked in at the door." },
  { value: "not_checked_in", title: "Only people not here yet", note: "Good for “doors close at 10”." },
];
const CHANNEL: Record<UpdateChannel, { label: string; note: string }> = {
  push: { label: "App push", note: "Signed in to the app on a phone" },
  whatsapp: { label: "WhatsApp", note: "No app — opted in to WhatsApp" },
  email: { label: "Email", note: "Neither of the above" },
};

/** One line for display: the title leads the text (older rows carry it inside the text). */
export function updateText(title: string, message: string): string {
  const t = title.trim(), m = message.trim();
  if (!t) return m;
  if (!m) return t;
  return `${t}${/[.:!?—-]$/.test(t) ? "" : ":"} ${m}`;
}

/** What goes to the server (batch 25): the title as its own field, the message as the text. */
export function updateBody(title: string, message: string): { title?: string; text: string } {
  const t = title.trim().replace(/\s+/g, " ").slice(0, 80), m = message.trim();
  return t ? { title: t, text: m || t } : { text: m };
}

/** "Each person gets it once. Uses 101 WhatsApp and 37 email credits." */
export function creditsLine(wa: number, email: number): string {
  const parts = [wa > 0 ? `${n(wa)} WhatsApp` : null, email > 0 ? `${n(email)} email` : null].filter(Boolean);
  return `Each person gets it once. ${parts.length ? `Uses ${parts.join(" and ")} credits.` : "Uses no credits."}`;
}

/** `draft`: a half-written update to open with (the preview shows Figma F4.7's). */
export function DcEventSendUpdate({ eventId, draft }: { eventId: number; draft?: { title?: string; message?: string; audience?: Audience } }) {
  const { detail, summary } = useDcEvent(eventId);
  const client = useIsClient();
  const [now] = React.useState(() => Date.now());
  const d = detail.data;
  useDcPage({
    crumbs: [{ label: "Events", href: `${V2}/events` }, { label: d?.name ?? "Event", href: `${V2}/events/${eventId}` }, { label: "Send an update" }],
    eventId,
    menuAs: `${V2}/events/${eventId}/messages`,
  });
  if (detail.isError) return <DcErrorState onRetry={() => detail.refetch()} />;
  if (!d || !client) return <DcSkeletonPage />;
  const stage = stageOf(d, summary.data);
  return (
    <div className="flex flex-col gap-5">
      <DcEventHeader detail={d} summary={summary.data} stage={stage} now={now} quiet />
      <SendUpdatePage eventId={eventId} draft={draft} />
    </div>
  );
}

function SendUpdatePage({ eventId, draft }: { eventId: number; draft?: { title?: string; message?: string; audience?: Audience } }) {
  const { can } = useAccess();
  const updates = useUpdates(eventId);
  const { push } = useUpdateMutations(eventId);
  const [audience, setAudience] = React.useState<Audience>(draft?.audience ?? "registered");
  const [title, setTitle] = React.useState(draft?.title ?? "");
  const [message, setMessage] = React.useState(draft?.message ?? "");
  const [channels, setChannels] = React.useState<Record<UpdateChannel, boolean>>({ push: true, whatsapp: true, email: true });
  const on = UPDATE_CHANNELS.filter((c) => channels[c]);
  const reachQ = useUpdateReach(eventId, audience, on);
  const a = updates.data?.audience;
  const counts: Record<Audience, number | null> = {
    registered: a?.registered ?? null,
    checked_in: a?.checked_in ?? null,
    not_checked_in: a ? (a.not_checked_in ?? a.registered - a.checked_in) : null,
  };
  // Per channel: the reach route's answer; else the page's (an older server), else unknown.
  const by: { push?: number | null; whatsapp?: number | null; email?: number | null; none?: number | null } | null = reachQ.data?.reach ?? updates.data?.reach?.[audience] ?? null;
  const chanCount = (c: UpdateChannel) => (!channels[c] ? 0 : by?.[c] ?? null);
  const total = counts[audience];
  const text = updateText(title, message);
  const body = updateBody(title, message);
  const canSend = Boolean(can.edit_events);
  const send = () =>
    push.mutate(
      { kind: "general", ...body, audience, channels: on },
      { onSuccess: () => (setTitle(""), setMessage("")) },
    );

  return (
    <>
      <div className="flex flex-col gap-1">
        <h2 className="dc-title-l text-dc-ink">Send an update</h2>
        <p className="dc-small text-dc-text">Reaches people with a ticket on the fastest channel each one has</p>
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-4">
          <DcPanel>
            <DcPanelHeader eyebrow="Who gets it" />
            <div className="flex flex-col gap-3.5 p-5" role="radiogroup" aria-label="Who gets it">
              {WHO.map((w) => {
                const picked = audience === w.value;
                return (
                  <button
                    key={w.value}
                    type="button"
                    role="radio"
                    aria-checked={picked}
                    onClick={() => setAudience(w.value)}
                    className={cn(
                      // Figma F4.7: 12/14 inside the line (62 tall), a 2px accent line when picked (64).
                      "flex w-full flex-col gap-0.5 rounded-dc-lg px-3.5 py-3 text-left transition-colors",
                      picked ? "border-2 border-dc-accent-line bg-dc-accent-soft" : "border border-dc-line bg-dc-bg hover:border-dc-line-hover",
                    )}
                  >
                    <span className="dc-small-medium text-dc-ink">
                      {w.title}
                      {counts[w.value] !== null ? ` · ${n(counts[w.value]!)}` : ""}
                    </span>
                    <span className="dc-caption text-dc-text">{w.note}</span>
                  </button>
                );
              })}
            </div>
          </DcPanel>
          <DcPanel>
            <DcPanelHeader eyebrow="Message" />
            <div className="flex flex-col gap-3.5 p-5">
              <DcField label="Title" htmlFor="upd-title">
                <input id="upd-title" value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Venue change" className={cn(dcInput, "h-10 border-dc-line py-0")} />
              </DcField>
              <DcField label="Message" htmlFor="upd-message" hint="The first line shows on a locked phone. It can’t be unsent.">
                {/* A message can run to a few lines: the box grows with it from Figma's 42. */}
                <textarea
                  id="upd-message"
                  rows={1}
                  value={message}
                  maxLength={400}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="What changed, in a sentence"
                  className={cn(dcInput, "min-h-[42px] resize-none border-dc-line py-[11px] [field-sizing:content]")}
                />
              </DcField>
            </div>
          </DcPanel>
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <DcPanel>
            <DcPanelHeader eyebrow="How it reaches them" meta={total !== null ? `${n(total)} people` : undefined} />
            <div className="flex flex-col gap-3.5 p-5">
              {UPDATE_CHANNELS.map((c) => {
                const v = chanCount(c);
                return (
                  <div key={c} className="flex min-h-9 items-center gap-2.5">
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="dc-small-medium text-dc-ink">{CHANNEL[c].label}</span>
                      <span className="dc-caption text-dc-text">{CHANNEL[c].note}</span>
                    </span>
                    <span className="dc-small-medium text-dc-ink tabular-nums">{v === null ? "—" : n(v)}</span>
                    <DcSwitch on={channels[c]} onChange={(x) => setChannels((s) => ({ ...s, [c]: x }))} label={CHANNEL[c].label} />
                  </div>
                );
              })}
              <p className="dc-caption text-dc-muted">
                {on.length === 0 ? "Switch on at least one channel." : by ? creditsLine(chanCount("whatsapp") ?? 0, chanCount("email") ?? 0) : "Each person gets it once."}
                {by?.none ? ` ${n(by.none)} can’t be reached on these channels.` : ""}
              </p>
            </div>
          </DcPanel>
          <div className="flex flex-col gap-1.5 rounded-dc-3xl bg-dc-hero p-4" aria-label="On their phones">
            <p className="dc-eyebrow text-dc-on-dark-muted">Myotherapp · now</p>
            <p className="dc-small-medium break-words text-dc-on-dark">{title.trim() || "Title"}</p>
            <p className="dc-small break-words text-dc-on-dark-muted">{message.trim() || "Your message"}</p>
          </div>
          {canSend ? (
            <DcButton tone="accent" size="sm" className="h-9 w-full" disabled={text.length < 3 || on.length === 0 || push.isPending} onClick={send}>
              {total !== null ? `Send to ${n(total)}` : "Send"}
            </DcButton>
          ) : null}
        </div>
      </div>
    </>
  );
}

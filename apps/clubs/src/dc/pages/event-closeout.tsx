"use client";

/**
 * Closeout › Checklist & report (Figma F9.2, F21.1, F21.2, F21.4).
 *
 * - Before the end (F9.2): what's left before you close — the door, swag,
 *   shutting the door, the live room, the survey — and what closing does.
 * - After (F21.1): the checklist worked down the morning after, each step
 *   with where it stands and the one thing that moves it (the same rules as
 *   the current Closeout page: attendance, money, certificates, feedback,
 *   results, the report, closing, guest data).
 * - The report (F21.2): sign-ups, came, rating, projects; arrivals; who came;
 *   what people said. Download makes a fresh PDF.
 * - All done (F21.4): what's kept, with links.
 *
 * Not in the product (PARITY G108–G110): sharing the report with partners
 * as a link with what they can see, picking feedback quotes, "for next time"
 * notes carried into a duplicate.
 */

import * as React from "react";
import type { EventSummary } from "@moa/app-kit";
import { cn, toast } from "@moa/ui";

import { useCertificateSummary } from "@/features/certificates";
import { useCloseoutSettings, useFigures, useGenerateReport, useReports, useRetention, useUpdateCloseoutSettings, reportPdfUrl, type Figures } from "@/features/closeout";
import { useCompetition } from "@/features/competition";
import type { EventDetail } from "@/features/events";
import { statementUrl, useFinance } from "@/features/finance";
import { openPdf } from "@/features/idcards";
import { useFeedback, usePollMutations, usePolls } from "@/features/live";
import { useTemplates } from "@/features/emails";
import { useResults } from "@/features/results";
import { reviewerName, useEventReviews } from "@/features/reviews";

import { DcEventHeader, clock, dayLabel, stageOf, useDcEvent } from "../event/event-frame";
import { V2 } from "../shell/nav";
import { useDcPage } from "../shell/dc-shell";
import { DcReopenDialog } from "../event/flow-dialogs";
import { DcBarRow, DcBars, DcButton, DcDataBar, DcKpiCard, DcPanel, DcPanelHeader, DcTag, type TagTone, DcErrorState, DcSkeletonPage, useIsClient } from "@moa/dc";

const n = (v: number) => v.toLocaleString("en-IN");
const INR = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const rupees = (v: number) => INR.format(v);
const plural = (k: number, one: string, many = `${one}s`) => (k === 1 ? one : many);

export type CloseoutState = "done" | "todo" | "attention" | "waiting" | "scheduled";
export type CloseoutStep = { key: string; title: string; state: CloseoutState; detail: string; action?: { label: string; href?: string; onClick?: () => void; busy?: boolean } };
const TAG: Partial<Record<CloseoutState, { tone: TagTone; word: string }>> = {
  done: { tone: "good", word: "Done" },
  waiting: { tone: "warn", word: "Waiting" },
  scheduled: { tone: "neutral", word: "Scheduled" },
  attention: { tone: "bad", word: "Needs a look" },
};

export function DcEventCloseout({ eventId, view }: { eventId: number; view?: "report" }) {
  const { detail, summary } = useDcEvent(eventId);
  const client = useIsClient();
  const [now] = React.useState(() => Date.now());
  const d = detail.data;
  useDcPage({
    crumbs: [{ label: "Events", href: `${V2}/events` }, { label: d?.name ?? "Event", href: `${V2}/events/${eventId}` }, { label: "Checklist & report" }],
    eventId,
  });
  if (detail.isError) return <DcErrorState onRetry={() => detail.refetch()} />;
  if (!d || !client) return <DcSkeletonPage />;
  const stage = stageOf(d, summary.data);
  return (
    <div className="flex flex-col gap-5">
      <DcEventHeader detail={d} summary={summary.data} stage={stage} now={now} quiet />
      <Body detail={d} summary={summary.data} now={now} initial={view} />
    </div>
  );
}

function Body({ detail: d, summary: s, now, initial }: { detail: EventDetail; summary: EventSummary | undefined; now: number; initial?: "report" }) {
  const settings = useCloseoutSettings(d.id);
  const [report, setReport] = React.useState(initial === "report");
  const st = settings.data;
  if (!st) return settings.isError ? <DcErrorState onRetry={() => settings.refetch()} /> : <DcSkeletonPage />;
  const ended = now >= new Date(st.ends_at).getTime();
  const closed = st.status === "closed" || st.status === "archived";
  if (!ended && !closed) return <BeforeClose eventId={d.id} s={s} endsAt={st.ends_at} />;
  if (report) return <Report detail={d} s={s} onBack={() => setReport(false)} />;
  return <After eventId={d.id} closed={closed} ended={ended} onReport={() => setReport(true)} />;
}

function Title({ title, subtitle, actions }: { title: string; subtitle: string; actions?: React.ReactNode }) {
  return (
    // Figma Page Header: 50 tall, actions centred on the title block.
    <div className="flex min-h-[50px] flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-1">
        <h2 className="dc-title-l text-dc-ink">{title}</h2>
        <p className="dc-small text-dc-text">{subtitle}</p>
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

function ActionButton({ a }: { a: NonNullable<CloseoutStep["action"]> }) {
  return a.href ? (
    <DcButton size="sm" href={a.href} className="shrink-0">
      {a.label}
    </DcButton>
  ) : (
    <DcButton size="sm" onClick={a.onClick} disabled={a.busy} className="shrink-0">
      {a.label}
    </DcButton>
  );
}

/* ── Before you close (F9.2) ──────────────────────────────────────────── */

function BeforeClose({ eventId, s, endsAt }: { eventId: number; s: EventSummary | undefined; endsAt: string }) {
  const update = useUpdateCloseoutSettings(eventId);
  const polls = usePolls(eventId);
  const pollMut = usePollMutations(eventId);
  const feedback = useFeedback(eventId);
  const figures = useFigures(eventId);
  const templates = useTemplates(eventId);
  const f = figures.data;
  const tz = s?.timezone;
  const open = (polls.data ?? []).filter((p) => p.status === "live");
  const live = open.length;
  const ending = pollMut.status.isPending;
  const endLive = () => Promise.all(open.map((p) => pollMut.status.mutateAsync({ id: p.id, status: "closed" }))).catch(() => toast.error("Couldn’t close every poll. Try again from the live room."));
  // F9.2: the post-event journey email, when it is on and still to go.
  const thanks = templates.data?.journey.find((j) => j.stage === "POST_EVENT" && j.template.enabled && !j.lastMessage && j.dueAt);
  const phones = s?.door_phones ?? null;
  const came = s?.checked_in ?? 0;
  const merch = f?.merch.filter((m) => m.total > 0) ?? [];
  const fb = feedback.data;
  const steps: CloseoutStep[] = [
    {
      key: "door",
      title: `Door — ${n(s?.checked_in ?? 0)} checked in`,
      state: (s?.checked_in ?? 0) > 0 ? "done" : "todo",
      detail: s ? `Walk-ins included. ${n(Math.max(0, s.registered - s.checked_in))} didn’t come.` : "",
      action: (s?.checked_in ?? 0) > 0 ? undefined : { label: "Door", href: `${V2}/events/${eventId}/day` },
    },
    ...merch.slice(0, 1).map((m) => ({
      key: "swag",
      title: "Swag handed out",
      state: (m.collected > 0 ? "done" : "todo") as CloseoutState,
      detail: `${n(m.collected)} of ${n(m.total)} got ${/^[aeiou]/i.test(m.name) ? "an" : "a"} ${m.name}.`,
      action: m.collected > 0 ? undefined : { label: "Swag", href: `${V2}/events/${eventId}/day/swag` },
    })),
    {
      key: "doors",
      title: "Close the doors",
      state: s?.door_open ? "todo" : "done",
      detail: s?.door_open ? (phones && phones > 1 ? `Stops check-in on all ${n(phones)} door devices.` : phones === 1 ? "Stops check-in on the door device." : "Stops check-in on every door device.") : "The door is shut.",
      action: s?.door_open ? { label: "Close doors", href: `${V2}/events/${eventId}/day` } : undefined,
    },
    {
      key: "live",
      title: "End the live room",
      state: live ? "todo" : "done",
      detail: live ? `${n(live)} ${plural(live, "poll is", "polls are")} still open on the big screen.` : "Nothing is on air.",
      action: live ? { label: ending ? "Ending…" : "End now", onClick: () => void endLive(), busy: ending } : undefined,
    },
    ...(thanks
      ? [
          {
            key: "thanks",
            title: "Thank-you email",
            state: "scheduled" as CloseoutState,
            detail: `Goes out by itself at ${clock(thanks.dueAt!, tz)} to ${thanks.template.audience.who === "CHECKED_IN" ? `the ${n(came)} who came` : thanks.template.audience.who === "NOT_CHECKED_IN" ? "the no-shows" : "everyone registered"}.`,
          },
        ]
      : []),
    {
      key: "survey",
      title: "Feedback survey",
      state: fb?.sent_at ? "done" : fb?.auto_send ? "scheduled" : "todo",
      detail: fb?.sent_at ? `Sent to ${n(fb.sent_count)}.` : fb?.auto_send ? `Sends ${fb.delay_minutes >= 60 ? `${fb.delay_minutes / 60} ${plural(fb.delay_minutes / 60, "hour")}` : `${fb.delay_minutes} minutes`} after the end.` : "Not set to send. Set it up in Feedback.",
      action: fb?.sent_at || fb?.auto_send ? undefined : { label: "Set up", href: `${V2}/events/${eventId}/closeout/feedback` },
    },
  ];
  const done = steps.filter((x) => x.state === "done").length;
  return (
    <>
      <Title
        title="Checklist & report"
        subtitle={`Doors close at ${clock(endsAt, tz)} · the report fills in as you finish these`}
        actions={
          <DcButton tone="accent" disabled={update.isPending} onClick={() => update.mutate({ status: "closed" }, { onSuccess: () => toast.success("Event closed", { description: "Settings are locked and the door is shut. An owner can move it back to Live." }) })}>
            Close the event
          </DcButton>
        }
      />
      {/* F9.2: the checklist 622 wide, 16 from the 360 column. */}
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <DcPanel className="overflow-hidden">
          <DcPanelHeader eyebrow="Before you close" meta={`${n(done)} of ${n(steps.length)} done`} />
          <ul className="divide-y divide-dc-line">
            {steps.map((x, i) => (
              <li key={x.key} className="flex items-center gap-3 px-5 py-3.5">
                <Dot state={x.state} first={i === steps.findIndex((y) => y.state !== "done")} size={16} />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className={cn("dc-small-medium", x.state === "done" ? "text-dc-text" : "text-dc-ink")}>{x.title}</span>
                  <span className="dc-caption text-dc-muted">{x.detail}</span>
                </span>
                {x.action ? <ActionButton a={x.action} /> : TAG[x.state] ? <DcTag tone={TAG[x.state]!.tone} dot={x.state !== "scheduled"}>{TAG[x.state]!.word}</DcTag> : null}
              </li>
            ))}
          </ul>
        </DcPanel>
        <DcPanel className="overflow-hidden">
          <DcPanelHeader eyebrow="When you close the event" />
          <ul className="flex flex-col gap-3.5 px-5 pt-5 pb-3.5">
            {["Settings and ticket types lock", "Door devices sign out", "The report starts filling in", "Certificates can be issued"].map((t) => (
              <li key={t} className="dc-small flex gap-2 text-dc-ink">
                <span className="text-dc-muted">·</span>
                {t}
              </li>
            ))}
          </ul>
          <p className="dc-caption px-5 pb-5 text-dc-muted">An owner can reopen it.</p>
        </DcPanel>
      </div>
    </>
  );
}

function Dot({ state, first, size = 14 }: { state: CloseoutState; first: boolean; size?: 14 | 16 }) {
  const box = size === 16 ? "size-4" : "size-3.5";
  if (state === "done") return <span className={cn(box, "shrink-0 rounded-full bg-dc-good")} aria-hidden="true" />;
  return <span className={cn(box, "shrink-0 rounded-full", size === 16 ? "border-2" : "border-[1.5px]", first ? "border-dc-link" : size === 16 ? "border-dc-line" : "border-dc-line-hover")} aria-hidden="true" />;
}

/* ── The checklist (F21.1) and all done (F21.4) ───────────────────────── */

export function useCloseoutSteps(eventId: number, closed: boolean, ended: boolean) {
  const v = `${V2}/events/${eventId}/closeout`;
  const figures = useFigures(eventId);
  const finance = useFinance({ kind: "event", eventId }, {});
  const certs = useCertificateSummary(eventId);
  const feedback = useFeedback(eventId);
  const reports = useReports(eventId);
  const retention = useRetention(eventId);
  const results = useResults(eventId);
  const comp = useCompetition(eventId);
  const update = useUpdateCloseoutSettings(eventId);
  const generate = useGenerateReport(eventId);
  const steps: CloseoutStep[] = [];
  const f = figures.data;
  if (f) {
    steps.push(
      f.registered > 0 && f.checked_in === 0
        ? { key: "attendance", title: "Attendance", state: "attention", detail: "Nobody was marked present. Certificates and the report both read it.", action: { label: "Door", href: `${V2}/events/${eventId}/day` } }
        : { key: "attendance", title: "Attendance is final", state: "done", detail: f.registered ? `${n(f.checked_in)} of ${n(f.registered)} came · ${f.turnout_pct}% · ${n(f.no_shows)} no-shows` : "Nobody registered." }
    );
  }
  const fin = (finance.data as { figures?: { gross: number; expenses: number; net: number; outstanding: number; outstanding_count: number; expense_count: number } } | undefined)?.figures;
  if (fin && (fin.gross > 0 || fin.outstanding_count > 0 || fin.expenses > 0)) {
    steps.push(
      fin.outstanding_count > 0
        ? { key: "money", title: "Money", state: "waiting", detail: `${rupees(fin.outstanding)} still owed by ${n(fin.outstanding_count)} ${plural(fin.outstanding_count, "guest")}.`, action: { label: "Money", href: `${v}/money` } }
        : fin.expense_count === 0
          ? { key: "money", title: "Money", state: "todo", detail: `${rupees(fin.gross)} came in and nothing spent is logged.`, action: { label: "Log expenses", href: `${v}/money` } }
          : { key: "money", title: "Money is settled", state: "done", detail: `${rupees(fin.gross)} in · ${rupees(fin.expenses)} out · ${rupees(fin.net)} net` }
    );
  }
  const c = certs.data;
  if (c) {
    const email = c.channels.find((x) => x.channel === "email");
    const unsent = email ? email.unsent + email.failed + email.skipped : 0;
    steps.push(
      c.issued === 0
        ? { key: "certificates", title: "Issue certificates", state: c.attended ? "todo" : "waiting", detail: c.attended ? `${n(c.attended)} ready · design v${c.design_version}` : "Nobody checked in to get one.", action: c.attended ? { label: `Issue ${n(c.attended)}`, href: `${v}/certificates` } : undefined }
        : unsent > 0
          ? { key: "certificates", title: "Certificates", state: email?.failed ? "attention" : "todo", detail: `${n(c.issued)} issued · ${n(unsent)} not sent yet`, action: { label: "Send", href: `${v}/certificates` } }
          : { key: "certificates", title: "Certificates are out", state: "done", detail: `${n(c.issued)} issued and sent` }
    );
  }
  const fb = feedback.data;
  if (fb) {
    steps.push(
      fb.sent_at
        ? { key: "feedback", title: "Feedback survey", state: "done", detail: `Sent to ${n(fb.sent_count)} · ${n(fb.results.responses)} answered` }
        : fb.sends_at
          ? { key: "feedback", title: "Feedback survey", state: "scheduled", detail: `Goes to everyone who came at ${clock(fb.sends_at)}` }
          : { key: "feedback", title: "Feedback survey", state: "todo", detail: "Not sent. Send it while the day is fresh.", action: { label: "Feedback", href: `${v}/feedback` } }
    );
  }
  if (comp.data?.settings.enabled || results.data?.has_competition) {
    const w = results.data?.winners.length ?? 0;
    steps.push(w ? { key: "results", title: "Winners set", state: "done", detail: `${n(w)} ${plural(w, "winner")} placed` } : { key: "results", title: "Results", state: "todo", detail: "No winners placed yet.", action: { label: "Results", href: `${v}/results` } });
  }
  const latest = reports.data?.[0];
  steps.push(
    latest
      ? { key: "report", title: "The report is kept", state: "done", detail: `Made ${dayLabel(latest.generated_at)}${latest.delivered_to.length ? ` · sent to ${latest.delivered_to.length} ${plural(latest.delivered_to.length, "address", "addresses")}` : ""}` }
      : { key: "report", title: "The report", state: "todo", detail: "None yet. It sums the event up as of the moment it’s made.", action: { label: "Make it", onClick: () => generate.mutate(), busy: generate.isPending } }
  );
  const r = retention.data;
  if (r)
    steps.push(
      r.state === "failed"
        ? { key: "data", title: "Guest data", state: "attention", detail: `The last clean-up failed${r.last_error ? `: ${r.last_error}` : ""}.`, action: { label: "Review", href: `${v}/guest-data` } }
        : r.state === "deleted"
          ? { key: "data", title: "Guest data is cleaned up", state: "done", detail: `Personal details removed ${dayLabel(r.completed_at)}${r.keeps_contacts ? ` · ${n(r.contacts_kept)} contacts kept` : ""}` }
          : r.mode === "delete"
            ? { key: "data", title: "Guest data", state: "scheduled", detail: `Personal details are removed on ${dayLabel(r.run_at)} unless you keep them`, action: { label: "Review", href: `${v}/guest-data` } }
            : { key: "data", title: "Guest data is kept", state: "done", detail: "Nothing is removed unless you run it." }
    );
  if (ended)
    steps.push(
      closed
        ? { key: "close", title: "The event is closed", state: "done", detail: "Settings are locked and the door is shut." }
        : { key: "close", title: "Close the event", state: "todo", detail: "Locks the settings and shuts the door; an owner can move it back to Live.", action: { label: "Close it", busy: update.isPending, onClick: () => update.mutate({ status: "closed" }, { onSuccess: () => toast.success("Event closed") }) } }
    );
  const loading = figures.isLoading || certs.isLoading || feedback.isLoading || reports.isLoading;
  return { steps, loading, latest, fin, c, r };
}

function After({ eventId, closed, ended, onReport }: { eventId: number; closed: boolean; ended: boolean; onReport: () => void }) {
  const { steps, loading, latest, fin, c, r } = useCloseoutSteps(eventId, closed, ended);
  const order: Record<CloseoutState, number> = { attention: 0, waiting: 1, todo: 2, scheduled: 3, done: 4 };
  const sorted = [...steps].sort((a, b) => order[a.state] - order[b.state]);
  const done = steps.filter((x) => x.state === "done" || x.state === "scheduled").length;
  const update = useUpdateCloseoutSettings(eventId);
  const [reopen, setReopen] = React.useState(false);
  if (loading && !steps.length) return <DcSkeletonPage />;
  if (steps.length && done === steps.length) {
    const kept: { title: string; detail: string; action: NonNullable<CloseoutStep["action"]> }[] = [];
    if (latest) kept.push({ title: "Event report", detail: `Made ${dayLabel(latest.generated_at)}`, action: { label: "Download", onClick: () => openPdf(reportPdfUrl(eventId, latest.id)) } });
    if (c?.issued) kept.push({ title: "Certificates", detail: `${n(c.issued)} issued`, action: { label: "Open", href: `${V2}/events/${eventId}/closeout/certificates` } });
    kept.push({ title: "Guest list", detail: r?.state === "deleted" ? "Personal details removed · counts stay" : r?.mode === "delete" ? `Personal details remove on ${dayLabel(r.run_at)} · counts stay` : "Kept", action: { label: "Open", href: `${V2}/events/${eventId}/guests` } });
    if (fin && fin.gross > 0) kept.push({ title: "Money", detail: `${rupees(fin.gross)} in · ${rupees(fin.net)} net`, action: { label: "Statement", onClick: () => window.open(statementUrl({ kind: "event", eventId }, {}), "_blank") } });
    return (
      <>
        <Title
          title="Checklist & report"
          subtitle="Closeout is finished · the event is read-only now"
          actions={
            <DcButton tone="ghost" disabled={update.isPending} onClick={() => setReopen(true)}>
              Reopen closeout
            </DcButton>
          }
        />
        <div className="rounded-dc-lg border border-dc-good-line bg-dc-good-bg px-4 py-3">
          <p className="dc-small-medium text-dc-ink">
            All done — {n(done)} of {n(steps.length)}
          </p>
          <p className="dc-caption text-dc-text">Nothing else needs you.</p>
        </div>
        <DcPanel className="overflow-hidden">
          <DcPanelHeader eyebrow="What’s kept" meta="read-only" />
          <ul className="divide-y divide-dc-line">
            {kept.map((k) => (
              <li key={k.title} className="flex items-center justify-between gap-4 px-5 py-3.5">
                <span className="flex min-w-0 flex-col">
                  <span className="dc-body text-dc-ink">{k.title}</span>
                  <span className="dc-caption text-dc-muted">{k.detail}</span>
                </span>
                <ActionButton a={k.action} />
              </li>
            ))}
          </ul>
        </DcPanel>
        <div className="rounded-dc-lg border border-dc-line bg-dc-sunken px-4 py-3">
          <p className="dc-small-medium text-dc-ink">Running it again?</p>
          <p className="dc-caption text-dc-text">Duplicate from the event menu — the next one starts with the same tickets, form and agenda.</p>
        </div>
        {reopen ? <DcReopenDialog eventId={eventId} clearOn={r && r.mode === "delete" && r.state !== "deleted" ? dayLabel(r.run_at) : null} onClose={() => setReopen(false)} /> : null}
      </>
    );
  }
  return (
    <>
      <Title title="Checklist & report" subtitle={`${n(done)} of ${n(steps.length)} done`} actions={<DcButton onClick={onReport}>Open report</DcButton>} />
      <div className="flex items-center gap-4">
        <DcDataBar share={steps.length ? done / steps.length : 0} tone="good" className="flex-1" />
        <span className="dc-mono text-dc-ink">
          {done} of {steps.length}
        </span>
      </div>
      <DcPanel className="overflow-hidden">
        <DcPanelHeader eyebrow="Checklist" meta="ticks itself as you go" />
        <ul className="divide-y divide-dc-line">
          {sorted.map((x) => (
            <li key={x.key} className={cn("flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3.5", (x.state === "waiting" || x.state === "attention") && "bg-dc-warn-bg")}>
              <span className="flex min-w-0 flex-1 basis-[260px] flex-col">
                <span className="dc-body text-dc-ink">{x.title}</span>
                <span className="dc-caption text-dc-muted">{x.detail}</span>
              </span>
              <span className="flex items-center gap-2">
                {TAG[x.state] && x.state !== "done" ? <DcTag tone={TAG[x.state]!.tone} dot={x.state !== "scheduled"}>{TAG[x.state]!.word}</DcTag> : null}
                {x.action ? <ActionButton a={x.action} /> : x.state === "done" ? <DcTag tone="good">Done</DcTag> : null}
              </span>
            </li>
          ))}
        </ul>
      </DcPanel>
      <div className="rounded-dc-lg border border-dc-info-line bg-dc-link-soft px-4 py-3">
        <p className="dc-small-medium text-dc-ink">The report fills itself in</p>
        <p className="dc-caption text-dc-text">Everything you finish here shows in the report. Make a fresh PDF any time; the people on the report list get it by email.</p>
      </div>
    </>
  );
}

/* ── The report (F21.2) ───────────────────────────────────────────────── */

function Report({ detail: d, s, onBack }: { detail: EventDetail; s: EventSummary | undefined; onBack: () => void }) {
  const figures = useFigures(d.id);
  const reports = useReports(d.id);
  const generate = useGenerateReport(d.id);
  const reviews = useEventReviews(d.id);
  const comp = useCompetition(d.id);
  const f: Figures | undefined = figures.data;
  const said = (reviews.data?.pages.flatMap((p) => p.items) ?? []).filter((r) => r.review?.trim()).sort((a, b) => b.rating - a.rating).slice(0, 3);
  const total = reviews.data?.pages[0]?.total ?? f?.rating_count ?? 0;
  const buckets = s?.analytics.arrivals ?? [];
  const peak = buckets.reduce((hi, b, i) => (b.admits > (buckets[hi]?.admits ?? -1) ? i : hi), 0);
  const latest = reports.data?.[0];
  const download = () =>
    generate.mutate(undefined, {
      onSuccess: (r) => openPdf(reportPdfUrl(d.id, r.id)),
    });
  const roles = f ? [...f.by_role.filter((r) => r.checked_in > 0).map((r) => ({ label: r.label, value: r.checked_in })), ...(f.walk_ins ? [{ label: "Walk-ins", value: f.walk_ins }] : [])] : [];
  const top = Math.max(1, ...roles.map((r) => r.value));
  return (
    <>
      <Title
        title="Event report"
        subtitle={latest ? `Last made ${dayLabel(latest.generated_at)} · updates as you finish closeout` : "Draft · updates as you finish closeout"}
        actions={
          <>
            <DcButton tone="ghost" onClick={onBack}>
              Checklist
            </DcButton>
            <DcButton disabled={generate.isPending} onClick={download}>
              {generate.isPending ? "Making the PDF…" : "Download PDF"}
            </DcButton>
          </>
        }
      />
      {f ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <DcKpiCard compact label="Signed up" value={n(f.registered)} caption={dayLabel(f.starts_at)} />
          <DcKpiCard compact label="Came" value={n(f.checked_in)} caption={`${f.turnout_pct}%${f.walk_ins ? ` · incl. ${n(f.walk_ins)} walk-ins` : ""}`} />
          <DcKpiCard compact label="Rating" value={f.rating_count ? `${f.rating_avg.toFixed(1)} / 5` : "—"} caption={f.rating_count ? `from ${n(f.rating_count)} ${plural(f.rating_count, "answer")}` : "No ratings yet"} />
          {comp.data?.settings.enabled ? <DcKpiCard compact label="Projects" value={n(comp.data.figures.submitted)} caption={`from ${n(comp.data.figures.teams)} teams`} /> : <DcKpiCard compact label="Certificates" value={n(f.certificates_issued)} caption="issued" />}
        </div>
      ) : (
        <DcSkeletonPage />
      )}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <DcPanel className="overflow-hidden">
          <DcPanelHeader eyebrow="Arrivals" meta="every 15 minutes" />
          <div className="px-5 py-4">{buckets.length ? <DcBars values={buckets.map((b) => b.admits)} highlight={peak} label="Arrivals through the day" height={150} className="gap-1" /> : <p className="dc-small py-8 text-dc-muted">Nobody came in through the door.</p>}</div>
        </DcPanel>
        <DcPanel className="overflow-hidden">
          <DcPanelHeader eyebrow="Who came" meta={f ? n(f.checked_in) : undefined} />
          <div className="flex flex-col gap-3 px-5 py-4">
            {roles.length ? roles.map((r, i) => <DcBarRow key={r.label} label={r.label} value={n(r.value)} share={r.value / top} muted={i > 0} />) : <p className="dc-small text-dc-muted">Nobody yet.</p>}
          </div>
        </DcPanel>
      </div>
      <DcPanel className="overflow-hidden">
        <DcPanelHeader eyebrow="What people said" meta={total ? `${n(total)} ${plural(total, "answer")} · best rated first` : undefined} href={`${V2}/events/${d.id}/closeout/feedback`} action="All feedback" />
        {said.length ? (
          <ul className="divide-y divide-dc-line">
            {said.map((r) => (
              <li key={r.id} className="flex flex-col px-5 py-3.5">
                <span className="dc-body text-dc-ink">“{r.review!.trim()}”</span>
                <span className="dc-caption text-dc-muted">
                  {reviewerName(r)} · {r.rating} {plural(r.rating, "star")}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="dc-small px-5 py-5 text-dc-muted">No written feedback yet.</p>
        )}
      </DcPanel>
    </>
  );
}

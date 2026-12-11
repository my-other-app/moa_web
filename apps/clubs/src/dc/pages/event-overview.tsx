"use client";

/**
 * Event › Overview (Figma F1.1–F1.5): one page, drawn for the stage the event
 * is in. Draft: get it ready to publish. Published: sign-ups and what needs
 * attention. Live: the door. Closed: close it out. Cancelled: refunds and who
 * was told. Every figure comes from the same endpoints the current console
 * reads (summary, detail, analytics, cancel state).
 */

import * as React from "react";
import { useRouter } from "next/navigation";
import { EyeIcon, MicIcon } from "lucide-react";

import { clockNotices, overviewAttention, type EventSummary } from "@/features/console";
import { useCancelState, useRetryCancelRefunds } from "@/features/event-cancel";
import { useDeleteEvent } from "@/features/event-form";
import { publicUrl, type EventDetail } from "@/features/events";
import { usePreviewFigures } from "@/dc/preview/figures";
import { useAgenda } from "@/features/agenda";
import { useFeedback, useQaWaiting, type SurveyResults } from "@/features/live";
import type { Report, RetentionStatus } from "@/features/closeout";
import { useTeam } from "@/features/doors";
import { useEventAnalytics } from "@/features/registrations";
import { useTicketTypes } from "@/features/ticketing";
import { useVolunteers } from "@/features/volunteers";

import { DcEventHeader, DcNoticeBand, DcStageStrip, clock, dayLabel, daysTo, fmt, stageOf, useDcEvent, type StageKey } from "../event/event-frame";
import { useDcPage } from "../shell/dc-shell";
import { V2 } from "../shell/nav";
import { useCloseoutSteps, type CloseoutState, type CloseoutStep } from "./event-closeout";
import { DcAxis, DcBarRow, DcBars, DcTaskRow, type CheckState, type TagTone, DcAllClear, DcButton, DcKpiCard, DcTag, DcPanel, DcPanelHeader, DcErrorState, DcSkeletonPage, useIsClient } from "@moa/dc";

const n = (v: number | null | undefined) => (v == null ? "—" : v.toLocaleString("en-IN"));
const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);
const inr = (v: number) => `₹${Math.round(v).toLocaleString("en-IN")}`;
const GRID4 = "grid grid-cols-[repeat(2,minmax(0,1fr))] gap-3 sm:gap-4 xl:grid-cols-[repeat(4,minmax(0,1fr))]";
const SPLIT = "grid grid-cols-[minmax(0,1fr)] items-start gap-4 xl:grid-cols-[minmax(0,1fr)_330px]";

/** Old console paths (from the shared attention list) → the new section that holds them. */
function v2Path(base: string, path: string): string {
  if (path.startsWith("/requests")) return `${base}/guests/review`;
  if (path.startsWith("/attendees")) {
    // The old list's filters → the guest list's own chips (?f=…).
    const q = new URLSearchParams(path.split("?")[1] ?? "");
    if (q.get("missing") === "1") return `${base}/guests?f=missing`;
    if (q.get("delivery") === "not_delivered") return `${base}/guests?f=nd`;
    return `${base}/guests`;
  }
  if (path.startsWith("/deliveries")) return `${base}/messages/log`;
  if (path.startsWith("/idcards")) return `${base}/day/cards`;
  if (path.startsWith("/closeout")) return `${base}/closeout`;
  if (path.startsWith("/edit")) return `${base}/setup/form`;
  return `${base}${path}`;
}

/* ── Draft (F1.1) ─────────────────────────────────────────────────────── */

type Task = { title: string; body: string; state: CheckState; action?: string; href?: string };

function DraftBody({ d, s, base }: { d: EventDetail; s: EventSummary | undefined; base: string }) {
  // Each step reads what the event already holds: its ticket types, questions, volunteers and agenda.
  const types = useTicketTypes(d.id).data?.types ?? null;
  const volunteers = useVolunteers(d.id).data ?? null;
  const agenda = useAgenda(d.id).data?.items ?? null;
  const asked = (d as { additional_details?: unknown }).additional_details;
  const questions = Array.isArray(asked) ? asked.length : 0;
  const detailsDone = Boolean(d.name && d.event_datetime && (d.is_online || d.location_name) && d.poster);
  const designed = (s?.tickets.design_version ?? 0) > 0;
  const paid = types ? types.some((t) => t.price > 0) : Boolean(d.has_fee && d.reg_fee);
  const steps: Task[] = [
    { title: "Details", body: "Title, date, venue, cover image", state: detailsDone ? "done" : "doing", action: detailsDone ? undefined : "Continue", href: `${base}/setup` },
    {
      title: "Tickets & pricing",
      body: [types && types.length > 1 ? `${types.length} types` : null, paid ? (d.reg_fee ? `paid · ${inr(d.reg_fee)}` : "paid") : "free", d.max_participants ? `${n(d.max_participants)} places` : "no cap"]
        .filter(Boolean)
        .join(" · ")
        .replace(/^./, (c) => c.toUpperCase()),
      state: "done",
    },
    {
      title: "Registration form",
      body: [questions ? `${questions} ${questions === 1 ? "question" : "questions"}` : "No questions", d.requires_approval ? "review registrations is on" : "everyone who signs up gets a ticket"].join(" · "),
      state: questions ? "doing" : "todo",
      action: questions ? "Continue" : "Add questions",
      href: `${base}/setup/form`,
    },
    { title: "Designs", body: designed ? "Ticket and poster designed" : "Ticket, certificate and badge designs", state: designed ? "done" : "todo", action: designed ? undefined : "Design", href: `${base}/setup/designs` },
    volunteers && volunteers.length
      ? { title: "Team & roles", body: `${n(volunteers.length)} ${volunteers.length === 1 ? "volunteer" : "volunteers"} added`, state: "done" }
      : { title: "Team & roles", body: "No volunteers yet — add them before the day", state: "todo", action: "Add people", href: `${base}/setup/team` },
    agenda && agenda.length
      ? { title: "Agenda", body: `${n(agenda.length)} ${agenda.length === 1 ? "block" : "blocks"} · guests see it on the page and the app`, state: "done" }
      : { title: "Agenda", body: "Optional — guests see it on the page and the app", state: "todo", action: "Add blocks", href: `${base}/setup/agenda` },
    { title: "Promotion plan", body: "Announce · reminder · last call — unlocks when published", state: "blocked" },
  ];
  // O24: a /dc-preview carries Figma's caption ("4 of 7" beside three Done rows); live pages count.
  const done = usePreviewFigures().stepsDone ?? steps.filter((x) => x.state === "done").length;
  const tz = s?.timezone || "Asia/Kolkata";
  const url = publicUrl(d);
  const poster = d.poster?.medium ?? d.poster?.original ?? null;
  return (
    <>
      <DcStageStrip tone="neutral" tag="Draft" text="Not live yet — the gate refuses check-ins and no tickets go out." right={`${done} of ${steps.length} steps done`} />
      <div className={SPLIT}>
        <DcPanel>
          <DcPanelHeader eyebrow="Get it ready to publish" meta={`${done} of ${steps.length} done`} />
          <ul>
            {steps.map((x) => (
              <DcTaskRow key={x.title} title={x.title} body={x.body} state={x.state} action={x.action && x.href ? <DcButton size="sm" href={x.href}>{x.action}</DcButton> : undefined} />
            ))}
          </ul>
        </DcPanel>
        <DcPanel>
          <DcPanelHeader eyebrow="Preview" />
          {/* Figma F1.1 preview body: 20 padding, a 150-tall art strip, 14 between the blocks. */}
          <div className="flex flex-col gap-3.5 p-5">
            <div className="overflow-hidden rounded-dc-lg border border-dc-line">
              <div className="relative h-[150px] bg-dc-hero">
                {poster ? (
                  // eslint-disable-next-line @next/next/no-img-element -- remote poster from the API
                  <img src={poster} alt="" className="size-full object-cover" />
                ) : (
                  <span aria-hidden="true" className="absolute top-[30px] right-[22px] size-16 rounded-full bg-dc-accent" />
                )}
              </div>
              <div className="flex flex-col gap-1.5 px-3.5 pt-2.5 pb-3.5">
                <span className="dc-eyebrow text-dc-muted">
                  {dayLabel(d.event_datetime, tz)} · {clock(d.event_datetime, tz)}
                </span>
                <span className="dc-small-medium text-dc-ink">{d.name}</span>
                <span className="dc-caption text-dc-text">
                  {d.is_online ? "Online" : d.location_name} · {paid && d.reg_fee ? inr(d.reg_fee) : "Free"}
                </span>
              </div>
            </div>
            <p className="dc-small break-words text-dc-text">The public page will live at {breakable((d.short_url ?? url).replace(/^https?:\/\//, ""))} once you publish.</p>
            <DcButton size="sm" icon={EyeIcon} className="self-start" onClick={() => window.open(url, "_blank", "noopener,noreferrer")}>
              Preview the page
            </DcButton>
          </div>
        </DcPanel>
      </div>
    </>
  );
}

/* ── Published (F1.2) ─────────────────────────────────────────────────── */

function PublishedBody({ d, s, base, now }: { d: EventDetail; s: EventSummary; base: string; now: number }) {
  const analytics = useEventAnalytics(d.id);
  const r = s.requests;
  const review = Boolean(r?.enabled);
  const tz = s.timezone || "Asia/Kolkata";
  const days = daysTo(s.starts_at, now);
  const byDay = analytics.data?.requests_by_day ?? [];
  const fig = usePreviewFigures();
  const week = fig.week ?? byDay.slice(-7).reduce((a, x) => a + x.count, 0);
  const applied = review ? r!.total : s.registered;
  const cap = s.places?.capacity ?? s.capacity;
  const oldest = r?.oldest_pending_at ? Math.max(0, Math.floor((now - new Date(r.oldest_pending_at).getTime()) / 86_400_000)) : null;
  const views = d.page_views ?? 0;
  // The shared list, worded as F1.2's rows, plus the two to-dos the owner asked for (O5) once the API sends them.
  const attention: { kind: string; title: string; body: string; tag: string; tone: TagTone; href: string; action: string }[] = overviewAttention(s).map((a) => ({
    kind: a.kind,
    title: a.title,
    body: a.kind === "REQUESTS_PENDING" && oldest !== null ? `Oldest has waited ${oldest} ${oldest === 1 ? "day" : "days"}` : a.body,
    tag: a.tone === "red" ? "Failed" : "Waiting",
    tone: a.tone === "red" ? "bad" : "warn",
    href: v2Path(base, a.path),
    action: a.kind === "REQUESTS_PENDING" ? "Review" : "Open",
  }));
  if (s.volunteers && s.volunteers.needed > 0 && s.volunteers.confirmed < s.volunteers.needed) {
    attention.push({ kind: "VOLUNTEERS_SHORT", title: `${n(s.volunteers.confirmed)} of ${n(s.volunteers.needed)} door volunteers confirmed`, body: `Gate opens ${weekday(s.starts_at, tz)} ${clock(s.starts_at, tz)}`, tag: "Short", tone: "warn", href: `${base}/setup/team`, action: "Invite" });
  }
  if (s.reminder?.scheduled_at) {
    attention.push({ kind: "REMINDER_SCHEDULED", title: "Reminder email scheduled", body: `${dayLabel(s.reminder.scheduled_at, tz)}, ${clock(s.reminder.scheduled_at, tz)} · to ${n(s.registered)} guests`, tag: "Scheduled", tone: "info", href: `${base}/messages`, action: "Check" });
  }
  const sources = [...s.by_source].sort((a, b) => b.registered - a.registered).slice(0, 5);
  // Figma F1.2: each bar is the source's share of all sign-ups (Instagram 64 of 182 fills 35%), not of the top source.
  const allSources = Math.max(1, sources.reduce((t, x) => t + x.registered, 0));
  // F1.2 "on pace for ~210": the last week's daily average carried to the day, rounded to 10.
  const pace = fig.pace ?? (days !== null && days > 0 && byDay.length >= 7 ? Math.round((applied + (week / 7) * days) / 10) * 10 : null);
  const closes = d.reg_enddate ? `${dayLabel(d.reg_enddate, tz)}, ${clock(d.reg_enddate, tz)}` : null;

  return (
    <>
      <DcStageStrip
        tone="info"
        tag="Published"
        text={[closes ? `Registrations open until ${closes}` : "Registrations open", review ? "review is on" : null].filter(Boolean).join(" · ")}
        right={days !== null && days > 0 ? `${days} ${days === 1 ? "day" : "days"} to go` : days === 0 ? "Today" : undefined}
      />
      <div className={GRID4}>
        <DcKpiCard label="Registrations" value={n(applied)} caption={byDay.length ? `+${n(week)} this week` : "everyone who signed up"} />
        <DcKpiCard label="Confirmed" value={n(s.registered)} caption={cap ? `of ${n(cap)} places` : "no cap"} />
        {review ? (
          <DcKpiCard label="Waiting for review" value={n(r!.pending)} caption={oldest !== null && r!.pending > 0 ? `oldest ${oldest} ${oldest === 1 ? "day" : "days"}` : "nobody waiting"} />
        ) : (
          <DcKpiCard label="Places left" value={cap ? n(s.places?.left ?? Math.max(0, cap - s.registered)) : "—"} caption={cap ? `${pct(s.registered, cap)}% full` : "no cap set"} />
        )}
        <DcKpiCard label="Page views" value={n(views)} caption={views ? `${pct(applied, views)}% registered` : "the public page"} />
      </div>
      <div className={SPLIT}>
        <DcPanel>
          <DcPanelHeader eyebrow="Needs attention" meta={attention.length ? String(attention.length) : undefined} />
          {attention.length ? (
            <ul>
              {attention.map((a) => (
                <DcTaskRow
                  key={a.kind}
                  title={a.title}
                  body={a.body}
                  tag={a.tag}
                  tone={a.tone}
                  action={
                    <DcButton size="sm" href={a.href}>
                      {a.action}
                    </DcButton>
                  }
                />
              ))}
            </ul>
          ) : (
            <div className="p-4">
              <DcAllClear body="Nothing on this event is waiting on you." />
            </div>
          )}
        </DcPanel>
        <DcPanel>
          <DcPanelHeader eyebrow="Where sign-ups come from" meta="All time" action="Links →" href={`${base}/promotion/links`} />
          <div className="flex flex-col gap-3.5 p-5">
            {sources.length ? (
              sources.map((x) => <DcBarRow key={x.source} label={x.label} value={n(x.registered)} share={x.registered / allSources} />)
            ) : (
              <p className="dc-small text-dc-muted">Share a tracking link and each source shows here.</p>
            )}
          </div>
        </DcPanel>
      </div>
      {byDay.length > 1 ? (
        <DcPanel>
          <DcPanelHeader eyebrow="Registrations per day" meta={[pace !== null ? `on pace for ~${n(pace)}` : cap ? `${pct(applied, cap)}% of ${n(cap)} places` : null, cap ? (pace !== null ? `${n(cap)} places` : null) : "no cap"].filter(Boolean).join(" · ")} />
          <div className="flex flex-col gap-3.5 p-5">
            <DcBars values={byDay.slice(-14).map((x) => x.count)} highlight={Math.min(13, byDay.length - 1)} label="Registrations per day, last two weeks" />
            <DcAxis items={[dayLabel(byDay.slice(-14)[0]!.date).split(" ").slice(1).join(" "), `today · ${n(fig.today ?? byDay.at(-1)!.count)}`]} />
          </div>
        </DcPanel>
      ) : null}
    </>
  );
}

/* ── Live (F1.3) ──────────────────────────────────────────────────────── */

function LiveBody({ d, s, base, now }: { d: EventDetail; s: EventSummary; base: string; now: number }) {
  const agenda = useAgenda(d.id).data?.items ?? [];
  const qa = useQaWaiting(d.id).data;
  const next = agenda.filter((x) => new Date(x.starts_at).getTime() > now).sort((a, b) => a.starts_at.localeCompare(b.starts_at))[0];
  const a = s.analytics;
  const tz = s.timezone || "Asia/Kolkata";
  const buckets = a.arrivals;
  const last = buckets.at(-1);
  const peak = a.timing.peak_admits;
  const doors = a.by_door;
  const topDoor = Math.max(1, ...doors.map((x) => x.admits));
  const notIn = Math.max(0, s.registered - s.checked_in);
  const first = a.timing.first_admit_at;
  const busiestAt = a.timing.peak_starts_at;
  const recent = s.recent[0];

  return (
    <>
      <DcStageStrip
        tone="good"
        tag="Live"
        text={[s.door_open ? (first ? `Door open · first check-in ${clock(first, tz)}` : "Door open") : "On now · door closed", doors.length ? `${doors.length} ${doors.length === 1 ? "door" : "doors"}` : null, "refreshes every 15 s"].filter(Boolean).join(" · ")}
        right={`Now ${clock(new Date(now).toISOString(), tz)}`}
      />
      <div className={GRID4}>
        <DcKpiCard label="In the house" value={n(s.checked_in)} caption={`${pct(s.checked_in, s.registered)}% of ${n(s.registered)} confirmed`} />
        <DcKpiCard label="Last 15 minutes" value={n(last?.admits ?? 0)} caption={last && peak > 0 && last.admits >= peak ? "busiest so far" : `busiest was ${n(peak)}`} />
        <DcKpiCard label="Not in yet" value={n(notIn)} caption="still expected" />
        {/* F1.3: questions waiting in the live room; the last check-in when the room has no Q&A. */}
        {qa != null ? (
          <DcKpiCard label="Q&A to review" value={n(qa)} caption="in the live room" />
        ) : (
          <DcKpiCard label="Last check-in" value={recent ? clock(recent.checked_in_at, tz) : "—"} caption={recent ? `${recent.name} · ${recent.door}` : "nobody yet"} />
        )}
      </div>
      <div className={SPLIT}>
        <DcPanel>
          <DcPanelHeader eyebrow="Arrivals per 15 minutes" meta={first ? `${clock(first, tz)} → now` : undefined} />
          <div className="flex flex-col gap-3.5 p-5">
            {buckets.length ? (
              <>
                <DcBars values={buckets.map((b) => b.admits)} height={120} label="Arrivals per 15 minutes" />
                <DcAxis items={[clock(buckets[0]!.starts_at, tz), busiestAt ? `busiest ${clock(busiestAt, tz)} · ${n(peak)}` : "", clock(new Date(now).toISOString(), tz)]} />
              </>
            ) : (
              <p className="dc-small text-dc-muted">The first check-in starts the chart.</p>
            )}
          </div>
        </DcPanel>
        <DcPanel>
          <DcPanelHeader eyebrow="By door" meta="live" action="Door →" href={`${base}/day`} />
          <div className="flex flex-col gap-3.5 p-5">
            {doors.length ? (
              doors.map((x, i) => (
                <DcBarRow
                  key={x.door_id ?? x.name}
                  label={x.name}
                  value={`${n(x.admits)} · ${Math.round(x.share_pct)}%`}
                  share={x.admits / topDoor}
                  muted={i > 0}
                  caption={x.last_admit_at ? `last ${clock(x.last_admit_at, tz)} · busiest 15 min ${n(x.peak_admits)}` : undefined}
                />
              ))
            ) : (
              <p className="dc-small text-dc-muted">Doors show here once they check someone in.</p>
            )}
          </div>
        </DcPanel>
      </div>
      <DcPanel>
        <DcPanelHeader eyebrow="Live room" />
        <div className="flex flex-wrap items-center gap-3 p-5">
          <p className="dc-small min-w-0 flex-1 basis-[260px] text-dc-text">
            {next ? `Next on the agenda: ${next.title} at ${clock(next.starts_at, tz)}${next.location ? `, ${next.location}` : ""}` : "Questions, polls, the quiz and the programme screen run from the live room."}
          </p>
          <DcButton size="sm" icon={MicIcon} href={`${base}/day/live`}>
            Open live room
          </DcButton>
        </div>
      </DcPanel>
    </>
  );
}

/* ── Closed (F1.4 / V1) ───────────────────────────────────────────────── */

/** F1.4's six closeout rows, in its order, from the closeout page's own steps. */
const CLOSEOUT_ROWS: { key: string; title: string }[] = [
  { key: "attendance", title: "Attendance" },
  { key: "feedback", title: "Feedback" },
  { key: "certificates", title: "Certificates" },
  { key: "money", title: "Money" },
  { key: "report", title: "The report" },
  { key: "data", title: "Guest data" },
];
const CLOSEOUT_TAG: Record<CloseoutState, { tone: TagTone; word: string }> = {
  done: { tone: "good", word: "Done" },
  todo: { tone: "neutral", word: "Not started" },
  waiting: { tone: "warn", word: "Waiting" },
  scheduled: { tone: "neutral", word: "Scheduled" },
  attention: { tone: "bad", word: "Needs a look" },
};
type OverviewRow = { key: string; title: string; detail: string; tag: { tone: TagTone; word: string }; action?: CloseoutStep["action"] };
type RowCtx = {
  tz: string; came: number; noShows: number; reviews: number; hasFee: boolean; base: string;
  s: EventSummary; survey: SurveyResults | null; c: { issued: number; attended: number } | undefined;
  fin: { gross: number; expenses: number; outstanding_count: number } | undefined; latest: Report | undefined; r: RetentionStatus | undefined;
};
const DAY_MS = 86_400_000;
/**
 * F1.4: the overview's own one-line wording for each closeout step (Figma's copy). The closeout
 * page keeps its longer details; states Figma draws here and the closeout page has no word for
 * (a report made but not sent, guest data never chosen, a free event's money) are read here.
 */
export function overviewRows(steps: CloseoutStep[], x: RowCtx): OverviewRow[] {
  const plural = (k: number, one: string, many = `${one}s`) => (k === 1 ? one : many);
  return CLOSEOUT_ROWS.flatMap(({ key, title }): OverviewRow[] => {
    const st = steps.find((y) => y.key === key);
    const row = (detail: string, state: CloseoutState, action = st?.action): OverviewRow => ({ key, title, detail, tag: CLOSEOUT_TAG[state], action });
    if (key === "money" && !st && x.fin && x.fin.gross === 0 && x.fin.expenses === 0 && x.fin.outstanding_count === 0)
      return [row(`${x.hasFee ? "Nothing came in" : "Free event"} — log what you spent (venue, food, swag)`, "todo", { label: "Log expenses", href: `${x.base}/closeout/money` })];
    if (!st) return [];
    if (key === "attendance" && st.state === "done" && x.s.registered) {
      const t = x.s.test_scans;
      const test = t?.count ? ` · ${t.count === 1 ? "test scan" : `${n(t.count)} test scans`}${t.at ? ` at ${clock(t.at, x.tz)}` : ""} left out` : "";
      return [row(`${n(x.came)} came · ${n(x.noShows)} no-shows${test}`, "done")];
    }
    if (key === "feedback" && st.state === "done" && x.survey) {
      const nps = x.survey.nps && x.survey.nps.count > 0 ? ` · recommend ${signed(x.survey.nps.score)}` : "";
      return [row(`${n(x.survey.responses)} survey ${plural(x.survey.responses, "reply", "replies")} · ${n(x.reviews)} ${plural(x.reviews, "review")}${nps}`, "done")];
    }
    if (key === "certificates" && x.c && x.c.issued === 0 && x.c.attended > 0)
      return [row(`${n(x.c.attended)} ${plural(x.c.attended, "guest")} who came can get one · none issued yet`, "todo")];
    if (key === "report") {
      if (x.latest && !x.latest.delivered_to.length)
        return [{ key, title, detail: `Draft ready — ${x.latest.note === null ? "add a note for" : "send it to"} sponsors and co-hosts`, tag: { tone: "warn", word: "In progress" }, action: { label: "Open report", href: `${x.base}/closeout?view=report` } }];
      if (st.state === "todo") return [row("None yet — the numbers and a note for sponsors", "todo")];
    }
    if (key === "data" && x.r) {
      if (x.r.chosen === false && x.r.state === "pending") {
        const days = Math.max(1, Math.round((new Date(x.r.run_at).getTime() - new Date(x.r.ends_at).getTime()) / DAY_MS));
        return [row(`Keep the guest list, or scrub it ${n(days)} ${plural(days, "day")} after the event`, "todo", { label: "Choose", href: `${x.base}/closeout/guest-data` })];
      }
      if (st.state === "scheduled") return [row(`Scrubbed ${dayLabel(x.r.run_at)} unless you keep it`, "scheduled")];
    }
    return [row(st.detail, st.state)];
  });
}
/**
 * F1.4 "What to change next time": the three most common themes in the written answers (batch 13),
 * each with its newest quote; Praise and Other say nothing to change. Without themes, the newest answers.
 */
export function whatToChange(survey: SurveyResults | null): { theme: string | null; text: string }[] {
  if (!survey) return [];
  const skip = new Set(["Praise", "Other"]);
  const counts = new Map<string, number>();
  for (const q of survey.themes) for (const t of q.themes) if (!skip.has(t.label)) counts.set(t.label, (counts.get(t.label) ?? 0) + t.count);
  const themed = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .flatMap(([theme]) => {
      const q = survey.quotes.find((x) => x.theme === theme);
      return q ? [{ theme, text: q.text }] : [];
    })
    .slice(0, 3);
  return themed.length ? themed : survey.texts.slice(0, 3).map((text) => ({ theme: null, text }));
}
const signed = (v: number) => `${v > 0 ? "+" : ""}${Math.round(v)}`;

function ClosedBody({ d, s, base, now }: { d: EventDetail; s: EventSummary; base: string; now: number }) {
  const { steps: all, r: retention, c: certs, fin, latest } = useCloseoutSteps(d.id, true, new Date(s.ends_at).getTime() <= now);
  const survey = useFeedback(d.id).data?.results ?? null;
  const team = useTeam(d.id).data;
  const tz = s.timezone || "Asia/Kolkata";
  const came = s.checked_in;
  const noShows = Math.max(0, s.registered - came);
  const reviews = d.total_rating ?? 0;
  const views = d.page_views ?? 0;
  const applied = s.requests?.enabled ? s.requests.total : null;
  const rows = overviewRows(all, { tz, came, noShows, reviews, hasFee: Boolean(d.has_fee), base, s, survey, c: certs, fin, latest, r: retention });
  const done = rows.filter((x) => x.tag.word === "Done").length;
  const nps = survey?.nps && survey.nps.count > 0 ? survey.nps : null;
  const said = whatToChange(survey);
  // F1.4: "Ended 20 Dec, 18:20" from when the event really ended; the door's line from its settings.
  const ended = s.ended_at ?? s.ends_at;
  const door = team?.settings.door_mode === "auto" ? `the door shut itself at ${clock(new Date(new Date(s.ends_at).getTime() + team.settings.close_after_minutes * 60_000).toISOString(), tz)}` : "the door is shut";
  const funnel = [
    { label: "Opened the page", value: views, caption: "everyone who looked" },
    ...(applied !== null ? [{ label: "Applied", value: applied, caption: `${pct(applied, views)}% of page views` }] : []),
    { label: applied !== null ? "Confirmed" : "Registered", value: s.registered, caption: applied !== null ? `${pct(s.registered, applied)}% of applicants` : `${pct(s.registered, views)}% of page views` },
    { label: "Came", value: came, caption: `${pct(came, s.registered)}% of ${applied !== null ? "confirmed" : "registered"}` },
  ];
  const top = Math.max(1, funnel[0]!.value, ...funnel.map((f) => f.value));
  return (
    <>
      <DcStageStrip
        tone="neutral"
        tag="Closed"
        text={`Ended ${fmt(ended, tz, { day: "numeric", month: "short" })}, ${clock(ended, tz)} · settings locked · ${door}`}
        right={rows.length ? `${done} of ${rows.length} closeout steps done` : undefined}
      />
      {/* F1.4: the checklist 642 wide, the funnel 340. */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <DcPanel>
          <DcPanelHeader eyebrow="Close out the event" meta={rows.length ? `${done} of ${rows.length} done` : undefined} />
          <ul>
            {rows.map(({ key, title, detail, tag, action }) => (
              <DcTaskRow
                key={key}
                title={title}
                body={detail}
                tag={tag.word}
                tone={tag.tone}
                action={
                  action ? (
                    action.href ? (
                      <DcButton size="sm" href={action.href}>
                        {action.label}
                      </DcButton>
                    ) : (
                      <DcButton size="sm" onClick={action.onClick} disabled={action.busy}>
                        {action.label}
                      </DcButton>
                    )
                  ) : undefined
                }
              />
            ))}
          </ul>
        </DcPanel>
        <DcPanel>
          <DcPanelHeader eyebrow="From page view to door" />
          <div className="flex flex-col gap-3.5 p-5">
            {funnel.map((f) => (
              <DcBarRow key={f.label} label={f.label} value={n(f.value)} share={f.value / top} caption={f.caption} />
            ))}
          </div>
        </DcPanel>
      </div>
      <div className={GRID4}>
        <DcKpiCard label="Came" value={n(came)} caption={`${pct(came, s.registered)}% of ${n(s.registered)} confirmed`} />
        {nps ? (
          <DcKpiCard label="Recommend score" value={signed(nps.score)} caption={`${n(nps.count)} survey ${nps.count === 1 ? "reply" : "replies"}`} />
        ) : (
          <DcKpiCard label="No-shows" value={n(noShows)} caption="confirmed, never checked in" />
        )}
        <DcKpiCard label="Rating" value={d.rating ? d.rating.toFixed(1) : "—"} caption={reviews ? `${n(reviews)} reviews in the app` : "no reviews yet"} />
        <DcKpiCard label="Page views" value={n(views)} caption={applied !== null ? `${pct(applied, views)}% applied` : `${pct(s.registered, views)}% registered`} />
      </div>
      {said.length ? (
        <DcPanel>
          <DcPanelHeader eyebrow="What to change next time" meta={`from ${n(survey!.responses)} ${survey!.responses === 1 ? "reply" : "replies"}`} action="All feedback →" href={`${base}/closeout/feedback`} />
          <div className="grid grid-cols-[minmax(0,1fr)] gap-3 p-5 md:grid-cols-[repeat(3,minmax(0,1fr))]">
            {said.map((t, i) => (
              <div key={i} className="flex flex-col items-start gap-2 self-start rounded-dc-lg bg-dc-sunken px-4 py-3.5">
                {t.theme ? (
                  <DcTag tone="warn" dot={false}>
                    {t.theme}
                  </DcTag>
                ) : null}
                <p className="dc-small text-dc-ink">“{t.text}”</p>
              </div>
            ))}
          </div>
        </DcPanel>
      ) : null}
    </>
  );
}

/* ── Cancelled (F1.5) ─────────────────────────────────────────────────── */

function CancelledBody({ d, base }: { d: EventDetail; base: string }) {
  const state = useCancelState(d.id);
  const retry = useRetryCancelRefunds(d.id);
  const c = state.data;
  const r = c?.refunds;
  const paid = c?.paid_online ?? 0;
  const when = c?.cancelled_at ? dayLabel(c.cancelled_at) : null;
  const told = c?.notice;
  const failure = c?.failures.find((x) => x.error)?.error ?? null;
  const guests = c?.registrations ?? 0;
  return (
    <>
      <DcStageStrip
        tone="bad"
        tag="Cancelled"
        text={[when ? `Cancelled ${when}${c?.cancelled_by ? ` by ${c.cancelled_by}` : ""}` : "Cancelled", c?.reason, "every guest was told by email and app"].filter(Boolean).join(" · ")}
        right="Locked"
      />
      {paid > 0 && r ? (
        <div className={GRID4}>
          <DcKpiCard label="Paid" value={n(paid)} caption={[d.has_fee && d.reg_fee ? `${inr(d.reg_fee)} each` : null, inr(c!.refund_total)].filter(Boolean).join(" · ")} />
          <DcKpiCard label="Refunded" value={n(r.succeeded)} caption={`${inr(r.refunded_amount)} back with guests`} />
          <DcKpiCard label="Processing" value={n(r.pending)} caption="banks take 3–5 days" />
          <DcKpiCard label="Failed" value={n(r.failed)} caption={r.failed ? (failure ? `${failure} — needs a retry` : "needs a retry") : "none"} />
        </div>
      ) : null}
      {/* F1.5: refunds 622 wide, who was told 360. */}
      <div className={paid > 0 ? "grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[minmax(0,1fr)_360px]" : "grid grid-cols-[minmax(0,1fr)] gap-4"}>
        {paid > 0 && r ? (
          <DcPanel id="refunds">
            <DcPanelHeader eyebrow="Refunds" meta={`${n(r.succeeded)} of ${n(r.total)} done`} />
            <div className="flex flex-col gap-3.5 p-5">
              <DcBarRow label="Refunded" value={n(r.succeeded)} share={r.total ? r.succeeded / r.total : 0} tone="good" />
              <DcBarRow label="Processing" value={n(r.pending)} share={r.total ? r.pending / r.total : 0} tone="info" />
              <DcBarRow label="Failed" value={n(r.failed)} share={r.total ? r.failed / r.total : 0} tone="bad" caption={r.failed ? "Try again, or refund by bank transfer and mark it done" : undefined} />
              {r.failed > 0 ? (
                <DcButton size="sm" className="self-start" disabled={retry.isPending} onClick={() => retry.mutate()}>
                  Retry {n(r.failed)} failed
                </DcButton>
              ) : null}
            </div>
          </DcPanel>
        ) : null}
        <DcPanel>
          <DcPanelHeader eyebrow="Who was told" meta={c ? `${n(guests)} guests` : undefined} />
          <ul>
            <DcTaskRow
              title="Cancellation email"
              body={!told?.email_message_id ? "Not sent" : told.email_sent != null ? `${n(told.email_sent)} of ${n(guests)} sent${told.email_bounced ? ` · ${n(told.email_bounced)} bounced` : ""}` : "Sent to every guest"}
              tag={!told?.email_message_id ? "Check" : told.email_bounced ? `${n(told.email_bounced)} bounced` : "Done"}
              tone={!told?.email_message_id ? "warn" : told.email_bounced ? "warn" : "good"}
              action={
                <DcButton size="sm" href={`${base}/messages/log`}>
                  {told?.email_bounced ? "Fix" : "Delivery log"}
                </DcButton>
              }
            />
            <DcTaskRow
              title="App notification"
              body={told?.push_sent != null ? [`${n(told.push_sent)} delivered`, guests > told.push_sent ? `${n(guests - told.push_sent)} without the app` : null].filter(Boolean).join(" · ") : "No app notification recorded"}
              tag={told?.push_sent ? "Done" : "None"}
              tone={told?.push_sent ? "good" : "neutral"}
            />
            {told && told.whatsapp_sent + told.whatsapp_skipped > 0 ? (
              <DcTaskRow title="WhatsApp" body={`${n(told.whatsapp_sent)} sent · ${n(told.whatsapp_skipped)} without WhatsApp`} tag="Done" tone="good" />
            ) : null}
          </ul>
        </DcPanel>
      </div>
    </>
  );
}

/* ── Page ─────────────────────────────────────────────────────────────── */

export function DcEventOverview({ eventId }: { eventId: number }) {
  const { detail, summary } = useDcEvent(eventId);
  const client = useIsClient();
  const [now] = React.useState(() => Date.now());
  const d = detail.data;
  const s = summary.data;
  const stage: StageKey | null = d ? stageOf(d, s) : null;
  const router = useRouter();
  const remove = useDeleteEvent();
  const flags = d as (EventDetail & { is_test?: boolean | null; test_source?: string | null }) | undefined;
  const test = flags?.is_test ? { source: flags.test_source ?? null } : null;
  const pending = s?.requests?.enabled ? s.requests.pending : (s?.requests_pending ?? 0);
  useDcPage({
    crumbs: [{ label: "Events", href: `${V2}/events` }, { label: d?.name ?? "Event" }],
    eventId,
    counts: { Guests: pending || undefined },
  });

  if (detail.isError) return <DcErrorState onRetry={() => detail.refetch()} />;
  if (!d || !stage || !client || (stage !== "draft" && stage !== "cancelled" && !s)) return <DcSkeletonPage />;
  const base = `${V2}/events/${eventId}`;
  const notices = s ? clockNotices(s, new Date(now)) : [];

  return (
    <div className="flex flex-col gap-5">
      <DcEventHeader detail={d} summary={s} stage={stage} now={now} />
      {test ? (
        // F1.6: an event an integration made with a test key. Waits on the API sending `is_test` (and `test_source`).
        <DcNoticeBand
          className="border-transparent py-[13px]"
          title="This is a test event"
          body={`Made by ${test.source ?? "an app"} with a test key. Only your team sees it, no emails or WhatsApp go out, and it never counts in club numbers.`}
          action={
            <DcButton
              size="sm"
              disabled={remove.isPending}
              onClick={() => {
                if (window.confirm(`Delete the test event “${d.name}”?`)) void remove.mutateAsync(d.id).then(() => router.push(`${V2}/events`), () => undefined);
              }}
            >
              Delete test event
            </DcButton>
          }
        />
      ) : null}
      {notices.map((x) => (
        <DcNoticeBand
          key={x.tag}
          tone={x.tone === "refuse" ? "bad" : "warn"}
          title={x.tag}
          body={x.body}
          action={
            <DcButton size="sm" href={v2Path(base, x.action.path)}>
              {x.action.label}
            </DcButton>
          }
        />
      ))}
      {stage === "draft" ? (
        <DraftBody d={d} s={s} base={base} />
      ) : stage === "published" ? (
        <PublishedBody d={d} s={s!} base={base} now={now} />
      ) : stage === "live" ? (
        <LiveBody d={d} s={s!} base={base} now={now} />
      ) : stage === "closed" ? (
        <ClosedBody d={d} s={s!} base={base} now={now} />
      ) : (
        <CancelledBody d={d} base={base} />
      )}
    </div>
  );
}

/** "Sun" in the event's time zone. */
function weekday(iso: string, tz: string) {
  return new Intl.DateTimeFormat("en-IN", { weekday: "short", timeZone: tz }).format(new Date(iso));
}

/** An address that may wrap after each "/" (Figma F1.1 breaks "myotherapp.in/e/" | "gemini-hackathon"). */
function breakable(address: string): React.ReactNode {
  return address.split("/").map((part, i, all) => (
    <React.Fragment key={i}>
      {part}
      {i < all.length - 1 ? (
        <>
          /<wbr />
        </>
      ) : null}
    </React.Fragment>
  ));
}

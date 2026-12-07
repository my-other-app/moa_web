"use client";

/**
 * Event › Overview (Figma F1.1–F1.5): one page, drawn for the stage the event
 * is in. Draft: get it ready to publish. Published: sign-ups and what needs
 * attention. Live: the door. Closed: close it out. Cancelled: refunds and who
 * was told. Every figure comes from the same endpoints the current console
 * reads (summary, detail, analytics, cancel state).
 */

import * as React from "react";
import { EyeIcon, MicIcon, RefreshCwIcon } from "lucide-react";

import { clockNotices, overviewAttention, type EventSummary } from "@/features/console";
import { useCancelState, useRetryCancelRefunds } from "@/features/event-cancel";
import { publicUrl, type EventDetail } from "@/features/events";
import { useEventAnalytics } from "@/features/registrations";

import { DcEventHeader, DcNoticeBand, DcStageStrip, clock, dayLabel, daysTo, stageOf, useDcEvent, type StageKey } from "../event/event-frame";
import { useDcPage } from "../shell/dc-shell";
import { V2 } from "../shell/nav";
import { DcAxis, DcBarRow, DcBars, DcCheckRow, DcList, type CheckState, DcAllClear, DcButton, DcKpiCard, DcPanel, DcPanelHeader, DcTag, DcErrorState, DcSkeletonPage, useIsClient } from "@moa/dc";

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

function DraftBody({ d, s, base }: { d: EventDetail; s: EventSummary | undefined; base: string }) {
  const detailsDone = Boolean(d.name && d.event_datetime && (d.is_online || d.location_name) && d.poster);
  const designed = (s?.tickets.design_version ?? 0) > 0;
  const steps: { title: string; body: string; state: CheckState; action?: string; href?: string }[] = [
    { title: "Details", body: "Title, date, venue, cover image", state: detailsDone ? "done" : "doing", action: detailsDone ? undefined : "Continue", href: `${base}/setup` },
    {
      title: "Tickets & pricing",
      body: [d.has_fee && d.reg_fee ? `paid · ${inr(d.reg_fee)}` : "free", d.max_participants ? `${n(d.max_participants)} places` : "no cap"].join(" · ").replace(/^./, (c) => c.toUpperCase()),
      state: "done",
    },
    { title: "Registration form", body: d.requires_approval ? "Review registrations is on" : "Everyone who signs up gets a ticket", state: "unknown", action: "Open", href: `${base}/setup/form` },
    { title: "Designs", body: designed ? "Ticket designed" : "Ticket, certificate and badge designs", state: designed ? "done" : "todo", action: designed ? undefined : "Design", href: `${base}/setup/designs` },
    { title: "Team & roles", body: "Volunteers and door staff — add them before the day", state: "unknown", action: "Add people", href: `${base}/setup/team` },
    { title: "Agenda", body: "Optional — guests see it on the page and the app", state: "optional", action: "Add blocks", href: `${base}/setup/agenda` },
    { title: "Promotion plan", body: "Announce · reminder · last call — unlocks when published", state: "blocked" },
  ];
  const done = steps.filter((x) => x.state === "done").length;
  const tz = s?.timezone || "Asia/Kolkata";
  const url = publicUrl(d);
  const poster = d.poster?.medium ?? d.poster?.original ?? null;
  return (
    <>
      <DcStageStrip tone="neutral" tag="Draft" text="Not live yet — the gate refuses check-ins and no tickets go out." right={`${done} of ${steps.length} steps done`} />
      <div className={SPLIT}>
        <DcPanel>
          <DcPanelHeader eyebrow="Get it ready to publish" meta={`${done} of ${steps.length} done`} />
          <DcList>
            {steps.map((x) => (
              <DcCheckRow key={x.title} {...x} />
            ))}
          </DcList>
        </DcPanel>
        <DcPanel>
          <DcPanelHeader eyebrow="Preview" />
          <div className="flex flex-col gap-3 p-4">
            <div className="overflow-hidden rounded-dc-lg border border-dc-line">
              <div className="relative aspect-[2/1] bg-dc-hero">
                {poster ? (
                  // eslint-disable-next-line @next/next/no-img-element -- remote poster from the API
                  <img src={poster} alt="" className="size-full object-cover" />
                ) : (
                  <span aria-hidden="true" className="absolute top-1/2 right-[8%] aspect-square h-[44%] -translate-y-1/2 rounded-full bg-dc-accent" />
                )}
              </div>
              <div className="flex flex-col gap-1 p-2.5">
                <span className="dc-eyebrow text-dc-muted">
                  {dayLabel(d.event_datetime, tz)} · {clock(d.event_datetime, tz)}
                </span>
                <span className="dc-small-medium text-dc-ink">{d.name}</span>
                <span className="dc-caption text-dc-text">
                  {d.is_online ? "Online" : d.location_name} · {d.has_fee && d.reg_fee ? inr(d.reg_fee) : "Free"}
                </span>
              </div>
            </div>
            <p className="dc-caption break-all text-dc-text">The public page will live at {url.replace(/^https?:\/\//, "")} once you publish.</p>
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
  const week = byDay.slice(-7).reduce((a, x) => a + x.count, 0);
  const applied = review ? r!.total : s.registered;
  const cap = s.places?.capacity ?? s.capacity;
  const oldest = r?.oldest_pending_at ? Math.max(0, Math.floor((now - new Date(r.oldest_pending_at).getTime()) / 86_400_000)) : null;
  const views = d.page_views ?? 0;
  const attention = overviewAttention(s);
  const sources = [...s.by_source].sort((a, b) => b.registered - a.registered).slice(0, 5);
  // Figma F1.2: each bar is the source's share of all sign-ups (Instagram 64 of 182 fills 35%), not of the top source.
  const allSources = Math.max(1, sources.reduce((t, x) => t + x.registered, 0));
  // F1.2 "on pace for ~210": the last week's daily average carried to the day, rounded to 10.
  const pace = days !== null && days > 0 && byDay.length >= 7 ? Math.round((applied + (week / 7) * days) / 10) * 10 : null;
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
                // Figma Closeout Task (410:95197): 14/20 sides, the tag right-aligned in a 110 slot, the action in a 130 slot.
                <li key={a.kind} className="flex flex-wrap items-center gap-x-3.5 gap-y-2 border-t border-dc-line px-5 py-3.5">
                  <div className="flex min-w-0 flex-1 basis-[220px] flex-col gap-1">
                    <span className="dc-body-medium text-dc-ink">{a.title}</span>
                    <span className="dc-small text-dc-text">{a.kind === "REQUESTS_PENDING" && oldest !== null ? `Oldest has waited ${oldest} ${oldest === 1 ? "day" : "days"}` : a.body}</span>
                  </div>
                  <span className="flex h-6 shrink-0 items-start justify-end sm:w-[110px]">
                    <DcTag tone={a.tone === "red" ? "bad" : "warn"}>{a.tone === "red" ? "Failed" : "Waiting"}</DcTag>
                  </span>
                  <span className="flex shrink-0 justify-end sm:w-[130px]">
                    <DcButton size="sm" href={v2Path(base, a.path)}>
                      {a.kind === "REQUESTS_PENDING" ? "Review" : "Open"}
                    </DcButton>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-4">
              <DcAllClear body="Nothing on this event is waiting on you." />
            </div>
          )}
        </DcPanel>
        <DcPanel>
          <DcPanelHeader eyebrow="Where sign-ups come from" meta="all time" action="Links →" href={`${base}/promotion/links`} />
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
            <DcAxis items={[dayLabel(byDay.slice(-14)[0]!.date).split(" ").slice(1).join(" "), `today · ${n(byDay.at(-1)!.count)}`]} />
          </div>
        </DcPanel>
      ) : null}
    </>
  );
}

/* ── Live (F1.3) ──────────────────────────────────────────────────────── */

function LiveBody({ s, base, now }: { s: EventSummary; base: string; now: number }) {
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
        <DcKpiCard label="Not in yet" value={n(notIn)} caption="still expected" href={`${base}/guests?status=not_in`} />
        <DcKpiCard label="Last check-in" value={recent ? clock(recent.checked_in_at, tz) : "—"} caption={recent ? `${recent.name} · ${recent.door}` : "nobody yet"} />
      </div>
      <div className={SPLIT}>
        <DcPanel>
          <DcPanelHeader eyebrow="Arrivals per 15 minutes" meta={first ? `${clock(first, tz)} → now` : undefined} />
          <div className="flex flex-col gap-3.5 p-5">
            {buckets.length ? (
              <>
                <DcBars values={buckets.map((b) => b.admits)} label="Arrivals per 15 minutes" />
                <DcAxis items={[clock(buckets[0]!.starts_at, tz), busiestAt ? `busiest ${clock(busiestAt, tz)} · ${n(peak)}` : "", clock(last!.starts_at, tz)]} />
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
          <p className="dc-small min-w-0 flex-1 basis-[260px] text-dc-text">Questions, polls, the quiz and the programme screen run from the live room.</p>
          <DcButton size="sm" icon={MicIcon} href={`${base}/day/live`}>
            Open live room
          </DcButton>
        </div>
      </DcPanel>
    </>
  );
}

/* ── Closed (F1.4 / V1) ───────────────────────────────────────────────── */

function ClosedBody({ d, s, base }: { d: EventDetail; s: EventSummary; base: string }) {
  const analytics = useEventAnalytics(d.id);
  const tz = s.timezone || "Asia/Kolkata";
  const came = s.checked_in;
  const noShows = Math.max(0, s.registered - came);
  const reviews = d.total_rating ?? 0;
  const views = d.page_views ?? 0;
  const applied = s.requests?.enabled ? s.requests.total : null;
  const scrubbed = s.retention.state === "deleted";
  const steps: { title: string; body: string; state: CheckState; action?: string; href?: string }[] = [
    { title: "Attendance", body: came > 0 ? `${n(came)} came · ${n(noShows)} no-shows` : "Nobody is marked as came yet", state: came > 0 ? "done" : "todo", action: came > 0 ? undefined : "Mark attendance", href: `${base}/guests` },
    { title: "Feedback", body: reviews > 0 ? `${n(reviews)} reviews in the app${d.rating ? ` · ${d.rating.toFixed(1)} average` : ""}` : "No reviews yet — ask guests from Messages", state: reviews > 0 ? "done" : "todo", action: reviews > 0 ? undefined : "Ask", href: `${base}/messages` },
    { title: "Certificates", body: `${n(came)} guests who came can get one`, state: "unknown", action: "Open", href: `${base}/closeout/certificates` },
    {
      title: "Money",
      body: d.has_fee ? `${inr(analytics.data?.total_revenue ?? 0)} collected — log what you spent` : "Free event — log what you spent (venue, food, swag)",
      state: "unknown",
      action: "Log expenses",
      href: `${base}/closeout`,
    },
    { title: "The report", body: "Numbers, highlights and a note for sponsors and co-hosts", state: "unknown", action: "Open report", href: `${base}/closeout` },
    {
      title: "Guest data",
      body: scrubbed ? "Guest list scrubbed; the report keeps the numbers" : s.retention.mode === "keep" ? "Keeping the guest list" : "Scrub it after the event",
      state: scrubbed || s.retention.mode !== "keep" ? "done" : "unknown",
      action: "Choose",
      href: `${base}/closeout`,
    },
  ];
  const done = steps.filter((x) => x.state === "done").length;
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
        text={`Ended ${dayLabel(s.ends_at, tz)}, ${clock(s.ends_at, tz)} · settings locked · the door is shut`}
        right={`${done} of ${steps.length} closeout steps done`}
      />
      <div className={SPLIT}>
        <DcPanel>
          <DcPanelHeader eyebrow="Close out the event" meta={`${done} of ${steps.length} done`} />
          <DcList>
            {steps.map((x) => (
              <DcCheckRow key={x.title} {...x} />
            ))}
          </DcList>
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
        <DcKpiCard label="No-shows" value={n(noShows)} caption="confirmed, never checked in" />
        <DcKpiCard label="Rating" value={d.rating ? d.rating.toFixed(1) : "—"} caption={reviews ? `${n(reviews)} reviews in the app` : "no reviews yet"} />
        <DcKpiCard label="Page views" value={n(views)} caption={applied !== null ? `${pct(applied, views)}% applied` : `${pct(s.registered, views)}% registered`} />
      </div>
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
  return (
    <>
      <DcStageStrip
        tone="bad"
        tag="Cancelled"
        text={[when ? `Cancelled ${when}${c?.cancelled_by ? ` by ${c.cancelled_by}` : ""}` : "Cancelled", c?.reason, "every guest was told by email and app"].filter(Boolean).join(" · ")}
        right="Locked"
      />
      {paid > 0 && r ? (
        <>
          <div className={GRID4}>
            <DcKpiCard label="Paid" value={n(paid)} caption={`${inr(c!.refund_total)} to give back`} />
            <DcKpiCard label="Refunded" value={n(r.succeeded)} caption={`${inr(r.refunded_amount)} back with guests`} />
            <DcKpiCard label="Processing" value={n(r.pending)} caption="banks take 3–5 days" />
            <DcKpiCard label="Failed" value={n(r.failed)} caption={r.failed ? "needs a retry" : "none"} />
          </div>
        </>
      ) : null}
      <div className={paid > 0 ? "grid grid-cols-[minmax(0,1fr)] items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.55fr)]" : "grid grid-cols-[minmax(0,1fr)] gap-4"}>
        {paid > 0 && r ? (
          <DcPanel id="refunds">
            <DcPanelHeader eyebrow="Refunds" meta={`${n(r.succeeded)} of ${n(r.total)} done`} />
            <div className="flex flex-col gap-3.5 p-5">
              <DcBarRow label="Refunded" value={n(r.succeeded)} share={r.total ? r.succeeded / r.total : 0} tone="good" />
              <DcBarRow label="Processing" value={n(r.pending)} share={r.total ? r.pending / r.total : 0} tone="info" />
              <DcBarRow label="Failed" value={n(r.failed)} share={r.total ? r.failed / r.total : 0} tone="bad" caption={r.failed ? "Try again, or refund by bank transfer and mark it done" : undefined} />
              {r.failed > 0 ? (
                <DcButton size="sm" icon={RefreshCwIcon} className="self-start" disabled={retry.isPending} onClick={() => retry.mutate()}>
                  Retry {n(r.failed)} failed
                </DcButton>
              ) : null}
            </div>
          </DcPanel>
        ) : null}
        <DcPanel>
          <DcPanelHeader eyebrow="Who was told" meta={c ? `${n(c.registrations)} guests` : undefined} />
          <DcList>
            <li className="flex flex-wrap items-center gap-3 px-5 py-3.5">
              <div className="flex min-w-0 flex-1 basis-[180px] flex-col gap-0.5">
                <span className="dc-body-medium text-dc-ink">Cancellation email</span>
                <span className="dc-small text-dc-text">{told?.email_message_id ? "Sent to every guest" : "Not sent"}</span>
              </div>
              <DcTag tone={told?.email_message_id ? "good" : "warn"} size="sm">
                {told?.email_message_id ? "Done" : "Check"}
              </DcTag>
              <DcButton size="sm" href={`${base}/messages/log`}>
                Delivery log
              </DcButton>
            </li>
            <li className="flex flex-wrap items-center gap-3 px-5 py-3.5">
              <div className="flex min-w-0 flex-1 basis-[180px] flex-col gap-0.5">
                <span className="dc-body-medium text-dc-ink">App notification</span>
                <span className="dc-small text-dc-text">{told?.push_sent != null ? `${n(told.push_sent)} delivered` : "No app notification recorded"}</span>
              </div>
              <DcTag tone={told?.push_sent ? "good" : "neutral"} size="sm">
                {told?.push_sent ? "Done" : "None"}
              </DcTag>
            </li>
            {told && told.whatsapp_sent + told.whatsapp_skipped > 0 ? (
              <li className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                <div className="flex min-w-0 flex-1 basis-[180px] flex-col gap-0.5">
                  <span className="dc-body-medium text-dc-ink">WhatsApp</span>
                  <span className="dc-small text-dc-text">
                    {n(told.whatsapp_sent)} sent · {n(told.whatsapp_skipped)} without WhatsApp
                  </span>
                </div>
                <DcTag tone="good" size="sm">
                  Done
                </DcTag>
              </li>
            ) : null}
          </DcList>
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
        <LiveBody s={s!} base={base} now={now} />
      ) : stage === "closed" ? (
        <ClosedBody d={d} s={s!} base={base} />
      ) : (
        <CancelledBody d={d} base={base} />
      )}
    </div>
  );
}


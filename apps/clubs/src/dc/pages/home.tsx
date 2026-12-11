"use client";

/**
 * Club home (Figma D1 "Home — between events", D2 "Home — event upcoming").
 * One call for the figures (GET /clubs/overview) and the pulse for what is
 * waiting on the club and which doors are open.
 */

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangleIcon, AwardIcon, CalendarPlusIcon, DownloadIcon, FileTextIcon, PlusIcon, SendIcon } from "lucide-react";
import { attentionPath } from "@moa/app-kit";
import { useClubDashboard, useMyClub } from "@/features/club";
import { fetchClubOverview } from "@/features/club";
import { PERIOD_OPTIONS, pendingRequestItems, type OverviewEvent } from "@/features/club/overview-schemas";
import { useEventDetail } from "@/features/events";
import { useMessageUsage, type MessageUsage } from "@/features/message-usage";

import { useDcPage } from "../shell/dc-shell";
import { V2 } from "../shell/nav";
import { DcAllClear, DcButton, DcFunnelStep, DcKpiCard, DcPageHeader, DcPanel, DcPanelHeader, DcSelect, DcStatusBadge, DcSkeletonPage, DcErrorState, useIsClient } from "@moa/dc";

const num = (n: number | null | undefined) => (n == null ? "—" : n.toLocaleString("en-IN"));
const pct = (n: number | null | undefined, digits = 0) => (n == null ? "—" : `${n.toFixed(digits)}%`);
const share = (a: number, b: number) => (b > 0 ? a / b : 0);

function greeting(d = new Date()) {
  const h = d.getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

/** "Sun 20 Dec" (Figma D1), without the comma en-IN puts after the weekday. */
function dayLabel(iso?: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const f = (o: Intl.DateTimeFormatOptions) => d.toLocaleDateString("en-IN", o);
  return `${f({ weekday: "short" })} ${f({ day: "numeric" })} ${f({ month: "short" })}`;
}

function daysAgo(iso?: string | null) {
  if (!iso) return null;
  const d = Math.round((Date.now() - new Date(iso).getTime()) / 86_400_000);
  return d <= 0 ? "today" : d === 1 ? "yesterday" : `${d} days ago`;
}

/**
 * D1: an event called "Series: Title" goes by its title in running copy ("Gemini Hackathon"
 * for "Build with AI: Gemini Hackathon"); a name without one is used whole.
 */
export function shortName(name: string): string {
  const i = name.lastIndexOf(": ");
  const tail = i > 0 ? name.slice(i + 2).trim() : "";
  return tail.length >= 6 ? tail : name;
}

/** D1 footer: this month's sends by channel and where they stand against the plan. */
export function usageLine(u: MessageUsage | null | undefined): string {
  if (!u) return "Messages this month are counted against your plan.";
  const { email, whatsapp } = u.channels;
  const states = [email.state, whatsapp.state];
  const where = states.some((x) => x === "blocked" || x === "over")
    ? "past your plan’s limit"
    : states.includes("credits")
      ? "partly on bought credits"
      : states.includes("near")
        ? "close to your plan’s limit"
        : "within your plan";
  const sent = [`${num(email.used)} ${email.used === 1 ? "email" : "emails"}`, ...(whatsapp.used > 0 || whatsapp.limit !== 0 ? [`${num(whatsapp.used)} WhatsApp`] : [])].join(" and ");
  return `Messages this month: ${sent} sent, ${where}.`;
}

/** The most recent event that has already happened. */
function lastEvent(events: OverviewEvent[]): OverviewEvent | null {
  const past = events.filter((e) => e.event_datetime && new Date(e.event_datetime).getTime() < Date.now());
  past.sort((a, b) => new Date(b.event_datetime!).getTime() - new Date(a.event_datetime!).getTime());
  return past[0] ?? null;
}

export function DcHome() {
  const [days, setDays] = React.useState(30);
  const overview = useQuery({ queryKey: ["club-overview", days], queryFn: () => fetchClubOverview(days) });
  const pulse = useClubDashboard();
  const club = useMyClub();
  const usage = useMessageUsage();
  const client = useIsClient();
  useDcPage({ crumbs: [{ label: "Home" }] });

  if (overview.isError) return <DcErrorState onRetry={() => overview.refetch()} />;
  if (!overview.data || !client) return <DcSkeletonPage />;

  const o = overview.data;
  const clubName = club.data?.name ?? "";
  const last = lastEvent([...o.reach, ...o.needs_attention, ...o.upcoming]);
  const lastName = last ? shortName(last.name) : "";
  const next = o.next_event;
  const attention = [...(pulse.data?.attention ?? []), ...pendingRequestItems(o, pulse.data?.attention ?? [])];
  const checkedIn = o.reach.reduce((s, e) => s + e.attended, 0);
  const eventsInPeriod = o.reach.length;

  const subtitle = next
    ? `Next up: ${next.name}, ${dayLabel(next.event_datetime)}.`
    : last
      ? `Nothing on the calendar yet. ${lastName} closed ${daysAgo(last.event_datetime)} — ${num(last.attended)} people came.`
      : "Nothing on the calendar yet.";

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <DcPageHeader
        title={`${client ? greeting() : "Hello"}${clubName ? `, ${clubName}` : ""}`}
        subtitle={subtitle}
        actions={
          <>
            <DcSelect label="Period" value={days} options={PERIOD_OPTIONS} onChange={setDays} />
            <DcButton icon={DownloadIcon} onClick={() => window.print()}>
              Export
            </DcButton>
          </>
        }
      />

      {/* hero · plan next / next up */}
      <section className="flex flex-col gap-5 rounded-dc-3xl bg-dc-hero px-6 py-6 sm:flex-row sm:items-center sm:gap-6 sm:px-7">
        <span className="grid size-14 shrink-0 place-items-center rounded-dc-xl bg-dc-accent text-dc-on-accent">
          <CalendarPlusIcon className="size-7" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <p className="dc-title-l text-dc-on-dark">
            {next ? (
              <>
                Next up: <span className="text-dc-accent">{next.name}</span>
              </>
            ) : (
              <>
                Plan your <span className="text-dc-accent">next event</span>
              </>
            )}
          </p>
          <p className="dc-body text-dc-on-dark-muted">
            {next
              ? `${dayLabel(next.event_datetime)}${next.location_name ? ` · ${next.location_name}` : ""} · ${num(next.registrations)} registered so far.`
              : last
                ? `Start fresh, or reuse the ${lastName}’s tickets, registration form, emails and door setup.`
                : "Start with the basics: a name, a date and where it happens. Tickets and the form come next."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {next ? (
            <DcButton tone="accent" href={`${V2}/events/${next.id}`}>
              Open event
            </DcButton>
          ) : (
            <DcButton tone="accent" icon={PlusIcon} href={`${V2}/events/new`}>
              New event
            </DcButton>
          )}
          {!next && last ? (
            <DcButton href={`${V2}/events/new?from=${last.id}`}>
              Duplicate {lastName}
            </DcButton>
          ) : null}
        </div>
      </section>

      {/* kpis */}
      <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-3 sm:gap-4 xl:grid-cols-[repeat(4,minmax(0,1fr))]">
        <DcKpiCard
          label="Confirmed tickets"
          value={num(o.kpis.registrations.value)}
          caption={`across ${eventsInPeriod} ${eventsInPeriod === 1 ? "event" : "events"} · last ${days} days`}
          href={`${V2}/events`}
        />
        <DcKpiCard label="Checked in" value={num(checkedIn)} caption={`${pct(o.kpis.attendance_rate.value)} turnout of confirmed`} href={`${V2}/events`} />
        <DcKpiCard label="Followers" value={num(o.followers.total)} caption="people following the club" href={`${V2}/people`} />
        <LastRating last={last} name={lastName} fallback={<DcKpiCard label="Page views" value={num(o.kpis.page_views.value)} caption={`event pages · last ${days} days`} href={`${V2}/grow`} />} />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        {/* last event */}
        <div className="flex min-w-0 flex-col gap-4">
          {last ? (
            <DcPanel>
              <DcPanelHeader eyebrow="Last event" meta={`${dayLabel(last.event_datetime)} · Closed`} action="Open event →" href={`${V2}/events/${last.id}`} />
              <div className="flex flex-col gap-4 p-5">
                <div className="flex flex-wrap items-center gap-3">
                  <p className="dc-title-m text-dc-ink">{last.name}</p>
                  <DcStatusBadge stage="Closed" />
                </div>
                <p className="dc-eyebrow text-dc-muted">Sign-up funnel</p>
                <DcFunnelStep step="Page views" count={num(last.page_views)} share="every open of the event page" fill={1} />
                <DcFunnelStep
                  step="Applications"
                  count={num(last.requests_total ?? last.registrations)}
                  share={`${pct(share(last.requests_total ?? last.registrations, last.page_views) * 100)} of views`}
                  fill={share(last.requests_total ?? last.registrations, last.page_views)}
                />
                <DcFunnelStep
                  step="Confirmed"
                  count={num(last.registrations)}
                  share={`${pct(share(last.registrations, last.requests_total ?? last.registrations) * 100)} of applications`}
                  fill={share(last.registrations, last.page_views)}
                />
                <DcFunnelStep step="Checked in" count={num(last.attended)} share={`${pct(last.turnout)} turnout`} fill={share(last.attended, last.page_views)} tone="good" />
                <div className="flex flex-wrap gap-2">
                  <DcButton size="sm" icon={FileTextIcon} href={`${V2}/events/${last.id}/closeout`}>
                    Closeout report
                  </DcButton>
                  <DcButton size="sm" icon={AwardIcon} href={`${V2}/events/${last.id}/closeout/certificates`}>
                    Certificates
                  </DcButton>
                  <DcButton size="sm" icon={SendIcon} href={`${V2}/events/${last.id}/messages`}>
                    Message attendees
                  </DcButton>
                </div>
              </div>
            </DcPanel>
          ) : (
            <DcPanel>
              <DcPanelHeader eyebrow="Your events" />
              <p className="dc-body p-5 text-dc-text">Your first event will show its sign-up funnel here: page views, applications, confirmed and checked in.</p>
            </DcPanel>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          {/* needs attention */}
          {attention.length === 0 ? (
            <DcAllClear />
          ) : (
            <DcPanel>
              <DcPanelHeader eyebrow="Needs you" meta={`${attention.length}`} />
              <ul className="divide-y divide-dc-line">
                {attention.slice(0, 5).map((a, i) => {
                  const path = attentionPath(a);
                  const body = (
                    <span className="flex gap-3 px-5 py-3.5">
                      <AlertTriangleIcon className={a.tone === "red" ? "mt-0.5 size-4 shrink-0 text-dc-live" : "mt-0.5 size-4 shrink-0 text-[#b45309]"} strokeWidth={1.75} aria-hidden="true" />
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="dc-small-medium text-dc-ink">{a.title}</span>
                        <span className="dc-caption text-dc-muted">{a.body}</span>
                      </span>
                    </span>
                  );
                  return <li key={`${a.kind}-${a.event_id}-${i}`}>{path ? <Link href={path} className="block hover:bg-dc-subtle">{body}</Link> : body}</li>;
                })}
              </ul>
            </DcPanel>
          )}

          {/* audience */}
          <DcPanel>
            <DcPanelHeader eyebrow="Audience" meta="12 weeks" action="Followers →" href={`${V2}/people`} />
            <div className="flex flex-col gap-4 p-5">
              <div className="grid grid-cols-2 gap-5">
                <Spark title="Followers" value={num(o.followers.total)} caption="new per week" bars={o.followers.series.map((f) => f.value)} width={8} />
                <Spark
                  title="Busiest sign-up day"
                  value={o.busiest_day.reduce<{ label: string; value: number } | null>((b, d) => (!b || d.value > b.value ? d : b), null)?.label.slice(0, 3) ?? "—"}
                  caption="Mon → Sun"
                  bars={o.busiest_day.map((d) => d.value)}
                  width={14}
                />
              </div>
              <div className="flex flex-col gap-0.5 rounded-dc-img bg-dc-sunken px-3.5 py-2.5">
                <p className="dc-small-medium text-dc-ink">Repeat attendees {o.repeat_rate != null ? <span className="dc-mono-medium">· {o.repeat_rate}%</span> : null}</p>
                <p className="dc-caption text-dc-muted">{o.repeat_rate == null ? "Measured from your second event — needs 2+ events." : "of guests came to an earlier event of yours."}</p>
              </div>
            </div>
          </DcPanel>
        </div>
      </div>

      {/* reach by event */}
      <DcPanel>
        <DcPanelHeader eyebrow="Reach by event" meta="views show what was seen; sign-ups show what appealed" />
        {/* Figma D1 "body": 4 under the last row. */}
        <div className="overflow-x-auto pb-1">
          {/* Figma D1 "panel · reach" (165:12353): right edges at 546/682/808/934/1040 of 1060, 16 between columns, 20 at the ends. */}
          <table className="w-full min-w-[640px] table-fixed">
            <thead>
              <tr className="dc-eyebrow text-dc-muted">
                <th className="py-3 pr-4 pl-5 text-left font-medium">Event</th>
                <th className="w-[126px] py-3 pr-4 text-right font-medium">Page views</th>
                <th className="w-[136px] py-3 pr-4 text-right font-medium">Applications</th>
                <th className="w-[126px] py-3 pr-4 text-right font-medium">Confirmed</th>
                <th className="w-[126px] py-3 pr-4 text-right font-medium">Conversion</th>
                <th className="w-[110px] py-3 pr-5 text-right font-medium">Turnout</th>
              </tr>
            </thead>
            <tbody>
              {o.reach.length === 0 ? (
                <tr className="border-t border-dc-line">
                  <td colSpan={6} className="dc-body px-5 py-4 text-dc-muted">
                    No events in this period.
                  </td>
                </tr>
              ) : (
                o.reach.map((e) => (
                  <tr key={e.id} className="border-t border-dc-line">
                    <td className="dc-body-medium truncate py-3.5 pr-4 pl-5 text-dc-ink">
                      <Link href={`${V2}/events/${e.id}`} className="hover:underline">
                        {e.name}
                      </Link>
                    </td>
                    <td className="dc-mono-medium py-3.5 pr-4 text-right text-dc-ink">{num(e.page_views)}</td>
                    <td className="dc-mono-medium py-3.5 pr-4 text-right text-dc-ink">{num(e.requests_total ?? e.registrations)}</td>
                    <td className="dc-mono-medium py-3.5 pr-4 text-right text-dc-ink">{num(e.registrations)}</td>
                    <td className="dc-mono-medium py-3.5 pr-4 text-right text-dc-ink">{pct(e.view_to_signup, 1)}</td>
                    <td className="dc-mono-medium py-3.5 pr-5 text-right text-dc-good-ink">{pct(e.turnout)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </DcPanel>

      <p className="dc-small flex flex-wrap gap-2 text-dc-muted">
        <span>{usageLine(usage.data)}</span>
        <Link href={`${V2}/settings/plan`} className="dc-small-medium text-dc-link hover:underline">
          Billing &amp; usage →
        </Link>
      </p>
    </div>
  );
}

/** D1: the last event's average rating from the app's reviews; page views until it has one. */
function LastRating({ last, name, fallback }: { last: OverviewEvent | null; name: string; fallback: React.ReactNode }) {
  const d = useEventDetail(last?.id ?? 0).data;
  const count = d?.total_rating ?? 0;
  if (!last || !d?.rating || !count) return <>{fallback}</>;
  return <DcKpiCard label="Average rating" value={d.rating.toFixed(1)} caption={`from ${num(count)} ${count === 1 ? "rating" : "ratings"} · ${name}`} href={`${V2}/events/${last.id}/closeout/feedback`} />;
}

function Spark({ title, value, caption, bars, width }: { title: string; value: string; caption: string; bars: number[]; width: number }) {
  const max = Math.max(1, ...bars);
  const top = bars.indexOf(Math.max(...bars));
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <p className="dc-eyebrow text-dc-muted">{title}</p>
      <p className="dc-metric-l text-dc-ink">{value}</p>
      <div className="flex h-9 items-end gap-1" aria-hidden="true">
        {bars.length === 0 ? <span className="dc-caption text-dc-muted">no data yet</span> : null}
        {bars.map((v, i) => (
          <span
            key={i}
            className={i === top && v > 0 ? "rounded-dc-sm bg-dc-chart" : v > 0 ? "rounded-dc-sm bg-dc-chart-muted" : "rounded-dc-sm bg-dc-line-hover"}
            style={{ width, height: Math.max(2, Math.round((v / max) * 36)) }}
          />
        ))}
      </div>
      <p className="dc-caption text-dc-muted">{caption}</p>
    </div>
  );
}

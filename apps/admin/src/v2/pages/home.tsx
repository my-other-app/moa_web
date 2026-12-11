"use client";

/**
 * H1 Home — what needs you (693:3642), with RS1–RS3 (1280 / 1024 / 390).
 *
 * Greeting; four KPIs from GET /admin/overview's `today` (events today,
 * check-ins today, new people today, collected today); **Waiting on the
 * team** from GET /admin/needs-you (batch 3: every queue with its count,
 * oldest or due, and one action); **Health** from GET /admin/health
 * (batch 3: payments, email delivery, WhatsApp, app push, club webhooks,
 * jobs); **Money this month** from GET /admin/revenue (plans, refunds,
 * credit packs from batch 4 G, ticket sales held for clubs).
 *
 * Waits on deploy: needs-you and health (batch 3). On an older server the
 * waiting list falls back to the sidebar's own counts (support, mail,
 * WhatsApp, flagged, my day) and Health says it isn't on this server yet.
 * "Collected today"'s caption splits tickets / store / plans / packs from
 * `today.collected_split` (batch 6 D1; waits on deploy, falls back to the
 * batch 3 tickets + plans pair).
 *
 * O2 (owner, 8 Dec): the old analytics overview is dropped, so there is no
 * "Platform in numbers" button.
 *
 * Responsive (RS1–RS3): the same layout narrows at 1280; at 1024 the shell
 * folds to its rail; on a phone the KPIs go 2 × 2, the waiting list loses
 * its action buttons (the row itself opens the page) and Health and Money
 * are left out (O7: phone = Home + Needs you).
 */

import * as React from "react";
import Link from "next/link";
import { useSession } from "@moa/app-kit";
import { cn } from "@moa/ui";
import { DcButton, DcKpiCard, DcPanel, DcPanelHeader, DcTag, type TagTone } from "@moa/dc";

import { useAdminOverview } from "@/features/analytics/queries";
import { formatPaise, useRevenue } from "@/features/revenue";
import { HEALTH_ROWS, QUEUE_TARGET, collectedCaption, healthDetail, healthTag, queueLines, useNeedsYou, usePlatformHealth, type HealthState, type NeedsQueue, type QueueLine } from "../data/home";
import { locate } from "../nav";
import { useAdminCrumbs } from "../shell/admin-shell";
import { AdminPageHeader } from "../ui/page-header";
import { useAdminNav, type NeedsCounts } from "../shell/use-admin-nav";
import { KpiRow } from "../ui/detail";
import { num, rupees } from "../ui/list-screen";
import { SectionError, SectionLoading, SectionRow } from "../ui/section";
import { ListEmpty } from "../ui/table";

/** "Good morning" by India time (exported for tests). */
export function greeting(now = new Date()): string {
  const h = Number(new Intl.DateTimeFormat("en-IN", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Kolkata" }).format(now));
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

/** The waiting list from the sidebar's counts, for a server without /admin/needs-you (exported for tests). */
export function fallbackQueues(counts: NeedsCounts): NeedsQueue[] {
  const rows: [string, string, number][] = [
    ["support", "Support cases waiting", counts.support],
    ["flagged_content", "Flagged content", counts.flagged],
    ["mail_unanswered", "Mail unread", counts.mail],
    ["whatsapp_unanswered", "WhatsApp unread", counts.whatsapp],
  ];
  return rows.map(([key, label, count]) => ({ key, label, count, oldest_at: null, due_at: null, late: null, due_soon: null, dead_today: null }));
}

/** Queues this admin can open (exported for tests). */
export function shownQueues(queues: readonly NeedsQueue[], canOpen: (href: string) => boolean): NeedsQueue[] {
  return queues.filter((q) => q.count > 0 && QUEUE_TARGET[q.key] && canOpen(QUEUE_TARGET[q.key]!.href.split("?")[0]!));
}

const HEALTH_TONE: Record<HealthState, TagTone> = { ok: "good", warn: "warn", down: "bad", off: "neutral" };

/**
 * The row's second line: Figma's full line; RS2's shorter one when the full
 * one doesn't fit its cell (measured, not by breakpoint: RS1 and RS2 draw the
 * same 266px cell); the phone's own short line below sm (RS3).
 */
function DetailLine({ line }: { line: QueueLine }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const [tight, setTight] = React.useState(false);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !line.narrow) return;
    const check = () => setTight(el.scrollWidth > el.clientWidth + 0.5);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [line.narrow, line.detail]);
  return (
    <span className="dc-caption relative min-w-0 text-dc-muted max-sm:text-dc-text">
      <span ref={ref} className={cn("block truncate", line.phone && "max-sm:invisible", tight && "invisible")} aria-hidden={tight || undefined}>
        {line.detail}
      </span>
      {tight ? <span className={cn("absolute inset-0 truncate", line.phone && "max-sm:hidden")}>{line.narrow}</span> : null}
      {line.phone ? <span className="absolute inset-0 truncate sm:hidden">{line.phone}</span> : null}
    </span>
  );
}

/** Figma "Row / Waiting": title + one line, the urgency tag, one secondary action (61 tall). */
function QueueRow({ line }: { line: QueueLine }) {
  return (
    <li className="flex items-center gap-3 border-t border-dc-line px-5 py-3 first:border-t-0 max-sm:gap-2 max-sm:px-4 max-sm:first:border-t">
      <Link href={line.href} className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="dc-small-medium truncate text-dc-ink">{line.title}</span>
        {line.detail ? <DetailLine line={line} /> : null}
      </Link>
      <DcTag tone={line.tag.tone}>{line.tag.text}</DcTag>
      <DcButton size="sm" tone="secondary" href={line.href} className="hidden sm:inline-flex">
        {line.action}
      </DcButton>
    </li>
  );
}

function Waiting({ canOpen }: { canOpen: (href: string) => boolean }) {
  const needs = useNeedsYou();
  const { counts } = useAdminNav();
  const fromServer = needs.data;
  const lines = queueLines(shownQueues(fromServer ? fromServer.queues : fallbackQueues(counts), canOpen));
  return (
    <DcPanel className="max-sm:rounded-dc-modal">
      <DcPanelHeader eyebrow="Waiting on the team" meta={fromServer === null ? "from the inbox counts" : "Most urgent first"} className="max-sm:hidden" />
      {/* RS3: the phone's head is 38 tall, in the text colour, with no rule (the first row draws it). */}
      <h2 className="dc-eyebrow px-4 py-3 text-dc-text sm:hidden">Waiting on the team</h2>
      {needs.isError ? (
        <SectionError what="What needs you" error={needs.error} onRetry={() => void needs.refetch()} retrying={needs.isFetching} />
      ) : needs.isPending ? (
        <SectionLoading rows={4} />
      ) : lines.length === 0 ? (
        <ListEmpty>Nothing is waiting. Nice.</ListEmpty>
      ) : (
        <ul>
          {lines.map((l) => (
            <QueueRow key={l.key} line={l} />
          ))}
        </ul>
      )}
    </DcPanel>
  );
}

/** "Checked 2 min ago" from the statement's time. */
function checked(at: string | null | undefined, now: Date): string | undefined {
  const t = at ? new Date(at).getTime() : NaN;
  if (Number.isNaN(t)) return undefined;
  const m = Math.max(0, Math.round((now.getTime() - t) / 60_000));
  return m < 1 ? "Checked just now" : m < 60 ? `Checked ${m} min ago` : `Checked ${Math.round(m / 60)} h ago`;
}

function HealthPanel({ now }: { now: Date }) {
  const h = usePlatformHealth();
  const d = h.data;
  return (
    <DcPanel className="hidden sm:block">
      <DcPanelHeader eyebrow="Health" meta={d ? checked(d.generated_at, now) : undefined} />
      {h.isError ? (
        <SectionError what="Health" error={h.error} onRetry={() => void h.refetch()} retrying={h.isFetching} />
      ) : h.isPending ? (
        <SectionLoading rows={5} />
      ) : d === null ? (
        <p className="dc-small px-5 py-4 text-dc-muted">Health isn’t on this server yet (it arrives with the next server update).</p>
      ) : d ? (
        <div className="[&>*:first-child>div]:border-t-0">
          {HEALTH_ROWS.map((r) => {
            const p = d[r.key] as ({ status: HealthState } & Record<string, unknown>) | null | undefined;
            if (!p) return null;
            const row = (
              <SectionRow title={r.label} meta={healthDetail(r.key, p) ?? undefined}>
                <DcTag tone={HEALTH_TONE[p.status]}>{healthTag(r.key, p)}</DcTag>
              </SectionRow>
            );
            return r.href ? (
              <Link key={r.key} href={r.href} className="block hover:bg-dc-subtle">
                {row}
              </Link>
            ) : (
              <div key={r.key}>{row}</div>
            );
          })}
        </div>
      ) : null}
    </DcPanel>
  );
}

/** Figma "Row / Figure": a label and a mono figure, 41 tall. */
function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 border-t border-dc-line px-5 py-2.5 first:border-t-0">
      <span className="dc-body min-w-0 flex-1 truncate text-dc-text">{label}</span>
      <span className="dc-body-medium text-dc-ink tabular-nums">{value}</span>
    </div>
  );
}

function MoneyPanel({ now }: { now: Date }) {
  const revenue = useRevenue(12);
  const d = revenue.data;
  const month = new Intl.DateTimeFormat("en-IN", { month: "long", timeZone: "Asia/Kolkata" }).format(now);
  const thisMonth = d?.series.at(-1);
  return (
    <DcPanel className="hidden sm:block">
      <DcPanelHeader eyebrow={`Money · ${month}`} action="Open Money" href="/v2/money" />
      {revenue.isError ? (
        <SectionError what="The money summary" error={revenue.error} onRetry={() => void revenue.refetch()} retrying={revenue.isFetching} />
      ) : !d ? (
        <SectionLoading rows={3} />
      ) : (
        <div>
          <Figure label="Monthly recurring" value={formatPaise(d.mrr_paise)} />
          <Figure label="Collected so far" value={formatPaise(d.collected.this_month_paise)} />
          {d.ticket_sales ? <Figure label="Owed to clubs" value={formatPaise(d.ticket_sales.this_month_paise)} /> : null}
          <Figure label="Refunded" value={formatPaise(thisMonth?.refunded_paise ?? 0)} />
        </div>
      )}
    </DcPanel>
  );
}

const pct = (now: number, then: number | null | undefined) => (then ? `${now >= then ? "+" : "−"}${Math.round((Math.abs(now - then) / then) * 100)}%` : null);

export function Home() {
  const { data: user } = useSession();
  const { groups, needsTotal } = useAdminNav();
  const overview = useAdminOverview(7, "followers");
  useAdminCrumbs([{ label: "Home" }]);
  const [now] = React.useState(() => new Date());
  const t = overview.data?.today;
  const first = (user?.full_name || user?.username || "").split(" ")[0];
  const canOpen = React.useCallback((href: string) => locate(href, groups).group != null, [groups]);
  const seesMoney = groups.some((g) => g.id === "money");
  const date = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(now).replace(",", "");
  const phoneDate = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" }).format(now).replace(",", "");
  const weekday = new Intl.DateTimeFormat("en-IN", { weekday: "long", timeZone: "Asia/Kolkata" }).format(now);
  const doorsOpen = overview.data?.running.filter((r) => r.is_today).length ?? 0;
  const vsLastWeek = t ? pct(t.check_ins, t.check_ins_last_week) : null;

  const hello = `${greeting(now)}${first ? `, ${first}` : ""}`;
  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      <div className="max-sm:hidden">
        <AdminPageHeader
          title={hello}
          subtitle={`${date} · what needs you, and how the platform is doing`}
          actions={canOpen("/v2/revenue") ? <DcButton tone="secondary" href="/v2/revenue">Platform in numbers</DcButton> : undefined}
        />
      </div>
      {/* RS3: the phone's greeting (16/22) and one short line: the day and how much needs you. */}
      <div className="flex flex-col gap-0.5 sm:hidden">
        <h1 className="text-base leading-[22px] font-semibold text-dc-ink">{hello}</h1>
        <p className="dc-caption text-dc-text">
          {phoneDate}
          {needsTotal > 0 ? ` · ${num(needsTotal)} ${needsTotal === 1 ? "thing needs" : "things need"} you` : ""}
        </p>
      </div>
      {overview.isError ? (
        <DcPanel>
          <SectionError what="Today’s figures" error={overview.error} onRetry={() => void overview.refetch()} retrying={overview.isFetching} />
        </DcPanel>
      ) : (
        <KpiRow>
          <DcKpiCard label="Events today" value={t ? num(t.events_today) : "—"} caption={overview.data ? `${num(doorsOpen)} with doors open now` : undefined} href="/v2/events?view=today" />
          <DcKpiCard label="Check-ins today" value={t ? num(t.check_ins) : "—"} caption={t ? (vsLastWeek ? `${vsLastWeek} on last ${weekday}` : `${num(t.registrations)} signed up today`) : undefined} />
          <DcKpiCard label="New people" value={t ? num(t.new_users) : "—"} caption={t ? (t.new_users_week != null ? `${num(t.new_users_week)} this week` : "today") : undefined} href="/v2/people" />
          <DcKpiCard label="Collected today" value={t ? rupees(t.collected) : "—"} caption={t ? collectedCaption(t, rupees) : undefined} />
        </KpiRow>
      )}
      <div className="flex flex-col items-start gap-4 lg:flex-row">
        <div className="flex w-full min-w-0 flex-1 flex-col gap-4">
          <Waiting canOpen={canOpen} />
        </div>
        <div className="flex w-full flex-col gap-4 lg:w-[300px] lg:shrink-0 xl:w-[360px]">
          <HealthPanel now={now} />
          {seesMoney ? <MoneyPanel now={now} /> : null}
        </div>
      </div>
    </div>
  );
}

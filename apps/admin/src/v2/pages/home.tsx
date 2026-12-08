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
 * Waits on backend: "collected today" split tickets / plans (D1) and
 * check-ins vs last week (the overview gives today only).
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
import { HEALTH_ROWS, HEALTH_WORD, QUEUE_TARGET, healthDetail, queueMeta, useNeedsYou, usePlatformHealth, type HealthState, type NeedsQueue } from "../data/home";
import { locate } from "../nav";
import { useAdminCrumbs } from "../shell/admin-shell";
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

/** Queues this admin can open, busiest first; empty ones dropped (exported for tests). */
export function shownQueues(queues: readonly NeedsQueue[], canOpen: (href: string) => boolean): NeedsQueue[] {
  return queues.filter((q) => q.count > 0 && QUEUE_TARGET[q.key] && canOpen(QUEUE_TARGET[q.key]!.href.split("?")[0]!)).sort((a, b) => (b.late ?? 0) + (b.due_soon ?? 0) - ((a.late ?? 0) + (a.due_soon ?? 0)) || b.count - a.count);
}

const HEALTH_TONE: Record<HealthState, TagTone> = { ok: "good", warn: "warn", down: "bad", off: "neutral" };

function QueueRow({ q }: { q: NeedsQueue }) {
  const t = QUEUE_TARGET[q.key]!;
  const meta = queueMeta(q);
  const urgent = Boolean(q.late || q.due_soon || q.dead_today);
  return (
    <li className="flex items-center gap-3 border-t border-dc-line px-5 py-3 first:border-t-0">
      <Link href={t.href} className="flex min-w-0 flex-1 items-center gap-3">
        <span className={cn("dc-mono flex h-8 min-w-8 items-center justify-center rounded-dc-img px-2 text-dc-ink", urgent ? "bg-dc-bad-bg" : "bg-dc-sunken")}>{num(q.count)}</span>
        <span className="min-w-0 flex-1">
          <span className="dc-small-medium block truncate text-dc-ink">{q.label}</span>
          {meta ? <span className={cn("dc-caption block truncate", urgent ? "text-dc-bad-ink" : "text-dc-muted")}>{meta}</span> : null}
        </span>
      </Link>
      <DcButton size="sm" tone="ghost" href={t.href} className="hidden sm:inline-flex">
        {t.action}
      </DcButton>
    </li>
  );
}

function Waiting({ canOpen }: { canOpen: (href: string) => boolean }) {
  const needs = useNeedsYou();
  const { counts } = useAdminNav();
  const fromServer = needs.data;
  const queues = shownQueues(fromServer ? fromServer.queues : fallbackQueues(counts), canOpen);
  return (
    <DcPanel>
      <DcPanelHeader eyebrow="Waiting on the team" meta={fromServer?.total != null ? `${num(fromServer.total)} in all` : fromServer === null ? "from the inbox counts" : undefined} />
      {needs.isError ? (
        <SectionError what="What needs you" error={needs.error} onRetry={() => void needs.refetch()} retrying={needs.isFetching} />
      ) : needs.isPending ? (
        <SectionLoading rows={4} />
      ) : queues.length === 0 ? (
        <ListEmpty>Nothing is waiting. Nice.</ListEmpty>
      ) : (
        <ul>
          {queues.map((q) => (
            <QueueRow key={q.key} q={q} />
          ))}
        </ul>
      )}
    </DcPanel>
  );
}

function HealthPanel() {
  const h = usePlatformHealth();
  const d = h.data;
  return (
    <DcPanel className="hidden sm:block">
      <DcPanelHeader eyebrow="Health" meta={d ? <DcTag tone={HEALTH_TONE[d.status]}>{HEALTH_WORD[d.status]}</DcTag> : undefined} />
      {h.isError ? (
        <SectionError what="Health" error={h.error} onRetry={() => void h.refetch()} retrying={h.isFetching} />
      ) : h.isPending ? (
        <SectionLoading rows={5} />
      ) : d === null ? (
        <p className="dc-small px-5 py-4 text-dc-muted">Health isn’t on this server yet (it arrives with the next server update).</p>
      ) : d ? (
        HEALTH_ROWS.map((r) => {
          const p = d[r.key] as ({ status: HealthState } & Record<string, unknown>) | null | undefined;
          if (!p) return null;
          const row = (
            <SectionRow title={r.label} meta={healthDetail(r.key, p) ?? undefined}>
              <DcTag tone={HEALTH_TONE[p.status]}>{HEALTH_WORD[p.status]}</DcTag>
            </SectionRow>
          );
          return r.href ? (
            <Link key={r.key} href={r.href} className="block hover:bg-dc-subtle">
              {row}
            </Link>
          ) : (
            <div key={r.key}>{row}</div>
          );
        })
      ) : null}
    </DcPanel>
  );
}

function MoneyPanel() {
  const revenue = useRevenue(12);
  const d = revenue.data;
  return (
    <DcPanel className="hidden sm:block">
      <DcPanelHeader eyebrow="Money this month" action="Open Money" href="/v2/money" />
      {revenue.isError ? (
        <SectionError what="Money this month" error={revenue.error} onRetry={() => void revenue.refetch()} retrying={revenue.isFetching} />
      ) : !d ? (
        <SectionLoading rows={3} />
      ) : (
        <>
          <SectionRow title="Plans collected" meta={d.collected.refunded_paise ? `${formatPaise(d.collected.refunded_paise)} refunded in all` : undefined}>
            <span className="dc-mono text-dc-ink">{formatPaise(d.collected.this_month_paise)}</span>
          </SectionRow>
          <SectionRow title="Credit packs" meta={d.credit_packs ? `${num(d.credit_packs.packs_this_month)} bought` : "not on this server yet"}>
            <span className="dc-mono text-dc-ink">{d.credit_packs ? formatPaise(d.credit_packs.this_month_paise) : "—"}</span>
          </SectionRow>
          <SectionRow title="MRR" meta={`${num(d.counts.paying)} paying clubs`}>
            <span className="dc-mono text-dc-ink">{formatPaise(d.mrr_paise)}</span>
          </SectionRow>
          {d.ticket_sales ? (
            <SectionRow title="Ticket sales" meta="The clubs’ money, not revenue">
              <span className="dc-mono text-dc-ink">{formatPaise(d.ticket_sales.this_month_paise)}</span>
            </SectionRow>
          ) : null}
        </>
      )}
    </DcPanel>
  );
}

export function Home() {
  const { data: user } = useSession();
  const { groups } = useAdminNav();
  const overview = useAdminOverview(7, "followers");
  useAdminCrumbs([{ label: "Home" }]);
  const [now] = React.useState(() => new Date());
  const t = overview.data?.today;
  const first = (user?.full_name || user?.username || "").split(" ")[0];
  const canOpen = React.useCallback((href: string) => locate(href, groups).group != null, [groups]);
  const seesMoney = groups.some((g) => g.id === "money");
  const date = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" }).format(now);

  return (
    <div className="flex flex-col gap-5 p-4 sm:p-6">
      <header className="flex flex-col gap-1">
        <p className="dc-caption text-dc-muted">{date}</p>
        <h1 className="dc-title-l text-dc-ink">
          {greeting(now)}
          {first ? `, ${first}` : ""}
        </h1>
      </header>
      {overview.isError ? (
        <DcPanel>
          <SectionError what="Today’s figures" error={overview.error} onRetry={() => void overview.refetch()} retrying={overview.isFetching} />
        </DcPanel>
      ) : (
        <KpiRow>
          <DcKpiCard label="Events today" value={t ? num(t.events_today) : "—"} caption={overview.data ? `${num(overview.data.running.filter((r) => r.is_today).length)} on now` : undefined} href="/v2/events?view=today" />
          <DcKpiCard label="Check-ins today" value={t ? num(t.check_ins) : "—"} caption={t ? `${num(t.registrations)} signed up today` : undefined} />
          <DcKpiCard label="New people" value={t ? num(t.new_users) : "—"} caption="today" href="/v2/people" />
          <DcKpiCard label="Collected today" value={t ? rupees(t.collected) : "—"} caption="tickets and plans" />
        </KpiRow>
      )}
      <div className="flex flex-col items-start gap-4 lg:flex-row">
        <div className="flex w-full min-w-0 flex-1 flex-col gap-4">
          <Waiting canOpen={canOpen} />
        </div>
        <div className="flex w-full flex-col gap-4 lg:w-[360px] lg:shrink-0">
          <HealthPanel />
          {seesMoney ? <MoneyPanel /> : null}
        </div>
      </div>
    </div>
  );
}

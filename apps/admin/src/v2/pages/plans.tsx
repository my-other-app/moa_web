"use client";

/**
 * M3 Plans & subscribers (705:8196). KPIs from GET /admin/subscriptions
 * /totals (MRR, paying, on trial, past due + in grace). Tabs in the URL:
 * Subscribers (Needs attention: failed charges with Retry charge, trials
 * ending this week with Extend trial; then today's subscriber table),
 * Trials ending (backend batch 3: GET /admin/subscriptions/trials-ending,
 * keyset `before`, 7 / 14 / 30 days, Extend trial… 1–90 days; checkout
 * trials run at Razorpay and can't be extended), Plans, Credit packs (when
 * the server has them) and Compare (today's screens in the new frame).
 * Give a plan (managers).
 *
 * 11 Dec, to Figma: chips Subscribers / Plans / Compare plans / Credit
 * packs (Trials ending opens from M1 or ?tab=trials and shows while open),
 * KPIs under them, Needs attention (past due → Retry charge, in grace →
 * Email owner, trial ending → Extend trial), the subscriber table (renews
 * soonest first; a row opens the club's Plan & money tab, where today's
 * subscription actions live). Proposed (batch 19): totals new_this_month,
 * past_due_paise, needs_attention; subscription club.city,
 * failed_attempts, last_attempt_at; trials-ending has_card.
 *
 * Waits on deploy: Trials ending + Extend trial (batch 3); Email owner… on
 * each Needs attention row (batch 4 G, G12: plain mail to the owner's
 * sign-in address; on an older server the dialog says so and offers the
 * admin's own mail).
 */

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { DcButton, DcKpiCard, DcPanel, DcPanelHeader, DcSegmented, DcTag } from "@moa/dc";

import { useCreditPacks, CreditPacksEditor } from "@/features/messages";
import { formatPaise } from "@/features/revenue";
import { EmailOwnerButton } from "./club-extras";
import { CompareTab, GivePlanDialog, PlansTab, usePlans, useRetryCharge, useSubscriptionTotals } from "@/features/subscriptions";
import type { Subscription } from "@/features/subscriptions/schemas";
import { fetchSubscriptions } from "@/features/subscriptions/api";
import { canExtendTrial, useExtendTrial, useTrialsEnding, validTrialDays, type TrialRow } from "../data/console";
import { useAdminCrumbs } from "../shell/admin-shell";
import { AdminConfirm } from "../ui/confirm";
import { DetailTabs, KpiRow, LegacyTab, PanelHead, useDetailTab } from "../ui/detail";
import { AdminTextField } from "../ui/field";
import { dayLabel, num, shortDayLabel, sep } from "../ui/list-screen";
import { PagedPanel } from "../ui/record-lists";
import { AdminPageHeader } from "../ui/page-header";
import { LimitedButton, useCanV2 } from "../ui/role-limit";
import { SectionError, SectionLoading } from "../ui/section";
import { ListEmpty, ListHead, ListRow, PersonCell } from "../ui/table";

const TABS = ["subscribers", "trials", "plans", "packs", "compare"] as const;
type Tab = (typeof TABS)[number];
const PAGE = 25;
const T_GRID = "grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,0.8fr)_minmax(0,1fr)_minmax(0,1fr)]";
const WINDOWS = [
  { value: "7", label: "7 days" },
  { value: "14", label: "14 days" },
  { value: "30", label: "30 days" },
] as const;

/** "Thu 10 Dec" in India. */
const weekdayDay = (iso: string) => sep(new Date(iso).toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short" }).replace(",", ""));

/** "3 days left" / "ends today" (exported for tests). */
export function daysLeftLabel(days: number): string {
  return days <= 0 ? "ends today" : days === 1 ? "1 day left" : `${days} days left`;
}

const KIND_LABEL: Record<TrialRow["kind"], string> = { enterprise: "Enterprise trial", free: "Free trial", checkout: "Trial at Razorpay" };

function ExtendTrialDialog({ row, onClose }: { row: TrialRow; onClose: () => void }) {
  const extend = useExtendTrial();
  const [days, setDays] = React.useState("7");
  const ok = validTrialDays(days);
  return (
    <AdminConfirm
      open
      onOpenChange={(v) => (v ? undefined : onClose())}
      spec={{
        title: `Extend ${row.club.name}’s trial`,
        body: `${KIND_LABEL[row.kind]} of ${row.plan?.name ?? "their plan"}, ends ${dayLabel(row.ends_at)}. The club keeps the plan for longer and isn’t charged for it.`,
        confirmLabel: ok ? `Extend by ${Number(days)} day${Number(days) === 1 ? "" : "s"}` : "Extend",
        content: <AdminTextField label="Days (1 to 90)" value={days} onChange={setDays} inputMode="numeric" error={days && !ok ? "A whole number from 1 to 90" : null} />,
        valid: ok,
      }}
      onConfirm={() => extend.mutateAsync({ clubId: row.club.id, days: Number(days), trial: row.kind === "checkout" ? undefined : row.kind })}
    />
  );
}

function TrialAction({ row, onExtend }: { row: TrialRow; onExtend: (r: TrialRow) => void }) {
  return canExtendTrial(row) ? (
    <LimitedButton cap="manage_money" tone="ghost" onClick={() => onExtend(row)}>
      Extend trial…
    </LimitedButton>
  ) : (
    <span className="dc-caption text-dc-muted" title="It runs at Razorpay; it can’t be extended here.">
      At Razorpay
    </span>
  );
}

/** "twice", "3 times" (exported for tests). */
export function timesWord(n: number): string {
  return n === 1 ? "once" : n === 2 ? "twice" : `${n} times`;
}

/** The line under a past-due row: "Card declined twice · last try 6 Dec" (exported for tests). */
export function pastDueLine(s: Pick<Subscription, "in_grace" | "grace_ends_at" | "failed_attempts" | "last_attempt_at" | "last_failure_reason">): string {
  if (s.in_grace && s.grace_ends_at) return `In grace until ${shortDayLabel(s.grace_ends_at)}`;
  const tries = s.failed_attempts ? `Card declined ${timesWord(s.failed_attempts)}` : s.last_failure_reason ? `Charge failed: ${s.last_failure_reason}` : "Charge failed";
  return [tries, s.last_attempt_at ? `last try ${shortDayLabel(s.last_attempt_at)}` : null].filter(Boolean).join(" · ");
}

function AttentionRow({ title, line, tag, children }: { title: string; line: string; tag: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex h-[61px] items-center gap-3 border-t border-dc-line px-5">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="dc-small-medium truncate text-dc-ink">{title}</p>
        <p className="dc-caption truncate text-dc-muted">{line}</p>
      </div>
      {tag}
      {children}
    </div>
  );
}

function NeedsAttention({ onExtend, total }: { onExtend: (r: TrialRow) => void; total: number | null | undefined }) {
  const failing = useQuery({ queryKey: ["admin-v2", "plans", "past-due"], queryFn: () => fetchSubscriptions({ status: "past_due", offset: 0, limit: 5 }), staleTime: 30_000 });
  const trials = useTrialsEnding(7, null, 5);
  const retry = useRetryCharge();
  const rows = failing.data?.items ?? [];
  /* Assumed: only trials with no card on file need a hand (Figma lists one of the week's four). */
  const noCard = (trials.data?.items ?? []).filter((t) => t.has_card !== true);
  const shown = (failing.data?.total ?? 0) + noCard.length;
  return (
    <DcPanel>
      <PanelHead eyebrow="Needs attention" meta={failing.data ? num(total ?? shown) : undefined} />
      {failing.isError ? (
        <SectionError what="Failed charges" error={failing.error} onRetry={() => void failing.refetch()} retrying={failing.isFetching} />
      ) : !failing.data ? (
        <SectionLoading rows={2} />
      ) : (
        rows.map((s) => (
          <AttentionRow key={s.id} title={`${s.club?.name ?? "A club"} · ${s.plan?.name ?? "plan"}`} line={pastDueLine(s)} tag={s.in_grace ? <DcTag tone="warn">In grace</DcTag> : <DcTag tone="bad">Past due</DcTag>}>
            {s.in_grace ? (
              s.club?.id ? <EmailOwnerButton clubId={s.club.id} clubName={s.club.name ?? "the club"} tone="secondary" label="Email owner" /> : null
            ) : (
              <LimitedButton cap="manage_money" tone="secondary" disabled={retry.isPending} onClick={() => retry.mutate(s.id)}>
                Retry charge
              </LimitedButton>
            )}
          </AttentionRow>
        ))
      )}
      {noCard.map((t) => (
        <AttentionRow
          key={t.subscription_id}
          title={`${t.club.name} · ${t.plan?.name ?? "Plan"} trial`}
          line={[`Trial ends ${weekdayDay(t.ends_at)}`, t.has_card === false ? "no card yet" : null].filter(Boolean).join(" · ")}
          tag={<DcTag tone="info">Trial ending</DcTag>}
        >
          {canExtendTrial(t) ? (
            <LimitedButton cap="manage_money" tone="secondary" onClick={() => onExtend(t)}>
              Extend trial
            </LimitedButton>
          ) : (
            <span className="dc-caption text-dc-muted" title="It runs at Razorpay; it can’t be extended here.">
              At Razorpay
            </span>
          )}
        </AttentionRow>
      ))}
      {failing.data && rows.length === 0 && noCard.length === 0 ? <ListEmpty>No failed charges and no trial ends this week.</ListEmpty> : null}
    </DcPanel>
  );
}

const SUB_STATUS: Record<string, { tone: "good" | "bad" | "warn" | "info" | "neutral"; label: string }> = {
  active: { tone: "good", label: "Active" },
  past_due: { tone: "bad", label: "Past due" },
  halted: { tone: "bad", label: "Past due" },
  trialing: { tone: "info", label: "Trial" },
  paused: { tone: "neutral", label: "Paused" },
  pending: { tone: "neutral", label: "Checkout open" },
  cancelled: { tone: "neutral", label: "Cancelled" },
};

/** M3's subscriber table: 420 / 110 / 110 / 100 / 110 / 110 at gap 12. */
const S_GRID = "gap-3 grid-cols-[minmax(0,420fr)_minmax(0,110fr)_minmax(0,110fr)_minmax(0,100fr)_minmax(0,110fr)_minmax(0,110fr)]";

function SubscriberTable() {
  const router = useRouter();
  return (
    <PagedPanel<Subscription>
      eyebrow={(t) => (t == null ? "Subscribers" : `${num(t)} subscribers`)}
      meta="Renews soonest first"
      queryKey={["admin-v2", "plans", "subscribers"]}
      fetch={async (offset, limit) => {
        const p = await fetchSubscriptions({ status: "active,past_due,trialing", sort: "renews:asc", offset, limit });
        return { items: p.items, total: p.total ?? null };
      }}
      grid={S_GRID}
      head={["Club", "Plan", "Status", "Billing", <span key="m" className="block text-right">Monthly</span>, "Renews"]}
      pageSize={25}
      what="Subscribers"
      empty="No club is on a paid plan yet."
      renderRow={(s) => {
        const st = s.in_grace ? { tone: "warn" as const, label: "In grace" } : (SUB_STATUS[s.status] ?? { tone: "neutral" as const, label: s.status.replace(/_/g, " ") });
        const failed = s.status === "past_due" || s.status === "halted";
        return (
          <ListRow key={s.id} grid={S_GRID} className="py-3" onOpen={s.club?.id ? () => router.push(`/v2/clubs/${s.club!.id}?tab=money`) : undefined} label={s.club ? `Open ${s.club.name}` : undefined}>
            <PersonCell avatar="none" name={s.club?.name ?? "A club"} sub={s.club?.city ?? null} />
            <span className="truncate">{s.plan?.name ?? "—"}</span>
            <span>
              <DcTag tone={st.tone} dot>
                {st.label}
              </DcTag>
            </span>
            <span className="text-dc-text">{s.cycle === "yearly" ? "Yearly" : "Monthly"}</span>
            <span className="text-right">{formatPaise(s.mrr_paise)}</span>
            <span className="text-dc-text">{failed ? "Failed" : s.current_period_end ? shortDayLabel(s.current_period_end) : "—"}</span>
          </ListRow>
        );
      }}
    />
  );
}

function TrialsList({ onExtend }: { onExtend: (r: TrialRow) => void }) {
  const [days, setDays] = React.useState<"7" | "14" | "30">("7");
  const [cursors, setCursors] = React.useState<(string | null)[]>([null]);
  const before = cursors[cursors.length - 1] ?? null;
  const page = useTrialsEnding(Number(days), before, PAGE);
  const rows = page.data?.items ?? [];
  return (
    <DcPanel>
      <DcPanelHeader eyebrow={page.data ? `${num(page.data.count)} trials end in ${days} days` : "Trials ending"} />
      <div className="px-5 pb-3">
        <DcSegmented
          label="Window"
          options={WINDOWS}
          value={days}
          onChange={(v) => {
            setDays(v);
            setCursors([null]);
          }}
        />
      </div>
      <ListHead grid={T_GRID}>
        <span>Club</span>
        <span>Trial</span>
        <span>Ends</span>
        <span>Left</span>
        <span />
      </ListHead>
      {page.isError ? (
        <SectionError what="Trials" error={page.error} onRetry={() => void page.refetch()} retrying={page.isFetching} />
      ) : page.isPending ? (
        <SectionLoading rows={4} />
      ) : page.data === null ? (
        <ListEmpty>Trials ending aren’t on this server yet (backend batch 3).</ListEmpty>
      ) : rows.length === 0 ? (
        <ListEmpty>No trial ends in the next {days} days.</ListEmpty>
      ) : (
        rows.map((t) => (
          <ListRow key={t.subscription_id} grid={T_GRID}>
            <Link href={`/v2/clubs/${t.club.id}`} className="dc-small-medium truncate text-dc-ink hover:underline">
              {t.club.name}
            </Link>
            <span className="truncate">{KIND_LABEL[t.kind]}{t.plan?.name ? ` · ${t.plan.name}` : ""}</span>
            <span>{dayLabel(t.ends_at)}</span>
            <span>
              <DcTag tone={(t.days_left ?? 0) <= 2 ? "warn" : "info"}>{daysLeftLabel(t.days_left ?? 0)}</DcTag>
            </span>
            <span className="flex justify-end">
              <EmailOwnerButton clubId={t.club.id} clubName={t.club.name} />
          <TrialAction row={t} onExtend={onExtend} />
            </span>
          </ListRow>
        ))
      )}
      {page.data && (cursors.length > 1 || page.data.next_before) ? (
        <footer className="flex justify-end gap-2 border-t border-dc-line px-5 py-3">
          <DcButton size="sm" tone="ghost" disabled={cursors.length <= 1 || page.isPlaceholderData} onClick={() => setCursors((c) => c.slice(0, -1))}>
            Back
          </DcButton>
          <DcButton size="sm" tone="ghost" disabled={!page.data.next_before || page.isPlaceholderData} onClick={() => setCursors((c) => [...c, page.data!.next_before ?? null])}>
            Next
          </DcButton>
        </footer>
      ) : null}
    </DcPanel>
  );
}

export function Plans() {
  const [tab, setTab] = useDetailTab<Tab>(TABS);
  const totals = useSubscriptionTotals();
  const packs = useCreditPacks();
  const plans = usePlans();
  const week = useTrialsEnding(7, null, 1);
  const canMoney = useCanV2("manage_money");
  const [giving, setGiving] = React.useState(false);
  const [extending, setExtending] = React.useState<TrialRow | null>(null);
  useAdminCrumbs([{ label: "Money" }, { label: "Plans & subscribers" }]);
  const t = totals.data;
  const packCount = packs.data ? packs.data.packs.length : null;
  const items: { value: Tab; label: string; count?: number | null }[] = [
    { value: "subscribers", label: "Subscribers", count: t ? t.active_subscriptions : null },
    ...(tab === "trials" ? [{ value: "trials" as const, label: "Trials ending", count: week.data?.count ?? null }] : []),
    { value: "plans", label: "Plans", count: plans.data ? plans.data.length : null },
    { value: "compare", label: "Compare plans" },
    ...(packs.data === null ? [] : [{ value: "packs" as const, label: "Credit packs", count: packCount }]),
  ];
  const shown: Tab = tab === "packs" && packs.data === null ? "subscribers" : tab;

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="Plans & subscribers"
        subtitle="What each club pays, what it unlocks, and who needs attention"
        actions={canMoney ? <DcButton onClick={() => setGiving(true)}>Give a plan</DcButton> : undefined}
      />
      <DetailTabs items={items} value={shown} onChange={setTab} label="Plans sections" />
      {totals.isError ? (
        <DcPanel>
          <SectionError what="Plan figures" error={totals.error} onRetry={() => void totals.refetch()} retrying={totals.isFetching} />
        </DcPanel>
      ) : (
        <KpiRow>
          <DcKpiCard label="Monthly recurring" value={t ? formatPaise(t.mrr_paise) : "—"} caption={t ? `Yearly run rate ${formatPaise(t.arr_paise)}` : undefined} />
          <DcKpiCard label="Paying clubs" value={t ? num(t.active_subscriptions) : "—"} caption={t?.new_this_month != null ? `+${num(t.new_this_month)} this month` : undefined} />
          <DcKpiCard label="On trial" value={t ? num(t.trialing) : "—"} caption={week.data ? `${num(week.data.count ?? 0)} end this week` : undefined} />
          <DcKpiCard label="Past due" value={t ? num(t.past_due) : "—"} caption={t ? (t.past_due_paise != null ? `${formatPaise(t.past_due_paise)} not collected` : `${num(t.in_grace)} in grace`) : undefined} />
        </KpiRow>
      )}
      {shown === "subscribers" ? (
        <>
          <NeedsAttention onExtend={setExtending} total={t?.needs_attention} />
          <SubscriberTable />
        </>
      ) : shown === "trials" ? (
        <TrialsList onExtend={setExtending} />
      ) : (
        <LegacyTab>{shown === "plans" ? <PlansTab /> : shown === "packs" ? <CreditPacksEditor /> : <CompareTab />}</LegacyTab>
      )}
      {giving ? <GivePlanDialog club={null} onClose={() => setGiving(false)} /> : null}
      {extending ? <ExtendTrialDialog row={extending} onClose={() => setExtending(null)} /> : null}
    </div>
  );
}

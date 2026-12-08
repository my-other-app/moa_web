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
 * Waits on deploy: Trials ending + Extend trial (batch 3); Email owner… on
 * each Needs attention row (batch 4 G, G12: plain mail to the owner's
 * sign-in address; on an older server the dialog says so and offers the
 * admin's own mail).
 */

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { DcButton, DcKpiCard, DcPanel, DcPanelHeader, DcSegmented, DcTag } from "@moa/dc";

import { useCreditPacks, CreditPacksEditor } from "@/features/messages";
import { formatPaise } from "@/features/revenue";
import { EmailOwnerButton } from "./club-extras";
import { CompareTab, GivePlanDialog, PlansTab, SubscribersTab, useRetryCharge, useSubscriptionTotals } from "@/features/subscriptions";
import { fetchSubscriptions } from "@/features/subscriptions/api";
import { canExtendTrial, useExtendTrial, useTrialsEnding, validTrialDays, type TrialRow } from "../data/console";
import { useAdminCrumbs } from "../shell/admin-shell";
import { AdminConfirm } from "../ui/confirm";
import { DetailTabs, KpiRow, LegacyTab, useDetailTab } from "../ui/detail";
import { AdminTextField } from "../ui/field";
import { dayLabel, num } from "../ui/list-screen";
import { AdminPageHeader } from "../ui/page-header";
import { LimitedButton, useCanV2 } from "../ui/role-limit";
import { SectionError, SectionLoading } from "../ui/section";
import { ListEmpty, ListHead, ListRow } from "../ui/table";

const TABS = ["subscribers", "trials", "plans", "packs", "compare"] as const;
type Tab = (typeof TABS)[number];
const PAGE = 25;
const T_GRID = "grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,0.8fr)_minmax(0,1fr)_minmax(0,1fr)]";
const WINDOWS = [
  { value: "7", label: "7 days" },
  { value: "14", label: "14 days" },
  { value: "30", label: "30 days" },
] as const;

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

function NeedsAttention({ onExtend }: { onExtend: (r: TrialRow) => void }) {
  const failing = useQuery({ queryKey: ["admin-v2", "plans", "past-due"], queryFn: () => fetchSubscriptions({ status: "past_due", offset: 0, limit: 5 }), staleTime: 30_000 });
  const trials = useTrialsEnding(7, null, 5);
  const retry = useRetryCharge();
  const rows = failing.data?.items ?? [];
  return (
    <DcPanel>
      <DcPanelHeader eyebrow="Needs attention" meta={failing.data ? `${num(failing.data.total)} failed charges` : undefined} />
      {failing.isError ? (
        <SectionError what="Failed charges" error={failing.error} onRetry={() => void failing.refetch()} retrying={failing.isFetching} />
      ) : !failing.data ? (
        <SectionLoading rows={2} />
      ) : (
        rows.map((s) => (
          <div key={s.id} className="flex items-center gap-3 border-t border-dc-line px-5 py-3 first:border-t-0">
            <div className="min-w-0 flex-1">
              <p className="dc-small-medium truncate text-dc-ink">{s.club?.name ?? "A club"} · {s.plan?.name ?? "plan"}</p>
              <p className="dc-caption truncate text-dc-muted">
                Charge failed{s.last_failure_reason ? `: ${s.last_failure_reason}` : ""}
                {s.grace_ends_at ? ` · plan kept until ${dayLabel(s.grace_ends_at)}` : ""}
              </p>
            </div>
            <DcTag tone="bad">{formatPaise(s.mrr_paise)}/mo</DcTag>
            {s.club?.id ? <EmailOwnerButton clubId={s.club.id} clubName={s.club.name ?? "the club"} /> : null}
            <LimitedButton cap="manage_money" tone="ghost" disabled={retry.isPending} onClick={() => retry.mutate(s.id)}>
              Retry charge
            </LimitedButton>
          </div>
        ))
      )}
      {trials.data?.items.map((t) => (
        <div key={t.subscription_id} className="flex items-center gap-3 border-t border-dc-line px-5 py-3">
          <div className="min-w-0 flex-1">
            <p className="dc-small-medium truncate text-dc-ink">{t.club.name} · {t.plan?.name ?? "trial"}</p>
            <p className="dc-caption text-dc-muted">{KIND_LABEL[t.kind]} {daysLeftLabel(t.days_left ?? 0)}</p>
          </div>
          <EmailOwnerButton clubId={t.club.id} clubName={t.club.name} />
          <TrialAction row={t} onExtend={onExtend} />
        </div>
      ))}
      {failing.data && rows.length === 0 && !trials.data?.items.length ? <ListEmpty>No failed charges and no trial ends this week.</ListEmpty> : null}
      {trials.data === null ? <p className="dc-caption border-t border-dc-line px-5 py-2 text-dc-muted">Trials ending aren’t on this server yet (backend batch 3).</p> : null}
    </DcPanel>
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
  const canMoney = useCanV2("manage_money");
  const [giving, setGiving] = React.useState(false);
  const [extending, setExtending] = React.useState<TrialRow | null>(null);
  useAdminCrumbs([{ label: "Money" }, { label: "Plans & subscribers" }]);
  const t = totals.data;
  const items: { value: Tab; label: string }[] = [
    { value: "subscribers", label: "Subscribers" },
    { value: "trials", label: "Trials ending" },
    { value: "plans", label: "Plans" },
    ...(packs.data === null ? [] : [{ value: "packs" as const, label: "Credit packs" }]),
    { value: "compare", label: "Compare plans" },
  ];
  const shown: Tab = tab === "packs" && packs.data === null ? "subscribers" : tab;

  return (
    <div className="flex flex-col gap-5 p-6">
      <AdminPageHeader
        title="Plans & subscribers"
        subtitle="Club plans, what they are billed and what each one unlocks"
        actions={
          canMoney ? (
            <DcButton tone="accent" onClick={() => setGiving(true)}>
              Give a plan
            </DcButton>
          ) : undefined
        }
      />
      {totals.isError ? (
        <DcPanel>
          <SectionError what="Plan figures" error={totals.error} onRetry={() => void totals.refetch()} retrying={totals.isFetching} />
        </DcPanel>
      ) : (
        <KpiRow>
          <DcKpiCard label="MRR" value={t ? formatPaise(t.mrr_paise) : "—"} caption={t ? `${formatPaise(t.arr_paise)} a year` : undefined} />
          <DcKpiCard label="Paying" value={t ? num(t.active_subscriptions) : "—"} />
          <DcKpiCard label="On trial" value={t ? num(t.trialing) : "—"} />
          <DcKpiCard label="Past due" value={t ? num(t.past_due) : "—"} caption={t ? `${num(t.in_grace)} in grace` : undefined} />
        </KpiRow>
      )}
      <DetailTabs items={items} value={shown} onChange={setTab} label="Plans sections" />
      {shown === "subscribers" ? (
        <>
          <NeedsAttention onExtend={setExtending} />
          <LegacyTab>
            <SubscribersTab />
          </LegacyTab>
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

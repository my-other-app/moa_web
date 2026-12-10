"use client";

/**
 * S6 Developers (711:10995): the public API in one place. Header: Open the
 * docs ↗ (a signed docs link, as today) and Give a club access (owners).
 * Chips (in the URL): Clubs with access / Partner apps / Webhook health
 * ("N failing") / Docs links (managers), with counts. KPIs: requests over 30
 * days (+/−% on the 30 before, when the server sends `previous_requests`),
 * errors (% of requests, N errors), live keys (over N clubs), connected
 * apps (N waiting review). Clubs with access is Figma's table: club +
 * "Access since … · webhook failing", tier, live keys, requests a minute,
 * Details (today's keys-and-usage sheet); Export; busiest first. The other
 * three chips open today's screens inside the frame.
 *
 * Proposed (optional, batch 22): allocation `since`, `requests_per_min`, `requests_30d`,
 * `webhook_failing`; usage `previous_requests`; partner app status
 * "review" counts as waiting.
 */

import * as React from "react";
import { DcButton, DcKpiCard, DcPanel } from "@moa/dc";

import {
  ALLOCATION_COLUMNS,
  AllocationDialog,
  DetailSheet,
  DocsLinksPage,
  PartnerAppsPage,
  WebhookHealthPage,
  docsTab,
  tierLabel,
  useIntegrationsOnServer,
  type Allocation,
  type Editing,
} from "@/features/integrations";
import { useAllocations, useDocsLinks, useDocsOnServer, useOpenDocs, usePartnerApps, usePlatformUsage, useWebhookHealth } from "@/features/integrations/queries";
import { useAdminCrumbs } from "../shell/admin-shell";
import { useCanV2 } from "../ui/role-limit";
import { KpiRow, LegacyTab, PanelHead, useDetailTab } from "../ui/detail";
import { ListExport } from "../ui/export";
import { ViewChips, num } from "../ui/list-screen";
import { AdminPageHeader } from "../ui/page-header";
import { SectionError, SectionLoading } from "../ui/section";
import { ListEmpty, ListHead, ListRow, PersonCell } from "../ui/table";

const TABS = ["clubs", "apps", "webhooks", "docs"] as const;
type Tab = (typeof TABS)[number];

/** 30-day sums of the usage bars (exported for tests). */
export function usageTotals(days: readonly { requests: number; errors: number }[]) {
  return days.reduce((a, d) => ({ requests: a.requests + d.requests, errors: a.errors + d.errors }), { requests: 0, errors: 0 });
}

/** "1.8 M", "42 K", "960" (exported for tests). */
export function compact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1).replace(/\.0$/, "")} M`;
  if (n >= 10_000) return `${Math.round(n / 1000)} K`;
  return n.toLocaleString("en-IN");
}

/** "0.4%" of requests that failed; "0%" with none (exported for tests). */
export function errorShare(errors: number, requests: number): string {
  if (!requests) return "0%";
  const p = (errors / requests) * 100;
  return `${p < 10 ? p.toFixed(1).replace(/\.0$/, "") : Math.round(p)}%`;
}

type Row = Allocation & { since?: string | null; requests_per_min?: number | null; requests_30d?: number | null; webhook_failing?: boolean | null };

const sinceLabel = (iso: string | null | undefined) => {
  const d = iso ? new Date(iso) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", month: "short", year: "numeric" }) : null;
};

/** "Access since Jun 2025 · webhook failing" (exported for tests). */
export function accessLine(r: Pick<Row, "since" | "webhook_failing" | "allocated">): string {
  const since = sinceLabel(r.since);
  return [r.allocated ? (since ? `Access since ${since}` : "Access on") : "Access off", r.webhook_failing ? "webhook failing" : null].filter(Boolean).join(" · ");
}

// Figma: Club 512 / Tier 110 / Keys 110 / Requests/min 120 / Details 120, 12 apart.
const GRID = "grid-cols-[minmax(0,512fr)_minmax(0,110fr)_minmax(0,110fr)_minmax(0,120fr)_120px] gap-3";
const busy = (r: Row) => r.requests_30d ?? r.requests_per_min ?? -1;
/** Busiest first: requests over 30 days (proposed), else a minute now, else live keys. */
const busiest = (a: Row, b: Row) => busy(b) - busy(a) || b.keys_active - a.keys_active || a.club.name.localeCompare(b.club.name);
const plural = (n: number, one: string) => `${num(n)} ${one}${n === 1 ? "" : "s"}`;

function ClubRows({ rows, error, retry, onDetails }: { rows: Row[] | undefined; error: unknown; retry: () => void; onDetails: (r: Row) => void }) {
  const shown = rows ? [...rows].sort(busiest) : undefined;
  return (
    <>
      <ListHead grid={GRID} className="gap-3 border-t-0">
        <span>Club</span>
        <span>Tier</span>
        <span className="text-right">Keys</span>
        <span className="text-right">Requests/min</span>
        <span />
      </ListHead>
      {error ? (
        <SectionError what="Clubs with access" error={error} onRetry={retry} />
      ) : !shown ? (
        <SectionLoading rows={3} />
      ) : shown.length === 0 ? (
        <ListEmpty>No club has API access yet. Give a club access when it asks to connect its own systems.</ListEmpty>
      ) : (
        shown.map((r) => (
          <ListRow key={r.club.id} grid={GRID} className="py-3">
            <PersonCell name={r.club.name} sub={accessLine(r)} avatar="none" />
            <span>{tierLabel(r.rate_tier)}</span>
            <span className="text-right">{num(r.keys_active)}</span>
            <span className="text-right">{r.requests_per_min == null ? "—" : num(r.requests_per_min)}</span>
            <span className="flex">
              <DcButton size="sm" onClick={() => onDetails(r)} aria-label={`Keys and usage of ${r.club.name}`}>
                Details
              </DcButton>
            </span>
          </ListRow>
        ))
      )}
    </>
  );
}

export function Developers() {
  const on = useIntegrationsOnServer();
  const manage = useCanV2("manage_content");
  const docs = useDocsOnServer(manage);
  const [tab, setTab] = useDetailTab<Tab>(TABS);
  useAdminCrumbs([{ label: "System" }, { label: "Developers" }]);
  // The server sends the whole (small) list; it is filtered and sorted here.
  const list = useAllocations({ offset: 0, limit: 1000 });
  const apps = usePartnerApps({ offset: 0, limit: 1000 });
  const hooks = useWebhookHealth();
  const usage = usePlatformUsage();
  const docsList = useDocsLinks({ offset: 0, limit: 1 }, Boolean(docs));
  const openDocs = useOpenDocs();
  const [editing, setEditing] = React.useState<Editing | null>(null);
  const [detailOf, setDetailOf] = React.useState<Allocation | null>(null);

  const withAccess = (list.data?.items as Row[] | undefined)?.filter((r) => r.allocated);
  const t = usage.data ? usageTotals(usage.data.days) : null;
  const prev = usage.data?.previous_requests;
  const trend = t && prev ? `${t.requests >= prev ? "+" : "−"}${Math.round((Math.abs(t.requests - prev) / prev) * 100)}%` : "the last 30 days";
  const failing = hooks.data ? hooks.data.endpoints.failing : null;
  const appRows = apps.data?.items;
  const waiting = appRows?.filter((a) => a.status === "review" || a.status === "pending").length ?? 0;
  const liveKeys = withAccess?.reduce((s, r) => s + r.keys_active, 0);
  const shown: Tab = tab === "docs" && !docs ? "clubs" : tab;
  const views = [
    { id: "clubs" as const, label: "Clubs with access", count: withAccess?.length ?? null },
    { id: "apps" as const, label: "Partner apps", count: appRows?.length ?? null },
    { id: "webhooks" as const, label: "Webhook health", count: null, text: failing == null ? null : `${num(failing)} failing` },
    ...(docs ? [{ id: "docs" as const, label: "Docs links", count: docsList.data?.total ?? null }] : []),
  ];

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="Developers"
        subtitle="API access for clubs, partner apps, webhooks and docs links"
        actions={
          on ? (
            <>
              {docs ? (
                <DcButton tone="ghost" disabled={openDocs.isPending} onClick={() => openDocs.mutate(docsTab.open())}>
                  Open the docs ↗
                </DcButton>
              ) : null}
              {manage ? <DcButton onClick={() => setEditing({ club: null, row: null })}>Give a club access</DcButton> : null}
            </>
          ) : undefined
        }
      />
      {on === undefined ? (
        <SectionLoading rows={4} />
      ) : !on ? (
        <ListEmpty>The API for developers isn’t on this server yet. It appears here on its own once the server is updated.</ListEmpty>
      ) : (
        <>
          <ViewChips views={views} value={shown} onPick={setTab} />
          <KpiRow>
            <DcKpiCard label="Requests, 30 days" value={t ? compact(t.requests) : "—"} caption={t ? trend : undefined} />
            <DcKpiCard label="Errors" value={t ? errorShare(t.errors, t.requests) : "—"} caption={t ? plural(t.errors, "request") : undefined} />
            <DcKpiCard label="Live keys" value={liveKeys == null ? "—" : num(liveKeys)} caption={withAccess ? plural(withAccess.length, "club") : undefined} />
            <DcKpiCard label="Connected apps" value={appRows ? num(appRows.length) : "—"} caption={appRows ? (waiting ? `${num(waiting)} waiting review` : "none waiting review") : undefined} />
          </KpiRow>
          {shown === "clubs" ? (
            <DcPanel>
              <PanelHead
                eyebrow={withAccess ? `${plural(withAccess.length, "club")} with API access` : "Clubs with API access"}
                meta={
                  <span className="flex items-center gap-3">
                    <span>Busiest first</span>
                    {withAccess && withAccess.length > 0 ? (
                      <ListExport<Allocation>
                        tone="link"
                        filename="api-access"
                        columns={[...ALLOCATION_COLUMNS, { header: "Requests a minute", value: (r) => (r as Row).requests_per_min ?? "" }]}
                        fetchPage={async (offset, limit) => ({ items: withAccess.slice(offset, offset + limit), total: withAccess.length })}
                      />
                    ) : null}
                  </span>
                }
              />
              <ClubRows rows={withAccess} error={list.isError ? list.error : null} retry={() => void list.refetch()} onDetails={setDetailOf} />
            </DcPanel>
          ) : (
            <LegacyTab>{shown === "apps" ? <PartnerAppsPage /> : shown === "webhooks" ? <WebhookHealthPage /> : <DocsLinksPage />}</LegacyTab>
          )}
        </>
      )}
      {editing ? <AllocationDialog editing={editing} onClose={() => setEditing(null)} /> : null}
      <DetailSheet row={detailOf} manage={manage} onClose={() => setDetailOf(null)} />
    </div>
  );
}

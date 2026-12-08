"use client";

/**
 * S6 Developers (711:10995): the public API in one place. KPIs requests and
 * errors over 30 days (GET /admin/integrations/usage), clubs with access and
 * partner apps (paged totals, limit 1), webhooks failing now; tabs (in the
 * URL) Clubs with access / Partner apps / Webhook health / Docs links, each
 * today's screen inside the new frame (their restyle comes later; their club
 * links still open the old club page).
 */

import { DcKpiCard } from "@moa/dc";

import { ClubsAccessPage, DocsLinksPage, OpenDocsButton, PartnerAppsPage, WebhookHealthPage, useIntegrationsOnServer } from "@/features/integrations";
import { useAllocations, useDocsOnServer, usePartnerApps, usePlatformUsage, useWebhookHealth } from "@/features/integrations/queries";
import { useAdminCrumbs } from "../shell/admin-shell";
import { useCanV2 } from "../ui/role-limit";
import { DetailTabs, KpiRow, LegacyTab, useDetailTab } from "../ui/detail";
import { num } from "../ui/list-screen";
import { AdminPageHeader } from "../ui/page-header";
import { SectionLoading } from "../ui/section";
import { ListEmpty } from "../ui/table";

const TABS = ["clubs", "apps", "webhooks", "docs"] as const;
type Tab = (typeof TABS)[number];

/** 30-day sums of the usage bars (exported for tests). */
export function usageTotals(days: readonly { requests: number; errors: number }[]) {
  return days.reduce((a, d) => ({ requests: a.requests + d.requests, errors: a.errors + d.errors }), { requests: 0, errors: 0 });
}

function Kpis() {
  const usage = usePlatformUsage();
  const clubs = useAllocations({ offset: 0, limit: 1 });
  const apps = usePartnerApps({ offset: 0, limit: 1 });
  const hooks = useWebhookHealth();
  const t = usage.data ? usageTotals(usage.data.days) : null;
  const failing = hooks.data ? hooks.data.endpoints.failing : null;
  return (
    <KpiRow>
      <DcKpiCard label="Requests" value={t ? num(t.requests) : "—"} caption={usage.isError ? "couldn’t load" : "last 30 days"} />
      <DcKpiCard label="Errors" value={t ? num(t.errors) : "—"} caption={t && t.requests ? `${((t.errors / t.requests) * 100).toFixed(1)}% of requests` : usage.isError ? "couldn’t load" : "last 30 days"} />
      <DcKpiCard label="Clubs with access" value={clubs.data ? num(clubs.data.total ?? clubs.data.items.length) : "—"} caption={clubs.isError ? "couldn’t load" : undefined} />
      <DcKpiCard label="Partner apps" value={apps.data ? num(apps.data.total ?? apps.data.items.length) : "—"} caption={failing != null ? `${num(failing)} webhook${failing === 1 ? "" : "s"} failing now` : hooks.isError ? "webhooks couldn’t load" : undefined} />
    </KpiRow>
  );
}

export function Developers() {
  const on = useIntegrationsOnServer();
  const manage = useCanV2("manage_content");
  const docs = useDocsOnServer(manage);
  const [tab, setTab] = useDetailTab<Tab>(TABS);
  useAdminCrumbs([{ label: "System" }, { label: "Developers" }]);
  const items: { value: Tab; label: string }[] = [
    { value: "clubs", label: "Clubs with access" },
    { value: "apps", label: "Partner apps" },
    { value: "webhooks", label: "Webhook health" },
    ...(docs ? [{ value: "docs" as const, label: "Docs links" }] : []),
  ];
  const shown: Tab = tab === "docs" && !docs ? "clubs" : tab;

  return (
    <div className="flex flex-col gap-5 p-6">
      <AdminPageHeader title="Developers" subtitle="The public API: which clubs may use it, the partner apps that work for clubs, and how webhooks are faring" actions={on ? <OpenDocsButton /> : undefined} />
      {on === undefined ? (
        <SectionLoading rows={4} />
      ) : !on ? (
        <ListEmpty>The API for developers isn’t on this server yet. It appears here on its own once the server is updated.</ListEmpty>
      ) : (
        <>
          <Kpis />
          <DetailTabs items={items} value={shown} onChange={setTab} label="Developer sections" />
          <LegacyTab>
            {shown === "clubs" ? <ClubsAccessPage /> : shown === "apps" ? <PartnerAppsPage /> : shown === "webhooks" ? <WebhookHealthPage /> : <DocsLinksPage />}
          </LegacyTab>
        </>
      )}
    </div>
  );
}

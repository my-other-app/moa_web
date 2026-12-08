"use client";

/**
 * O2 Delivery health (707:10037): KPIs from GET /admin/delivery-health
 * (backend batch 3: email delivered % over 7 days, blocked addresses,
 * WhatsApp templates approved, club webhooks failing) above three views:
 *  - BA1 Blocked addresses (726:21906): GET /admin/mail/suppressions (q,
 *    reason; paged), the provider's words, Unblock… with a confirm.
 *  - WT1 WhatsApp templates (726:22302): GET /admin/whatsapp/templates (a
 *    handful, the server caches Meta for ten minutes); Check with Meta now
 *    asks again (refresh=true).
 *  - Failing webhooks: the health's oldest 20 failing club endpoints, Turn
 *    off… (the existing webhook admin route; the club sees it was us).
 * Waits on deploy: the KPIs and Failing webhooks (batch 3); per-template
 * "Ask Meta again" (batch 4 F, once a minute per template) and "Tell the
 * club" on a failing webhook (batch 4 F: club bell + mail to the owner, once
 * a day; `club_told_at` shown). On an older server each says "not on this
 * server yet" in its row.
 * Waits on deploy (batch 6 D31): the provider's own message per blocked
 * address (an older server shows the stored detail) and the "Blocked
 * domain" reason filter (an older server refuses it: "not on this server
 * yet").
 */

import * as React from "react";
import { useListParams } from "@moa/app-kit";
import Link from "next/link";
import { DcButton, DcKpiCard, DcPanel, DcPanelHeader, DcSearchField, DcSelect, DcTag, type TagTone } from "@moa/dc";

import { fetchSuppressions, providerWords, reasonWords, useSuppressions, useUnblockAddress, type Suppression } from "@/features/suppressions";
import { usePlatformTemplates, useRefreshTemplates, type WhatsAppTemplate } from "@/features/whatsapp-templates";
import { useSetEndpointEnabled } from "@/features/integrations/queries";
import { ApiError, isRouteMissing } from "@moa/api";
import { toldRecently, useRecheckTemplate, useTellClub } from "../data/batch4";
import { useDeliveryHealth, type DeliveryHealth } from "../data/console";
import { AdminConfirm } from "../ui/confirm";
import { KpiRow } from "../ui/detail";
import { AdminPageHeader } from "../ui/page-header";
import { SectionError, SectionLoading } from "../ui/section";
import { ListExport } from "../ui/export";
import { ListScreen, ViewChips, countEyebrow, dayLabel, localPage, matchesSearch, useRowAction } from "../ui/list-screen";
import { LimitedButton } from "../ui/role-limit";
import { ListEmpty, ListHead, ListRow } from "../ui/table";

const VIEWS = [
  { id: "blocked", label: "Blocked addresses" },
  { id: "templates", label: "WhatsApp templates" },
  { id: "webhooks", label: "Failing webhooks" },
] as const;
type View = (typeof VIEWS)[number]["id"];

const REASONS = [
  { value: "", label: "Any reason" },
  { value: "bounce", label: "Bounced" },
  { value: "complaint", label: "Marked as spam" },
  { value: "domain", label: "Blocked domain" },
];

const B_GRID = "grid-cols-[minmax(0,2fr)_minmax(0,0.9fr)_minmax(0,2.4fr)_minmax(0,0.9fr)_minmax(0,0.8fr)]";
const T_GRID = "grid-cols-[minmax(0,2fr)_minmax(0,0.9fr)_minmax(0,0.8fr)_minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,1.8fr)_minmax(0,1fr)]";

/** A row action's own words after it ran: done, too soon, or not on this server (exported for tests). */
export function actionWords(e: unknown, done: string): string {
  if (!e) return done;
  if (isRouteMissing(e)) return "Not on this server yet";
  return e instanceof Error ? e.message : "Didn’t go through";
}

function RecheckButton({ name }: { name: string }) {
  const recheck = useRecheckTemplate();
  const [note, setNote] = React.useState<string | null>(null);
  return note ? (
    <span className="dc-caption text-dc-muted">{note}</span>
  ) : (
    <DcButton
      size="sm"
      tone="ghost"
      disabled={recheck.isPending}
      onClick={() =>
        recheck.mutate(name, {
          onSuccess: () => setNote(actionWords(null, "Asked Meta")),
          onError: (e) => setNote(actionWords(e, "")),
        })
      }
    >
      {recheck.isPending ? "Asking…" : "Ask Meta again"}
    </DcButton>
  );
}

function TellClubButton({ hook, onDone }: { hook: { id: string | number; club_told_at?: unknown }; onDone: () => void }) {
  const tell = useTellClub();
  const [note, setNote] = React.useState<string | null>(null);
  const at = typeof hook.club_told_at === "string" ? hook.club_told_at : null;
  if (note) return <span className="dc-caption text-dc-muted">{note}</span>;
  if (toldRecently(at)) return <span className="dc-caption text-dc-muted">Told {dayLabel(at)}</span>;
  return (
    <LimitedButton
      cap="moderate"
      tone="ghost"
      disabled={tell.isPending}
      onClick={() =>
        tell.mutate(hook.id, {
          onSuccess: () => {
            setNote("Club told");
            onDone();
          },
          onError: (e) => setNote(actionWords(e, "")),
        })
      }
    >
      {tell.isPending ? "Telling…" : "Tell the club"}
    </LimitedButton>
  );
}

const META_TONE: Record<string, TagTone> = { APPROVED: "good", PENDING: "warn", REJECTED: "bad", PAUSED: "warn", DISABLED: "bad" };

/** "98.2%" or "—" (exported for tests). */
export function pctLabel(v: number | null | undefined): string {
  return v == null ? "—" : `${Number.isInteger(v) ? v : v.toFixed(1)}%`;
}

function HealthKpis() {
  const h = useDeliveryHealth();
  const k = h.data?.kpis;
  const old = h.data === null;
  const wa = k?.whatsapp_templates_approved;
  if (h.isError) return <SectionError what="Delivery figures" error={h.error} onRetry={() => void h.refetch()} retrying={h.isFetching} />;
  return (
    <KpiRow>
      <DcKpiCard label="Email delivered" value={pctLabel(k?.email_delivered_pct_7d)} caption={old ? "not on this server yet" : h.data?.email_7d ? `${(h.data.email_7d.delivered ?? 0).toLocaleString("en-IN")} of ${(h.data.email_7d.attempted ?? 0).toLocaleString("en-IN")}, 7 days` : "last 7 days"} />
      <DcKpiCard label="Blocked addresses" value={k?.blocked_addresses != null ? k.blocked_addresses.toLocaleString("en-IN") : "—"} caption={h.data?.blocked?.last_7_days != null ? `${h.data.blocked.last_7_days.toLocaleString("en-IN")} this week` : undefined} />
      <DcKpiCard label="WhatsApp templates" value={wa && wa.total != null ? `${wa.approved ?? 0} of ${wa.total}` : "—"} caption="approved by Meta" />
      <DcKpiCard label="Club webhooks failing" value={k?.club_webhooks_failing != null ? k.club_webhooks_failing.toLocaleString("en-IN") : "—"} />
    </KpiRow>
  );
}

type FailingHook = NonNullable<DeliveryHealth["webhooks_failing"]>["items"][number];
const W_GRID = "grid-cols-[minmax(0,1.4fr)_minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,0.6fr)_minmax(0,1.6fr)]";

function Webhooks({ chips }: { chips: React.ReactNode }) {
  const h = useDeliveryHealth();
  const turnOff = useSetEndpointEnabled();
  const [off, setOff] = React.useState<FailingHook | null>(null);
  const list = h.data?.webhooks_failing;
  const rows = list?.items ?? [];
  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader title="Delivery health" subtitle="Club webhooks that keep failing: the club's server doesn't answer, or answers with an error" />
      <HealthKpis />
      {chips}
      <DcPanel>
        <DcPanelHeader eyebrow="Failing webhooks" meta={list?.total != null ? `${list.total.toLocaleString("en-IN")} in all · oldest first` : undefined} />
        <ListHead grid={W_GRID}>
          <span>Club</span>
          <span>Address</span>
          <span>Failing since</span>
          <span>Fails</span>
          <span />
        </ListHead>
        {h.isError ? (
          <SectionError what="Failing webhooks" error={h.error} onRetry={() => void h.refetch()} retrying={h.isFetching} />
        ) : h.isPending ? (
          <SectionLoading rows={3} />
        ) : h.data === null ? (
          <ListEmpty>Failing webhooks aren’t on this server yet (backend batch 3).</ListEmpty>
        ) : rows.length === 0 ? (
          <ListEmpty>No club webhook is failing.</ListEmpty>
        ) : (
          rows.map((w) => (
            <ListRow key={String(w.id)} grid={W_GRID}>
              {w.club ? (
                <Link href={`/v2/clubs/${w.club.id}`} className="dc-small-medium truncate text-dc-ink hover:underline">
                  {w.club.name}
                </Link>
              ) : (
                <span>—</span>
              )}
              <span className="dc-mono truncate" title={w.url ?? undefined}>{w.url ?? "—"}</span>
              <span>{dayLabel(w.failing_since ?? null)}</span>
              <span className="dc-mono">
                <DcTag tone="bad">{(w.consecutive_failures ?? 0).toLocaleString("en-IN")}</DcTag>
              </span>
              <span className="flex items-center justify-end gap-2">
                <TellClubButton hook={w} onDone={() => void h.refetch()} />
                <LimitedButton cap="manage_content" tone="ghost" danger onClick={() => setOff(w)}>
                  Turn off…
                </LimitedButton>
              </span>
            </ListRow>
          ))
        )}
        {list && list.total != null && list.total > rows.length ? <p className="dc-caption border-t border-dc-line px-5 py-2 text-dc-muted">The oldest {rows.length} shown. Developers › Webhook health lists every endpoint.</p> : null}
      </DcPanel>
      <AdminConfirm
        open={off != null}
        onOpenChange={(v) => (v ? undefined : setOff(null))}
        spec={{ title: "Turn this webhook off?", body: `${off?.club?.name ?? "The club"} stops getting events at ${off?.url ?? "this address"}. They see it was MyOtherApp and can turn it back on once it works.`, confirmLabel: "Turn off", danger: true }}
        onConfirm={() => turnOff.mutateAsync({ endpointId: String(off!.id), enabled: false, url: off?.url ?? "" }).then(() => void h.refetch())}
      />
    </div>
  );
}

function Blocked({ chips }: { chips: React.ReactNode }) {
  const params = useListParams({ pageSize: 50 });
  const reason = params.param("reason");
  const query = { q: params.search.trim() || undefined, reason: reason || undefined, offset: params.offset, limit: params.pageSize };
  const page = useSuppressions(query);
  const unblock = useUnblockAddress();
  const act = useRowAction<Suppression, "unblock">();
  const c = page.data?.counts;
  /* An older server refuses reason=domain (422): say so instead of an error. */
  const noDomainYet = reason === "domain" && page.error instanceof ApiError && page.error.status === 422;

  return (
    <ListScreen<Suppression>
      above={<HealthKpis />}
      title="Delivery health"
      subtitle={c ? `${c.bounce.toLocaleString("en-IN")} bounced · ${c.complaint.toLocaleString("en-IN")} marked as spam · ${c.last_30_days.toLocaleString("en-IN")} in the last 30 days` : "Addresses we no longer email, and our WhatsApp templates"}
      actions={
        <ListExport<Suppression>
          filename="blocked-addresses"
          columns={[
            { header: "Email", value: (s) => s.email },
            { header: "Why", value: (s) => reasonWords(s.reason) },
            { header: "Provider said", value: (s) => s.provider_message ?? s.detail ?? "" },
            { header: "Since", value: (s) => s.created_at ?? "" },
          ]}
          fetchPage={(offset, limit) => fetchSuppressions({ ...query, offset, limit })}
          disabled={page.data?.total === 0}
        />
      }
      views={chips}
      filters={
        <>
          <DcSearchField value={params.searchInput} onChange={params.setSearchInput} placeholder="Email address…" label="Search blocked addresses" className="min-w-60 flex-1" />
          <DcSelect label="Reason" value={reason ?? ""} options={REASONS} onChange={(v) => params.setParam("reason", v || undefined)} />
        </>
      }
      eyebrow={countEyebrow(page.data?.total, "blocked address", "blocked addresses")}
      meta="Newest first"
      grid={B_GRID}
      head={["Address", "Why", "What the provider said", "Since", ""]}
      query={noDomainYet ? { ...page, isError: false, error: null, data: { items: [], total: 0 } } : page}
      what="Blocked addresses"
      empty={noDomainYet ? "The blocked-domain filter isn’t on this server yet." : params.search || reason ? "No blocked address matches." : "No address is blocked. Every email is going out."}
      offset={params.offset}
      page={params.page}
      pageSize={params.pageSize}
      onPage={params.setPage}
      renderRow={(s) => (
        <ListRow key={s.email} grid={B_GRID}>
          <span className="dc-mono truncate">{s.email}</span>
          <span>
            <DcTag tone={s.reason === "complaint" ? "bad" : s.reason === "domain" ? "neutral" : "warn"}>{reasonWords(s.reason)}</DcTag>
          </span>
          <span className="dc-caption truncate text-dc-text" title={providerWords(s)}>
            {providerWords(s)}
          </span>
          <span>{dayLabel(s.created_at)}</span>
          <span className="flex justify-end">
            <LimitedButton cap="moderate" tone="ghost" onClick={() => act.open(s, "unblock")}>
              Unblock…
            </LimitedButton>
          </span>
        </ListRow>
      )}
    >
      <AdminConfirm
        open={act.row != null}
        onOpenChange={(v) => (v ? undefined : act.close())}
        spec={{
          title: `Unblock ${act.row?.email ?? ""}?`,
          body: act.row?.reason === "complaint" ? "They marked our mail as spam. Emailing them again can hurt delivery for everyone. Only unblock if they asked." : "We’ll email it again. If it bounces again, it’s blocked again.",
          confirmLabel: "Unblock",
          danger: act.row?.reason === "complaint",
        }}
        onConfirm={() => unblock.mutateAsync(act.row!.email)}
      />
    </ListScreen>
  );
}

function Templates({ chips }: { chips: React.ReactNode }) {
  const params = useListParams({ pageSize: 50 });
  const list = usePlatformTemplates();
  const refresh = useRefreshTemplates();
  const all = list.data?.templates;
  const data = localPage(all, (t: WhatsAppTemplate) => matchesSearch(params.search, t.name, t.category, t.language), params.offset, params.pageSize);
  const missing = list.data?.missing ?? [];

  return (
    <ListScreen<WhatsAppTemplate>
      above={<HealthKpis />}
      title="Delivery health"
      subtitle={
        list.data && !list.data.configured
          ? "WhatsApp isn’t set up on this server."
          : list.data?.error
            ? `Meta didn’t answer: ${list.data.error}`
            : missing.length
              ? `${missing.length} template${missing.length === 1 ? "" : "s"} we send aren’t at Meta yet: ${missing.map((m) => m.name).join(", ")}`
              : "Addresses we no longer email, and our WhatsApp templates"
      }
      actions={
        <DcButton size="sm" onClick={() => refresh.mutate()} disabled={refresh.isPending || list.data?.configured === false}>
          {refresh.isPending ? "Asking Meta…" : "Check with Meta now"}
        </DcButton>
      }
      views={chips}
      filters={<DcSearchField value={params.searchInput} onChange={params.setSearchInput} placeholder="Template name…" label="Search templates" className="min-w-60 flex-1" />}
      eyebrow={countEyebrow(data?.total, "template", "templates")}
      meta={list.data?.checked_at ? `Checked ${dayLabel(list.data.checked_at)}` : undefined}
      grid={T_GRID}
      head={["Template", "Category", "Language", "Meta says", "Quality", "Why rejected", ""]}
      query={{ ...list, data }}
      what="WhatsApp templates"
      empty={params.search ? "No template matches." : "No templates at Meta yet."}
      offset={params.offset}
      page={params.page}
      pageSize={params.pageSize}
      onPage={params.setPage}
      renderRow={(t) => (
        <ListRow key={`${t.name}-${t.language}`} grid={T_GRID}>
          <span className="dc-mono truncate">{t.name ?? "—"}</span>
          <span className="truncate">{t.category?.toLowerCase() ?? "—"}</span>
          <span>{t.language ?? "—"}</span>
          <span>
            <DcTag tone={META_TONE[(t.status ?? "").toUpperCase()] ?? "neutral"}>{t.status ? t.status.charAt(0) + t.status.slice(1).toLowerCase() : "Unknown"}</DcTag>
          </span>
          <span>{t.quality ?? "—"}</span>
          <span className="dc-caption truncate text-dc-text">{t.rejected_reason || "—"}</span>
          <span className="flex justify-end">{t.name ? <RecheckButton name={t.name} /> : null}</span>
        </ListRow>
      )}
    />
  );
}

export function Delivery() {
  const params = useListParams({ pageSize: 50 });
  const raw = params.param("view");
  const view: View = raw === "templates" || raw === "webhooks" ? raw : "blocked";
  const chips = <ViewChips views={VIEWS} value={view} onPick={(v) => params.setParam("view", v === "blocked" ? undefined : v)} />;
  return view === "webhooks" ? <Webhooks chips={chips} /> : view === "templates" ? <Templates chips={chips} /> : <Blocked chips={chips} />;
}

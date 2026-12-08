"use client";

/**
 * Delivery health's two lists (O2 707:10037 is W5; its tabs are W2):
 *  - BA1 Blocked addresses (726:21906): GET /admin/mail/suppressions (q,
 *    reason; paged), the provider's words, Unblock… with a confirm.
 *  - WT1 WhatsApp templates (726:22302): GET /admin/whatsapp/templates (a
 *    handful, the server caches Meta for ten minutes); Check with Meta now
 *    asks again (refresh=true).
 * Waits on backend: per-template "Ask Meta again" resubmit (G18); delivered
 * % and the O2 KPIs (D31).
 */

import * as React from "react";
import { useListParams } from "@moa/app-kit";
import { DcButton, DcSearchField, DcSelect, DcTag, type TagTone } from "@moa/dc";

import { fetchSuppressions, reasonWords, useSuppressions, useUnblockAddress, type Suppression } from "@/features/suppressions";
import { usePlatformTemplates, useRefreshTemplates, type WhatsAppTemplate } from "@/features/whatsapp-templates";
import { AdminConfirm } from "../ui/confirm";
import { ListExport } from "../ui/export";
import { ListScreen, ViewChips, countEyebrow, dayLabel, localPage, matchesSearch, useRowAction } from "../ui/list-screen";
import { LimitedButton } from "../ui/role-limit";
import { ListRow } from "../ui/table";

const VIEWS = [
  { id: "blocked", label: "Blocked addresses" },
  { id: "templates", label: "WhatsApp templates" },
] as const;
type View = (typeof VIEWS)[number]["id"];

const REASONS = [
  { value: "", label: "Any reason" },
  { value: "bounce", label: "Bounced" },
  { value: "complaint", label: "Marked as spam" },
];

const B_GRID = "grid-cols-[minmax(0,2fr)_minmax(0,0.9fr)_minmax(0,2.4fr)_minmax(0,0.9fr)_minmax(0,0.8fr)]";
const T_GRID = "grid-cols-[minmax(0,2fr)_minmax(0,0.9fr)_minmax(0,0.8fr)_minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,2fr)]";

const META_TONE: Record<string, TagTone> = { APPROVED: "good", PENDING: "warn", REJECTED: "bad", PAUSED: "warn", DISABLED: "bad" };

function Blocked({ chips }: { chips: React.ReactNode }) {
  const params = useListParams({ pageSize: 50 });
  const reason = params.param("reason");
  const query = { q: params.search.trim() || undefined, reason: reason || undefined, offset: params.offset, limit: params.pageSize };
  const page = useSuppressions(query);
  const unblock = useUnblockAddress();
  const act = useRowAction<Suppression, "unblock">();
  const c = page.data?.counts;

  return (
    <ListScreen<Suppression>
      title="Delivery health"
      subtitle={c ? `${c.bounce.toLocaleString("en-IN")} bounced · ${c.complaint.toLocaleString("en-IN")} marked as spam · ${c.last_30_days.toLocaleString("en-IN")} in the last 30 days` : "Addresses we no longer email, and our WhatsApp templates"}
      actions={
        <ListExport<Suppression>
          filename="blocked-addresses"
          columns={[
            { header: "Email", value: (s) => s.email },
            { header: "Why", value: (s) => reasonWords(s.reason) },
            { header: "Provider said", value: (s) => s.detail ?? "" },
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
      query={page}
      what="Blocked addresses"
      empty={params.search || reason ? "No blocked address matches." : "No address is blocked. Every email is going out."}
      offset={params.offset}
      page={params.page}
      pageSize={params.pageSize}
      onPage={params.setPage}
      renderRow={(s) => (
        <ListRow key={s.email} grid={B_GRID}>
          <span className="dc-mono truncate">{s.email}</span>
          <span>
            <DcTag tone={s.reason === "complaint" ? "bad" : "warn"}>{reasonWords(s.reason)}</DcTag>
          </span>
          <span className="dc-caption truncate text-dc-text">{s.detail || "—"}</span>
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
      head={["Template", "Category", "Language", "Meta says", "Quality", "Why rejected"]}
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
        </ListRow>
      )}
    />
  );
}

export function Delivery() {
  const params = useListParams({ pageSize: 50 });
  const view: View = params.param("view") === "templates" ? "templates" : "blocked";
  const chips = <ViewChips views={VIEWS} value={view} onPick={(v) => params.setParam("view", v === "blocked" ? undefined : v)} />;
  return view === "templates" ? <Templates chips={chips} /> : <Blocked chips={chips} />;
}

"use client";

/**
 * Delivery health, three Figma frames on one route:
 *  - O2 Health (707:10037, default): KPIs from GET /admin/delivery-health
 *    (email delivered % over 7 days · sent, blocked addresses · bounced /
 *    marked spam, WhatsApp templates approved x of y · rejected, club
 *    webhooks failing · of N endpoints); the newest blocked addresses with
 *    Unblock and Export; club webhooks failing with Turn off… and Tell the
 *    club (batch 4 F, once a day, "Told {day}"); WhatsApp templates with Ask
 *    Meta again (refresh=true). Each panel's title opens its full view.
 *  - BA1 Blocked addresses (726:21906, `?view=blocked`): GET
 *    /admin/mail/suppressions (q, reason; paged), the provider's words (batch
 *    6 D31), Unblock… with a confirm; the "only when the person asks" note.
 *  - WT1 WhatsApp templates (726:22302, `?view=templates`): problems first,
 *    the body's opening words, Meta's status and quality as tags; Ask Meta
 *    again; a note for each paused template.
 * `?view=webhooks` (older links) opens Health.
 *
 * Waits on deploy: KPIs + failing webhooks (batch 3), Tell the club and
 * per-template recheck (batch 4 F), provider words + Blocked domain (batch 6
 * D31). Proposed (batch 23, optional): delivery-health `endpoints_total`,
 * `templates_rejected`, failing webhook `last_error`.
 */

import * as React from "react";
import Link from "next/link";
import { useListParams } from "@moa/app-kit";
import { ApiError, isRouteMissing } from "@moa/api";
import { DcButton, DcChip, DcKpiCard, DcPanel, DcSearchField, DcSelect, DcTag, type TagTone } from "@moa/dc";

import { fetchSuppressions, providerWords, reasonWords, useSuppressions, useUnblockAddress, type Suppression } from "@/features/suppressions";
import { usePlatformTemplates, useRefreshTemplates, type WhatsAppTemplate } from "@/features/whatsapp-templates";
import { useSetEndpointEnabled } from "@/features/integrations/queries";
import { toldRecently, useTellClub } from "../data/batch4";
import { useDeliveryHealth, type DeliveryHealth } from "../data/console";
import { useAdminCrumbs } from "../shell/admin-shell";
import { AdminConfirm } from "../ui/confirm";
import { KpiRow, RecordRow, TwoColumns } from "../ui/detail";
import { ListExport } from "../ui/export";
import { ListScreen, dayLabel, localPage, num, shortDayLabel, useRowAction } from "../ui/list-screen";
import { AdminPageHeader } from "../ui/page-header";
import { LimitedButton } from "../ui/role-limit";
import { SectionError, SectionLoading } from "../ui/section";
import { ListEmpty, ListRow, PersonCell } from "../ui/table";

const REASONS = [
  { value: "", label: "Any reason" },
  { value: "bounce", label: "Bounced" },
  { value: "complaint", label: "Marked as spam" },
  { value: "domain", label: "Blocked domain" },
];

/** A row action's own words after it ran: done, too soon, or not on this server (exported for tests). */
export function actionWords(e: unknown, done: string): string {
  if (!e) return done;
  if (isRouteMissing(e)) return "Not on this server yet";
  return e instanceof Error ? e.message : "Didn’t go through";
}

/** "98.2%" or "—" (exported for tests). */
export function pctLabel(v: number | null | undefined): string {
  return v == null ? "—" : `${Number.isInteger(v) ? v : v.toFixed(1)}%`;
}

/** "Today", "6 Dec", "6 Dec 2025" (India days). */
function sinceDay(iso: string | null | undefined, now: Date): string {
  if (!iso) return "—";
  const day = (d: Date) => d.toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata" });
  return day(new Date(iso)) === day(now) ? "Today" : shortDayLabel(iso, now);
}

/* ── Templates: words ─────────────────────────────────────────────────── */

const LANG: Record<string, string> = { en: "English", en_us: "English", en_gb: "English", en_in: "English", ml: "Malayalam", hi: "Hindi", ta: "Tamil", kn: "Kannada", te: "Telugu" };
export const languageName = (code: string | null | undefined) => (code ? (LANG[code.toLowerCase()] ?? code) : "—");
const cap = (s: string | null | undefined) => (s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : "—");
/** "ticket_confirmed" → "Ticket confirmed" (O2's side panel). */
export const templateTitle = (name: string | null | undefined) => (name ? cap(name.replace(/_/g, " ")) : "—");

const STATUS: Record<string, { label: string; tone: TagTone; rank: number }> = {
  PAUSED: { label: "Paused", tone: "bad", rank: 0 },
  REJECTED: { label: "Rejected", tone: "bad", rank: 0 },
  DISABLED: { label: "Disabled", tone: "bad", rank: 0 },
  PENDING: { label: "In review", tone: "info", rank: 1 },
  IN_APPEAL: { label: "In review", tone: "info", rank: 1 },
  APPROVED: { label: "Approved", tone: "good", rank: 2 },
};
export const statusOf = (s: string | null | undefined) => STATUS[(s ?? "").toUpperCase()] ?? { label: cap(s ?? "Unknown"), tone: "neutral" as TagTone, rank: 1 };
const QUALITY: Record<string, TagTone> = { LOW: "bad", MEDIUM: "warn", HIGH: "good", RED: "bad", YELLOW: "warn", GREEN: "good" };
const QUALITY_WORD: Record<string, string> = { RED: "Low", YELLOW: "Medium", GREEN: "High" };

/** Problems first (paused / rejected / disabled), the rest in Meta's order (exported for tests). */
export function problemsFirst(rows: readonly WhatsAppTemplate[]): WhatsAppTemplate[] {
  const bad = (t: WhatsAppTemplate) => (statusOf(t.status).rank === 0 ? 0 : 1);
  return [...rows].sort((a, b) => bad(a) - bad(b));
}

/** The body's opening words in quotes: whole up to 44 characters, else cut at a word by 38 with "…" (exported for tests). */
export function bodyExcerpt(body: string | null | undefined): string | null {
  const b = (body ?? "").trim().replace(/\s+/g, " ");
  if (!b) return null;
  if (b.length <= 44) return `“${b}”`;
  const cut = b.slice(0, 39);
  const at = cut.lastIndexOf(" ");
  return `“${(at > 0 ? cut.slice(0, at) : cut.slice(0, 38)).replace(/[\s,.;:]+$/, "")}…”`;
}

/* ── Shared bits ──────────────────────────────────────────────────────── */

function PanelTop({ title, href, count, action }: { title: string; href?: string; count?: number | null; action?: React.ReactNode }) {
  return (
    <header className="flex h-[50px] items-center gap-3 border-b border-dc-line px-5">
      <h2 className="dc-eyebrow min-w-0 flex-1 text-dc-muted">
        {href ? (
          <Link href={href} className="hover:text-dc-ink hover:underline">
            {title}
          </Link>
        ) : (
          title
        )}
      </h2>
      {count != null ? <span className="dc-small text-dc-muted">{num(count)}</span> : null}
      {action}
    </header>
  );
}

const linkAction = "dc-small-medium whitespace-nowrap text-dc-link hover:underline disabled:opacity-50";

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

function UnblockConfirm({ row, onClose }: { row: Suppression | null; onClose: () => void }) {
  const unblock = useUnblockAddress();
  return (
    <AdminConfirm
      open={row != null}
      onOpenChange={(v) => (v ? undefined : onClose())}
      spec={{
        title: `Unblock ${row?.email ?? ""}?`,
        body: row?.reason === "complaint" ? "They marked our mail as spam. Emailing them again can hurt delivery for everyone. Only unblock if they asked." : "We’ll email it again. If it bounces again, it’s blocked again.",
        confirmLabel: "Unblock",
        danger: row?.reason === "complaint",
      }}
      onConfirm={() => unblock.mutateAsync(row!.email)}
    />
  );
}

function Chips({ view, blocked, templates }: { view: "health" | "blocked" | "templates"; blocked: number | null | undefined; templates: number | null | undefined }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Delivery views">
      <DcChip on={view === "health"} label="Health" href="/v2/delivery" />
      <DcChip on={view === "blocked"} label="Blocked addresses" count={blocked != null ? num(blocked) : undefined} href="/v2/delivery?view=blocked" />
      <DcChip on={view === "templates"} label="WhatsApp templates" count={templates != null ? num(templates) : undefined} href="/v2/delivery?view=templates" />
    </div>
  );
}

/* ── O2 Health ────────────────────────────────────────────────────────── */

type FailingHook = NonNullable<DeliveryHealth["webhooks_failing"]>["items"][number];

function Health() {
  const h = useDeliveryHealth();
  const blocked = useSuppressions({ offset: 0, limit: 3 });
  const templates = usePlatformTemplates();
  const refresh = useRefreshTemplates();
  const turnOff = useSetEndpointEnabled();
  const [off, setOff] = React.useState<FailingHook | null>(null);
  const [unblock, setUnblock] = React.useState<Suppression | null>(null);
  const now = new Date();
  const d = h.data;
  const k = d?.kpis;
  const old = d === null;
  const wa = k?.whatsapp_templates_approved;
  const counts = blocked.data?.counts;
  const rejected = d?.templates_rejected ?? (templates.data ? templates.data.templates.filter((t) => statusOf(t.status).tone === "bad").length : null);
  const hooks = d?.webhooks_failing?.items ?? [];
  const tpl = (templates.data?.templates ?? []).slice(0, 4);

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader title="Delivery health" subtitle="Are our emails, WhatsApp messages and club webhooks getting through?" />
      {h.isError ? (
        <DcPanel>
          <SectionError what="Delivery figures" error={h.error} onRetry={() => void h.refetch()} retrying={h.isFetching} />
        </DcPanel>
      ) : (
        <KpiRow>
          <DcKpiCard label="Email delivered" value={pctLabel(k?.email_delivered_pct_7d)} caption={old ? "not on this server yet" : d?.email_7d?.sent != null ? `Last 7 days · ${num(d.email_7d.sent)} sent` : "Last 7 days"} />
          <DcKpiCard label="Blocked addresses" value={k?.blocked_addresses != null ? num(k.blocked_addresses) : "—"} caption={counts ? `${num(counts.bounce)} bounced · ${num(counts.complaint)} marked spam` : undefined} />
          <DcKpiCard label="WhatsApp templates" value={wa && wa.total != null ? `${wa.approved ?? 0} of ${wa.total}` : "—"} caption={rejected ? `${num(rejected)} rejected by Meta` : "approved by Meta"} />
          <DcKpiCard label="Club webhooks" value={k?.club_webhooks_failing != null ? `${num(k.club_webhooks_failing)} failing` : "—"} caption={d?.endpoints_total != null ? `Of ${num(d.endpoints_total)} endpoints` : undefined} />
        </KpiRow>
      )}
      <TwoColumns
        sideWidth={440}
        main={
          <>
            <DcPanel>
              <PanelTop
                title="Blocked email addresses"
                href="/v2/delivery?view=blocked"
                count={blocked.data?.total}
                action={
                  <ListExport<Suppression>
                    tone="link"
                    filename="blocked-addresses"
                    columns={[
                      { header: "Email", value: (x) => x.email },
                      { header: "Why", value: (x) => reasonWords(x.reason) },
                      { header: "Provider said", value: (x) => x.provider_message ?? x.detail ?? "" },
                      { header: "Since", value: (x) => x.created_at ?? "" },
                    ]}
                    fetchPage={(offset, limit) => fetchSuppressions({ offset, limit })}
                    disabled={!blocked.data?.total}
                  />
                }
              />
              {blocked.isError ? (
                <SectionError what="Blocked addresses" error={blocked.error} onRetry={() => void blocked.refetch()} retrying={blocked.isFetching} />
              ) : !blocked.data ? (
                <SectionLoading rows={3} />
              ) : blocked.data.items.length === 0 ? (
                <ListEmpty>No address is blocked. Every email is going out.</ListEmpty>
              ) : (
                blocked.data.items.map((s) => (
                  <RecordRow key={s.email} title={s.email} line={[s.provider_message || (s.reason === "domain" ? providerWords(s) : reasonWords(s.reason)), `since ${shortDayLabel(s.created_at, now)}`].join(" · ")}>
                    <DcTag tone={s.reason === "complaint" ? "warn" : s.reason === "domain" ? "neutral" : "bad"}>{s.reason === "complaint" ? "Spam" : reasonWords(s.reason)}</DcTag>
                    <LimitedButton cap="moderate" tone="ghost" onClick={() => setUnblock(s)}>
                      Unblock
                    </LimitedButton>
                  </RecordRow>
                ))
              )}
            </DcPanel>
            <DcPanel>
              <PanelTop title="Club webhooks failing" count={d?.webhooks_failing?.total ?? (d ? hooks.length : null)} />
              {h.isPending ? (
                <SectionLoading rows={2} />
              ) : old ? (
                <ListEmpty>Failing webhooks aren’t on this server yet (backend batch 3).</ListEmpty>
              ) : hooks.length === 0 ? (
                <ListEmpty>No club webhook is failing.</ListEmpty>
              ) : (
                hooks.map((w) => (
                  <RecordRow
                    key={String(w.id)}
                    title={[w.club?.name, (w.url ?? "").replace(/^https?:\/\//, "")].filter(Boolean).join(" · ")}
                    line={[w.failing_since ? `Failing since ${shortDayLabel(w.failing_since, now)}` : "Failing", w.consecutive_failures != null ? `${num(w.consecutive_failures)} in a row` : null, typeof w.last_error === "string" ? w.last_error : null].filter(Boolean).join(" · ")}
                    href={w.club ? `/v2/clubs/${w.club.id}` : undefined}
                  >
                    <LimitedButton cap="manage_content" onClick={() => setOff(w)}>
                      Turn off
                    </LimitedButton>
                    <TellClubButton hook={w} onDone={() => void h.refetch()} />
                  </RecordRow>
                ))
              )}
              {d?.webhooks_failing?.total != null && d.webhooks_failing.total > hooks.length ? <p className="dc-caption border-t border-dc-line px-5 py-2 text-dc-muted">The oldest {hooks.length} shown. Developers › Webhook health lists every endpoint.</p> : null}
            </DcPanel>
          </>
        }
        side={
          <DcPanel>
            <PanelTop
              title="WhatsApp templates"
              href="/v2/delivery?view=templates"
              count={templates.data ? templates.data.templates.length : null}
              action={
                <button type="button" className={linkAction} disabled={refresh.isPending || templates.data?.configured === false} onClick={() => refresh.mutate()}>
                  {refresh.isPending ? "Asking Meta…" : "Ask Meta again"}
                </button>
              }
            />
            {templates.isError ? (
              <SectionError what="WhatsApp templates" error={templates.error} onRetry={() => void templates.refetch()} retrying={templates.isFetching} />
            ) : !templates.data ? (
              <SectionLoading rows={4} />
            ) : !templates.data.configured ? (
              <ListEmpty>WhatsApp isn’t set up on this server.</ListEmpty>
            ) : tpl.length === 0 ? (
              <ListEmpty>No templates at Meta yet.</ListEmpty>
            ) : (
              tpl.map((t) => {
                const st = statusOf(t.status);
                return (
                  <RecordRow key={`${t.name}-${t.language}`} title={templateTitle(t.name)} line={[cap(t.category), languageName(t.language), t.quality ? `quality ${(QUALITY_WORD[t.quality.toUpperCase()] ?? t.quality).toLowerCase()}` : null].filter(Boolean).join(" · ")}>
                    <DcTag tone={st.tone}>{st.label}</DcTag>
                  </RecordRow>
                );
              })
            )}
          </DcPanel>
        }
      />
      <UnblockConfirm row={unblock} onClose={() => setUnblock(null)} />
      <AdminConfirm
        open={off != null}
        onOpenChange={(v) => (v ? undefined : setOff(null))}
        spec={{ title: "Turn this webhook off?", body: `${off?.club?.name ?? "The club"} stops getting events at ${off?.url ?? "this address"}. They see it was MyOtherApp and can turn it back on once it works.`, confirmLabel: "Turn off", danger: true }}
        onConfirm={() => turnOff.mutateAsync({ endpointId: String(off!.id), enabled: false, url: off?.url ?? "" }).then(() => void h.refetch())}
      />
    </div>
  );
}

/* ── BA1 Blocked addresses ────────────────────────────────────────────── */

// Figma: Address 326 / Why 130 / The provider said 326 / Since 100 / 90, 12 apart.
const B_GRID = "grid-cols-[minmax(0,326fr)_130px_minmax(0,326fr)_100px_90px] gap-3";

function Blocked({ templates }: { templates: number | null }) {
  const params = useListParams({ pageSize: 50 });
  const reason = params.param("reason");
  const query = { q: params.search.trim() || undefined, reason: reason || undefined, offset: params.offset, limit: params.pageSize };
  const page = useSuppressions(query);
  const act = useRowAction<Suppression, "unblock">();
  const now = new Date();
  /* An older server refuses reason=domain (422): say so instead of an error. */
  const noDomainYet = reason === "domain" && page.error instanceof ApiError && page.error.status === 422;
  const total = page.data?.total;

  return (
    <ListScreen<Suppression>
      title="Blocked addresses"
      subtitle="Email addresses we stopped mailing because they bounced or marked us as spam"
      views={<Chips view="blocked" blocked={total} templates={templates} />}
      filters={
        <>
          <DcSearchField value={params.searchInput} onChange={params.setSearchInput} placeholder="Search an address…" label="Search blocked addresses" className="min-w-60 flex-1" />
          <DcSelect label="Reason" value={reason ?? ""} options={REASONS} onChange={(v) => params.setParam("reason", v || undefined)} />
        </>
      }
      eyebrow={total != null ? `${num(total)} blocked` : "Blocked"}
      meta="Newest first"
      grid={B_GRID}
      head={["Address", "Why", "The provider said", "Since", ""]}
      query={noDomainYet ? { ...page, isError: false, error: null, data: { items: [], total: 0 } } : page}
      what="Blocked addresses"
      empty={noDomainYet ? "The blocked-domain filter isn’t on this server yet." : params.search || reason ? "No blocked address matches." : "No address is blocked. Every email is going out."}
      offset={params.offset}
      page={params.page}
      pageSize={params.pageSize}
      onPage={params.setPage}
      renderRow={(s) => (
        <ListRow key={s.email} grid={B_GRID} className="py-3">
          <span className="truncate">{s.email}</span>
          <span className="flex">
            <DcTag tone={s.reason === "complaint" ? "bad" : s.reason === "domain" ? "neutral" : "warn"}>{reasonWords(s.reason)}</DcTag>
          </span>
          <span className="truncate text-dc-text" title={providerWords(s)}>
            {providerWords(s)}
          </span>
          <span className="text-dc-text">{sinceDay(s.created_at, now)}</span>
          <span className="flex">
            <LimitedButton cap="moderate" tone="ghost" onClick={() => act.open(s, "unblock")}>
              Unblock…
            </LimitedButton>
          </span>
        </ListRow>
      )}
    >
      <p className="dc-small rounded-dc-xl bg-dc-warn-bg px-5 py-3 text-dc-ink">Unblock only when the person asks. Mailing an address that marked us as spam again hurts delivery for every club.</p>
      <UnblockConfirm row={act.row} onClose={act.close} />
    </ListScreen>
  );
}

/* ── WT1 WhatsApp templates ───────────────────────────────────────────── */

// Figma: Template 532 / Category 120 / Language 90 / Meta says 120 / Quality 110, 12 apart.
const T_GRID = "grid-cols-[minmax(0,1fr)_120px_90px_120px_110px] gap-3";

function Templates({ blocked }: { blocked: number | null }) {
  const params = useListParams({ pageSize: 50 });
  const list = usePlatformTemplates();
  const refresh = useRefreshTemplates();
  const all = list.data ? problemsFirst(list.data.templates) : undefined;
  const data = localPage(all, () => true, params.offset, params.pageSize);
  const paused = (all ?? []).filter((t) => (t.status ?? "").toUpperCase() === "PAUSED");
  const purpose = (name: string | null | undefined) => list.data?.expected.find((e) => e.name === name)?.purpose || "Its messages";
  const missing = list.data?.missing ?? [];

  return (
    <ListScreen<WhatsAppTemplate>
      title="WhatsApp templates"
      subtitle={
        list.data && !list.data.configured
          ? "WhatsApp isn’t set up on this server."
          : list.data?.error
            ? `Meta didn’t answer: ${list.data.error}`
            : "Message templates Meta has approved for the Platform number"
      }
      actions={
        <DcButton onClick={() => refresh.mutate()} disabled={refresh.isPending || list.data?.configured === false}>
          {refresh.isPending ? "Asking Meta…" : "Ask Meta again"}
        </DcButton>
      }
      views={<Chips view="templates" blocked={blocked} templates={all?.length} />}
      eyebrow={all ? `${num(all.length)} ${all.length === 1 ? "template" : "templates"}` : "Templates"}
      meta="Problems first"
      grid={T_GRID}
      head={["Template", "Category", "Language", "Meta says", "Quality"]}
      query={{ ...list, data }}
      what="WhatsApp templates"
      empty="No templates at Meta yet."
      offset={params.offset}
      page={params.page}
      pageSize={params.pageSize}
      onPage={params.setPage}
      renderRow={(t) => {
        const st = statusOf(t.status);
        const q = t.quality ? t.quality.toUpperCase() : null;
        return (
          <ListRow key={`${t.name}-${t.language}`} grid={T_GRID} className="py-3">
            <span title={t.rejected_reason ?? undefined} className="min-w-0">
              <PersonCell avatar="none" name={t.name ?? "—"} sub={bodyExcerpt(t.body) ?? (t.rejected_reason ? `Rejected: ${t.rejected_reason}` : null)} />
            </span>
            <span className="truncate text-dc-text">{cap(t.category)}</span>
            <span className="truncate text-dc-text">{languageName(t.language)}</span>
            <span className="flex">
              <DcTag tone={st.tone}>{st.label}</DcTag>
            </span>
            <span className="flex">
              {q ? (
                <DcTag tone={QUALITY[q] ?? "neutral"} dot={false}>
                  {QUALITY_WORD[q] ?? cap(q)}
                </DcTag>
              ) : (
                <DcTag tone="neutral" dot={false}>
                  —
                </DcTag>
              )}
            </span>
          </ListRow>
        );
      }}
    >
      {paused.map((t) => (
        <p key={`${t.name}-${t.language}`} className="dc-small rounded-dc-xl bg-dc-warn-bg px-5 py-3 text-dc-ink">
          {t.name} was paused by Meta after people blocked it. {purpose(t.name)} are going by email and app push until a new version is approved.
        </p>
      ))}
      {missing.length ? (
        <p className="dc-small rounded-dc-xl bg-dc-warn-bg px-5 py-3 text-dc-ink">
          {missing.length} template{missing.length === 1 ? "" : "s"} we send aren’t at Meta yet: {missing.map((m) => m.name).join(", ")}
        </p>
      ) : null}
    </ListScreen>
  );
}

export function Delivery() {
  const params = useListParams({ pageSize: 50 });
  const raw = params.param("view");
  const view = raw === "blocked" || raw === "templates" ? raw : "health";
  // Chip counts for the other view: the first page's total, and the templates (one cached read).
  const blocked = useSuppressions({ offset: 0, limit: 50 });
  const templates = usePlatformTemplates();
  useAdminCrumbs(view === "health" ? [{ label: "Outreach" }, { label: "Delivery health" }] : [{ label: "Delivery health", href: "/v2/delivery" }, { label: view === "blocked" ? "Blocked addresses" : "WhatsApp templates" }]);
  if (view === "blocked") return <Blocked templates={templates.data?.templates.length ?? null} />;
  if (view === "templates") return <Templates blocked={blocked.data?.total ?? null} />;
  return <Health />;
}

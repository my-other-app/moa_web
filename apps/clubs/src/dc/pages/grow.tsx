"use client";

/**
 * Club › Grow (Figma F36.1–F36.7): where new people come from — the club's
 * tracking links, discount codes, its website, social accounts and the
 * designs every event starts from.
 *
 * Reads the links overview (club scope), discount codes, the website and its
 * analytics, the club profile's social links, the followers insights and the
 * club-level design layouts. Making or editing a link, the website editor,
 * the social links form and the designer stay on their own pages; codes are
 * made and switched here with the product's code dialog.
 *
 * What the design draws and the product doesn't have: PARITY G155–G160.
 */

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { cn } from "@moa/ui";

import { socialHref } from "@/features/club/schemas";
import { useMyClub } from "@/features/club";
import { thumbnailOf, useLayout, type DesignKind } from "@/features/designer";
import { useFollowersInsights } from "@/features/followers";
import { useLinksOverview, type LinkRow } from "@/features/links";
import { useSite, useSiteAnalytics } from "@/features/site/queries";
import { codeValueText, DiscountCodeDialog, useDiscountCodes, type DiscountCode } from "@/features/ticketing";
import { useToggleDiscountCode } from "@/features/ticketing/queries";

import { useDcPage } from "../shell/dc-shell";
import { V2 } from "../shell/nav";
import { DcSwitch } from "../ui/form";
import { DcButton, DcKpiCard, DcPageHeader, DcPanel, DcPanelHeader, DcTag, type TagTone } from "../ui/primitives";
import { DcErrorState } from "../ui/states";

export type GrowTab = "overview" | "links" | "codes" | "website" | "social" | "templates";
const n = (v: number) => v.toLocaleString("en-IN");
const inr = (v: number) => `₹${Math.round(v).toLocaleString("en-IN")}`;
const day = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short" });
const TH = "dc-eyebrow py-3 pr-3 text-left font-normal text-dc-muted";
const DAYS = 30;
const scope = { kind: "club" } as const;

const LABEL: Record<GrowTab, string> = { overview: "Overview", links: "Links", codes: "Discount codes", website: "Website", social: "Social", templates: "Templates" };
const HREF: Record<GrowTab, string> = { overview: `${V2}/grow`, links: `${V2}/grow/links`, codes: `${V2}/grow/codes`, website: `${V2}/grow/website`, social: `${V2}/grow/social`, templates: `${V2}/grow/templates` };

export function DcGrow({ tab }: { tab: GrowTab }) {
  useDcPage({ crumbs: tab === "overview" ? [{ label: "Grow" }] : [{ label: "Grow", href: `${V2}/grow` }, { label: LABEL[tab] }] });
  const links = useLinksOverview(scope, DAYS);
  const codes = useDiscountCodes();
  const [code, setCode] = React.useState<DiscountCode | "new" | null>(null);
  const site = useSite();

  const counts: Partial<Record<GrowTab, number | undefined>> = { links: links.data?.links.length, codes: codes.data?.length };
  const action =
    tab === "codes" ? (
      <DcButton tone="accent" onClick={() => setCode("new")}>
        New code
      </DcButton>
    ) : tab === "website" ? (
      <>
        {site.data?.published_at ? (
          <a href={site.data.url} target="_blank" rel="noreferrer" className="dc-body-medium inline-flex h-9 items-center rounded-dc-img border border-dc-line bg-dc-bg px-3.5 text-dc-ink hover:border-dc-line-hover hover:bg-dc-subtle">
            Open site
          </a>
        ) : null}
        <DcButton tone="accent" href="/website">
          Edit website
        </DcButton>
      </>
    ) : tab === "social" ? (
      <DcButton tone="accent" href="/profile">
        Edit links
      </DcButton>
    ) : tab === "templates" ? (
      <DcButton tone="accent" href="/templates">
        Open designer
      </DcButton>
    ) : (
      <DcButton tone="accent" href="/links">
        New link
      </DcButton>
    );

  return (
    <div className="flex flex-col gap-6">
      <DcPageHeader title="Grow" subtitle="Where new people come from — links, codes, website, social and designs" actions={action} />
      <nav aria-label="Grow" className="-mt-1 flex flex-wrap gap-2">
        {(Object.keys(LABEL) as GrowTab[]).map((k) => {
          const on = k === tab;
          const c = counts[k];
          return (
            <Link
              key={k}
              href={HREF[k]}
              aria-current={on ? "page" : undefined}
              className={cn("dc-small-medium inline-flex h-8 items-center gap-1.5 rounded-full border px-3 transition-colors", on ? "border-dc-accent-line bg-dc-accent text-dc-on-accent" : "border-dc-line bg-dc-bg text-dc-ink hover:border-dc-line-hover")}
            >
              {LABEL[k]}
              {c != null ? <span className={cn("dc-mono text-[11px]", on ? "opacity-70" : "text-dc-muted")}>{n(c)}</span> : null}
            </Link>
          );
        })}
      </nav>

      {tab === "overview" ? (
        <Overview links={links.data?.links ?? []} clicks={links.data?.totals.clicks} linksLoading={links.isPending} codes={codes.data ?? []} />
      ) : tab === "links" ? (
        links.isError ? <DcErrorState onRetry={() => void links.refetch()} /> : <Links rows={links.data?.links ?? []} loading={links.isPending} />
      ) : tab === "codes" ? (
        codes.isError ? <DcErrorState onRetry={() => void codes.refetch()} /> : <Codes codes={codes.data ?? []} loading={codes.isPending} onOpen={setCode} />
      ) : tab === "website" ? (
        <Website />
      ) : tab === "social" ? (
        <Social />
      ) : (
        <Templates />
      )}

      {code ? <DiscountCodeDialog open onOpenChange={(o) => (o ? null : setCode(null))} code={code === "new" ? null : code} /> : null}
    </div>
  );
}

function Notice({ title, children, tone = "info", action }: { title: string; children: React.ReactNode; tone?: "info" | "warn"; action?: React.ReactNode }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-3 rounded-dc-xl px-4 py-3", tone === "info" ? "bg-dc-link-soft" : "bg-dc-warn-bg")}>
      <span className="min-w-0 flex-1">
        <span className="dc-small-medium block text-dc-ink">{title}</span>
        <span className="dc-caption block text-dc-text">{children}</span>
      </span>
      {action}
    </div>
  );
}

const skeletonRows = (cols: number) =>
  Array.from({ length: 3 }, (_, i) => (
    <tr key={i}>
      <td colSpan={cols} className="px-5 py-3">
        <div className="h-9 animate-pulse rounded-dc bg-dc-sunken" />
      </td>
    </tr>
  ));

/* ── F36.1 Overview ───────────────────────────────────────────────────── */

function Overview({ links, clicks, linksLoading, codes }: { links: LinkRow[]; clicks?: number; linksLoading: boolean; codes: DiscountCode[] }) {
  const insights = useFollowersInsights();
  const visits = useSiteAnalytics(DAYS, true);
  const used = codes.reduce((s, c) => s + c.uses, 0);
  const off = codes.reduce((s, c) => s + c.discount_total, 0);
  const active = codes.filter((c) => c.status === "active");
  const top = [...links].sort((a, b) => b.conversions - a.conversions).slice(0, 5);
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DcKpiCard compact label="Link clicks" value={clicks != null ? n(clicks) : "—"} caption={`last ${DAYS} days`} />
        <DcKpiCard compact label="Code uses" value={n(used)} caption={off ? `${inr(off)} in discounts` : "no discounts given yet"} />
        <DcKpiCard compact label="Website visits" value={visits.data ? n(visits.data.visits) : "—"} caption={visits.data ? `last ${DAYS} days` : "site not published or not tracked"} />
        <DcKpiCard compact label="New followers" value={insights.data ? n(insights.data.new) : "—"} caption="last 30 days" />
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <DcPanel className="self-start">
          <DcPanelHeader eyebrow="Top links" meta="by sign-ups" action="All links" href={HREF.links} />
          <table className="w-full table-fixed border-collapse">
            <thead className="bg-dc-sunken">
              <tr>
                <th className={cn(TH, "pl-5")}>Link</th>
                <th className={cn(TH, "w-[90px] text-right")}>Clicks</th>
                <th className={cn(TH, "w-[90px] pr-5 text-right")}>Sign-ups</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dc-line">
              {linksLoading
                ? skeletonRows(3)
                : top.map((l) => (
                    <tr key={l.id}>
                      <td className="py-3 pr-3 pl-5">
                        <span className="dc-small-medium block truncate text-dc-ink">{l.name}</span>
                        <span className="dc-caption block truncate text-dc-text">{l.url.replace(/^https?:\/\//, "")}</span>
                      </td>
                      <td className="dc-mono py-3 pr-3 text-right text-[12px] text-dc-text">{n(l.clicks)}</td>
                      <td className="dc-mono py-3 pr-5 text-right text-[13px] text-dc-ink">{n(l.conversions)}</td>
                    </tr>
                  ))}
            </tbody>
          </table>
          {!linksLoading && !top.length ? <p className="dc-small px-5 py-6 text-center text-dc-text">No club links yet.</p> : null}
        </DcPanel>
        <div className="flex flex-col gap-4">
          <DcPanel>
            <DcPanelHeader eyebrow="Discount codes" meta={`${active.length} active`} action="All codes" href={HREF.codes} />
            <ul className="divide-y divide-dc-line">
              {active.slice(0, 3).map((c) => (
                <li key={c.id} className="flex items-center gap-3 px-5 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="dc-mono block truncate text-[13px] text-dc-ink">{c.code}</span>
                    <span className="dc-caption block truncate text-dc-text">{[c.event_name ?? "Club-wide", codeValueText(c)].join(" · ")}</span>
                  </span>
                  <span className="dc-small shrink-0 text-dc-text">{n(c.uses)} uses</span>
                </li>
              ))}
              {!active.length ? <li className="dc-small px-5 py-4 text-dc-text">No active codes.</li> : null}
            </ul>
          </DcPanel>
          <SocialPanel compact />
        </div>
      </div>
    </>
  );
}

/* ── F36.2 Links ──────────────────────────────────────────────────────── */

function Links({ rows, loading }: { rows: LinkRow[]; loading: boolean }) {
  return (
    <>
      <Notice title="Club links point at the club or any event">Each event also has its own links under Promotion › Links. Making a link, its QR and its full numbers are on the links page.</Notice>
      <DcPanel>
        <DcPanelHeader eyebrow="Links" meta={`last ${DAYS} days · opened → signed up`} />
        <table className="w-full table-fixed border-collapse">
          <thead className="bg-dc-sunken max-md:hidden">
            <tr>
              <th className={cn(TH, "pl-5")}>Link</th>
              <th className={cn(TH, "w-[26%] max-lg:hidden")}>Points to</th>
              <th className={cn(TH, "w-[90px] text-right")}>Opened</th>
              <th className={cn(TH, "w-[100px] text-right")}>Signed up</th>
              <th className={cn(TH, "w-[90px] pr-5 text-right max-lg:hidden")}>Then</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-dc-line">
            {loading
              ? skeletonRows(5)
              : rows.map((l) => (
                  <tr key={l.id} className="hover:bg-dc-subtle">
                    <td className="py-3 pr-3 pl-5">
                      <Link href="/links" className="block min-w-0">
                        <span className="dc-small-medium block truncate text-dc-ink">{l.name}</span>
                        <span className="dc-caption block truncate text-dc-text">{l.url.replace(/^https?:\/\//, "")}</span>
                      </Link>
                    </td>
                    <td className="dc-small truncate py-3 pr-3 text-dc-text max-lg:hidden">{l.target.kind === "club" ? "Club page" : l.target.kind === "website" ? "Club website" : l.target.name}</td>
                    <td className="dc-mono py-3 pr-3 text-right text-[12px] text-dc-text max-md:hidden">{n(l.clicks)}</td>
                    <td className="dc-mono py-3 pr-3 text-right text-[12px] text-dc-text max-md:hidden">
                      {n(l.conversions)} <span className="text-dc-muted">{l.conversion_noun}</span>
                    </td>
                    <td className="dc-mono py-3 pr-5 text-right text-[13px] text-dc-ink max-lg:hidden">
                      {n(l.second)} <span className="text-[11px] text-dc-muted">{l.second_noun}</span>
                    </td>
                  </tr>
                ))}
          </tbody>
        </table>
        {!loading && !rows.length ? <p className="dc-small px-5 py-8 text-center text-dc-text">No club links yet. Make one for each place you share the club — a WhatsApp group, a college notice board, a LinkedIn post.</p> : null}
      </DcPanel>
    </>
  );
}

/* ── F36.3 Discount codes ─────────────────────────────────────────────── */

const STATUS: Record<DiscountCode["status"], [string, TagTone]> = { active: ["On", "good"], scheduled: ["Starts later", "info"], expired: ["Ended", "neutral"], used_up: ["Used up", "warn"], inactive: ["Off", "neutral"] };

function Codes({ codes, loading, onOpen }: { codes: DiscountCode[]; loading: boolean; onOpen: (c: DiscountCode) => void }) {
  const toggle = useToggleDiscountCode();
  const uses = codes.reduce((s, c) => s + c.uses, 0);
  const off = codes.reduce((s, c) => s + c.discount_total, 0);
  return (
    <>
      <Notice title="Each event lists the codes that apply to it">Tickets & pricing shows its own codes and club-wide ones, tagged “Club-wide”.</Notice>
      <DcPanel>
        <DcPanelHeader eyebrow="Codes" meta={`${n(uses)} uses · ${inr(off)} off in all`} />
        <table className="w-full table-fixed border-collapse">
          <thead className="bg-dc-sunken max-md:hidden">
            <tr>
              <th className={cn(TH, "w-[170px] pl-5")}>Code</th>
              <th className={cn(TH, "w-[20%] max-lg:hidden")}>For</th>
              <th className={TH}>Discount</th>
              <th className={cn(TH, "w-[120px]")}>Uses</th>
              <th className={cn(TH, "w-[110px] max-lg:hidden")}>Ends</th>
              <th className={cn(TH, "w-[110px] pr-5")}>On</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-dc-line">
            {loading
              ? skeletonRows(6)
              : codes.map((c) => {
                  const [label, tone] = STATUS[c.status];
                  return (
                    <tr key={c.id} className="cursor-pointer hover:bg-dc-subtle" onClick={() => onOpen(c)}>
                      <td className="dc-mono truncate py-3 pr-3 pl-5 text-[13px] text-dc-ink">{c.code}</td>
                      <td className="py-3 pr-3 max-lg:hidden">
                        <DcTag tone="neutral" dot={false} size="sm" className="max-w-full truncate">
                          {c.event_name ?? "Club-wide"}
                        </DcTag>
                      </td>
                      <td className="dc-small truncate py-3 pr-3 text-dc-text">{codeValueText(c)}</td>
                      <td className="dc-mono py-3 pr-3 text-[12px] text-dc-text max-md:hidden">
                        {c.max_uses ? `${n(c.uses)} of ${n(c.max_uses)}` : n(c.uses)}
                        {c.per_person_limit ? ` · ${c.per_person_limit} each` : ""}
                      </td>
                      <td className="dc-small py-3 pr-3 text-dc-text max-lg:hidden">{c.ends_at ? day.format(new Date(c.ends_at)) : "—"}</td>
                      <td className="py-3 pr-5" onClick={(e) => e.stopPropagation()}>
                        <span className="flex items-center gap-2">
                          <DcSwitch on={c.is_active} disabled={toggle.isPending} onChange={(v) => toggle.mutate({ id: c.id, active: v })} label={`${c.code} on`} />
                          {c.is_active && c.status !== "active" ? (
                            <DcTag tone={tone} size="sm" className="max-xl:hidden">
                              {label}
                            </DcTag>
                          ) : null}
                        </span>
                      </td>
                    </tr>
                  );
                })}
          </tbody>
        </table>
        {!loading && !codes.length ? <p className="dc-small px-5 py-8 text-center text-dc-text">No codes yet. A code takes money or a share off — for one event or every event.</p> : null}
      </DcPanel>
    </>
  );
}

/* ── F36.5 Website ────────────────────────────────────────────────────── */

function Website() {
  const site = useSite();
  const visits = useSiteAnalytics(DAYS, Boolean(site.data?.published_at));
  const s = site.data;
  if (site.isError) return <DcErrorState onRetry={() => void site.refetch()} />;
  if (!s) return <div className="h-64 animate-pulse rounded-dc-xl bg-dc-sunken" />;
  const v = visits.data;
  const headline = s.headline ?? s.default_headline;
  return (
    <>
      {!s.published_at ? (
        <Notice tone="warn" title="The website isn’t published yet" action={<DcButton size="sm" href="/website">Set it up</DcButton>}>
          Pick a template and publish — it lives at {s.url.replace(/^https?:\/\//, "")}.
        </Notice>
      ) : s.stale ? (
        <Notice tone="warn" title="You have changes not published" action={<DcButton size="sm" href="/website">Review and publish</DcButton>}>
          The site still shows what you last published.
        </Notice>
      ) : null}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <DcPanel className="self-start">
          <DcPanelHeader eyebrow="The site" />
          <dl className="divide-y divide-dc-line">
            {[
              ["Address", s.url.replace(/^https?:\/\//, "")],
              ["Template", s.templates.find((t) => t.key === s.template)?.name ?? s.template],
              ["Published", s.published_at ? day.format(new Date(s.published_at)) : "Not yet"],
              ["Short link", s.tracking?.short_url?.replace(/^https?:\/\//, "") ?? "Made when published"],
            ].map(([k, val]) => (
              <div key={k} className="flex items-center justify-between gap-4 px-5 py-3">
                <dt className="dc-small text-dc-text">{k}</dt>
                <dd className="dc-small-medium truncate text-dc-ink">{val}</dd>
              </div>
            ))}
          </dl>
        </DcPanel>
        <DcPanel>
          <DcPanelHeader eyebrow="Preview" meta={v ? `${n(v.visits)} visits last ${DAYS} days` : undefined} />
          <div className="flex flex-col gap-3 p-5">
            <div className="flex flex-col gap-3 rounded-dc-lg bg-dc-hero px-5 py-5 text-dc-on-dark">
              <p className="dc-eyebrow opacity-70">{s.slug}</p>
              <p className="dc-title-m">{headline}</p>
              {s.subline ?? s.default_subline ? <p className="dc-small opacity-80">{s.subline ?? s.default_subline}</p> : null}
            </div>
            {v ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  ["Visitors", v.visitors],
                  ["Signed up", v.signups],
                  ["Came", v.came],
                  ["Followed", v.follows],
                ].map(([k, val]) => (
                  <div key={k} className="rounded-dc-lg border border-dc-line px-3 py-2">
                    <p className="dc-eyebrow text-dc-muted">{k}</p>
                    <p className="dc-title-m text-dc-ink">{n(Number(val))}</p>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </DcPanel>
      </div>
    </>
  );
}

/* ── F36.6 Social ─────────────────────────────────────────────────────── */

const SOCIALS = [
  { key: "instagram", label: "Instagram" },
  { key: "linkedin", label: "LinkedIn" },
  { key: "youtube", label: "YouTube" },
  { key: "website", label: "Website" },
] as const;

function SocialPanel({ compact }: { compact?: boolean }) {
  const club = useMyClub();
  const site = useSite();
  const socials = (club.data?.socials ?? {}) as Record<string, string | null | undefined>;
  return (
    <DcPanel>
      <DcPanelHeader eyebrow={compact ? "Social and website" : "Club accounts"} meta={compact ? undefined : "shown on your club page and every event page"} action={compact ? "Edit" : undefined} href={compact ? HREF.social : undefined} />
      <ul className="divide-y divide-dc-line">
        {SOCIALS.map((s) => {
          const v = socials[s.key]?.trim();
          return (
            <li key={s.key} className="flex items-center justify-between gap-3 px-5 py-3">
              <span className="min-w-0">
                <span className="dc-small-medium block text-dc-ink">{s.label}</span>
                {v ? (
                  <a href={s.key === "youtube" ? (/^https?:/.test(v) ? v : `https://${v}`) : socialHref(s.key, v)} target="_blank" rel="noreferrer" className="dc-caption block truncate text-dc-text hover:underline">
                    {v.replace(/^https?:\/\/(www\.)?/, "")}
                  </a>
                ) : (
                  <span className="dc-caption block text-dc-muted">Not added</span>
                )}
              </span>
              {v ? (
                <DcTag tone="good" size="sm">
                  Shown
                </DcTag>
              ) : (
                <DcButton size="sm" href="/profile">
                  Add
                </DcButton>
              )}
            </li>
          );
        })}
        {compact ? (
          <li className="flex items-center justify-between gap-3 px-5 py-3">
            <span className="min-w-0">
              <span className="dc-small-medium block text-dc-ink">Club website</span>
              <span className="dc-caption block truncate text-dc-text">{site.data ? site.data.url.replace(/^https?:\/\//, "") : "—"}</span>
            </span>
            <DcTag tone={site.data?.published_at ? "good" : "neutral"} size="sm">
              {site.data?.published_at ? "Live" : "Not published"}
            </DcTag>
          </li>
        ) : null}
      </ul>
    </DcPanel>
  );
}

function Social() {
  return (
    <>
      <Notice title="Posting for you is per event">Each event’s Promotion › Posts & share kit has the text and posters ready, and posts to connected accounts where your plan has it.</Notice>
      <SocialPanel />
    </>
  );
}

/* ── F36.7 Templates ──────────────────────────────────────────────────── */

const KINDS: { kind: Exclude<DesignKind, "poster">; label: string }[] = [
  { kind: "ticket", label: "Ticket" },
  { kind: "badge", label: "ID card" },
  { kind: "certificate", label: "Certificate" },
  { kind: "agenda", label: "Programme" },
];

function Templates() {
  return (
    <>
      <Notice title="New events start from these">Every event uses the club’s ticket, ID card, certificate and programme until it saves its own copy.</Notice>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {KINDS.map((k) => (
          <DesignCard key={k.kind} {...k} />
        ))}
      </div>
    </>
  );
}

function DesignCard({ kind, label }: { kind: Exclude<DesignKind, "poster">; label: string }) {
  const layout = useLayout(scope, kind, "event_default");
  const l = layout.data;
  const choice = l ? (l.active === "preset" ? (l.preset ?? l.presetDefault) : null) : null;
  const info = choice ? l?.catalogue.find((c) => c.id === choice.id) : undefined;
  const thumb = info ? thumbnailOf(info) : null;
  const href = `/templates?kind=${kind}`;
  return (
    <DcPanel className="gap-3 p-3">
      <Link href={href} className="relative grid aspect-[4/3] place-items-center overflow-hidden rounded-dc-lg bg-dc-sunken" aria-label={`Edit the ${label.toLowerCase()}`}>
        {thumb ? <Image src={thumb} alt="" fill sizes="280px" className="object-contain p-3" unoptimized /> : <span className="dc-eyebrow text-dc-muted">{label}</span>}
      </Link>
      <div className="flex flex-col gap-1 px-1">
        <p className="dc-small-medium text-dc-ink">{label}</p>
        <p className="dc-caption text-dc-text">{l ? (info ? info.name : l.fromStarter ? "Starter · not saved yet" : "Custom design") : "…"}</p>
      </div>
      <div className="flex items-center justify-between gap-2 px-1 pb-1">
        {l ? (
          <DcTag tone={l.fromStarter ? "warn" : "good"} size="sm">
            {l.fromStarter ? "Starter" : `Club design${l.version > 0 ? ` · v${l.version}` : ""}`}
          </DcTag>
        ) : (
          <span />
        )}
        <DcButton size="sm" href={href}>
          Edit
        </DcButton>
      </div>
    </DcPanel>
  );
}

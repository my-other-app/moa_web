"use client";

/**
 * Club › People (Figma F33.1–F33.5): followers, speakers, partners and past
 * guests under one header, a chip per list.
 *
 * - Followers (F33.1): the followers list and insights APIs; a row opens the
 *   follower's profile in a drawer (the design has no follower view, so it
 *   borrows F33.3's drawer).
 * - Speakers (F33.2, F33.3): the club's speaker book; the drawer keeps the
 *   club's own contact and notes and copies the profile onto upcoming events.
 * - Partners (F33.4): the club's partners on its public page (name, role,
 *   since, logo).
 * - Past guests (F33.5): the contacts closeouts kept, by event.
 *
 * What the design draws and the product doesn't have is in PARITY G141–G145.
 */

import * as React from "react";
import Link from "next/link";
import { DownloadIcon, MoreHorizontalIcon } from "lucide-react";
import { fetchExport, pickImage, saveBlob } from "@moa/app-kit";
import {
  cn,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  toast,
} from "@moa/ui";

import { useAccess } from "@/features/access";
import { useCreatePartner, useDeletePartner, useMyClub, useUpdatePartner, useUpdatePartnerLogo } from "@/features/club";
import type { ClubPartner } from "@/features/club/schemas";
import { contactsExportUrl, useContacts } from "@/features/contacts";
import { useFollowerProfile, useFollowersInsights, useFollowersList } from "@/features/followers";
import { followersExportUrl } from "@/features/followers/api";
import { clubSpeakersExportUrl, useClubSpeaker, useClubSpeakers } from "@/features/speakers";
import { useApplyToUpcoming, useSaveContact } from "@/features/speakers/queries";
import { needsConsent } from "@/features/speakers/schemas";
import { clubPublicUrl } from "@/lib/public-site";

import { useDcPage } from "../shell/dc-shell";
import { V2 } from "../shell/nav";
import { DcField, dcInput } from "../ui/form";
import { DcAvatar, DcButton, DcKpiCard, DcPageHeader, DcPanel, DcPanelHeader, DcTag } from "../ui/primitives";
import { DcErrorState } from "../ui/states";

export type PeopleTab = "followers" | "speakers" | "partners" | "past";
const PAGE = 25;
const n = (v: number) => v.toLocaleString("en-IN");
const dayFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" });
const yearFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });
const monthFmt = new Intl.DateTimeFormat("en-IN", { month: "short", year: "numeric" });
/** "14 Dec" this year, "12 Oct 2025" before. */
const when = (iso?: string | null) => {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.getFullYear() === new Date().getFullYear() ? dayFmt.format(d) : yearFmt.format(d);
};
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "?";

const SOURCE: Record<string, string> = { app: "The app", web: "Website", website: "Club website", event: "Event page", poster: "Guest poster", share: "Shared link", link: "Tracking link", whatsapp: "WhatsApp", instagram: "Instagram", registration: "Signing up" };
const sourceLabel = (s?: string | null) => (s ? (SOURCE[s.toLowerCase()] ?? s.charAt(0).toUpperCase() + s.slice(1)) : "—");

const TH = "dc-eyebrow py-3 pr-3 text-left font-normal text-dc-muted";

/* ── The page ─────────────────────────────────────────────────────────── */

export function DcPeople({ tab }: { tab: PeopleTab }) {
  const label = { followers: "Followers", speakers: "Speakers", partners: "Partners", past: "Past guests" }[tab];
  useDcPage({ crumbs: tab === "followers" ? [{ label: "People" }] : [{ label: "People", href: `${V2}/people` }, { label }] });
  const { can } = useAccess();
  const club = useMyClub();
  const insights = useFollowersInsights();
  const speakers = useClubSpeakers("", 1, PAGE);
  const past = useContacts({}, 1, 8, Boolean(can.contacts));
  const [adding, setAdding] = React.useState(false);

  const chips: { key: PeopleTab; label: string; count?: number | null; href: string }[] = [
    { key: "followers", label: "Followers", count: insights.data?.total, href: `${V2}/people` },
    { key: "speakers", label: "Speakers", count: speakers.data?.total, href: `${V2}/people/speakers` },
    { key: "partners", label: "Partners", count: club.data?.partners.length, href: `${V2}/people/partners` },
    ...(can.contacts ? [{ key: "past" as const, label: "Past guests", count: past.data?.total, href: `${V2}/people/past` }] : []),
  ];

  const copyFollow = async () => {
    const slug = club.data?.slug;
    if (!slug) return;
    try {
      await navigator.clipboard.writeText(clubPublicUrl(slug));
      toast.success("Follow link copied");
    } catch {
      toast.error("Couldn’t copy — the link is " + clubPublicUrl(slug));
    }
  };

  const action =
    tab === "followers" ? (
      <DcButton tone="accent" disabled={!club.data?.slug} onClick={() => void copyFollow()}>
        Share follow link
      </DcButton>
    ) : tab === "partners" && can.club_profile ? (
      <DcButton tone="accent" onClick={() => setAdding(true)}>
        Add partner
      </DcButton>
    ) : null;

  return (
    <div className="flex flex-col gap-6">
      <DcPageHeader
        title="People"
        subtitle="Everyone connected to the club — followers, speakers, partners and past guests"
        actions={
          <>
            {can.exports ? <ExportButton tab={tab} /> : null}
            {action}
          </>
        }
      />
      <nav aria-label="People" className="-mt-1 flex flex-wrap gap-2">
        {chips.map((c) => {
          const on = c.key === tab;
          return (
            <Link
              key={c.key}
              href={c.href}
              aria-current={on ? "page" : undefined}
              className={cn("dc-small-medium inline-flex h-8 items-center gap-1.5 rounded-full border px-3 transition-colors", on ? "border-dc-accent-line bg-dc-accent text-dc-on-accent" : "border-dc-line bg-dc-bg text-dc-ink hover:border-dc-line-hover")}
            >
              {c.label}
              {c.count != null ? <span className={cn("dc-mono text-[11px]", on ? "opacity-70" : "text-dc-muted")}>{n(c.count)}</span> : null}
            </Link>
          );
        })}
      </nav>
      {tab === "followers" ? <Followers /> : tab === "speakers" ? <Speakers /> : tab === "partners" ? <Partners adding={adding} onAdded={() => setAdding(false)} /> : <PastGuests />}
    </div>
  );
}

function ExportButton({ tab }: { tab: PeopleTab }) {
  const [busy, setBusy] = React.useState(false);
  if (tab === "partners") return null;
  const url = tab === "followers" ? followersExportUrl("all") : tab === "speakers" ? clubSpeakersExportUrl("") : contactsExportUrl({});
  const go = async () => {
    setBusy(true);
    try {
      const file = await fetchExport(url, "xlsx", tab === "past" ? "past-guests" : tab);
      saveBlob(file.blob, file.filename);
    } catch (error) {
      toast.error(error instanceof Error && error.message ? error.message : "Export failed");
    } finally {
      setBusy(false);
    }
  };
  return (
    <DcButton icon={DownloadIcon} disabled={busy} onClick={() => void go()}>
      {busy ? "Exporting…" : "Export"}
    </DcButton>
  );
}

function Notice({ tone = "info", title, children }: { tone?: "info" | "neutral"; title: string; children: React.ReactNode }) {
  return (
    <div className={cn("rounded-dc-xl px-4 py-3", tone === "info" ? "bg-dc-link-soft" : "bg-dc-sunken")}>
      <p className="dc-small-medium text-dc-ink">{title}</p>
      <p className="dc-caption text-dc-text">{children}</p>
    </div>
  );
}

function Rows({ cols, loading, children }: { cols: number; loading: boolean; children: React.ReactNode }) {
  return (
    <tbody className="divide-y divide-dc-line">
      {loading
        ? Array.from({ length: 4 }, (_, i) => (
            <tr key={i}>
              <td colSpan={cols} className="px-5 py-3">
                <div className="h-9 animate-pulse rounded-dc bg-dc-sunken" />
              </td>
            </tr>
          ))
        : children}
    </tbody>
  );
}

function Pager({ page, total, onPage }: { page: number; total: number; onPage: (p: number) => void }) {
  if (total <= PAGE) return null;
  const pages = Math.ceil(total / PAGE);
  return (
    <footer className="flex items-center gap-3 border-t border-dc-line px-5 py-3">
      <span className="dc-mono flex-1 text-[12px] text-dc-muted">
        {n((page - 1) * PAGE + 1)}–{n(Math.min(page * PAGE, total))} of {n(total)}
      </span>
      <DcButton size="sm" aria-label="Previous page" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        ←
      </DcButton>
      <DcButton size="sm" aria-label="Next page" disabled={page >= pages} onClick={() => onPage(page + 1)}>
        →
      </DcButton>
    </footer>
  );
}

function RowMenu({ items }: { items: { label: string; onSelect: () => void; bad?: boolean }[] }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="grid size-8 place-items-center rounded-dc-img text-dc-text hover:bg-dc-subtle" aria-label="More">
        <MoreHorizontalIcon className="size-4" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="dc border-dc-line bg-dc-bg text-dc-ink">
        {items.map((i) => (
          <DropdownMenuItem key={i.label} onSelect={i.onSelect} className={cn("dc-small", i.bad && "text-dc-bad-ink")}>
            {i.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/* ── F33.1 Followers ──────────────────────────────────────────────────── */

function Followers() {
  const [page, setPage] = React.useState(1);
  const [open, setOpen] = React.useState<number | null>(null);
  const insights = useFollowersInsights();
  const list = useFollowersList({ segment: "all", sort: "newest", offset: (page - 1) * PAGE, limit: PAGE });
  const i = insights.data;
  const top = i?.sources.slice().sort((a, b) => b.count - a.count)[0];
  const sourced = i?.sources.reduce((s, x) => s + x.count, 0) ?? 0;
  if (list.isError) return <DcErrorState onRetry={() => void list.refetch()} />;
  return (
    <>
      <div className="grid gap-4 md:grid-cols-3">
        <DcKpiCard compact label="Followers" value={i ? n(i.total) : "—"} caption={i ? `+${n(i.new)} in the last 30 days` : " "} />
        <DcKpiCard compact label="Came to an event" value={i && i.total ? `${Math.round((i.came / i.total) * 100)}%` : "—"} caption={i ? `${n(i.came)} of them` : " "} />
        <DcKpiCard compact label="Top source" value={top ? sourceLabel(top.name) : "—"} caption={top && sourced ? `${Math.round((top.count / sourced) * 100)}% of followers` : "Where people followed from"} />
      </div>
      <Notice tone="neutral" title="Past guests are kept only when you keep them">
        Guests who don’t follow the club leave with each event’s guest list unless you keep them — see Closeout › Guest data.
      </Notice>
      <DcPanel>
        <DcPanelHeader eyebrow="Followers" meta="newest first" />
        <table className="w-full table-fixed border-collapse">
          <thead className="bg-dc-sunken max-md:hidden">
            <tr>
              <th className={cn(TH, "pl-5")}>Name</th>
              <th className={cn(TH, "w-[140px]")}>Followed</th>
              <th className={cn(TH, "w-[80px] text-right")}>Events</th>
              <th className={cn(TH, "w-[170px] pl-4 max-lg:hidden")}>Came from</th>
              <th className="w-12" aria-label="Actions" />
            </tr>
          </thead>
          <Rows cols={5} loading={list.isPending}>
            {(list.data?.items ?? []).map((f) => (
              <tr key={f.user.id} className="cursor-pointer hover:bg-dc-subtle" onClick={() => setOpen(f.user.id)}>
                <td className="py-3 pr-3 pl-5">
                  <p className="dc-small-medium truncate text-dc-ink">{f.user.full_name}</p>
                  <p className="dc-caption truncate text-dc-text">{[f.org, f.user.username ? `@${f.user.username}` : null].filter(Boolean).join(" · ") || "—"}<span className="md:hidden"> · followed {when(f.followed_at)}</span></p>
                </td>
                <td className="dc-mono py-3 pr-3 text-[12px] text-dc-text max-md:hidden">{when(f.followed_at)}</td>
                <td className="dc-mono py-3 pr-3 text-right text-[12px] text-dc-ink max-md:hidden">{f.attended}</td>
                <td className="dc-small py-3 pr-3 pl-4 text-dc-text max-lg:hidden">{sourceLabel(f.source)}</td>
                <td className="py-3 pr-3" onClick={(e) => e.stopPropagation()}>
                  <RowMenu items={[{ label: "Open profile", onSelect: () => setOpen(f.user.id) }]} />
                </td>
              </tr>
            ))}
          </Rows>
        </table>
        {list.isSuccess && !list.data.items.length ? <p className="dc-small px-5 py-8 text-center text-dc-text">No followers yet — share the follow link to start.</p> : null}
        <Pager page={page} total={list.data?.total ?? 0} onPage={setPage} />
      </DcPanel>
      {open !== null ? <FollowerSheet userId={open} onClose={() => setOpen(null)} /> : null}
    </>
  );
}

function FollowerSheet({ userId, onClose }: { userId: number; onClose: () => void }) {
  const club = useMyClub();
  const p = useFollowerProfile(club.data?.id, userId);
  const f = p.data;
  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="dc flex w-full flex-col gap-0 border-dc-line bg-dc-bg p-0 text-dc-ink sm:max-w-[470px]">
        <SheetHeader className="gap-1 border-b border-dc-line px-6 py-5 pr-12">
          <SheetTitle className="dc-title-m text-dc-ink">{f?.user.full_name ?? "Follower"}</SheetTitle>
          <SheetDescription className="dc-small text-dc-text">{f ? [f.user.org, `followed ${when(f.followed_at)}`].filter(Boolean).join(" · ") : "Loading…"}</SheetDescription>
        </SheetHeader>
        {f ? (
          <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-5">
            <div className="grid grid-cols-3 gap-3">
              {[
                ["Signed up", f.totals.registrations],
                ["Came", f.totals.attended],
                ["Paid", f.totals.paid],
              ].map(([k, v]) => (
                <div key={k} className="rounded-dc-lg border border-dc-line px-3 py-2">
                  <p className="dc-eyebrow text-dc-muted">{k}</p>
                  <p className="dc-title-m text-dc-ink">{v}</p>
                </div>
              ))}
            </div>
            {f.contact.email || f.contact.phone ? (
              <div className="flex flex-col gap-0.5">
                <p className="dc-small-medium text-dc-ink">Contact</p>
                <p className="dc-small text-dc-text">{[f.contact.email, f.contact.phone].filter(Boolean).join(" · ")}</p>
              </div>
            ) : null}
            {f.user.interests.length ? <p className="dc-caption text-dc-text">Into {f.user.interests.join(", ")}</p> : null}
            <ul className="overflow-hidden rounded-dc-lg border border-dc-line">
              {f.events.length ? (
                f.events.map((e) => (
                  <li key={e.event_id} className="flex items-center justify-between gap-3 border-b border-dc-line px-4 py-3 last:border-b-0">
                    <Link href={`${V2}/events/${e.event_id}`} className="min-w-0">
                      <p className="dc-small-medium truncate text-dc-ink hover:underline">{e.name}</p>
                      <p className="dc-caption text-dc-text">{when(e.starts_at)}{e.paid ? ` · paid ₹${n(e.paid_amount)}` : ""}</p>
                    </Link>
                    <DcTag tone={e.attended ? "good" : "neutral"} size="sm">
                      {e.attended ? "Came" : "Signed up"}
                    </DcTag>
                  </li>
                ))
              ) : (
                <li className="dc-small px-4 py-3 text-dc-text">Hasn’t signed up for an event yet.</li>
              )}
            </ul>
          </div>
        ) : (
          <div className="m-6 h-48 animate-pulse rounded-dc-lg bg-dc-sunken" />
        )}
      </SheetContent>
    </Sheet>
  );
}

/* ── F33.2 / F33.3 Speakers ───────────────────────────────────────────── */

function Speakers() {
  const [page, setPage] = React.useState(1);
  const [open, setOpen] = React.useState<number | null>(null);
  const list = useClubSpeakers("", page, PAGE);
  if (list.data === null) return <Notice title="Speakers aren’t on this server yet">Your speakers list arrives with the next update.</Notice>;
  if (list.isError) return <DcErrorState onRetry={() => void list.refetch()} />;
  return (
    <>
      <Notice title="Speakers keep their own profile">They can update their photo, bio and links themselves. You copy those onto upcoming events when you choose — past events stay as they were.</Notice>
      <DcPanel>
        <DcPanelHeader eyebrow="Speakers" meta={list.data ? `${n(list.data.total)} · most recent first` : undefined} />
        <table className="w-full table-fixed border-collapse">
          <thead className="bg-dc-sunken max-md:hidden">
            <tr>
              <th className={cn(TH, "pl-5")}>Speaker</th>
              <th className={cn(TH, "w-[70px] text-right")}>Events</th>
              <th className={cn(TH, "w-[240px] pl-4 max-lg:hidden")}>Last spoke</th>
              <th className={cn(TH, "w-[170px]")}>Contact</th>
              <th className="w-12" aria-label="Actions" />
            </tr>
          </thead>
          <Rows cols={5} loading={list.isPending}>
            {(list.data?.items ?? []).map((s) => {
              const has = Boolean(s.contact?.email || s.contact?.phone);
              const photo = s.photo?.thumbnail ?? s.photo?.medium;
              return (
                <tr key={s.profile_id} className="cursor-pointer hover:bg-dc-subtle" onClick={() => setOpen(s.profile_id)}>
                  <td className="py-3 pr-3 pl-5">
                    <span className="flex min-w-0 items-center gap-3">
                      {photo ? (
                        // eslint-disable-next-line @next/next/no-img-element -- the API's own small photo
                        <img src={photo} alt="" className="size-8 shrink-0 rounded-full object-cover" />
                      ) : (
                        <DcAvatar text={initials(s.name)} />
                      )}
                      <span className="min-w-0">
                        <span className="dc-small-medium block truncate text-dc-ink">{s.name}</span>
                        <span className="dc-caption block truncate text-dc-text">{s.headline ?? "No headline"}</span>
                      </span>
                    </span>
                  </td>
                  <td className="dc-mono py-3 pr-3 text-right text-[12px] text-dc-ink max-md:hidden">{s.talks_count}</td>
                  <td className="dc-small truncate py-3 pr-3 pl-4 text-dc-text max-lg:hidden">{s.last_talk ? `${s.last_talk.event_name}${s.last_talk.date ? ` · ${dayFmt.format(new Date(s.last_talk.date))}` : ""}` : "—"}</td>
                  <td className="py-3 pr-3 max-md:hidden">
                    <DcTag tone={has ? "good" : "warn"} size="sm">
                      {has ? "On file" : "No contact"}
                    </DcTag>
                  </td>
                  <td className="py-3 pr-3" onClick={(e) => e.stopPropagation()}>
                    <RowMenu items={[{ label: "Open profile", onSelect: () => setOpen(s.profile_id) }]} />
                  </td>
                </tr>
              );
            })}
          </Rows>
        </table>
        {list.isSuccess && !list.data?.items.length ? <p className="dc-small px-5 py-8 text-center text-dc-text">No speakers yet. They join this list when you add them to an event’s agenda.</p> : null}
        <Pager page={page} total={list.data?.total ?? 0} onPage={setPage} />
      </DcPanel>
      {open !== null ? <SpeakerSheet profileId={open} onClose={() => setOpen(null)} /> : null}
    </>
  );
}

function SpeakerSheet({ profileId, onClose }: { profileId: number; onClose: () => void }) {
  const s = useClubSpeaker(profileId).data;
  const save = useSaveContact(profileId);
  const apply = useApplyToUpcoming(profileId);
  const [email, setEmail] = React.useState<string | null>(null);
  const [phone, setPhone] = React.useState<string | null>(null);
  const [notes, setNotes] = React.useState<string | null>(null);
  const [consent, setConsent] = React.useState(false);
  const saved = s?.contact ?? null;
  const e = email ?? saved?.email ?? "";
  const p = phone ?? saved?.phone ?? "";
  const nt = notes ?? saved?.notes ?? "";
  const ask = s ? needsConsent(saved, { email: e, phone: p }) : false;
  const dirty = email !== null || phone !== null || notes !== null;
  const first = s?.name.split(/\s+/)[0] ?? "them";
  return (
    <Sheet open onOpenChange={(o) => !o && !save.isPending && onClose()}>
      <SheetContent side="right" className="dc flex w-full flex-col gap-0 border-dc-line bg-dc-bg p-0 text-dc-ink sm:max-w-[480px]">
        <SheetHeader className="gap-1 border-b border-dc-line px-6 py-5 pr-12">
          <SheetTitle className="dc-title-m text-dc-ink">{s?.name ?? "Speaker"}</SheetTitle>
          <SheetDescription className="dc-small text-dc-text">{s ? [s.headline, `spoke at ${s.talks.length} event${s.talks.length === 1 ? "" : "s"}`].filter(Boolean).join(" · ") : "Loading…"}</SheetDescription>
        </SheetHeader>
        {s ? (
          <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-5">
            {!saved?.email && !saved?.phone ? (
              <div className="rounded-dc-lg bg-dc-warn-bg px-4 py-3">
                <p className="dc-small-medium text-dc-ink">No way to reach {first}</p>
                <p className="dc-caption text-dc-text">Add an email or phone below once {first} agrees to the club keeping it.</p>
              </div>
            ) : null}
            {s.talks.length ? (
              <ul className="overflow-hidden rounded-dc-lg border border-dc-line">
                {s.talks.map((t) => (
                  <li key={t.event_id} className="border-b border-dc-line px-4 py-3 last:border-b-0">
                    <p className="dc-small-medium text-dc-ink">{t.talk_title || t.sessions[0]?.title || "Talk"}</p>
                    <p className="dc-caption text-dc-text">{[t.event_name, t.date ? dayFmt.format(new Date(t.date)) : null].filter(Boolean).join(" · ")}</p>
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="grid gap-3 sm:grid-cols-2">
              <DcField label="Email" htmlFor="sp-email">
                <input id="sp-email" type="email" value={e} maxLength={254} onChange={(x) => setEmail(x.target.value)} className={dcInput} />
              </DcField>
              <DcField label="Phone" htmlFor="sp-phone">
                <input id="sp-phone" inputMode="tel" value={p} maxLength={20} onChange={(x) => setPhone(x.target.value)} className={dcInput} />
              </DcField>
            </div>
            <DcField label="Notes — only your team sees these" htmlFor="sp-notes">
              <textarea id="sp-notes" rows={3} value={nt} maxLength={1000} onChange={(x) => setNotes(x.target.value)} className={cn(dcInput, "resize-none")} />
            </DcField>
            {ask ? (
              <label className="dc-small flex items-start gap-2 text-dc-ink">
                <input type="checkbox" checked={consent} onChange={(x) => setConsent(x.target.checked)} className="mt-0.5 accent-[var(--vf-accent)]" />
                {first} agreed to the club keeping their email or phone.
              </label>
            ) : saved?.consent_at ? (
              <p className="dc-caption text-dc-muted">Agreed {when(saved.consent_at)}{saved.consent_by ? `, ticked by ${saved.consent_by}` : ""}.</p>
            ) : null}
            {s.own ? (
              <div className="flex items-center justify-between gap-4 border-t border-dc-line pt-4">
                <span className="flex flex-col">
                  <span className="dc-small-medium text-dc-ink">Copy the profile onto upcoming events</span>
                  <span className="dc-caption text-dc-text">Photo, line, bio and link. Past events keep what they showed.</span>
                </span>
                <DcButton size="sm" disabled={apply.isPending} onClick={() => apply.mutate()}>
                  {apply.isPending ? "Copying…" : "Update"}
                </DcButton>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="m-6 h-48 animate-pulse rounded-dc-lg bg-dc-sunken" />
        )}
        <SheetFooter className="flex-row items-center gap-3 border-t border-dc-line px-6 py-4">
          <span className="dc-caption flex-1 text-dc-muted">Only your club sees the contact and notes</span>
          <DcButton tone="ghost" onClick={onClose} disabled={save.isPending}>
            Close
          </DcButton>
          <DcButton
            tone="accent"
            disabled={!s || !dirty || (ask && !consent) || save.isPending}
            onClick={() =>
              save.mutate(
                { email: e, phone: p, notes: nt, consent: ask ? consent : Boolean(saved?.consent_at) },
                { onSuccess: () => (setEmail(null), setPhone(null), setNotes(null), setConsent(false)) }
              )
            }
          >
            {save.isPending ? "Saving…" : "Save"}
          </DcButton>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

/* ── F33.4 Partners ───────────────────────────────────────────────────── */

function Partners({ adding, onAdded }: { adding: boolean; onAdded: () => void }) {
  const club = useMyClub();
  const { can } = useAccess();
  const [edit, setEdit] = React.useState<ClubPartner | null>(null);
  const [remove, setRemove] = React.useState<ClubPartner | null>(null);
  const del = useDeletePartner();
  const logo = useUpdatePartnerLogo();
  const fileFor = React.useRef<number | null>(null);
  const input = React.useRef<HTMLInputElement>(null);
  const partners = [...(club.data?.partners ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  if (club.isError) return <DcErrorState onRetry={() => void club.refetch()} />;
  return (
    <>
      <Notice title="Partners show on the club’s page">
        Each event picks its own sponsors in Setup › Sponsors. This list is the club’s long-standing partners, with their logos.
      </Notice>
      <DcPanel>
        <DcPanelHeader eyebrow="Sponsors and partners" meta={`${partners.length} · in page order`} />
        <table className="w-full table-fixed border-collapse">
          <thead className="bg-dc-sunken max-md:hidden">
            <tr>
              <th className={cn(TH, "pl-5")}>Partner</th>
              <th className={cn(TH, "w-[120px]")}>Since</th>
              <th className={cn(TH, "w-[160px]")}>Logo</th>
              <th className="w-12" aria-label="Actions" />
            </tr>
          </thead>
          <Rows cols={4} loading={club.isPending}>
            {partners.map((p) => {
              const src = pickImage(p.logo, ["thumbnail", "medium", "original"]);
              return (
                <tr key={p.id}>
                  <td className="py-3 pr-3 pl-5">
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-dc-img border border-dc-line bg-dc-subtle">
                        {src ? (
                          // eslint-disable-next-line @next/next/no-img-element -- the API's own logo
                          <img src={src} alt="" className="size-full object-contain" />
                        ) : (
                          <span className="dc-caption text-dc-text">{initials(p.name)}</span>
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="dc-small-medium block truncate text-dc-ink">{p.name}</span>
                        <span className="dc-caption block truncate text-dc-text">{p.role || "Partner"}</span>
                      </span>
                    </span>
                  </td>
                  <td className="dc-mono py-3 pr-3 text-[12px] text-dc-text max-md:hidden">{p.since ?? "—"}</td>
                  <td className="py-3 pr-3 max-md:hidden">
                    <DcTag tone={src ? "good" : "bad"} size="sm">
                      {src ? "Logo in" : "Logo missing"}
                    </DcTag>
                  </td>
                  <td className="py-3 pr-3">
                    {can.club_profile ? (
                      <RowMenu
                        items={[
                          { label: "Edit", onSelect: () => setEdit(p) },
                          { label: src ? "Change logo" : "Add logo", onSelect: () => ((fileFor.current = p.id), input.current?.click()) },
                          { label: "Remove", onSelect: () => setRemove(p), bad: true },
                        ]}
                      />
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </Rows>
        </table>
        {club.isSuccess && !partners.length ? <p className="dc-small px-5 py-8 text-center text-dc-text">No partners yet.</p> : null}
      </DcPanel>
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file && fileFor.current) logo.mutate({ id: fileFor.current, file });
          e.target.value = "";
        }}
      />
      {adding || edit ? <PartnerDialog partner={edit} onClose={() => (setEdit(null), onAdded())} /> : null}
      {remove ? (
        <Dialog open onOpenChange={(o) => !o && !del.isPending && setRemove(null)}>
          <DialogContent className="dc gap-0 overflow-hidden border-dc-line bg-dc-bg p-0 text-dc-ink sm:max-w-[440px]">
            <DialogHeader className="gap-1 px-6 pt-6 pb-4 text-left">
              <DialogTitle className="dc-title-m text-dc-ink">Remove {remove.name}?</DialogTitle>
              <DialogDescription className="dc-small text-dc-text">They leave the club’s page. Events that list them as a sponsor keep them.</DialogDescription>
            </DialogHeader>
            <div className="flex justify-end gap-2 border-t border-dc-line px-6 py-4">
              <DcButton tone="ghost" onClick={() => setRemove(null)} disabled={del.isPending}>
                Cancel
              </DcButton>
              <DcButton tone="dark" disabled={del.isPending} onClick={() => del.mutate(remove.id, { onSuccess: () => setRemove(null) })}>
                {del.isPending ? "Removing…" : "Remove"}
              </DcButton>
            </div>
          </DialogContent>
        </Dialog>
      ) : null}
    </>
  );
}

function PartnerDialog({ partner, onClose }: { partner: ClubPartner | null; onClose: () => void }) {
  const create = useCreatePartner();
  const update = useUpdatePartner();
  const [name, setName] = React.useState(partner?.name ?? "");
  const [role, setRole] = React.useState(partner?.role ?? "");
  const [since, setSince] = React.useState(partner?.since ? String(partner.since) : "");
  const busy = create.isPending || update.isPending;
  const year = since === "" ? null : Number(since);
  const ok = name.trim().length > 0 && (year === null || (Number.isInteger(year) && year >= 1900 && year <= 2100));
  const save = () => {
    const form = { name: name.trim(), role: role.trim(), since: year };
    if (partner) update.mutate({ id: partner.id, form }, { onSuccess: onClose });
    else create.mutate(form, { onSuccess: onClose });
  };
  return (
    <Dialog open onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="dc gap-0 overflow-hidden border-dc-line bg-dc-bg p-0 text-dc-ink sm:max-w-[480px]">
        <DialogHeader className="gap-1 px-6 pt-6 pb-4 text-left">
          <DialogTitle className="dc-title-m text-dc-ink">{partner ? "Edit partner" : "Add a partner"}</DialogTitle>
          <DialogDescription className="dc-small text-dc-text">Shown on the club’s page. Add the logo from the row after.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 px-6 pb-5 sm:grid-cols-[1fr_120px]">
          <DcField label="Name" htmlFor="pt-name" className="sm:col-span-2">
            <input id="pt-name" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} className={dcInput} />
          </DcField>
          <DcField label="Role" htmlFor="pt-role">
            <input id="pt-role" value={role} maxLength={80} placeholder="Title sponsor" onChange={(e) => setRole(e.target.value)} className={dcInput} />
          </DcField>
          <DcField label="Since" htmlFor="pt-since">
            <input id="pt-since" inputMode="numeric" value={since} maxLength={4} placeholder="2024" onChange={(e) => setSince(e.target.value.replace(/\D/g, ""))} className={dcInput} />
          </DcField>
        </div>
        <div className="flex justify-end gap-2 border-t border-dc-line px-6 py-4">
          <DcButton tone="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </DcButton>
          <DcButton tone="accent" disabled={!ok || busy} onClick={save}>
            {busy ? "Saving…" : partner ? "Save" : "Add partner"}
          </DcButton>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ── F33.5 Past guests ────────────────────────────────────────────────── */

function PastGuests() {
  const [page, setPage] = React.useState(1);
  const list = useContacts({}, page, PAGE);
  const groups = list.data?.groups ?? [];
  if (list.data === null) return <Notice title="Past guests aren’t on this server yet">They arrive with the next update.</Notice>;
  if (list.isError) return <DcErrorState onRetry={() => void list.refetch()} />;
  return (
    <>
      <Notice title="Only the guests you kept">
        {list.data ? `${n(list.data.total)} guests from ${groups.length} event${groups.length === 1 ? "" : "s"}` : "Guests"} whose details you kept at closeout — name, email, phone, role and whether they came.
      </Notice>
      <DcPanel>
        <DcPanelHeader eyebrow="Kept from" meta="by event" />
        <ul className="divide-y divide-dc-line">
          {groups.map((g) => (
            <li key={g.event_id} className="flex items-center gap-4 px-5 py-3">
              <span className="min-w-0 flex-1">
                <span className="dc-small-medium block truncate text-dc-ink">{g.event_name}</span>
                <span className="dc-caption block text-dc-text">{g.archived_at ? `Kept ${when(g.archived_at)}` : "Kept"}</span>
              </span>
              <span className="dc-mono text-[13px] text-dc-ink">{n(g.contacts)}</span>
              <DcButton size="sm" href={`/contacts?event_id=${g.event_id}`}>
                Open
              </DcButton>
            </li>
          ))}
          {list.isSuccess && !groups.length ? <li className="dc-small px-5 py-8 text-center text-dc-text">Nothing kept yet. At each event’s closeout, Guest data lets you keep its guests.</li> : null}
        </ul>
      </DcPanel>
      <DcPanel>
        <DcPanelHeader eyebrow="Recent" meta="newest first" />
        <table className="w-full table-fixed border-collapse">
          <thead className="bg-dc-sunken max-md:hidden">
            <tr>
              <th className={cn(TH, "pl-5")}>Guest</th>
              <th className={cn(TH, "w-[260px] max-lg:hidden")}>Event</th>
              <th className={cn(TH, "w-[110px]")}>Came</th>
              <th className={cn(TH, "w-[120px] max-lg:hidden")}>Kept since</th>
            </tr>
          </thead>
          <Rows cols={4} loading={list.isPending}>
            {(list.data?.items ?? []).map((c) => (
              <tr key={c.id}>
                <td className="py-3 pr-3 pl-5">
                  <span className="flex min-w-0 items-center gap-3">
                    <DcAvatar text={initials(c.name)} />
                    <span className="min-w-0">
                      <span className="dc-small-medium block truncate text-dc-ink">{c.name}</span>
                      <span className="dc-caption block truncate text-dc-text">{c.email ?? c.phone ?? "—"}</span>
                    </span>
                  </span>
                </td>
                <td className="dc-small truncate py-3 pr-3 text-dc-text max-lg:hidden">{c.event_name}</td>
                <td className="py-3 pr-3 max-md:hidden">
                  <DcTag tone={c.attended ? "good" : "neutral"} size="sm">
                    {c.attended ? "Came" : "Didn’t come"}
                  </DcTag>
                </td>
                <td className="dc-small py-3 pr-3 text-dc-text max-lg:hidden">{c.archived_at ? monthFmt.format(new Date(c.archived_at)) : "—"}</td>
              </tr>
            ))}
          </Rows>
        </table>
        <Pager page={page} total={list.data?.total ?? 0} onPage={setPage} />
      </DcPanel>
    </>
  );
}

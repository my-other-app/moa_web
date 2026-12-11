"use client";

/**
 * CA1 Club announcements (715:18094), as Figma draws it, on GET
 * /admin/notifications: every push a club sent to its followers, newest
 * first, server-paged. Chips: the range's sends ("Last 7 days 86"),
 * Reported (sends with open reports) and Big sends (1,000+), each with its
 * count; search club or message; Any club (the clubs on screen); the range
 * (7 / 30 / 90 days). KPIs: Sent (by N clubs), People reached (change on
 * the period before), Opened (median per send), Clubs at their limit (N
 * sends a day). Table When / Club / Message / Reach, then Open (the event
 * the push was about, else the club) or a red "Reported N×" that opens
 * Flagged content; a note under it for the newest reported send.
 *
 * Batch 4 E (waits on deploy, D32): club_id, opened_pct, reported,
 * at_limit, big. Proposed (batch 23, optional): `q`, `reported=true`, and
 * the response's `summary` (clubs, reached, reached_change_pct,
 * opened_median_pct, clubs_at_limit, limit_per_day). Without them the KPIs
 * count the rows on this page and say so; the Reported chip filters the
 * page.
 */

import * as React from "react";
import Link from "next/link";
import { useListParams } from "@moa/app-kit";
import { DcButton, DcChip, DcKpiCard, DcSearchField, DcSelect, DcTag } from "@moa/dc";

import { useSentNotifications, type SentNotification } from "@/features/audit";
import { fetchSentNotifications } from "@/features/audit/api";
import { REPORTS_HREF, announcementKpis, bigIgnored } from "./announcements-data";
import { useAdminCrumbs } from "../shell/admin-shell";
import { KpiRow } from "../ui/detail";
import { ListExport } from "../ui/export";
import { ListScreen, matchesSearch, num } from "../ui/list-screen";
import { ListRow } from "../ui/table";

const RANGES = [
  { value: "7", label: "Last 7 days", sent: "Sent this week" },
  { value: "30", label: "Last 30 days", sent: "Sent in 30 days" },
  { value: "90", label: "Last 90 days", sent: "Sent in 90 days" },
] as const;
type Range = (typeof RANGES)[number]["value"];
// Figma: When 110 / Club 180 / Message 492 / Reach 90 / 100, 12 apart.
const GRID = "grid-cols-[110px_180px_minmax(0,1fr)_90px_100px] gap-3";
const PAGE = 25;

/** "42%" of those it was sent to, or "—" with nobody to read it (exported for tests). */
export function readShare(n: Pick<SentNotification, "sent_count" | "read_count">): string {
  return n.sent_count > 0 ? `${Math.round((n.read_count / n.sent_count) * 100)}%` : "—";
}

/** "Today 10:12", "Yesterday 19:05", "Thu 3 Dec 18:00", "3 Nov" (India time; exported for tests). */
export function whenLabel(iso: string | null | undefined, now: Date): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const day = (x: Date) => x.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const time = d.toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false });
  const days = Math.round((Date.parse(day(now)) - Date.parse(day(d))) / 86_400_000);
  if (days === 0) return `Today ${time}`;
  if (days === 1) return `Yesterday ${time}`;
  return `${d.toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" }).replace("Sept", "Sep")} ${time}`;
}

const times = (n: number) => (n === 1 ? "once" : n === 2 ? "twice" : `${num(n)} times`);
const possessive = (name: string) => (/s$/i.test(name) ? `${name}’` : `${name}’s`);

/** "Tide Robotics’ 08:40 push was reported twice as spam. …" (exported for tests). */
export function reportedNote(n: Pick<SentNotification, "club_name" | "reported" | "created_at">, now: Date): string {
  const at = whenLabel(n.created_at, now).replace(/^(Today|Yesterday) /, "");
  return `${possessive(n.club_name ?? "A club")} ${at} push was reported ${times(n.reported ?? 1)} as spam. Review it in Flagged content, where you can warn the club or pause their pushes.`;
}

function useCount(q: Parameters<typeof useSentNotifications>[0]) {
  const r = useSentNotifications(q);
  return r.data?.total ?? null;
}

export function Announcements() {
  const params = useListParams({ pageSize: PAGE });
  const raw = params.param("days");
  const range: Range = RANGES.some((r) => r.value === raw) ? (raw as Range) : "7";
  const R = RANGES.find((r) => r.value === range)!;
  const clubId = Number(params.param("club")) || undefined;
  const view = params.param("show") === "reported" ? "reported" : params.param("big") === "1" ? "big" : "all";
  const q = params.search.trim() || undefined;
  const base = { days: Number(range), clubId, q };
  const page = useSentNotifications({ ...base, offset: params.offset, limit: params.pageSize, big: view === "big" || undefined, reported: view === "reported" || undefined });
  const allCount = useCount({ ...base, offset: 0, limit: 1 });
  const bigCount = useCount({ ...base, offset: 0, limit: 1, big: true });
  const reportedCount = useCount({ ...base, offset: 0, limit: 1, reported: true });
  useAdminCrumbs([{ label: "Outreach" }, { label: "Club announcements" }]);
  const now = new Date();
  const ignored = view === "big" && page.data ? bigIgnored(page.data.items) : false;
  // An older server ignores q and reported: filter the page here too.
  const rows = ignored ? [] : (page.data?.items ?? []).filter((n) => (view !== "reported" || (n.reported ?? 0) > 0) && (!q || matchesSearch(q, n.club_name, n.title, n.description)));
  const k = announcementKpis(rows);
  const sum = page.data?.summary ?? null;
  const total = page.data?.total ?? null;
  const reachedPage = rows.reduce((a, r) => a + r.sent_count, 0);
  const clubsPage = new Set(rows.map((r) => r.club_id ?? r.club_name)).size;
  const reported = rows.find((r) => (r.reported ?? 0) > 0);
  const clubs = [...new Map(rows.filter((r) => r.club_id != null).map((r) => [r.club_id!, r.club_name ?? `Club #${r.club_id}`])).entries()];
  if (clubId && !clubs.some(([id]) => id === clubId)) clubs.unshift([clubId, `Club #${clubId}`]);
  const shown = { ...page, data: page.data ? { ...page.data, items: rows, total: view === "reported" && reportedCount == null ? rows.length : total } : page.data };

  return (
    <ListScreen<SentNotification>
      title="Club announcements"
      subtitle="Pushes clubs sent to their followers · read-only history, so you can spot spam or mistakes"
      actions={
        <ListExport<SentNotification>
          tone="ghost"
          filename="club-announcements"
          columns={[
            { header: "When", value: (n) => n.created_at ?? "" },
            { header: "Club", value: (n) => n.club_name ?? "" },
            { header: "Title", value: (n) => n.title ?? "" },
            { header: "Message", value: (n) => n.description ?? "" },
            { header: "Sent to", value: (n) => String(n.sent_count) },
            { header: "Read", value: (n) => String(n.read_count) },
            { header: "Open reports", value: (n) => String(n.reported ?? "") },
          ]}
          fetchPage={(offset, limit) => fetchSentNotifications({ ...base, offset, limit, big: view === "big" || undefined, reported: view === "reported" || undefined }).then((p) => ({ items: p.items, total: p.total }))}
          disabled={total === 0}
        />
      }
      views={
        <div className="flex flex-wrap gap-2" role="group" aria-label="Announcements">
          <DcChip on={view === "all"} label={R.label} count={allCount != null ? num(allCount) : undefined} onClick={() => (params.setParam("show", undefined), params.setParam("big", undefined))} />
          <DcChip on={view === "reported"} label="Reported" count={reportedCount != null ? num(reportedCount) : undefined} onClick={() => (params.setParam("big", undefined), params.setParam("show", "reported"))} />
          <DcChip on={view === "big"} label="Big sends (1,000+)" count={bigCount != null ? num(bigCount) : undefined} onClick={() => (params.setParam("show", undefined), params.setParam("big", "1"))} />
        </div>
      }
      filters={
        <>
          <DcSearchField value={params.searchInput} onChange={params.setSearchInput} placeholder="Search club or message…" label="Search announcements" className="min-w-60 flex-1" />
          <DcSelect label="Club" value={clubId ? String(clubId) : ""} options={[{ value: "", label: "Any club" }, ...clubs.map(([id, name]) => ({ value: String(id), label: name }))]} onChange={(v) => params.setParam("club", v || undefined)} />
          <DcSelect label="Range" value={range} options={RANGES.map((r) => ({ value: r.value, label: r.label }))} onChange={(v) => params.setParam("days", v === "7" ? undefined : v)} />
        </>
      }
      above={
        <KpiRow>
          <DcKpiCard label={R.sent} value={total != null ? num(total) : "—"} caption={sum?.clubs != null ? `by ${num(sum.clubs)} clubs` : rows.length ? `by ${num(clubsPage)} clubs on this page` : undefined} />
          <DcKpiCard label="People reached" value={num(sum?.reached ?? (rows.length ? reachedPage : null))} caption={sum?.reached_change_pct != null ? `${sum.reached_change_pct >= 0 ? "+" : "−"}${Math.abs(sum.reached_change_pct)}% on last ${range === "7" ? "week" : "period"}` : sum ? undefined : "this page"} />
          <DcKpiCard label="Opened" value={sum?.opened_median_pct != null ? `${sum.opened_median_pct}%` : k.openedPct != null ? `${k.openedPct}%` : "—"} caption={sum?.opened_median_pct != null ? "median per send" : k.openedPct != null ? "of phones, this page" : "not on this server yet"} />
          <DcKpiCard label="Clubs at their limit" value={num(sum?.clubs_at_limit ?? k.atLimit)} caption={sum?.limit_per_day != null ? `${num(sum.limit_per_day)} sends a day` : k.atLimit != null ? "this page" : "not on this server yet"} />
        </KpiRow>
      }
      eyebrow={total != null ? `${num(shown.data?.total ?? total)} ${(shown.data?.total ?? total) === 1 ? "announcement" : "announcements"}` : "Announcements"}
      meta="Newest first"
      grid={GRID}
      head={["When", "Club", "Message", <span key="r" className="block text-right">Reach</span>, ""]}
      query={shown}
      what="Announcements"
      empty={ignored ? "This server can’t pick out big sends yet (it arrives with the next server update)." : view === "big" ? "No send reached 1,000 phones in this time." : view === "reported" ? "No send has open reports." : q ? "No announcement matches." : clubId ? "This club sent nothing in this time." : "No club sent an announcement in this time."}
      offset={params.offset}
      page={params.page}
      pageSize={params.pageSize}
      onPage={params.setPage}
      renderRow={(n) => {
        const club = n.club_id ?? clubId;
        return (
          <ListRow key={`${n.created_at ?? ""}-${n.club_id ?? n.club_name}`} grid={GRID} className="py-3">
            <span className="text-dc-text">{whenLabel(n.created_at, now)}</span>
            {club ? (
              <Link href={`/v2/clubs/${club}`} className="truncate hover:underline">
                {n.club_name ?? "—"}
              </Link>
            ) : (
              <span className="truncate">{n.club_name ?? "—"}</span>
            )}
            <span className="truncate" title={[n.title, n.description].filter(Boolean).join(" — ")}>
              {n.description || n.title || "—"}
            </span>
            <span className="text-right">{num(n.sent_count)}</span>
            <span className="flex">
              {(n.reported ?? 0) > 0 ? (
                <Link href={REPORTS_HREF} className="rounded-dc-full focus-visible:outline-2 focus-visible:outline-dc-link">
                  <DcTag tone="bad">{`Reported ${n.reported}×`}</DcTag>
                </Link>
              ) : (
                <DcButton size="sm" tone="ghost" href={n.event_id ? `/v2/events/${n.event_id}` : club ? `/v2/clubs/${club}` : REPORTS_HREF}>
                  Open
                </DcButton>
              )}
            </span>
          </ListRow>
        );
      }}
    >
      {reported ? (
        <div className="flex flex-wrap items-center gap-3 rounded-dc-xl bg-dc-warn-bg px-5 py-3.5">
          <p className="dc-small min-w-0 flex-1 text-dc-ink">{reportedNote(reported, now)}</p>
          <DcButton size="sm" href={REPORTS_HREF}>
            Open in Flagged content
          </DcButton>
        </div>
      ) : null}
    </ListScreen>
  );
}

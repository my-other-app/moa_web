"use client";

/**
 * CA1 Club announcements (715:18094) on GET /admin/notifications: every push
 * a club sent to its followers' phones, one row per send, newest first,
 * server-paged; Last 7 / 30 / 90 days (the server's `days`) and one club
 * (`club_id`, picked by a server search of clubs); per send: club, title and
 * message, event, sent to, read (and the read share). A club's row opens its
 * page, where Pause pushes lives (O6).
 *
 * Batch 4 E (waits on deploy, D32): each row's `club_id` (links to the club),
 * `opened_pct`, `reported` (open reports on the club or its posts, now, with
 * "Open in Flagged content"), `at_limit` (used its plan's announcements this
 * month) and a Big sends view (`big=true`, ≥ 1,000 phones). KPIs from those
 * are over the rows on this page. An older server sends none of them: "—";
 * the Big sends view then says it can't filter yet.
 */

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useListParams } from "@moa/app-kit";
import { useDebouncedValue } from "@moa/ui/hooks";
import { DcButton, DcKpiCard, DcPanel, DcSearchField, DcTag } from "@moa/dc";

import { useSentNotifications, type SentNotification } from "@/features/audit";
import { REPORTS_HREF, announcementKpis, bigIgnored } from "./announcements-data";
import { fetchClubs } from "@/features/clubs/api";
import { useAdminCrumbs } from "../shell/admin-shell";
import { KpiRow } from "../ui/detail";
import { ViewChips, countEyebrow, dayLabel, num } from "../ui/list-screen";
import { AdminPageHeader } from "../ui/page-header";
import { SectionError, SectionLoading } from "../ui/section";
import { ListEmpty, ListHead, ListPager, ListRow } from "../ui/table";

const RANGES = [
  { id: "7", label: "Last 7 days" },
  { id: "30", label: "Last 30 days" },
  { id: "90", label: "Last 90 days" },
] as const;
type Range = (typeof RANGES)[number]["id"];
const GRID = "grid-cols-[minmax(0,1.2fr)_minmax(0,2.6fr)_minmax(0,1.2fr)_minmax(0,0.8fr)_minmax(0,0.9fr)_minmax(0,0.8fr)]";
const PAGE = 25;

/** "42%" of those it was sent to, or "—" with nobody to read it (exported for tests). */
export function readShare(n: Pick<SentNotification, "sent_count" | "read_count">): string {
  return n.sent_count > 0 ? `${Math.round((n.read_count / n.sent_count) * 100)}%` : "—";
}

function ClubFilter({ clubId, clubName, onPick }: { clubId: number | undefined; clubName: string | undefined; onPick: (c: { id: number; name: string } | null) => void }) {
  const [text, setText] = React.useState("");
  const q = useDebouncedValue(text.trim(), 300);
  const found = useQuery({ queryKey: ["admin-v2", "clubs", "pick", q], queryFn: () => fetchClubs({ search: q, offset: 0, limit: 6 }), enabled: q.length >= 2, staleTime: 30_000 });
  if (clubId) {
    return (
      <div className="flex items-center gap-2">
        <DcTag tone="info" dot={false}>
          {clubName || `Club #${clubId}`}
        </DcTag>
        <DcButton size="sm" tone="ghost" onClick={() => onPick(null)}>
          Any club
        </DcButton>
      </div>
    );
  }
  return (
    <div className="relative min-w-60 flex-1">
      <DcSearchField value={text} onChange={setText} placeholder="One club…" label="Find a club" />
      {q.length >= 2 ? (
        <ul className="absolute z-10 mt-1 flex w-full flex-col rounded-dc-img border border-dc-line bg-dc-bg shadow-sm">
          {found.isError ? (
            <li className="dc-small px-3 py-2 text-dc-bad-ink">Search didn’t load. Try again.</li>
          ) : !found.data ? (
            <li className="dc-small px-3 py-2 text-dc-muted">Looking…</li>
          ) : found.data.items.length === 0 ? (
            <li className="dc-small px-3 py-2 text-dc-muted">No club matches.</li>
          ) : (
            found.data.items.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => {
                    setText("");
                    onPick({ id: c.id, name: c.name });
                  }}
                  className="dc-small w-full border-t border-dc-line px-3 py-2 text-left text-dc-ink first:border-t-0 hover:bg-dc-subtle"
                >
                  {c.name}
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}

export function Announcements() {
  const params = useListParams({ pageSize: PAGE });
  const raw = params.param("days");
  const range: Range = RANGES.some((r) => r.id === raw) ? (raw as Range) : "7";
  const clubId = Number(params.param("club")) || undefined;
  const [picked, setPicked] = React.useState<string | undefined>(undefined);
  const big = params.param("big") === "1";
  const page = useSentNotifications({ offset: params.offset, limit: params.pageSize, clubId, days: Number(range), big: big || undefined });
  useAdminCrumbs([{ label: "Outreach" }, { label: "Club announcements" }]);
  const ignored = big && page.data ? bigIgnored(page.data.items) : false;
  const rows = ignored ? [] : (page.data?.items ?? []);
  const k = announcementKpis(rows);
  const clubName = picked ?? rows[0]?.club_name ?? undefined;
  const total = page.data?.total ?? null;

  return (
    <div className="flex flex-col gap-5 p-6">
      <AdminPageHeader title="Club announcements" subtitle="Every push clubs sent to their followers’ phones. They can’t be recalled; a club that overdoes it can be paused from its page." />
      <KpiRow>
        <DcKpiCard label="Announcements" value={total != null ? num(total) : "—"} caption={RANGES.find((r) => r.id === range)!.label.toLowerCase()} />
        <DcKpiCard label="Opened" value={k.openedPct != null ? `${k.openedPct}%` : "—"} caption={k.openedPct != null ? "of phones, this page" : "not on this server yet"} />
        <DcKpiCard label="Reported" value={k.reportedClubs != null ? num(k.reportedClubs) : "—"} caption={k.reportedClubs != null ? "clubs with open reports, this page" : "not on this server yet"} />
        <DcKpiCard label="Clubs at their limit" value={k.atLimit != null ? num(k.atLimit) : "—"} caption={k.atLimit != null ? "this month, this page" : "not on this server yet"} />
      </KpiRow>
      <div className="flex flex-wrap items-center gap-3">
        <ViewChips views={RANGES.map((r) => ({ id: r.id, label: r.label }))} value={range} onPick={(v) => params.setParam("days", v === "7" ? undefined : v)} />
        <ViewChips views={[{ id: "all", label: "All sends" }, { id: "big", label: "Big sends" }]} value={big ? "big" : "all"} onPick={(v) => params.setParam("big", v === "big" ? "1" : undefined)} />
        <ClubFilter
          clubId={clubId}
          clubName={clubName}
          onPick={(c) => {
            setPicked(c?.name);
            params.setParam("club", c ? String(c.id) : undefined);
          }}
        />
      </div>
      <DcPanel>
        <div className="px-5 pt-4 pb-2">
          <p className="dc-eyebrow text-dc-muted">{countEyebrow(total ?? undefined, "announcement", "announcements")}</p>
        </div>
        <ListHead grid={GRID}>
          <span>Club</span>
          <span>Announcement</span>
          <span>Event</span>
          <span>Sent to</span>
          <span>Read</span>
          <span>When</span>
        </ListHead>
        {page.isError ? (
          <SectionError what="Announcements" error={page.error} onRetry={() => void page.refetch()} retrying={page.isFetching} />
        ) : !page.data ? (
          <SectionLoading rows={5} />
        ) : rows.length === 0 ? (
          <ListEmpty>{ignored ? "This server can’t pick out big sends yet (it arrives with the next server update)." : big ? "No send reached 1,000 phones in this time." : clubId ? "This club sent nothing in this time." : "No club sent an announcement in this time."}</ListEmpty>
        ) : (
          rows.map((n, i) => (
            <ListRow key={`${n.created_at ?? ""}-${i}`} grid={GRID}>
              <span className="min-w-0">
                {n.club_id ?? clubId ? (
                  <Link href={`/v2/clubs/${n.club_id ?? clubId}`} className="dc-small-medium block truncate text-dc-ink hover:underline">
                    {n.club_name ?? clubName ?? "—"}
                  </Link>
                ) : (
                  <span className="dc-small-medium block truncate text-dc-ink">{n.club_name ?? "—"}</span>
                )}
                <span className="flex flex-wrap gap-1">
                  {n.big ? <DcTag tone="info" dot={false}>Big</DcTag> : null}
                  {n.at_limit ? <DcTag tone="warn" dot={false}>At limit</DcTag> : null}
                  {n.reported ? (
                    <Link href={REPORTS_HREF} className="dc-caption text-dc-bad-ink hover:underline">
                      {n.reported} open report{n.reported === 1 ? "" : "s"} →
                    </Link>
                  ) : null}
                </span>
              </span>
              <span className="min-w-0">
                <span className="dc-small-medium block truncate text-dc-ink">{n.title || "Untitled"}</span>
                <span className="dc-caption block truncate text-dc-muted">{n.description}</span>
              </span>
              {n.event_id ? (
                <Link href={`/v2/events/${n.event_id}`} className="dc-small truncate hover:underline">
                  {n.event_name ?? `Event #${n.event_id}`}
                </Link>
              ) : (
                <span className="dc-caption text-dc-muted">—</span>
              )}
              <span className="dc-mono">{num(n.sent_count)}</span>
              <span className="dc-mono">
                {num(n.read_count)} <span className="dc-caption text-dc-muted">· {n.opened_pct != null ? `${n.opened_pct}%` : readShare(n)}</span>
              </span>
              <span>{dayLabel(n.created_at ?? null)}</span>
            </ListRow>
          ))
        )}
        {page.data && rows.length > 0 ? (
          <footer className="border-t border-dc-line px-5 py-3">
            <ListPager offset={params.offset} shown={rows.length} total={total} hasPrev={params.page > 1} hasNext={total != null ? params.offset + rows.length < total : rows.length >= PAGE} onPrev={() => params.setPage(params.page - 1)} onNext={() => params.setPage(params.page + 1)} busy={page.isPlaceholderData} />
          </footer>
        ) : null}
      </DcPanel>
    </div>
  );
}

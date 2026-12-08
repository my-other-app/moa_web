import type { SentNotification } from "@/features/audit";

/** Flagged content, open reports (where "N open reports →" leads). */
export const REPORTS_HREF = "/v2/flagged";

/** A Big sends page from an older server lists small sends too (it ignored `big`). */
export function bigIgnored(rows: readonly Pick<SentNotification, "big">[]): boolean {
  return rows.some((r) => r.big !== true);
}

/**
 * The KPI tiles over the rows on screen (batch 4 E gives per-send figures,
 * not range totals): phones opened over phones sent, distinct clubs with
 * open reports, distinct clubs at their monthly limit. Null when the server
 * sent none of the fields (an older server).
 */
export function announcementKpis(rows: readonly Pick<SentNotification, "club_id" | "club_name" | "sent_count" | "read_count" | "opened_pct" | "reported" | "at_limit">[]): {
  openedPct: number | null;
  reportedClubs: number | null;
  atLimit: number | null;
} {
  const known = rows.filter((r) => r.opened_pct !== undefined && r.opened_pct !== null);
  const sent = known.reduce((a, r) => a + r.sent_count, 0);
  const read = known.reduce((a, r) => a + r.read_count, 0);
  const key = (r: Pick<SentNotification, "club_id" | "club_name">) => String(r.club_id ?? r.club_name ?? "");
  const hasReported = rows.some((r) => r.reported != null);
  const hasLimit = rows.some((r) => r.at_limit != null);
  return {
    openedPct: sent > 0 ? Math.round((read / sent) * 1000) / 10 : null,
    reportedClubs: hasReported ? new Set(rows.filter((r) => (r.reported ?? 0) > 0).map(key)).size : null,
    atLimit: hasLimit ? new Set(rows.filter((r) => r.at_limit).map(key)).size : null,
  };
}

"use client";

/**
 * CD1 Club web addresses (723:21076), the "Web addresses" view of Clubs:
 * GET /admin/club-domains (status, search; paged), Re-check, Remove… with
 * a confirm, and Check all now (a loop over re-check on this page: G11
 * waits on backend for one call). Figma's own header (no Export, no
 * Create a club) and the note under the table. Proposed (batch 19):
 * `sort=problems`, `failing_since`, `ssl_expires_at`.
 */

import * as React from "react";
import { useListParams } from "@moa/app-kit";
import { DcButton, DcSearchField, DcSelect, DcTag, type TagTone } from "@moa/dc";
import { toast } from "@moa/ui";

import { recheckClubDomain, sslLabel, statusLabel, useClubDomains, useRecheckClubDomain, useRemoveClubDomain, type ClubDomainRow } from "@/features/club-domains";
import { AdminConfirm } from "../ui/confirm";
import { useAdminCrumbs } from "../shell/admin-shell";
import { ListScreen, countEyebrow, monthLabel, shortDayLabel, useRowAction } from "../ui/list-screen";
import { LimitedButton, useCanV2 } from "../ui/role-limit";
import { ListRow, PersonCell } from "../ui/table";

// Figma CD1: 412 / 170 / 110 / 120 / 160 at gap 12 inside the 1020 row.
const GRID = "gap-3 grid-cols-[minmax(0,412fr)_minmax(0,170fr)_minmax(0,110fr)_minmax(0,120fr)_minmax(0,160fr)]";
const PAGE = 25;

const STATUS_OPTIONS = [
  { value: "", label: "Any status" },
  { value: "failed", label: "Not working" },
  { value: "pending", label: "Waiting" },
  { value: "active", label: "Live" },
  { value: "paused", label: "Paused" },
  { value: "removed", label: "Removed" },
];

const TONE: Record<string, TagTone> = { active: "good", pending: "warn", failed: "bad", paused: "warn", removed: "neutral" };
// Figma's words for the three states it draws; the rest keep today's labels.
const WORD: Record<string, string> = { active: "Live", pending: "Waiting", failed: "Not working" };

/** "today 09:12" / "yesterday 14:02" / "5 Dec" (this month) / "Feb 2025". */
export function sinceLabel(iso: string | null | undefined, now = new Date()): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const zone = { timeZone: "Asia/Kolkata" } as const;
  const day = (x: Date) => x.toLocaleDateString("en-GB", zone);
  const time = d.toLocaleTimeString("en-GB", { ...zone, hour: "2-digit", minute: "2-digit", hour12: false });
  if (day(d) === day(now)) return `today ${time}`;
  if (day(d) === day(new Date(now.getTime() - 86_400_000))) return `yesterday ${time}`;
  return now.getTime() - d.getTime() < 31 * 86_400_000 ? shortDayLabel(iso, now) : monthLabel(iso);
}

/** The Domain cell's second line (exported for tests). */
export function domainLine(r: Pick<ClubDomainRow, "status" | "last_error" | "failing_since" | "verified_at" | "created_at">, now = new Date()): string {
  if (r.status === "failed") return [r.last_error || "Not working", r.failing_since ? `since ${shortDayLabel(r.failing_since, now)}` : ""].filter(Boolean).join(" ");
  if (r.status === "pending") return r.last_error || "Waiting for the club to add a DNS record";
  if (r.status === "active") return `Live since ${sinceLabel(r.verified_at ?? r.created_at, now)}`.trim();
  return r.last_error ?? "";
}

/** "Valid to Mar 2027" / "Expired 6 Dec" / "Not issued" (exported for tests). */
export function certificateCell(r: Pick<ClubDomainRow, "ssl_status" | "ssl_expires_at">, now = new Date()): string {
  const expires = r.ssl_expires_at ? new Date(r.ssl_expires_at) : null;
  if (expires && !Number.isNaN(expires.getTime())) return expires.getTime() < now.getTime() ? `Expired ${shortDayLabel(r.ssl_expires_at, now)}` : `Valid to ${monthLabel(r.ssl_expires_at)}`;
  if (!r.ssl_status) return "Not issued";
  return sslLabel(r.ssl_status)?.label ?? "Not issued";
}

export function ClubDomains({ views }: { views: React.ReactNode }) {
  const params = useListParams({ pageSize: PAGE });
  const status = params.param("status");
  const query = { status: status || undefined, search: params.search || undefined, sort: "problems" as const, offset: params.offset, limit: params.pageSize };
  useAdminCrumbs([{ label: "Clubs", href: "/v2/clubs" }, { label: "Web addresses" }]);
  const page = useClubDomains(query);
  const recheck = useRecheckClubDomain();
  const remove = useRemoveClubDomain();
  const act = useRowAction<ClubDomainRow, "remove">();
  const canModerate = useCanV2("moderate");
  const [checkingAll, setCheckingAll] = React.useState(false);
  const rows = page.data?.items ?? [];

  async function checkAll() {
    if (checkingAll) return;
    setCheckingAll(true);
    let ok = 0;
    try {
      for (const row of rows.filter((r) => r.status !== "removed")) {
        try {
          await recheckClubDomain(row.id);
          ok += 1;
        } catch {
          /* counted below */
        }
      }
      toast.success(`Checked ${ok} of ${rows.filter((r) => r.status !== "removed").length} on this page`);
      await page.refetch();
    } finally {
      setCheckingAll(false);
    }
  }

  return (
    <ListScreen<ClubDomainRow>
      title="Club web addresses"
      subtitle="Clubs on Pro can use their own domain. We check the DNS and certificate every hour."
      actions={
        canModerate ? (
          <DcButton onClick={() => void checkAll()} disabled={checkingAll || rows.length === 0}>
            {checkingAll ? "Checking…" : "Check all now"}
          </DcButton>
        ) : null
      }
      views={views}
      filters={
        <>
          <DcSearchField value={params.searchInput} onChange={params.setSearchInput} placeholder="Club, slug or domain…" label="Search web addresses" className="min-w-60 flex-1" />
          <DcSelect label="Status" value={status ?? ""} options={STATUS_OPTIONS} onChange={(v) => params.setParam("status", v || undefined)} />
        </>
      }
      eyebrow={countEyebrow(page.data?.total, "custom domain", "custom domains")}
      meta="Problems first"
      grid={GRID}
      head={["Domain", "Club", "Status", "Certificate", ""]}
      query={page}
      what="Web addresses"
      empty={params.search || status ? "No web address matches these filters." : "No club has its own web address yet."}
      offset={params.offset}
      page={params.page}
      pageSize={params.pageSize}
      onPage={params.setPage}
      renderRow={(r) => (
        <ListRow key={r.id} grid={GRID} className="py-3">
          <PersonCell avatar="none" name={r.host} sub={domainLine(r)} />
          <span className="truncate">{r.club.name}</span>
          <span>
            <DcTag tone={TONE[r.status] ?? "neutral"}>{WORD[r.status] ?? statusLabel(r.status)}</DcTag>
          </span>
          <span className="truncate text-dc-text">{certificateCell(r)}</span>
          <span className="flex gap-1.5">
            {r.status !== "removed" ? (
              <>
                <LimitedButton cap="moderate" size="sm" tone="secondary" disabled={recheck.isPending && recheck.variables?.id === r.id} onClick={() => recheck.mutate(r)}>
                  {recheck.isPending && recheck.variables?.id === r.id ? "Checking…" : "Re-check"}
                </LimitedButton>
                <LimitedButton cap="moderate" size="sm" tone="ghost" onClick={() => act.open(r, "remove")}>
                  Remove…
                </LimitedButton>
              </>
            ) : null}
          </span>
        </ListRow>
      )}
    >
      <AdminConfirm
        open={act.row != null}
        onOpenChange={(v) => (v ? undefined : act.close())}
        spec={{
          title: `Remove ${act.row?.host ?? ""}?`,
          body: `${act.row?.club.name ?? "The club"}'s site goes back to its MyOtherApp address. The club can add the domain again.`,
          confirmLabel: "Remove",
          danger: true,
        }}
        onConfirm={() => remove.mutateAsync(act.row!)}
      />
      <p className="dc-small rounded-dc-lg bg-dc-sunken px-5 py-3 text-dc-ink">Removing a domain sends visitors back to the club’s myotherapp.in address. The club is emailed when it changes.</p>
    </ListScreen>
  );
}

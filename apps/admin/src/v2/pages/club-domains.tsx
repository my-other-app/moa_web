"use client";

/**
 * CD1 Club web addresses (723:21076), the "Web addresses" view of Clubs:
 * GET /admin/club-domains (status, search; paged), Re-check, Remove… with
 * a confirm, and Check all now (a loop over re-check on this page: G11
 * waits on backend for one call).
 */

import * as React from "react";
import { useListParams } from "@moa/app-kit";
import { DcButton, DcSearchField, DcSelect, DcTag, type TagTone } from "@moa/dc";
import { toast } from "@moa/ui";

import { fetchClubDomains, recheckClubDomain, sslLabel, statusLabel, useClubDomains, useRecheckClubDomain, useRemoveClubDomain, type ClubDomainRow } from "@/features/club-domains";
import { AdminConfirm } from "../ui/confirm";
import { ListExport } from "../ui/export";
import { ListScreen, countEyebrow, dayLabel, useRowAction } from "../ui/list-screen";
import { LimitedButton, useCanV2 } from "../ui/role-limit";
import { ListRow, PersonCell } from "../ui/table";

const GRID = "grid-cols-[minmax(0,1.8fr)_minmax(0,1.8fr)_minmax(0,0.9fr)_minmax(0,1fr)_minmax(0,1.3fr)]";
const PAGE = 25;

const STATUS_OPTIONS = [
  { value: "", label: "Any status" },
  { value: "active", label: "Active" },
  { value: "pending", label: "Pending DNS" },
  { value: "failed", label: "Failed" },
  { value: "paused", label: "Paused" },
  { value: "removed", label: "Removed" },
];

const TONE: Record<string, TagTone> = { active: "good", pending: "info", failed: "bad", paused: "warn", removed: "neutral" };

export function ClubDomains({ views, header }: { views: React.ReactNode; header: { title: string; subtitle?: React.ReactNode; actions?: React.ReactNode } }) {
  const params = useListParams({ pageSize: PAGE });
  const status = params.param("status");
  const query = { status: status || undefined, search: params.search || undefined, offset: params.offset, limit: params.pageSize };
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
      title={header.title}
      subtitle={header.subtitle}
      actions={
        <>
          <ListExport<ClubDomainRow>
            filename="club-web-addresses"
            columns={[
              { header: "Club", value: (r) => r.club.name },
              { header: "Address", value: (r) => r.host },
              { header: "Status", value: (r) => statusLabel(r.status) },
              { header: "Certificate", value: (r) => sslLabel(r.ssl_status)?.label ?? "" },
              { header: "Last error", value: (r) => r.last_error ?? "" },
            ]}
            fetchPage={(offset, limit) => fetchClubDomains({ ...query, offset, limit })}
          />
          {canModerate ? (
            <DcButton size="sm" onClick={() => void checkAll()} disabled={checkingAll || rows.length === 0}>
              {checkingAll ? "Checking…" : "Check all now"}
            </DcButton>
          ) : null}
          {header.actions}
        </>
      }
      views={views}
      filters={
        <>
          <DcSearchField value={params.searchInput} onChange={params.setSearchInput} placeholder="Club or web address…" label="Search web addresses" className="min-w-60 flex-1" />
          <DcSelect label="Status" value={status ?? ""} options={STATUS_OPTIONS} onChange={(v) => params.setParam("status", v || undefined)} />
        </>
      }
      eyebrow={countEyebrow(page.data?.total, "web address", "web addresses")}
      meta="Newest first"
      grid={GRID}
      head={["Club", "Address", "Status", "Certificate", ""]}
      query={page}
      what="Web addresses"
      empty={params.search || status ? "No web address matches these filters." : "No club has its own web address yet."}
      offset={params.offset}
      page={params.page}
      pageSize={params.pageSize}
      onPage={params.setPage}
      renderRow={(r) => (
        <ListRow key={r.id} grid={GRID}>
          <PersonCell name={r.club.name} sub={r.club.slug ? `${r.club.slug}.myotherapp.in` : null} />
          <div className="min-w-0">
            <p className="dc-mono truncate">{r.host}</p>
            {r.last_error ? <p className="dc-caption truncate text-dc-bad-ink">{r.last_error}</p> : <p className="dc-caption text-dc-muted">since {dayLabel(r.verified_at ?? r.created_at)}</p>}
          </div>
          <span>
            <DcTag tone={TONE[r.status] ?? "neutral"}>{statusLabel(r.status)}</DcTag>
          </span>
          <span>{sslLabel(r.ssl_status)?.label ?? "—"}</span>
          <span className="flex justify-end gap-2">
            {r.status !== "removed" ? (
              <>
                <LimitedButton cap="moderate" tone="ghost" disabled={recheck.isPending && recheck.variables?.id === r.id} onClick={() => recheck.mutate(r)}>
                  {recheck.isPending && recheck.variables?.id === r.id ? "Checking…" : "Re-check"}
                </LimitedButton>
                <LimitedButton cap="moderate" tone="ghost" danger onClick={() => act.open(r, "remove")}>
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
    </ListScreen>
  );
}

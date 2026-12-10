"use client";

/** PL1 People (723:19624) on GET /user/admin/list; a row opens today's person drawer until P1 lands. */

import * as React from "react";
import { ExportMenu } from "@moa/app-kit";
import { DcChip, DcSearchField, DcSelect, DcTag } from "@moa/dc";

import { providerLabel } from "@/components/provider-icon";
import { useRouter } from "next/navigation";
import { useExportUsers, type AdminUser } from "@/features/users";
import { AdminPageHeader } from "../ui/page-header";
import { useCanV2 } from "../ui/role-limit";
import { SectionError, SectionLoading } from "../ui/section";
import { ListEmpty, ListHead, ListPager, ListPanel, ListRow, PersonCell } from "../ui/table";
import { PEOPLE_VIEWS, SIGN_IN_OPTIONS, SORT_OPTIONS, TYPE_LABEL, TYPE_OPTIONS, usePeople, useViewCount, type PeopleView } from "./people-data";

// Figma PL1: 340 / 220 / 100 / 90 / 110 / 100 at gap 12 inside the 1020 row.
const GRID = "gap-3 grid-cols-[minmax(0,340fr)_minmax(0,220fr)_minmax(0,100fr)_minmax(0,90fr)_minmax(0,110fr)_minmax(0,100fr)]";

/** "12 Mar 2025", or "Today 09:14". */
export function joinedLabel(iso: string | null | undefined, now: Date = new Date()): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const zone = { timeZone: "Asia/Kolkata" } as const;
  const day = (x: Date) => x.toLocaleDateString("en-GB", zone);
  if (day(d) === day(now)) return `Today ${d.toLocaleTimeString("en-GB", { ...zone, hour: "2-digit", minute: "2-digit", hour12: false })}`;
  return d.toLocaleDateString("en-GB", { ...zone, day: "numeric", month: "short", year: "numeric" });
}

function ViewChip({ view, on, onPick }: { view: (typeof PEOPLE_VIEWS)[number]; on: boolean; onPick: (v: PeopleView) => void }) {
  const count = useViewCount(view.id);
  return <DcChip on={on} label={view.label} count={count == null ? undefined : <span className="dc-mono">{count.toLocaleString("en-IN")}</span>} onClick={() => onPick(view.id)} />;
}

function Row({ user, onOpen }: { user: AdminUser; onOpen: () => void }) {
  const name = user.full_name || user.username;
  const sub = user.user_type === "club" ? "club login" : `@${user.username}`;
  return (
    <ListRow grid={GRID} className="py-3" onOpen={onOpen} label={`Open ${name}`}>
      <PersonCell name={name} sub={sub} avatar={32} spaced />
      <span className="truncate text-dc-text">{user.email ?? "—"}</span>
      <span>{TYPE_LABEL[user.user_type] ?? user.user_type}</span>
      <span className="text-dc-text">{providerLabel(user.provider)}</span>
      <span className="text-dc-text">{joinedLabel(user.created_at)}</span>
      <span>{user.is_active ? <DcTag tone="good">Active</DcTag> : <DcTag tone="bad">Suspended</DcTag>}</span>
    </ListRow>
  );
}

export function People() {
  const { params, view, sort, type, signIn, filters, page, hasCounts } = usePeople();
  const canExport = useCanV2("export_data");
  const exportUsers = useExportUsers();
  const router = useRouter();
  const all = useViewCount("all");
  const rows = page.data?.items ?? [];
  const total = page.data?.total ?? null;
  const sortLabel = SORT_OPTIONS.find((o) => o.value === sort)!.label;

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="People"
        subtitle={`${all == null ? "" : `${all.toLocaleString("en-IN")} people · `}app users, club logins, admins and guests`}
        actions={canExport ? <ExportMenu variant="ghost" busy={exportUsers.isPending} disabled={total === 0} onExport={(format) => exportUsers.mutate({ filters, format })} /> : null}
      />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Views">
        {PEOPLE_VIEWS.filter((v) => v.id !== "week" || hasCounts).map((v) => (
          <ViewChip key={v.id} view={v} on={v.id === view} onPick={(id) => params.setParam("view", id === "all" ? undefined : id)} />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <DcSearchField value={params.searchInput} onChange={params.setSearchInput} placeholder="Name, email or @username…" label="Search people" className="min-w-60 flex-1" />
        <DcSelect label="Type" value={type ?? ""} options={TYPE_OPTIONS} onChange={(v) => params.setParam("type", v || undefined)} />
        <DcSelect label="Sign-in" value={signIn ?? ""} options={SIGN_IN_OPTIONS} onChange={(v) => params.setParam("signin", v || undefined)} />
        <DcSelect label="Sort" value={sort} options={SORT_OPTIONS} onChange={(v) => params.setParam("sort", v === "newest" ? undefined : v)} />
      </div>
      <ListPanel
        eyebrow={total == null ? "People" : `${total.toLocaleString("en-IN")}${page.data?.capped ? "+" : ""} people`}
        meta={sortLabel}
        footer={
          page.data && rows.length > 0 ? (
            <ListPager
              offset={params.offset}
              shown={rows.length}
              total={total}
              capped={page.data.capped}
              hasPrev={params.page > 1}
              hasNext={total != null ? params.offset + rows.length < total : rows.length >= params.pageSize}
              onPrev={() => params.setPage(params.page - 1)}
              onNext={() => params.setPage(params.page + 1)}
              busy={page.isPlaceholderData}
            />
          ) : null
        }
      >
        <ListHead grid={GRID}>
          <span>Person</span>
          <span>Email</span>
          <span>Type</span>
          <span>Signs in</span>
          <span>Joined</span>
          <span>Status</span>
        </ListHead>
        {page.isError ? (
          <SectionError what="People" error={page.error} onRetry={() => void page.refetch()} retrying={page.isFetching} />
        ) : !page.data ? (
          <SectionLoading rows={6} />
        ) : rows.length === 0 ? (
          <ListEmpty>No one matches these filters.</ListEmpty>
        ) : (
          rows.map((u) => <Row key={u.id} user={u} onOpen={() => router.push(`/v2/people/${u.id}`)} />)
        )}
      </ListPanel>
    </div>
  );
}

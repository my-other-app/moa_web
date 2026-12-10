"use client";

/**
 * OR1 Organisations (715:17215) on GET /orgs/admin/list: views with counts
 * (one limit=1 call each), search, type, sort, Export, New organisation,
 * "Showing 5 of 64 · Load more". A row opens OR2, where Block… / Unblock
 * live (Figma's list has no row action). Clubs / events / followers per row
 * come with backend batch 3 (waits on deploy; "—" before); city (batch 8),
 * created_at / blocked_at and the sort param are proposed (batch 19).
 */

import * as React from "react";
import { useRouter } from "next/navigation";
import { useListParams } from "@moa/app-kit";
import { DcButton, DcSearchField, DcSelect, DcTag } from "@moa/dc";

import { DialogTrigger } from "@moa/ui";

import { OrgFormDialog } from "@/features/orgs";
import { ListExport } from "../ui/export";
import { ListScreen, ViewChips, countEyebrow, monthLabel, num, shortDayLabel } from "../ui/list-screen";
import { useCanV2 } from "../ui/role-limit";
import { ListRow, PersonCell } from "../ui/table";
import { ORG_SORTS, ORG_TYPE_LABEL, ORG_TYPE_OPTIONS, ORG_VIEWS, fetchOrgPage, orgQuery, orgSortOf, orgViewOf, useOrgPage, type OrgRow, type OrgView } from "./orgs-data";

// Figma OR1: 328 / 110 / 70 / 80 / 90 / 190 / 80 at gap 12 inside the 1020 row.
const GRID = "gap-3 grid-cols-[minmax(0,328fr)_minmax(0,110fr)_minmax(0,70fr)_minmax(0,80fr)_minmax(0,90fr)_minmax(0,190fr)_minmax(0,80fr)]";
const PAGE = 25;

function useViewCount(view: OrgView): number | null {
  const q = useOrgPage(orgQuery(view, undefined, "", 0, 1));
  return q.data?.total ?? null;
}

function OrgViews({ value, onPick }: { value: OrgView; onPick: (v: OrgView) => void }) {
  const counts = {
    all: useViewCount("all"),
    colleges: useViewCount("colleges"),
    companies: useViewCount("companies"),
    communities: useViewCount("communities"),
    blocked: useViewCount("blocked"),
  };
  return <ViewChips views={ORG_VIEWS.map((v) => ({ ...v, count: counts[v.id] }))} value={value} onPick={onPick} />;
}

export function Organisations() {
  const router = useRouter();
  const params = useListParams({ pageSize: PAGE });
  const view = orgViewOf(params.param("view"));
  const type = params.param("type");
  const sort = orgSortOf(params.param("sort"));
  const query = orgQuery(view, type, params.search, params.offset, params.pageSize, sort);
  const page = useOrgPage(query);
  const canCreate = useCanV2("manage_content");

  return (
    <ListScreen<OrgRow>
      title="Organisations"
      subtitle="Colleges, companies and communities that clubs belong to"
      actions={
        <>
          <ListExport<OrgRow>
            tone="ghost"
            filename="organisations"
            columns={[
              { header: "Name", value: (o) => o.name },
              { header: "Type", value: (o) => ORG_TYPE_LABEL[o.type ?? ""] ?? o.type ?? "" },
              { header: "City", value: (o) => o.city ?? "" },
              { header: "Email", value: (o) => o.email ?? "" },
              { header: "Phone", value: (o) => o.phone ?? "" },
              { header: "Website", value: (o) => o.website ?? "" },
              { header: "Address", value: (o) => o.address ?? "" },
              { header: "Clubs", value: (o) => o.clubs_count ?? "" },
              { header: "Events", value: (o) => o.events_count ?? "" },
              { header: "Followers", value: (o) => o.followers_count ?? "" },
              { header: "Blocked", value: (o) => (o.is_blocked ? "yes" : "no") },
            ]}
            fetchPage={(offset, limit) => fetchOrgPage({ ...query, offset, limit })}
            disabled={page.data?.total === 0}
          />
          {canCreate ? (
            <OrgFormDialog
              trigger={
                <DialogTrigger asChild>
                  <DcButton>New organisation</DcButton>
                </DialogTrigger>
              }
            />
          ) : null}
        </>
      }
      views={<OrgViews value={view} onPick={(v) => params.setParam("view", v === "all" ? undefined : v)} />}
      filters={
        <>
          <DcSearchField value={params.searchInput} onChange={params.setSearchInput} placeholder="Search organisation or contact…" label="Search organisations" className="min-w-60 flex-1" />
          {view === "all" || view === "blocked" ? <DcSelect label="Type" value={type ?? ""} options={ORG_TYPE_OPTIONS} onChange={(v) => params.setParam("type", v || undefined)} /> : null}
          <DcSelect label="Sort" value={sort} options={ORG_SORTS} onChange={(v) => params.setParam("sort", v === "clubs" ? undefined : v)} />
        </>
      }
      eyebrow={countEyebrow(page.data?.total, "organisation", "organisations")}
      meta={ORG_SORTS.find((s) => s.value === sort)!.meta}
      grid={GRID}
      head={["Organisation", "Type", "Clubs", "Events", "Followers", "Contact", "Status"]}
      query={page}
      what="Organisations"
      empty={params.search ? "No organisation matches that search." : "No organisations here."}
      offset={params.offset}
      page={params.page}
      pageSize={params.pageSize}
      onPage={params.setPage}
      more={{ onMore: params.setPageSize }}
      renderRow={(o) => (
        <ListRow key={o.id} grid={GRID} className="py-3" onOpen={() => router.push(`/v2/organisations/${o.id}`)} label={`Open ${o.name}`}>
          <PersonCell avatar="none" name={o.name} sub={orgMeta(o)} />
          <span className="text-dc-text">{ORG_TYPE_LABEL[o.type ?? ""] ?? o.type ?? "—"}</span>
          <span className="text-right">{num(o.clubs_count)}</span>
          <span className="text-right">{num(o.events_count)}</span>
          <span className="text-right">{num(o.followers_count)}</span>
          <span className="truncate text-dc-text">{o.email || o.phone || o.website || "No contact"}</span>
          <span>{o.is_blocked ? <DcTag tone="bad">Blocked</DcTag> : <DcTag tone="good">Active</DcTag>}</span>
        </ListRow>
      )}
    />
  );
}

/** "Kochi · since Jan 2025" / "Thrissur · blocked 2 Nov"; the address while the server sends no city. */
export function orgMeta(o: OrgRow): string {
  const place = o.city || o.address || "";
  const when = o.is_blocked && o.blocked_at ? `blocked ${shortDayLabel(o.blocked_at)}` : o.created_at ? `since ${monthLabel(o.created_at)}` : "";
  return [place, when].filter(Boolean).join(" · ");
}

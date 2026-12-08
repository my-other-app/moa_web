"use client";

/**
 * OR1 Organisations (715:17215) on GET /orgs/admin/list: views with counts
 * (one limit=1 call each), search, type, Export, New organisation; Block /
 * Unblock with a confirm. A row opens OR2. Clubs / events / followers per
 * row come with backend batch 3 (waits on deploy; "—" before); no sort param.
 */

import * as React from "react";
import { useRouter } from "next/navigation";
import { useListParams } from "@moa/app-kit";
import { DcSearchField, DcSelect, DcTag } from "@moa/dc";

import { NewOrgButton, useSetOrgBlocked } from "@/features/orgs";
import { AdminConfirm } from "../ui/confirm";
import { ListExport } from "../ui/export";
import { ListScreen, ViewChips, countEyebrow, num, useRowAction } from "../ui/list-screen";
import { LimitedButton, useCanV2 } from "../ui/role-limit";
import { ListRow, PersonCell } from "../ui/table";
import { ORG_TYPE_LABEL, ORG_TYPE_OPTIONS, ORG_VIEWS, fetchOrgPage, orgQuery, orgViewOf, useOrgPage, type OrgRow, type OrgView } from "./orgs-data";

const GRID = "grid-cols-[minmax(0,2.4fr)_minmax(0,0.9fr)_minmax(0,0.6fr)_minmax(0,0.6fr)_minmax(0,0.8fr)_minmax(0,1.4fr)_minmax(0,0.9fr)_minmax(0,0.8fr)]";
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
  const query = orgQuery(view, type, params.search, params.offset, params.pageSize);
  const page = useOrgPage(query);
  const block = useSetOrgBlocked();
  const act = useRowAction<OrgRow, "block" | "unblock">();
  const canCreate = useCanV2("manage_content");

  return (
    <ListScreen<OrgRow>
      title="Organisations"
      subtitle="Colleges, companies and communities that clubs belong to"
      actions={
        <>
          <ListExport<OrgRow>
            filename="organisations"
            columns={[
              { header: "Name", value: (o) => o.name },
              { header: "Type", value: (o) => ORG_TYPE_LABEL[o.type ?? ""] ?? o.type ?? "" },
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
          {canCreate ? <NewOrgButton /> : null}
        </>
      }
      views={<OrgViews value={view} onPick={(v) => params.setParam("view", v === "all" ? undefined : v)} />}
      filters={
        <>
          <DcSearchField value={params.searchInput} onChange={params.setSearchInput} placeholder="Name or address…" label="Search organisations" className="min-w-60 flex-1" />
          {view === "all" || view === "blocked" ? <DcSelect label="Type" value={type ?? ""} options={ORG_TYPE_OPTIONS} onChange={(v) => params.setParam("type", v || undefined)} /> : null}
        </>
      }
      eyebrow={countEyebrow(page.data?.total, "organisation", "organisations")}
      meta="Name A–Z"
      grid={GRID}
      head={["Organisation", "Type", "Clubs", "Events", "Followers", "Contact", "Status", ""]}
      query={page}
      what="Organisations"
      empty={params.search ? "No organisation matches that search." : "No organisations here."}
      offset={params.offset}
      page={params.page}
      pageSize={params.pageSize}
      onPage={params.setPage}
      renderRow={(o) => (
        <ListRow key={o.id} grid={GRID} onOpen={() => router.push(`/v2/organisations/${o.id}`)} label={`Open ${o.name}`}>
          <PersonCell name={o.name} sub={o.address} />
          <span>{ORG_TYPE_LABEL[o.type ?? ""] ?? o.type ?? "—"}</span>
          <span className="dc-mono">{num(o.clubs_count)}</span>
          <span className="dc-mono">{num(o.events_count)}</span>
          <span className="dc-mono">{num(o.followers_count)}</span>
          <span className="truncate">{o.email || o.phone || o.website || "—"}</span>
          <span>{o.is_blocked ? <DcTag tone="bad">Blocked</DcTag> : o.is_verified ? <DcTag tone="good">Verified</DcTag> : <DcTag tone="neutral">Listed</DcTag>}</span>
          <span className="flex justify-end" onClick={(e) => e.stopPropagation()}>
            <LimitedButton cap="moderate" tone="ghost" danger={!o.is_blocked} onClick={() => act.open(o, o.is_blocked ? "unblock" : "block")}>
              {o.is_blocked ? "Unblock" : "Block…"}
            </LimitedButton>
          </span>
        </ListRow>
      )}
    >
      <AdminConfirm
        open={act.row != null}
        onOpenChange={(v) => (v ? undefined : act.close())}
        spec={
          act.action === "unblock"
            ? { title: `Unblock ${act.row?.name ?? ""}?`, body: "Its clubs show in the app again.", confirmLabel: "Unblock" }
            : { title: `Block ${act.row?.name ?? ""}?`, body: "Its clubs and their events are hidden from the app until you unblock it.", confirmLabel: "Block", danger: true }
        }
        onConfirm={() => block.mutateAsync({ id: act.row!.id, blocked: act.action === "block" })}
      />
    </ListScreen>
  );
}

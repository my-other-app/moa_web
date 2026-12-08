"use client";

/**
 * OR2 Organisation page (723:20572) on GET /orgs/{id} and
 * /orgs/admin/{id}/analytics: Block… / Unblock, Edit (today's form dialog),
 * KPIs clubs / events / followers; tabs Clubs and Events (server-paged by
 * org_id), History; details; Delete → Trash for 30 days.
 *
 * Waits on deploy (batch 6 D16): the Students tile (profiles naming the
 * organisation, of them those signed in at its college domain) and the
 * "College domain" fact; an older server sends neither and they are left
 * out. Waits on backend: clubs paying / events this term (left out, not zero).
 */

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api } from "@moa/app-kit";
import { DcButton, DcKpiCard, DcTag } from "@moa/dc";

import { fetchClubs } from "@/features/clubs";
import { fetchEvents } from "@/features/events";
import { OrgFormDialog, orgSchema, useDeleteOrg, useOrgAnalytics, useSetOrgBlocked, type Org } from "@/features/orgs";
import { useAdminCrumbs } from "../shell/admin-shell";
import { AdminConfirm } from "../ui/confirm";
import { ActionsPanel, DetailBanner, DetailGate, DetailHeader, DetailTabs, Facts, KpiRow, useDetailTab } from "../ui/detail";
import { dayLabel, num } from "../ui/list-screen";
import { PagedPanel, RecordHistory } from "../ui/record-lists";
import { LimitedButton, useCanV2 } from "../ui/role-limit";
import { ListRow, PersonCell } from "../ui/table";
import { ORG_TYPE_LABEL } from "./orgs-data";
import { studentsCaption } from "../data/batch6";

const TABS = ["clubs", "events", "history"] as const;
type Tab = (typeof TABS)[number];
const CLUB_GRID = "grid-cols-[minmax(0,2.4fr)_minmax(0,0.8fr)_minmax(0,0.8fr)_minmax(0,0.9fr)]";
const EVENT_GRID = "grid-cols-[minmax(0,2.4fr)_minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,0.8fr)]";

function useOrgDetail(orgId: number) {
  return useQuery({ queryKey: ["admin-v2", "orgs", "detail", String(orgId)], queryFn: async () => orgSchema.parse(await api.get<unknown>(`/api/v1/orgs/${orgId}`)), staleTime: 30_000 });
}

export function Organisation({ orgId }: { orgId: number }) {
  const router = useRouter();
  const org = useOrgDetail(orgId);
  const analytics = useOrgAnalytics(orgId);
  const block = useSetOrgBlocked();
  const remove = useDeleteOrg();
  const canEdit = useCanV2("manage_content");
  const seesHistory = useCanV2("see_internal");
  const [tab, setTab] = useDetailTab<Tab>(TABS);
  const [act, setAct] = React.useState<"block" | "unblock" | "delete" | null>(null);
  const [editing, setEditing] = React.useState(false);
  useAdminCrumbs([{ label: "Platform" }, { label: "Organisations", href: "/v2/organisations" }, { label: org.data?.name ?? "Organisation" }]);

  return (
    <DetailGate query={org} what="Organisation" back={{ href: "/v2/organisations", label: "Organisations" }}>
      {(o: Org) => {
        const a = analytics.data;
        return (
          <div className="flex flex-col gap-5">
            <DetailHeader
              back={{ href: "/v2/organisations", label: "Organisations" }}
              title={o.name}
              tags={
                <>
                  <DcTag tone="neutral" dot={false}>
                    {ORG_TYPE_LABEL[o.type ?? ""] ?? o.type ?? "Organisation"}
                  </DcTag>
                  {o.is_blocked ? <DcTag tone="bad">Blocked</DcTag> : null}
                </>
              }
              subtitle={o.address || undefined}
              actions={
                <>
                  <LimitedButton cap="moderate" tone="ghost" danger={!o.is_blocked} onClick={() => setAct(o.is_blocked ? "unblock" : "block")}>
                    {o.is_blocked ? "Unblock" : "Block…"}
                  </LimitedButton>
                  {canEdit ? (
                    <DcButton size="sm" onClick={() => setEditing(true)}>
                      Edit
                    </DcButton>
                  ) : null}
                </>
              }
            />
            {o.is_blocked ? <DetailBanner tone="bad" title="Blocked">Its clubs and their events are hidden from the app until you unblock it.</DetailBanner> : null}
            <KpiRow>
              <DcKpiCard label="Clubs" value={a ? num(a.total_clubs) : "—"} />
              <DcKpiCard label="Events" value={a ? num(a.total_events) : "—"} caption="all time" />
              <DcKpiCard label="Followers" value={a ? num(a.total_followers) : "—"} caption="across its clubs" />
              {a?.students != null ? <DcKpiCard label="Students" value={num(a.students)} caption={studentsCaption(a)} /> : null}
            </KpiRow>
            <div className="flex flex-col items-start gap-4 lg:flex-row">
              <div className="flex w-full min-w-0 flex-1 flex-col gap-4">
                <DetailTabs
                  label="Organisation"
                  value={tab}
                  onChange={setTab}
                  items={[
                    { value: "clubs", label: "Clubs", count: a?.total_clubs ?? null },
                    { value: "events", label: "Events", count: a?.total_events ?? null },
                    ...(seesHistory ? [{ value: "history" as const, label: "History" }] : []),
                  ]}
                />
                {tab === "clubs" ? (
                  <PagedPanel
                    eyebrow={(t) => (t == null ? "Clubs" : `${num(t)} clubs`)}
                    queryKey={["admin-v2", "orgs", "detail", String(o.id), "clubs"]}
                    fetch={async (offset, limit) => {
                      const p = await fetchClubs({ orgId: o.id, sort: "followers", order: "desc", offset, limit });
                      return { items: p.items, total: p.total ?? null };
                    }}
                    grid={CLUB_GRID}
                    head={["Club", "Followers", "Events", "Status"]}
                    pageSize={25}
                    what="Its clubs"
                    empty="No clubs in this organisation yet."
                    renderRow={(c) => (
                      <ListRow key={c.id} grid={CLUB_GRID} onOpen={() => router.push(`/v2/clubs/${c.id}`)} label={`Open ${c.name}`}>
                        <PersonCell name={c.name} sub={c.slug} />
                        <span className="dc-mono">{num(c.followers_count)}</span>
                        <span className="dc-mono">{num(c.events_count)}</span>
                        <span>{c.is_verified ? <DcTag tone="good">Verified</DcTag> : <DcTag tone="warn">Waiting</DcTag>}</span>
                      </ListRow>
                    )}
                  />
                ) : null}
                {tab === "events" ? (
                  <PagedPanel
                    eyebrow={(t) => (t == null ? "Events" : `${num(t)} events`)}
                    queryKey={["admin-v2", "orgs", "detail", String(o.id), "events"]}
                    fetch={async (offset, limit) => {
                      const p = await fetchEvents({ orgId: o.id, sort: "date", order: "desc", offset, limit });
                      return { items: p.items, total: p.total ?? null };
                    }}
                    grid={EVENT_GRID}
                    head={["Event", "Club", "Date", "Signed up"]}
                    pageSize={25}
                    what="Its events"
                    empty="No events yet."
                    renderRow={(e) => (
                      <ListRow key={e.id} grid={EVENT_GRID} onOpen={() => router.push(`/v2/events/${e.id}`)} label={`Open ${e.name}`}>
                        <span className="dc-small-medium truncate">{e.name}</span>
                        <span className="truncate">{e.club?.name ?? "—"}</span>
                        <span>{dayLabel(e.event_datetime)}</span>
                        <span className="dc-mono">{num(e.registration_count)}</span>
                      </ListRow>
                    )}
                  />
                ) : null}
                {tab === "history" && seesHistory ? <RecordHistory entityType="organization" entityId={o.id} label={o.name} /> : null}
              </div>
              <div className="flex w-full flex-col gap-4 lg:w-[360px] lg:shrink-0">
                <Facts
                  rows={[
                    ["Type", ORG_TYPE_LABEL[o.type ?? ""] ?? o.type ?? "—"],
                    ["Email", o.email || null],
                    ["Phone", o.phone || null],
                    ["Website", o.website ? <Link href={o.website} className="text-dc-link hover:underline">{o.website}</Link> : null],
                    ["Address", o.address || null],
                    ...(a?.students != null ? [["College domain", a.college_domain || null] as [string, React.ReactNode]] : []),
                  ]}
                />
                <ActionsPanel eyebrow="Owner actions">
                  <LimitedButton cap="destroy" danger onClick={() => setAct("delete")}>
                    Delete…
                  </LimitedButton>
                </ActionsPanel>
              </div>
            </div>
            {canEdit ? <OrgFormDialog org={o} open={editing} onOpenChange={setEditing} /> : null}
            <AdminConfirm
              open={act != null}
              onOpenChange={(v) => (v ? undefined : setAct(null))}
              spec={
                act === "delete"
                  ? { title: `Delete ${o.name}?`, body: "It goes to Trash for 30 days and can be restored from there.", confirmLabel: "Delete", danger: true, typed: { label: "Type DELETE to confirm", value: "DELETE" } }
                  : act === "unblock"
                    ? { title: `Unblock ${o.name}?`, body: "Its clubs show in the app again.", confirmLabel: "Unblock" }
                    : { title: `Block ${o.name}?`, body: "Its clubs and their events are hidden from the app until you unblock it.", confirmLabel: "Block", danger: true }
              }
              onConfirm={async () => {
                if (act === "delete") {
                  await remove.mutateAsync(o.id);
                  router.push("/v2/organisations");
                } else {
                  await block.mutateAsync({ id: o.id, blocked: act === "block" });
                  await org.refetch();
                }
              }}
            />
          </div>
        );
      }}
    </DetailGate>
  );
}

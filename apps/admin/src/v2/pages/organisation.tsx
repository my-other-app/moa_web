"use client";

/**
 * OR2 Organisation page (723:20572) on GET /orgs/{id} and
 * /orgs/admin/{id}/analytics: Block… / Unblock, Edit (today's form dialog),
 * KPIs clubs / events / followers; tabs Clubs and Events (server-paged by
 * org_id), History; details; Delete → Trash for 30 days.
 *
 * Waits on deploy (batch 6 D16): the Students signed in tile (those signed
 * in with a college email) and the "College domain" fact; an older server
 * sends neither and they are left out. Proposed (batch 19, optional): the
 * "2 paying" / "11 this term" captions, region, created_at, created_by_name.
 * Figma draws Clubs / Events chips only: History moved to the Activity log
 * (assumed), the Delete row sits in a Danger zone panel.
 */

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api } from "@moa/app-kit";
import { DcButton, DcKpiCard, DcPanel, DcTag } from "@moa/dc";

import { fetchClubs } from "@/features/clubs";
import { fetchEvents } from "@/features/events";
import { OrgFormDialog, orgSchema, useDeleteOrg, useOrgAnalytics, useSetOrgBlocked, type Org } from "@/features/orgs";
import { useAdminCrumbs } from "../shell/admin-shell";
import { AdminConfirm } from "../ui/confirm";
import { DetailBanner, DetailGate, DetailHeader, DetailTabs, Facts, KpiRow, PanelHead, useDetailTab } from "../ui/detail";
import { dayLabel, monthLabel, num } from "../ui/list-screen";
import { PagedPanel } from "../ui/record-lists";
import { LimitedButton, useCanV2 } from "../ui/role-limit";
import { ListRow, PersonCell } from "../ui/table";
import { ORG_TYPE_LABEL } from "./orgs-data";
import { maskPhone } from "./whatsapp-reader";
import { planCell } from "./clubs";

const TABS = ["clubs", "events"] as const;
type Tab = (typeof TABS)[number];
// Figma OR2: 338 / 90 / 70 / 110 at gap 12 inside the 644 row.
const CLUB_GRID = "gap-3 grid-cols-[minmax(0,338fr)_minmax(0,90fr)_minmax(0,70fr)_minmax(0,110fr)]";
const EVENT_GRID = "gap-3 grid-cols-[minmax(0,238fr)_minmax(0,170fr)_minmax(0,110fr)_minmax(0,90fr)]";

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
  const [tab, setTab] = useDetailTab<Tab>(TABS);
  const [act, setAct] = React.useState<"block" | "unblock" | "delete" | null>(null);
  const [editing, setEditing] = React.useState(false);
  useAdminCrumbs([{ label: "Organisations", href: "/v2/organisations" }, { label: org.data?.name ?? "Organisation" }]);

  return (
    <DetailGate query={org} what="Organisation" back={{ href: "/v2/organisations", label: "Organisations" }}>
      {(o: Org) => {
        const a = analytics.data;
        return (
          <div className="flex flex-col gap-6">
            <DetailHeader
              center
              title={o.name}
              tags={o.is_blocked ? <DcTag tone="bad">Blocked</DcTag> : null}
              subtitle={[ORG_TYPE_LABEL[o.type ?? ""] ?? o.type, o.city, o.created_at ? `on MyOtherApp since ${monthLabel(o.created_at)}` : null].filter(Boolean).join(" · ") || o.address || undefined}
              actions={
                <>
                  <LimitedButton cap="moderate" size="md" tone="ghost" onClick={() => setAct(o.is_blocked ? "unblock" : "block")}>
                    {o.is_blocked ? "Unblock" : "Block…"}
                  </LimitedButton>
                  {canEdit ? <DcButton onClick={() => setEditing(true)}>Edit</DcButton> : null}
                </>
              }
            />
            {o.is_blocked ? <DetailBanner tone="bad" title="Blocked">Its clubs and their events are hidden from the app until you unblock it.</DetailBanner> : null}
            <KpiRow>
              <DcKpiCard label="Clubs" value={a ? num(a.total_clubs) : "—"} caption={a?.paying_clubs != null ? `${num(a.paying_clubs)} paying` : undefined} />
              <DcKpiCard label="Events" value={a ? num(a.total_events) : "—"} caption={a?.events_this_term != null ? `${num(a.events_this_term)} this term` : "all time"} />
              <DcKpiCard label="Followers" value={a ? num(a.total_followers) : "—"} caption="across its clubs" />
              {a?.students != null ? <DcKpiCard label="Students signed in" value={num(a.students_with_college_email ?? a.students)} caption={a.college_domain ? "with a college email" : "no college domain on file"} /> : null}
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
                  ]}
                />
                {tab === "clubs" ? (
                  <PagedPanel
                    eyebrow={(t) => (t == null ? "Clubs" : `${num(t)} clubs`)}
                    meta="Most followers first"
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
                      <ListRow key={c.id} grid={CLUB_GRID} className="py-3" onOpen={() => router.push(`/v2/clubs/${c.id}`)} label={`Open ${c.name}`}>
                        <PersonCell avatar="none" name={c.name} sub={planCell(c) === "—" ? c.slug : planCell(c)} />
                        <span className="text-right">{num(c.followers_count)}</span>
                        <span className="text-right">{num(c.events_count)}</span>
                        <span>{c.is_verified ? <DcTag tone="good">Verified</DcTag> : <DcTag tone="info">Waiting</DcTag>}</span>
                      </ListRow>
                    )}
                  />
                ) : null}
                {tab === "events" ? (
                  <PagedPanel
                    eyebrow={(t) => (t == null ? "Events" : `${num(t)} events`)}
                    meta="Newest first"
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
                      <ListRow key={e.id} grid={EVENT_GRID} className="py-3" onOpen={() => router.push(`/v2/events/${e.id}`)} label={`Open ${e.name}`}>
                        <PersonCell avatar="none" name={e.name} sub={dayLabel(e.event_datetime)} />
                        <span className="truncate text-dc-text">{e.club?.name ?? "—"}</span>
                        <span className="text-dc-text">{dayLabel(e.event_datetime)}</span>
                        <span className="text-right">{num(e.registration_count)}</span>
                      </ListRow>
                    )}
                  />
                ) : null}
              </div>
              <div className="flex w-full flex-col gap-4 lg:w-[360px] lg:shrink-0">
                <Facts
                  rows={[
                    ["Type", ORG_TYPE_LABEL[o.type ?? ""] ?? o.type ?? "—"],
                    ["City", [o.city, o.region].filter(Boolean).join(", ") || null],
                    ["Email", o.email || null],
                    ["Phone", o.phone ? maskPhone(o.phone) : null],
                    ["Website", o.website ? <Link href={o.website.startsWith("http") ? o.website : `https://${o.website}`} className="hover:underline">{o.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}</Link> : null],
                    ["Address", o.city ? null : o.address || null],
                    ["Added by", o.created_by_name ? [o.created_by_name, o.created_at ? dayLabel(o.created_at) : null].filter(Boolean).join(" · ") : null],
                  ]}
                />
                <DcPanel>
                  <PanelHead eyebrow="Danger zone" />
                  <div className="flex h-[57px] items-center gap-3 border-t border-dc-line px-5">
                    <p className="dc-small min-w-0 flex-1 text-dc-ink">Delete organisation</p>
                    <LimitedButton cap="destroy" danger onClick={() => setAct("delete")}>
                      Delete…
                    </LimitedButton>
                  </div>
                  <p className="dc-caption border-t border-dc-line px-5 pt-[13px] pb-3 text-dc-muted">
                    Goes to Trash for 30 days.{a ? ` Its ${num(a.total_clubs)} ${a.total_clubs === 1 ? "club stays" : "clubs stay"}, without an organisation.` : ""}
                  </p>
                </DcPanel>
              </div>
            </div>
            {canEdit ? <OrgFormDialog org={o} open={editing} onOpenChange={setEditing} /> : null}
            <AdminConfirm
              open={act != null}
              onOpenChange={(v) => (v ? undefined : setAct(null))}
              spec={
                act === "delete"
                  ? { title: `Delete ${o.name}?`, body: `It goes to Trash for 30 days and can be restored from there.${a ? ` Its ${num(a.total_clubs)} ${a.total_clubs === 1 ? "club stays" : "clubs stay"}, without an organisation.` : ""}`, confirmLabel: "Delete", danger: true, typed: { label: "Type DELETE to confirm", value: "DELETE" } }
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

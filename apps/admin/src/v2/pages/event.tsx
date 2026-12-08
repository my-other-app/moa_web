"use client";

/**
 * E2 Event page (704:8436) on GET /events/info/{id}: KPIs signed up
 * (confirmed, waiting for review), ticket money, came, page views; tabs
 * Overview / Guests / Door / Edit / History. Overview: hosts and co-hosts,
 * guests who need a fix (today's review section: correct a person), the
 * details, partners; Hide from discovery… / Show in discovery (O10,
 * backend batch 3), Delete (typed DELETE; Owner). "Open in club dashboard"
 * is left out: an admin has no club session there (sign in as the owner
 * from the person page instead).
 *
 * Hidden state: the event detail doesn't carry `hidden_from_discovery`, so
 * the page asks the admin list (batch 3 `view=hidden`, narrowed to this
 * club and name) whether this event is in it; the PUT's answer then wins.
 * Waits on deploy: hide/show and that lookup (batch 3). Waits on backend:
 * sign-ups per day, refunds this week (D15). Money and Games have no frame
 * (G51): ticket money is on the KPIs and the club's payout statement;
 * games are on Events › Games.
 */

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrivalCurveCard, EventAnalyticsPanels } from "@moa/app-kit";
import { DcKpiCard, DcPanel, DcTag } from "@moa/dc";

import { EventCohostsCard, EventEditForm, EventPartnersCard, UnderReviewSection, fetchEvents, useDeleteEvent, useEvent, useEventAnalytics, useEventSummary, type AdminEventDetail } from "@/features/events";
import { fetchEventRegistrations } from "@/features/events/api";
import { setEventHidden } from "../data/console";
import { useAdminCrumbs } from "../shell/admin-shell";
import { AdminConfirm } from "../ui/confirm";
import { ActionsPanel, DetailBanner, DetailGate, DetailHeader, DetailTabs, Facts, KpiRow, LegacyTab, TwoColumns, useDetailTab } from "../ui/detail";
import { dayLabel, num, rupees } from "../ui/list-screen";
import { PagedPanel, RecordHistory } from "../ui/record-lists";
import { LimitedButton, useCanV2 } from "../ui/role-limit";
import { SectionError, SectionLoading } from "../ui/section";
import { ListRow, PersonCell } from "../ui/table";
import { eventStage } from "./events";

const TABS = ["overview", "guests", "door", "edit", "history"] as const;
type Tab = (typeof TABS)[number];
const GUEST_GRID = "grid-cols-[minmax(0,2.2fr)_minmax(0,1.6fr)_minmax(0,0.9fr)_minmax(0,0.8fr)]";

/** Whether this event is in the hidden list; null when the server can't say (older server). Exported for tests. */
export function hiddenFrom(rows: readonly { id: number; hidden_from_discovery?: boolean }[], eventId: number): boolean | null {
  const row = rows.find((r) => r.id === eventId);
  if (row) return row.hidden_from_discovery === undefined ? null : row.hidden_from_discovery;
  // Not in a batch-3 hidden list: shown. An older server ignores view= and sends no flag at all.
  return rows.length === 0 || rows.some((r) => r.hidden_from_discovery !== undefined) ? false : null;
}

function useHidden(event: AdminEventDetail) {
  return useQuery({
    queryKey: ["admin-v2", "events", "hidden", event.id],
    queryFn: async () => {
      const page = await fetchEvents({ view: "hidden", clubId: event.club?.id ?? undefined, search: event.name, offset: 0, limit: 50 });
      return hiddenFrom(page.items, event.id);
    },
    staleTime: 60_000,
    retry: false,
  });
}

function GuestsPanel({ eventId }: { eventId: number }) {
  return (
    <PagedPanel
      eyebrow={(t) => (t == null ? "Guests" : `${num(t)} guests`)}
      queryKey={["admin-v2", "events", "detail", String(eventId), "guests"]}
      fetch={async (offset, limit) => {
        const p = await fetchEventRegistrations(eventId, { offset, limit });
        return { items: p.items, total: p.total ?? null };
      }}
      grid={GUEST_GRID}
      head={["Guest", "College or company", "Signed up", "Status"]}
      pageSize={25}
      what="Guests"
      empty="Nobody has signed up yet."
      renderRow={(r) => (
        <ListRow key={r.id} grid={GUEST_GRID}>
          <PersonCell name={r.full_name || r.email || "Guest"} sub={r.email} />
          <span className="truncate">{r.institution || "—"}</span>
          <span>{dayLabel(r.created_at)}</span>
          <span>{r.is_attended ? <DcTag tone="good">Came</DcTag> : r.is_paid ? <DcTag tone="info">Paid</DcTag> : <DcTag tone="neutral">Signed up</DcTag>}</span>
        </ListRow>
      )}
    />
  );
}

function Door({ eventId }: { eventId: number }) {
  const s = useEventSummary(eventId);
  if (s.isError) return <DcPanel><SectionError what="The door’s figures" error={s.error} onRetry={() => void s.refetch()} retrying={s.isFetching} /></DcPanel>;
  if (!s.data) return <DcPanel><SectionLoading rows={4} /></DcPanel>;
  const d = s.data;
  return (
    <LegacyTab>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(290px,1fr))] gap-3.5">
        <ArrivalCurveCard a={d.analytics} startsAt={d.starts_at} timezone={d.timezone} fromReport={d.from_report} className="col-span-full" />
        <EventAnalyticsPanels a={d.analytics} timezone={d.timezone} fromReport={d.from_report} registered={d.registered} doorOpen={d.door_open} />
      </div>
    </LegacyTab>
  );
}

function DiscoveryControl({ event }: { event: AdminEventDetail }) {
  const qc = useQueryClient();
  const hidden = useHidden(event);
  const [open, setOpen] = React.useState<"hide" | "show" | null>(null);
  const put = useMutation({
    mutationFn: ({ hide, note }: { hide: boolean; note?: string }) => setEventHidden(event.id, hide, note),
    onSuccess: (out) => {
      qc.setQueryData(["admin-v2", "events", "hidden", event.id], out.hidden_from_discovery);
      void qc.invalidateQueries({ queryKey: ["admin-v2", "events", "list"] });
      void qc.invalidateQueries({ queryKey: ["admin-v2", "history", "event", String(event.id)] });
    },
  });
  const isHidden = hidden.data === true;
  return (
    <>
      {isHidden ? (
        <LimitedButton cap="moderate" onClick={() => setOpen("show")}>
          Show in discovery
        </LimitedButton>
      ) : (
        <LimitedButton cap="moderate" onClick={() => setOpen("hide")}>
          Hide from discovery…
        </LimitedButton>
      )}
      {hidden.data === null ? <p className="dc-caption w-full text-dc-muted">Hide from discovery isn’t on this server yet (backend batch 3).</p> : null}
      <AdminConfirm
        open={open != null}
        onOpenChange={(v) => (v ? undefined : setOpen(null))}
        spec={
          open === "show"
            ? { title: `Show ${event.name} in discovery again?`, body: "It comes back to Discover, the app’s lists and search.", confirmLabel: "Show" }
            : {
                title: `Hide ${event.name} from discovery?`,
                body: "It leaves Discover, the app’s lists and search. Its page and tickets keep working, and people who signed up keep their place.",
                confirmLabel: "Hide",
                reason: { label: "Note (for the activity log)", placeholder: "Why", min: 3 },
              }
        }
        onConfirm={({ reason }) => put.mutateAsync({ hide: open === "hide", note: reason })}
      />
    </>
  );
}

function Overview({ event }: { event: AdminEventDetail }) {
  const router = useRouter();
  const remove = useDeleteEvent();
  const [deleting, setDeleting] = React.useState(false);
  const reviews = Boolean(event.requires_approval || (event.requests_total ?? 0) > 0);
  return (
    <TwoColumns
      main={
        <>
          {reviews ? (
            <LegacyTab note="Guests who need a fix: correct a person’s details (bounced email, unknown college, duplicate).">
              <UnderReviewSection eventId={event.id} />
            </LegacyTab>
          ) : null}
          <EventCohostsCard eventId={event.id} />
          <EventPartnersCard sponsors={event.sponsors} partners={event.partners} />
        </>
      }
      side={
        <>
          <Facts
            rows={[
              ["Club", event.club ? <Link href={`/v2/clubs/${event.club.id}`} className="text-dc-link hover:underline">{event.club.name}</Link> : "—"],
              ["When", dayLabel(event.event_datetime)],
              ["Where", event.is_online ? "Online" : event.location_name || "—"],
              ["Type", event.category?.name || null],
              ["Fee", event.has_fee && event.reg_fee ? rupees(event.reg_fee) : "Free"],
              ["Places", event.max_participants ? num(event.max_participants) : "No limit"],
              ["Sign-ups close", event.reg_enddate ? dayLabel(event.reg_enddate) : null],
              ["Contact", [event.contact_name, event.contact_email, event.contact_phone].filter(Boolean).join(" · ") || null],
              ["Web address", event.slug ? `myotherapp.in/events/${event.slug}` : null],
            ]}
          />
          <ActionsPanel eyebrow="Actions">
            <DiscoveryControl event={event} />
            <LimitedButton cap="destroy" danger onClick={() => setDeleting(true)}>
              Delete…
            </LimitedButton>
          </ActionsPanel>
          <AdminConfirm
            open={deleting}
            onOpenChange={setDeleting}
            spec={{
              title: `Delete ${event.name}?`,
              body: "It goes to Trash for 30 days. People waiting for review are told it was called off.",
              confirmLabel: "Delete",
              danger: true,
              typed: { label: "Type DELETE to confirm", value: "DELETE" },
            }}
            onConfirm={async () => {
              await remove.mutateAsync(event.id);
              router.push("/v2/events");
            }}
          />
        </>
      }
    />
  );
}

export function Event({ eventId }: { eventId: number }) {
  const event = useEvent(eventId);
  const analytics = useEventAnalytics(eventId);
  const canEdit = useCanV2("manage_content");
  const seesHistory = useCanV2("see_internal");
  const [tab, setTab] = useDetailTab<Tab>(TABS);
  const name = event.data?.name ?? "Event";
  useAdminCrumbs([{ label: "Platform" }, { label: "Events", href: "/v2/events" }, { label: name }]);

  return (
    <DetailGate query={event} what="Event" back={{ href: "/v2/events", label: "Events" }}>
      {(e) => {
        const a = analytics.data;
        const stage = eventStage(e.event_datetime, e.duration);
        const waiting = e.requests_pending ?? 0;
        return (
          <div className="flex flex-col gap-5 p-6">
            <DetailHeader
              back={{ href: "/v2/events", label: "Events" }}
              title={e.name}
              tags={<DcTag tone={stage === "Live" ? "bad" : stage === "Closed" ? "neutral" : "info"}>{stage === "Upcoming" ? "Coming up" : stage}</DcTag>}
              subtitle={[e.club?.name, dayLabel(e.event_datetime), e.is_online ? "Online" : e.location_name].filter(Boolean).join(" · ")}
            />
            {waiting > 0 ? (
              <DetailBanner tone="warn" title={`${num(waiting)} waiting for review`}>
                The club confirms each registration. If the event is deleted they’re told politely.
              </DetailBanner>
            ) : null}
            <KpiRow>
              <DcKpiCard label="Signed up" value={a ? num(a.total_registrations) : "—"} caption={waiting ? `${num(waiting)} waiting for review` : e.max_participants ? `of ${num(e.max_participants)} places` : undefined} />
              <DcKpiCard label="Ticket money" value={a ? rupees(a.total_revenue) : "—"} caption={e.has_fee ? undefined : "free event"} />
              <DcKpiCard label="Came" value={a ? `${Math.round(a.attendance_rate)}%` : "—"} caption="of sign-ups" />
              <DcKpiCard label="Page views" value={num(e.page_views)} caption={a ? `${Math.round(a.conversion_rate)}% signed up` : undefined} />
            </KpiRow>
            <DetailTabs
              label="Event"
              value={tab}
              onChange={setTab}
              items={[
                { value: "overview", label: "Overview" },
                { value: "guests", label: "Guests", count: a?.total_registrations ?? null },
                { value: "door", label: "Door" },
                ...(canEdit ? [{ value: "edit" as const, label: "Edit" }] : []),
                ...(seesHistory ? [{ value: "history" as const, label: "History" }] : []),
              ]}
            />
            {tab === "overview" ? <Overview event={e} /> : null}
            {tab === "guests" ? <GuestsPanel eventId={e.id} /> : null}
            {tab === "door" ? <Door eventId={e.id} /> : null}
            {tab === "edit" && canEdit ? (
              <LegacyTab>
                <EventEditForm event={e} />
              </LegacyTab>
            ) : null}
            {tab === "history" && seesHistory ? <RecordHistory entityType="event" entityId={e.id} label={e.name} /> : null}
          </div>
        );
      }}
    </DetailGate>
  );
}

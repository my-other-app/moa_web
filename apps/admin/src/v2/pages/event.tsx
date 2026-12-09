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
import { DcButton, DcKpiCard, DcPanel, DcTag } from "@moa/dc";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@moa/ui";

import { EventEditForm, UnderReviewSection, fetchEvents, useDeleteEvent, useEvent, useEventAnalytics, useEventCohosts, useEventSummary, type AdminEventDetail } from "@/features/events";
import { CLUBS_APP } from "@/features/users";
import { fetchEventRegistrations } from "@/features/events/api";
import { setEventHidden } from "../data/console";
import { useAdminCrumbs } from "../shell/admin-shell";
import { AdminConfirm } from "../ui/confirm";
import { DetailBanner, DetailGate, DetailTabs, KpiRow, LegacyTab, PanelHead, RecordRow, TwoColumns, useDetailTab } from "../ui/detail";
import { AdminPageHeader } from "../ui/page-header";
import { guestFixRow, useSignupsByDay } from "../data/batch6";
import { GUEST_FIX_WORDS, moreByKind, useGuestFixPages, type GuestFixKind } from "../data/batch9";
import { dayLabel, num, rupees } from "../ui/list-screen";
import { PagedPanel, RecordHistory } from "../ui/record-lists";
import { LimitedButton, useCanV2 } from "../ui/role-limit";
import { SectionError, SectionLoading } from "../ui/section";
import { ListRow, PersonCell } from "../ui/table";
import { eventStage } from "./events";

const TABS = ["overview", "guests", "door", "money", "games", "edit", "history"] as const;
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
      <RecordRow title={isHidden ? "Hidden from discovery" : "Hide from discovery"} line={hidden.data === null ? "Not on this server yet (backend batch 3)" : isHidden ? "Back in Discover when shown" : "Still reachable by link"}>
        <LimitedButton cap="moderate" disabled={hidden.data === null} onClick={() => setOpen(isHidden ? "show" : "hide")}>
          {isHidden ? "Show" : "Hide"}
        </LimitedButton>
      </RecordRow>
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

/** "Sun 20 Dec 2026, 9:00–18:00" (exported for tests). */
export function whenLine(start: string | null | undefined, hours: number | null | undefined): string | null {
  if (!start) return null;
  const d = new Date(start);
  if (Number.isNaN(d.getTime())) return null;
  const z = { timeZone: "Asia/Kolkata" } as const;
  const day = d.toLocaleDateString("en-GB", { ...z, weekday: "short", day: "numeric", month: "short", year: "numeric" }).replace(",", "");
  const t = (x: Date) => x.toLocaleTimeString("en-GB", { ...z, hour: "numeric", minute: "2-digit" });
  return hours ? `${day}, ${t(d)}–${t(new Date(d.getTime() + hours * 3_600_000))}` : `${day}, ${t(d)}`;
}

/** "4.6%" under 10, "12%" above (exported for tests). */
export function pct(v: number): string {
  return v < 10 ? `${(Math.round(v * 10) / 10).toString()}%` : `${Math.round(v)}%`;
}

function SignupsChart({ eventId }: { eventId: number }) {
  const q = useSignupsByDay(eventId, 14);
  const series = q.data?.series ?? [];
  const max = Math.max(1, ...series.map((d) => d.signups));
  return (
    <DcPanel>
      <PanelHead eyebrow="Sign-ups per day" meta="Last 14 days" />
      {q.isError ? (
        <SectionError what="Sign-ups per day" error={q.error} onRetry={() => void q.refetch()} retrying={q.isFetching} />
      ) : q.isPending ? (
        <SectionLoading rows={3} />
      ) : q.data === null ? (
        <p className="dc-small px-5 py-4 text-dc-muted">Sign-ups per day aren’t on this server yet (backend batch 6).</p>
      ) : (
        <div role="img" aria-label={`Sign-ups per day: ${series.map((d) => `${d.day} ${d.signups}`).join(", ")}`} className="flex h-[140px] items-end gap-1.5 px-5 py-4">
          {series.map((d) => (
            <span key={d.day} className="min-w-0 flex-1 bg-dc-chart" style={{ height: `${(d.signups / max) * 100}%` }} />
          ))}
        </div>
      )}
    </DcPanel>
  );
}

function GuestFixes({ eventId, onCorrect }: { eventId: number; onCorrect: () => void }) {
  // Batch 9 (waits on deploy): every kind's first rows, then one kind paged by keyset.
  const [kind, setKind] = React.useState<GuestFixKind | null>(null);
  const q = useGuestFixPages(eventId, kind);
  const pages = q.data?.pages;
  if (pages?.[0] === null || q.isError) return null; // not on this server yet: the review list on Guests still corrects people
  const first = pages?.[0] ?? null;
  const items = (pages ?? []).flatMap((p) => p?.items ?? []);
  const more = first && !kind ? moreByKind(first) : [];
  return (
    <DcPanel>
      <PanelHead eyebrow={kind ? `Guests who need a fix · ${GUEST_FIX_WORDS[kind]}` : "Guests who need a fix"} meta={first ? num(kind ? (first.counts[kind] ?? items.length) : first.total) : undefined} />
      {!first ? (
        <SectionLoading rows={3} />
      ) : items.length === 0 ? (
        <p className="dc-small border-t border-dc-line px-5 py-4 text-dc-muted">Nothing to fix.</p>
      ) : (
        items.map((f, i) => {
          const r = guestFixRow(f);
          return (
            <RecordRow key={`${f.kind}-${f.registration_id ?? i}`} title={r.title} line={r.line}>
              <LimitedButton cap="moderate" onClick={onCorrect}>
                {r.button}
              </LimitedButton>
            </RecordRow>
          );
        })
      )}
      {more.length || kind ? (
        <div className="flex flex-wrap gap-2 border-t border-dc-line px-5 py-3">
          {more.map((m) => (
            <DcButton size="sm" key={m.kind} onClick={() => setKind(m.kind)}>
              {`See all ${num(m.count)}: ${GUEST_FIX_WORDS[m.kind].toLowerCase()}`}
            </DcButton>
          ))}
          {kind && q.hasNextPage ? (
            <DcButton size="sm" onClick={() => void q.fetchNextPage()} disabled={q.isFetchingNextPage}>
              Load more
            </DcButton>
          ) : null}
          {kind ? <DcButton size="sm" onClick={() => setKind(null)}>Back to all</DcButton> : null}
        </div>
      ) : null}
    </DcPanel>
  );
}

function Hosts({ event }: { event: AdminEventDetail }) {
  const cohosts = useEventCohosts(event.id);
  const rows =
    event.hosts ??
    [
      ...(event.club ? [{ club_id: event.club.id, name: event.club.name, role: "host" as const, plan: null, verified: null, can_see_guests: null }] : []),
      ...(cohosts.data?.items ?? []).filter((c) => c.status === "accepted").map((c) => ({ club_id: c.club.club_id, name: c.club.name, role: "cohost" as const, plan: null, verified: null, can_see_guests: true })),
    ];
  return (
    <DcPanel>
      <PanelHead eyebrow="Hosts" />
      {rows.map((h) => (
        <RecordRow
          key={h.club_id}
          href={`/v2/clubs/${h.club_id}`}
          title={h.name}
          line={h.role === "host" ? ["Host", h.plan ? `${h.plan} plan` : null].filter(Boolean).join(" · ") : ["Co-host", h.can_see_guests ? "can see guests" : null].filter(Boolean).join(" · ")}
        >
          {h.verified ? <DcTag tone="good">Verified</DcTag> : null}
        </RecordRow>
      ))}
    </DcPanel>
  );
}

function AdminActions({ event, guests, onCorrect }: { event: AdminEventDetail; guests: number | null; onCorrect: () => void }) {
  const router = useRouter();
  const remove = useDeleteEvent();
  const [deleting, setDeleting] = React.useState(false);
  // Deleting an event with tickets out would strand the guests: the club cancels it (refunds and tells everyone).
  const holders = event.confirmed_count ?? guests ?? 0;
  const off = holders > 0;
  return (
    <DcPanel>
      <PanelHead eyebrow="Admin actions" meta="Logged" />
      <RecordRow title="Correct a guest’s details" line="Name, email or phone">
        <LimitedButton cap="moderate" onClick={onCorrect}>
          Correct
        </LimitedButton>
      </RecordRow>
      <DiscoveryControl event={event} />
      <div className="flex flex-col gap-2 border-t border-dc-line px-5 pt-[13px] pb-3">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="dc-small-medium truncate text-dc-ink">Delete event</p>
            <p className="dc-caption truncate text-dc-muted">{off ? `Off · ${num(holders)} ${holders === 1 ? "guest holds a ticket" : "guests hold tickets"}` : "Goes to Trash for 30 days"}</p>
          </div>
          <LimitedButton cap="destroy" danger disabled={off} className={off ? "disabled:opacity-45" : undefined} onClick={() => setDeleting(true)}>
            Delete
          </LimitedButton>
        </div>
        {off ? <p className="dc-caption text-dc-muted">Cancel it from the club dashboard so every guest is refunded and told.</p> : null}
      </div>
      <AdminConfirm
        open={deleting}
        onOpenChange={setDeleting}
        spec={{ title: `Delete ${event.name}?`, body: "It goes to Trash for 30 days. People waiting for review are told it was called off.", confirmLabel: "Delete", danger: true, typed: { label: "Type DELETE to confirm", value: "DELETE" } }}
        onConfirm={async () => {
          await remove.mutateAsync(event.id);
          router.push("/v2/events");
        }}
      />
    </DcPanel>
  );
}

function Overview({ event, guests, onCorrect }: { event: AdminEventDetail; guests: number | null; onCorrect: () => void }) {
  return (
    <TwoColumns
      main={
        <>
          <SignupsChart eventId={event.id} />
          <GuestFixes eventId={event.id} onCorrect={onCorrect} />
        </>
      }
      side={
        <>
          <Hosts event={event} />
          <AdminActions event={event} guests={guests} onCorrect={onCorrect} />
        </>
      }
    />
  );
}

function MoreActions({ event, onTab }: { event: AdminEventDetail; onTab: (t: Tab) => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <DcButton tone="ghost">More actions</DcButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="dc rounded-dc-xl border border-dc-line bg-dc-bg p-1 text-dc-ink">
        {event.slug ? <DropdownMenuItem onSelect={() => void navigator.clipboard?.writeText(`https://myotherapp.in/events/${event.slug}`)}>Copy the event’s link</DropdownMenuItem> : null}
        <DropdownMenuItem onSelect={() => onTab("edit")}>Edit details</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onTab("history")}>See history</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function Event({ eventId }: { eventId: number }) {
  const event = useEvent(eventId);
  const analytics = useEventAnalytics(eventId);
  const canEdit = useCanV2("manage_content");
  const seesHistory = useCanV2("see_internal");
  const [tab, setTab] = useDetailTab<Tab>(TABS);
  const name = event.data?.name ?? "Event";
  useAdminCrumbs([{ label: "Events", href: "/v2/events" }, { label: name }]);

  return (
    <DetailGate query={event} what="Event" back={{ href: "/v2/events", label: "Events" }}>
      {(e) => {
        const a = analytics.data;
        const waiting = e.requests_pending ?? 0;
        const signed = a ? a.total_registrations : null;
        const r = e.refunds;
        return (
          <div className="flex flex-col gap-6">
            <AdminPageHeader
              title={e.name}
              subtitle={[e.club?.name, whenLine(e.event_datetime, e.duration), e.is_online ? "Online" : e.location_name, e.has_fee && e.reg_fee ? `paid ${rupees(e.reg_fee)}` : "free"].filter(Boolean).join(" · ")}
              actions={
                <>
                  <MoreActions event={e} onTab={setTab} />
                  <DcButton href={`${CLUBS_APP}/events/${e.id}`}>Open in club dashboard</DcButton>
                </>
              }
            />
            {waiting > 0 ? (
              <DetailBanner tone="warn" title={`${num(waiting)} waiting for review`}>
                The club confirms each registration. If the event is deleted they’re told politely.
              </DetailBanner>
            ) : null}
            <DetailTabs
              label="Event"
              value={tab}
              onChange={setTab}
              items={[
                { value: "overview", label: "Overview" },
                { value: "guests", label: "Guests", count: signed },
                { value: "door", label: "Door" },
                { value: "money", label: "Money" },
                { value: "games", label: "Games" },
                ...(canEdit ? [{ value: "edit" as const, label: "Edit" }] : []),
                ...(seesHistory ? [{ value: "history" as const, label: "History" }] : []),
              ]}
            />
            <KpiRow>
              <DcKpiCard
                label="Signed up"
                value={signed != null ? num(signed) : "—"}
                caption={e.confirmed_count != null ? [`${num(e.confirmed_count)} confirmed`, e.waitlist_count ? `${num(e.waitlist_count)} on waitlist` : null].filter(Boolean).join(" · ") : waiting ? `${num(waiting)} waiting for review` : e.max_participants ? `of ${num(e.max_participants)} places` : undefined}
              />
              <DcKpiCard label="Ticket money" value={a ? rupees(a.total_revenue) : "—"} caption={!e.has_fee ? "free event" : e.payments_to === "platform" ? "Held for the club" : e.payments_to === "club" ? "Paid to the club’s Razorpay" : undefined} />
              <DcKpiCard label="Refunds" value={r ? num(r.count) : "—"} caption={r ? [rupees(r.amount), r.this_week ? `${num(r.this_week)} this week` : null].filter(Boolean).join(" · ") : "not on this server yet"} />
              <DcKpiCard label="Page views" value={num(e.page_views)} caption={a ? `${pct(a.conversion_rate)} signed up` : undefined} />
            </KpiRow>
            {tab === "overview" ? <Overview event={e} guests={signed} onCorrect={() => setTab("guests")} /> : null}
            {tab === "guests" ? (
              <div className="flex flex-col gap-4">
                {e.requires_approval || (e.requests_total ?? 0) > 0 ? (
                  <LegacyTab note="Correct a person’s details (bounced email, unknown college, duplicate).">
                    <UnderReviewSection eventId={e.id} />
                  </LegacyTab>
                ) : null}
                <GuestsPanel eventId={e.id} />
              </div>
            ) : null}
            {tab === "door" ? <Door eventId={e.id} /> : null}
            {tab === "money" ? (
              <LegacyTab note="Ticket money per club is on its payout statement.">
                {e.club ? (
                  <Link href={`/v2/payouts/${e.club.id}`} className="dc-small-medium text-dc-link hover:underline">
                    {e.club.name}’s payout statement →
                  </Link>
                ) : null}
              </LegacyTab>
            ) : null}
            {tab === "games" ? (
              <LegacyTab note="Games run at this event (Hero Cards, Scavenger Hunt) are on Games at events.">
                <Link href={`/v2/games?event=${e.id}`} className="dc-small-medium text-dc-link hover:underline">
                  Open Games at events →
                </Link>
              </LegacyTab>
            ) : null}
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

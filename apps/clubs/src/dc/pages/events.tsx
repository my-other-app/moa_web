"use client";

/**
 * Events (Figma E1 "upcoming (empty)", E2 "past").
 *
 * One list for everything the club runs or co-hosts: status tabs, Hosted /
 * Co-hosted, search and sort in the URL; rows grouped by month (behind) or
 * by nearness (ahead). Pending co-host invitations sit above the tabs and are
 * answered here — the separate Invitations page folds into this one.
 *
 * Kept from the current list: plan cap on New event, the row menu (edit,
 * duplicate, public link, delete with its warning), host-only rules on
 * co-hosted rows, the sign-up signal line, paging.
 */

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarIcon, CalendarPlusIcon, ChevronRightIcon, MapPinIcon, SearchXIcon } from "lucide-react";
import { useListParams } from "@moa/app-kit";
import { cn } from "@moa/ui";

import { useAccess } from "@/features/access";
import { useAnswerInvitation, useInvitations } from "@/features/cohosts/queries";
import { canAnswerInvites, splitInvitations, type Invitation } from "@/features/cohosts/schemas";
import { DuplicateDialog, signalOf, useClubEvents, useEventsFigures, type ClubEvent, type EventScope, type EventSort, type EventsFigures } from "@/features/events";
import { EVENT_ROLE_FILTERS, type EventRoleFilter } from "@/features/events/schemas";
import { useLimitGate } from "@/features/plan";

import { useDcPage } from "../shell/dc-shell";
import { V2 } from "../shell/nav";
import { DcDateTile, DcEmptyState, DcPager, DcSearchField, DcSegmented, DcTabs } from "../ui/controls";
import { DcEventMenu } from "../ui/event-menu";
import { DcButton, DcEyebrow, DcPageHeader, DcSelect, DcStatusBadge, type EventStage } from "../ui/primitives";
import { DcErrorState } from "../ui/states";
import { useIsClient } from "../ui/use-client";

const PAGE_SIZE = 20;
const TZ = "Asia/Kolkata";
const DAY = 86_400_000;

const SCOPES: readonly { value: EventScope; label: string }[] = [
  { value: "upcoming", label: "Upcoming" },
  { value: "now", label: "Live now" },
  { value: "draft", label: "Drafts" },
  { value: "past", label: "Past" },
  { value: "all", label: "All" },
];
const SORTS: readonly { value: EventSort; label: string }[] = [
  { value: "soonest", label: "Soonest first" },
  { value: "latest", label: "Latest first" },
  { value: "registered", label: "Most registered" },
  { value: "viewed", label: "Most viewed" },
];
const ROLES: readonly { value: EventRoleFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "hosted", label: "Hosted" },
  { value: "cohosted", label: "Co-hosted" },
];

const n = (v: number | null | undefined) => (v ?? 0).toLocaleString("en-IN");
const plural = (v: number, one: string, many: string) => `${n(v)} ${v === 1 ? one : many}`;
const time = (iso: string | null | undefined) => (iso ? new Date(iso).getTime() : null);

export function stageOf(status: ClubEvent["status"]): EventStage {
  switch (status) {
    case "draft":
      return "Draft";
    case "live":
      return "Live";
    case "cancelled":
      return "Cancelled";
    case "closed":
    case "archived":
      return "Closed";
    default:
      return "Published";
  }
}

function dateParts(iso: string | null | undefined) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const f = (o: Intl.DateTimeFormatOptions) => d.toLocaleString("en-IN", { timeZone: TZ, ...o });
  return {
    day: f({ day: "numeric" }),
    month: f({ month: "short" }),
    // "Sun 20 Dec · 9:00 am"
    line: `${f({ weekday: "short" })} ${f({ day: "numeric" })} ${f({ month: "short" })} · ${f({ hour: "numeric", minute: "2-digit", hour12: true }).toLowerCase()}`,
  };
}

/** Under which eyebrow a row sits: month behind, nearness ahead. */
function groupOf(e: ClubEvent, scope: EventScope, now: number): string {
  const start = time(e.event_datetime);
  if (start === null) return "Undated";
  if (scope === "past" || scope === "draft" || (scope === "all" && start < now)) {
    return new Date(start).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: TZ });
  }
  if (e.door_open || e.status === "live") return "Happening now";
  const days = (start - now) / DAY;
  if (days < 1) return "Today";
  if (days < 7) return "This week";
  if (days < 30) return "This month";
  return "Later";
}

/** The line under the title. */
function summary(scope: EventScope, f: EventsFigures | undefined, rows: ClubEvent[], total: number): string {
  if (!f) return "Everything your club runs, past and next.";
  if (scope === "past") {
    const confirmed = rows.reduce((s, r) => s + (r.registration_count ?? 0), 0);
    const inn = rows.reduce((s, r) => s + Math.max(r.checked_in ?? 0, r.attended_count ?? 0), 0);
    const turnout = confirmed > 0 ? Math.round((inn / confirmed) * 100) : null;
    return [plural(total, "past event", "past events"), `${n(confirmed)} confirmed`, `${n(inn)} checked in`, turnout !== null ? `${turnout}% turnout` : null].filter(Boolean).join(" · ");
  }
  const parts = [f.upcoming > 0 ? `${n(f.upcoming)} upcoming` : "Nothing upcoming"];
  if (f.upcoming > 0) parts.push(`${n(f.registered)} registered`);
  if (f.collected > 0) parts.push(`₹${n(Math.round(f.collected))} collected`);
  if (f.past > 0) parts.push(plural(f.past, "past event", "past events"));
  if (f.drafts > 0) parts.push(plural(f.drafts, "draft", "drafts"));
  return parts.join(" · ");
}

/* ── Co-host invitation banner ────────────────────────────────────────── */

function InviteBanner({ invite, canAnswer }: { invite: Invitation; canAnswer: boolean }) {
  const answer = useAnswerInvitation();
  const when = dateParts(invite.event.event_datetime);
  const where = invite.event.is_online ? "Online" : invite.event.location_name;
  const detail = [when ? when.line.split(" · ")[0] : "Date to be set", where, "you’d see guests and help at the door. Invites used to live under Invitations."].filter(Boolean).join(" · ");
  return (
    <div className="flex w-full flex-col gap-3 rounded-dc-lg bg-dc-link-soft px-4 py-3.5 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="dc-small-medium text-dc-ink">
          {invite.host.name} invited you to co-host {invite.event.name}
        </p>
        <p className="dc-caption text-dc-text">{invite.note ? `“${invite.note}” · ${detail}` : detail}</p>
      </div>
      {canAnswer ? (
        <div className="flex shrink-0 items-center gap-2">
          <DcButton size="sm" tone="ghost" disabled={answer.isPending} onClick={() => answer.mutate({ id: invite.id, answer: "decline" })}>
            Decline
          </DcButton>
          <DcButton size="sm" disabled={answer.isPending} onClick={() => answer.mutate({ id: invite.id, answer: "accept" })}>
            Accept
          </DcButton>
        </div>
      ) : (
        <p className="dc-caption shrink-0 text-dc-muted">An owner or admin can answer this.</p>
      )}
    </div>
  );
}

/* ── Event row ────────────────────────────────────────────────────────── */

function Figure({ value, label }: { value: React.ReactNode; label: string }) {
  return (
    <span className="flex min-w-0 flex-col gap-0.5">
      <span className="dc-metric-m whitespace-nowrap text-dc-ink">{value}</span>
      <span className="dc-eyebrow whitespace-nowrap text-dc-muted">{label}</span>
    </span>
  );
}

function figuresOf(e: ClubEvent, now: number): { value: React.ReactNode; label: string }[] {
  const reg = e.registration_count ?? 0;
  const end = time(e.ends_at) ?? time(e.event_datetime);
  const over = e.status === "closed" || e.status === "archived" || (end !== null && end < now);
  const out: { value: React.ReactNode; label: string }[] = [];
  if (e.requires_approval && e.requests_total != null) out.push({ value: n(e.requests_total), label: "Applications" });
  if (over) {
    const inn = Math.max(e.checked_in ?? 0, e.attended_count ?? 0);
    out.push({ value: n(reg), label: "Confirmed" });
    out.push({ value: reg > 0 ? `${n(inn)} · ${Math.round((inn / reg) * 100)}%` : n(inn), label: "Checked in" });
    return out;
  }
  if (e.requires_approval && (e.requests_pending ?? 0) > 0) out.push({ value: n(e.requests_pending), label: "To review" });
  out.push({ value: e.max_participants ? `${n(reg)} / ${n(e.max_participants)}` : n(reg), label: e.requires_approval ? "Confirmed" : "Registered" });
  if (!e.requires_approval) out.push({ value: n(e.page_views), label: "Views" });
  return out.slice(0, 3);
}

const SIGNAL_TONE = { admit: "text-dc-good-ink", caution: "text-[#a16207] dark:text-[#e3b341]", refuse: "text-dc-live", muted: "text-dc-muted" } as const;

function EventRow({ e, now }: { e: ClubEvent; now: number }) {
  const d = dateParts(e.event_datetime);
  const href = `${V2}/events/${e.id}`;
  const hosts = e.club && (e.viewer_role === "cohost" || (e.cohosts?.length ?? 0) > 0) ? [e.club.name, ...(e.cohosts ?? []).map((c) => c.name)] : null;
  const place = e.is_online ? "Online" : e.location_name;
  const price = e.has_fee && e.reg_fee ? `₹${n(e.reg_fee)}` : "Free";
  const meta = [place, price, e.category?.name].filter(Boolean).join(" · ");
  const signal = signalOf(e, now);
  const figs = figuresOf(e, now);
  return (
    <article className="group relative flex w-full flex-col gap-4 rounded-dc-xl border border-dc-line bg-dc-bg p-4 transition-colors hover:border-dc-line-hover sm:p-5 xl:flex-row xl:items-center xl:gap-5">
      <div className="flex min-w-0 flex-1 items-start gap-4 sm:items-center sm:gap-5">
        <DcDateTile day={d?.day ?? "—"} month={d?.month ?? "TBD"} />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1">
            <h3 className="dc-title-m min-w-0 text-dc-ink">
              {/* The whole card opens the event; the menu sits above this link. */}
              <Link href={href} className="outline-none after:absolute after:inset-0 after:rounded-dc-xl focus-visible:after:outline-2 focus-visible:after:outline-dc-link">
                {e.name}
              </Link>
            </h3>
            <DcStatusBadge stage={stageOf(e.status)} />
            {e.viewer_role === "cohost" ? <span className="dc-caption rounded-dc-xs bg-dc-link-soft px-2 py-1 text-dc-ink">Co-hosting</span> : null}
          </div>
          {hosts ? <p className="dc-small truncate text-dc-text">Hosted by {hosts.length > 1 ? `${hosts.slice(0, -1).join(", ")} and ${hosts.at(-1)}` : hosts[0]}</p> : null}
          <div className="dc-small flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-dc-muted">
            <span className="inline-flex items-center gap-2 whitespace-nowrap">
              <CalendarIcon className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              {d?.line ?? "Date to be set"}
            </span>
            <span aria-hidden="true" className="w-1.5" />
            {meta ? (
              <span className="inline-flex min-w-0 items-center gap-2">
                <MapPinIcon className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span className="truncate">{meta}</span>
              </span>
            ) : null}
          </div>
          {signal && signal.tone !== "muted" ? <p className={cn("dc-small-medium", SIGNAL_TONE[signal.tone])}>{signal.text}</p> : null}
        </div>
        {/* Phones: the menu sits in the card's corner, clear of the figures. */}
        <DcEventMenu event={e} className="-mt-1 -mr-1 sm:hidden" />
      </div>
      <div className="flex items-center gap-4 border-t border-dc-line pt-3 sm:pl-[76px] xl:border-0 xl:pt-0 xl:pl-0">
        <div className="grid min-w-0 flex-1 grid-cols-[repeat(3,minmax(0,1fr))] gap-3 sm:flex sm:gap-7 xl:flex-none">
          {figs.map((f) => (
            <Figure key={f.label} value={f.value} label={f.label} />
          ))}
        </div>
        <div className="hidden shrink-0 items-center gap-1 sm:flex">
          <DcEventMenu event={e} className="xl:opacity-0 xl:group-focus-within:opacity-100 xl:group-hover:opacity-100 xl:data-[state=open]:opacity-100" />
          <ChevronRightIcon className="size-5 text-dc-muted transition-transform group-hover:translate-x-0.5 group-hover:text-dc-ink" strokeWidth={1.75} aria-hidden="true" />
        </div>
      </div>
    </article>
  );
}

/* ── Page ─────────────────────────────────────────────────────────────── */

export function DcEvents() {
  useDcPage({ crumbs: [{ label: "Events" }] });
  const router = useRouter();
  const client = useIsClient();
  const params = useListParams({ pageSize: PAGE_SIZE });
  const { role: accessRole } = useAccess();
  const [now] = React.useState(() => Date.now());
  const [dupOf, setDupOf] = React.useState<ClubEvent | null>(null);

  const scope = (SCOPES.some((s) => s.value === params.param("scope")) ? params.param("scope") : "upcoming") as EventScope;
  const sortParam = params.param("sort");
  const sort = (SORTS.some((s) => s.value === sortParam) ? sortParam : undefined) as EventSort | undefined;
  const roleParam = params.param("role");
  const role = ((EVENT_ROLE_FILTERS as readonly string[]).includes(roleParam ?? "") ? roleParam : "all") as EventRoleFilter;
  const defaultSort: EventSort = scope === "past" ? "latest" : "soonest";

  const figures = useEventsFigures();
  const invites = useInvitations("pending");
  const monthly = useLimitGate("events_per_month");
  const events = useClubEvents({
    search: params.search || undefined,
    scope,
    sort,
    role: role === "all" ? undefined : role,
    offset: (params.page - 1) * params.pageSize,
    limit: params.pageSize,
  });
  // The last event, offered as a starting point when nothing is coming up.
  const latestPast = useClubEvents({ scope: "past", sort: "latest", offset: 0, limit: 1 });

  // Search settles 300ms after typing stops.
  const { searchInput, commitSearch } = params;
  React.useEffect(() => {
    const t = setTimeout(() => commitSearch(searchInput.trim()), 300);
    return () => clearTimeout(t);
  }, [searchInput, commitSearch]);

  const set = (key: string, value: string) => params.setParam(key, value || undefined);
  const rows = events.data?.items ?? [];
  const total = events.data?.total ?? 0;
  const f = figures.data;
  const cohostsOn = f?.cohosted_upcoming != null || rows.some((r) => r.viewer_role !== null) || role !== "all";
  const pending = invites.data ? splitInvitations(invites.data.items).pending : [];
  const counts: Partial<Record<EventScope, number>> = f
    ? { upcoming: f.upcoming, now: f.attention.doors_open.length, draft: f.drafts, past: f.past, all: f.upcoming + f.past + f.drafts }
    : {};
  const last = latestPast.data?.items[0] ?? null;
  const newEvent = monthly.guard(() => router.push(`${V2}/events/new`));

  const groups: { label: string; items: ClubEvent[] }[] = [];
  for (const e of rows) {
    const label = sort === "registered" || sort === "viewed" ? "" : groupOf(e, scope, now);
    const g = groups.at(-1);
    if (g && g.label === label) g.items.push(e);
    else groups.push({ label, items: [e] });
  }

  return (
    <div className="flex flex-col gap-6">
      <DcPageHeader title="Events" subtitle={client ? summary(scope, f, rows, total) : " "} />

      <div className="flex flex-col gap-2">
        {pending.slice(0, 2).map((i) => (
          <InviteBanner key={i.id} invite={i} canAnswer={canAnswerInvites(accessRole)} />
        ))}
        {pending.length > 2 ? <p className="dc-caption px-1 text-dc-muted">and {pending.length - 2} more invitations</p> : null}

        <div className="flex flex-col gap-2 border-b border-dc-line xl:flex-row xl:items-end xl:gap-2 xl:border-0">
          <DcTabs
            label="Which events"
            className="flex-1"
            items={SCOPES.map((s) => ({ ...s, count: counts[s.value] ?? null, showZero: s.value !== "now" && s.value !== "draft" }))}
            value={scope}
            onChange={(v) => {
              params.setParam("scope", v === "upcoming" ? undefined : v);
            }}
          />
          <div className="flex flex-wrap items-center gap-2 pb-2">
            {cohostsOn ? <DcSegmented label="Whose events" options={ROLES} value={role} onChange={(v) => set("role", v === "all" ? "" : v)} /> : null}
            <DcSearchField value={params.searchInput} onChange={params.setSearchInput} placeholder="Search events" className="w-auto min-w-0 flex-1 basis-[160px] sm:w-[220px] sm:flex-none" />
            <DcSelect label="Sort" className="w-[150px]" value={sort ?? defaultSort} options={SORTS} onChange={(v) => set("sort", v === defaultSort ? "" : v)} />
          </div>
        </div>
      </div>

      {events.isError ? (
        <DcErrorState onRetry={() => events.refetch()} />
      ) : events.isPending ? (
        <div className="flex flex-col gap-3" role="status" aria-label="Loading events">
          {[0, 1, 2].map((i) => (
            <span key={i} className="block h-[106px] animate-pulse rounded-dc-xl bg-dc-sunken" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        params.search ? (
          <DcEmptyState icon={SearchXIcon} title={`No events match “${params.search}”`} body="Try another word, or widen the tab." actions={<DcButton onClick={params.reset}>Clear search</DcButton>} />
        ) : scope === "upcoming" || scope === "all" ? (
          <DcEmptyState
            icon={CalendarPlusIcon}
            title="Nothing coming up"
            body={
              last
                ? `Create an event and it appears here with its sign-ups, money and a countdown. Or start from ${last.name} — tickets, form, emails and door setup come with it.`
                : "Create an event and it appears here with its sign-ups, money and a countdown."
            }
            actions={
              <>
                <DcButton tone="accent" onClick={newEvent}>
                  Create an event
                </DcButton>
                {last && last.viewer_role !== "cohost" ? (
                  <DcButton onClick={monthly.guard(() => setDupOf(last))}>
                    Duplicate {last.name.length > 36 ? "last event" : last.name}
                  </DcButton>
                ) : null}
              </>
            }
          />
        ) : (
          <DcEmptyState
            icon={CalendarIcon}
            title={scope === "now" ? "Nothing is live right now" : scope === "draft" ? "No drafts" : role === "cohosted" ? "No co-hosted events here" : "No past events yet"}
            body={
              scope === "now"
                ? "An event shows here while its doors are open."
                : scope === "draft"
                  ? "Events you start and don’t publish wait here."
                  : role === "cohosted"
                    ? "When another club invites you to co-host and you accept, the event shows here."
                    : "Once an event ends, its numbers and closeout live here."
            }
          />
        )
      ) : (
        <div className={cn("flex flex-col gap-6 transition-opacity", events.isPlaceholderData && "opacity-60")}>
          {groups.map((g, gi) => (
            <section key={`${g.label}-${gi}`} className="flex flex-col gap-3" aria-label={g.label || "Events"}>
              {g.label ? <DcEyebrow>{g.label}</DcEyebrow> : null}
              {g.items.map((e) => (
                <EventRow key={e.id} e={e} now={now} />
              ))}
            </section>
          ))}
          <DcPager page={params.page} pages={Math.max(1, Math.ceil(total / params.pageSize))} total={total} noun={["event", "events"]} onPage={params.setPage} />
        </div>
      )}

      {dupOf ? <DuplicateDialog event={dupOf} onClose={() => setDupOf(null)} openPath={(id) => `${V2}/events/${id}`} /> : null}
    </div>
  );
}

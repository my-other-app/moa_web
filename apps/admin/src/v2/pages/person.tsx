"use client";

/**
 * P1 Person page (695:2902) on GET /user/admin/{id}: KPIs followed /
 * signed up / came / paid; tabs Overview / Clubs & events / Badges /
 * Payments / Support cases / History, each paged on the server.
 *
 * Owner actions (X1 draws them disabled for other roles, with who to ask):
 * Sign in as, Set password, Export his data (DPDP, backend batch 3: the
 * server streams one NDJSON file, audited with the reason; Owner and
 * Finance), Delete; Suspend for anyone who moderates; Give a role (owner).
 * Today's tested dialogs do the work (suspend, impersonate, reset, role,
 * edit, delete) inside the new frame.
 *
 * Waits on deploy: the export route (batch 3; an older server answers 404
 * in the browser's download). Support cases are found by the person's
 * email (`q=`; D14), so cases logged under another address don't show.
 */

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api, useSession } from "@moa/app-kit";
import { DcButton, DcKpiCard, DcPanel, DcPanelHeader, DcTag } from "@moa/dc";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, toast } from "@moa/ui";
import { ApiError } from "@moa/api";

import { fetchPayments } from "@/features/payments/api";
import { fetchCases } from "@/features/support";
import type { CaseRow } from "@/features/support/schemas";
import { CLUBS_APP, ResetPasswordDialog, useSetUserActive, fetchUserClubs, fetchUserEvents, useDeleteUser, useUser, useUserBadges, type AdminUserDetail } from "@/features/users";
import { personExportUrl } from "../data/console";
import { useAdminCrumbs } from "../shell/admin-shell";
import { AdminConfirm } from "../ui/confirm";
import { DetailBanner, DetailGate, DetailTabs, Facts, KpiRow, PanelHead, RecordRow, TwoColumns, useDetailTab } from "../ui/detail";
import { AdminPageHeader } from "../ui/page-header";
import { dayLabel, num, rupees } from "../ui/list-screen";
import { PagedPanel, RecordHistory } from "../ui/record-lists";
import { LimitedButton, RoleReason, useCanV2 } from "../ui/role-limit";
import { SectionError, SectionLoading } from "../ui/section";
import { ListEmpty, ListRow } from "../ui/table";
import { useAdminRole } from "../shell/use-admin-nav";

const TABS = ["overview", "activity", "badges", "payments", "cases", "history"] as const;
type Tab = (typeof TABS)[number];

const EVENT_GRID = "grid-cols-[minmax(0,2.2fr)_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,0.9fr)]";
const CLUB_GRID = "grid-cols-[minmax(0,2.2fr)_minmax(0,1.4fr)_minmax(0,0.8fr)]";
const PAY_GRID = "grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,0.8fr)]";
const CASE_GRID = "grid-cols-[minmax(0,0.5fr)_minmax(0,2.4fr)_minmax(0,0.9fr)_minmax(0,1fr)]";

/** "Rohan Mehta", else the username (exported for tests). */
export function personName(u: Pick<AdminUserDetail, "full_name" | "username">): string {
  return u.full_name?.trim() || u.username;
}

/** Why the export is asked for: the request's reference (3–300 characters, the server's bounds). */
export const validExportReason = (v: string): boolean => v.trim().length >= 3 && v.trim().length <= 300;

/** Batch 11 erase answer, read leniently. */
export interface EraseResult {
  user_id?: number;
  guests?: number[] | null;
  changed?: Record<string, number> | null;
  already?: boolean | null;
}

/** What the toast says after an erase: "Already anonymised", or the rows changed (exported for tests). */
export function eraseSummary(r: EraseResult | null | undefined): string {
  if (!r || r.already) return "Already anonymised: nothing was left to change.";
  const rows = Object.values(r.changed ?? {}).reduce((a, n) => a + (Number(n) || 0), 0);
  const guests = r.guests?.length ?? 0;
  return `Erased: ${rows.toLocaleString("en-IN")} ${rows === 1 ? "row" : "rows"} anonymised${guests ? `, ${guests} guest ${guests === 1 ? "record" : "records"} too` : ""}.`;
}

/** The server's refusals in words (exported for tests). */
export function eraseRefusal(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.errorCode === "ADMIN_MUST_BE_REMOVED_FIRST") return "This person is an admin. Remove them in Admins & roles first.";
    if (e.errorCode === "CLUB_ACCOUNT") return "This is a club’s own account. Delete the club instead.";
    if (e.status === 403) return "Only owners can erase a person.";
    if (e.status === 404 && e.routeMissing) return "This server can’t erase yet: it arrives with a newer version of the API.";
    if (e.status === 404) return "This person no longer exists.";
    if (e.status === 429) return "Too many erasures this hour. Try again later.";
  }
  return e instanceof Error && e.message ? e.message : "Couldn’t erase. Try again.";
}

/** Erase (DPDP) is offered for app users only: not admins, club accounts or yourself (exported for tests). */
export function mayErase(u: Pick<AdminUserDetail, "id" | "user_type" | "admin_role">, meId: number | null | undefined): boolean {
  return u.user_type !== "club" && u.user_type !== "admin" && !u.admin_role && u.id !== meId;
}

function userTypeLabel(t: string): string {
  const known: Record<string, string> = { user: "App user", app_user: "App user", club: "Club account", admin: "Admin", guest: "Guest" };
  if (known[t]) return known[t]!;
  const s = t.replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function EventStatus({ paid, attended }: { paid: boolean; attended: boolean | undefined }) {
  if (attended) return <DcTag tone="good">Came</DcTag>;
  return <DcTag tone={paid ? "info" : "neutral"}>{paid ? "Paid" : "Signed up"}</DcTag>;
}

function EventsPanel({ userId, pageSize = 10 }: { userId: number; pageSize?: number }) {
  return (
    <PagedPanel
      eyebrow={(t) => (t == null ? "Events" : `${num(t)} events`)}
      queryKey={["admin-v2", "people", "detail", String(userId), "events"]}
      fetch={async (offset, limit) => {
        const p = await fetchUserEvents(userId, { offset, limit });
        return { items: p.items, total: p.total ?? null };
      }}
      grid={EVENT_GRID}
      head={["Event", "Club", "Date", "Status"]}
      pageSize={pageSize}
      what="Their events"
      empty="Hasn’t signed up for an event yet."
      renderRow={(r) => (
        <ListRow key={r.ticket_id} grid={EVENT_GRID}>
          <Link href={`/v2/events/${r.event.id}`} className="dc-small-medium truncate text-dc-ink hover:underline">
            {r.event.name}
          </Link>
          <span className="truncate">{r.event.club?.name ?? "—"}</span>
          <span>{dayLabel(r.event.event_datetime)}</span>
          <span>
            <EventStatus paid={r.is_paid} attended={(r as { is_attended?: boolean }).is_attended} />
          </span>
        </ListRow>
      )}
    />
  );
}

function ClubsPanel({ userId }: { userId: number }) {
  return (
    <PagedPanel
      eyebrow={(t) => (t == null ? "Clubs followed" : `${num(t)} clubs followed`)}
      queryKey={["admin-v2", "people", "detail", String(userId), "clubs"]}
      fetch={async (offset, limit) => {
        const p = await fetchUserClubs(userId, { offset, limit });
        return { items: p.items, total: p.total ?? null };
      }}
      grid={CLUB_GRID}
      head={["Club", "Where", "Followers"]}
      what="Clubs they follow"
      empty="Doesn’t follow any club."
      renderRow={(c) => (
        <ListRow key={c.id} grid={CLUB_GRID}>
          <Link href={`/v2/clubs/${c.id}`} className="dc-small-medium truncate text-dc-ink hover:underline">
            {c.name}
          </Link>
          <span className="truncate">{c.location_name ?? "—"}</span>
          <span className="dc-mono">{num(c.followers_count)}</span>
        </ListRow>
      )}
    />
  );
}

function BadgesPanel({ userId }: { userId: number }) {
  const badges = useUserBadges(userId);
  return (
    <DcPanel>
      <DcPanelHeader eyebrow={badges.data ? `${num(badges.data.badges.length)} badges` : "Badges"} />
      {badges.isError ? (
        <SectionError what="Their badges" error={badges.error} onRetry={() => void badges.refetch()} retrying={badges.isFetching} />
      ) : !badges.data ? (
        <SectionLoading rows={3} />
      ) : badges.data.badges.length === 0 ? (
        <ListEmpty>No badges yet.</ListEmpty>
      ) : (
        <ul className="flex flex-col">
          {badges.data.badges.map((b) => (
            <li key={b.id} className="flex items-center gap-3 border-t border-dc-line px-5 py-2.5 first:border-t-0">
              <span aria-hidden="true" className="text-lg">
                {b.emoji || "🏅"}
              </span>
              <Link href={`/v2/badges/${b.id}`} className="dc-small-medium min-w-0 flex-1 truncate text-dc-ink hover:underline">
                {b.name || "Badge"}
              </Link>
              <span className="dc-caption text-dc-muted">{dayLabel(b.awarded_at)}</span>
            </li>
          ))}
        </ul>
      )}
    </DcPanel>
  );
}

function PaymentsPanel({ userId }: { userId: number }) {
  return (
    <PagedPanel
      eyebrow={(t) => (t == null ? "Payments" : `${num(t)} payments`)}
      queryKey={["admin-v2", "people", "detail", String(userId), "payments"]}
      fetch={async (offset, limit) => {
        const p = await fetchPayments({ userId, offset, limit, sort: "date", order: "desc" });
        return { items: p.items, total: p.total ?? null };
      }}
      grid={PAY_GRID}
      head={["Payment", "When", "Amount", "Status"]}
      what="Their payments"
      empty="No payments."
      renderRow={(p) => (
        <ListRow key={p.id} grid={PAY_GRID}>
          <span className="dc-mono truncate">{p.razorpay_payment_id || p.id}</span>
          <span>{dayLabel(p.created_at)}</span>
          <span className="dc-mono">{rupees(p.amount)}</span>
          <span>
            <DcTag tone={p.status === "captured" || p.status === "success" ? "good" : p.status === "refunded" ? "info" : p.status === "failed" ? "bad" : "neutral"}>{p.status}</DcTag>
          </span>
        </ListRow>
      )}
    />
  );
}

function CasesPanel({ email }: { email: string | null | undefined }) {
  return (
    <PagedPanel
      eyebrow={(t) => (t == null ? "Support cases" : `${num(t)} support cases`)}
      meta={email ? `Found by ${email}` : undefined}
      queryKey={["admin-v2", "support", "by-email", email ?? ""]}
      enabled={Boolean(email)}
      fetch={async (offset, limit) => {
        const page = Math.floor(offset / limit) + 1;
        const p = await fetchCases({ tab: "all", q: email ?? undefined, page, pageSize: limit });
        return { items: p.items, total: p.total };
      }}
      grid={CASE_GRID}
      head={["#", "Subject", "Status", "Updated"]}
      what="Their support cases"
      empty={email ? "No support cases from this address." : "No email on this account, so no cases can be matched."}
      renderRow={(c) => (
        <ListRow key={c.id} grid={CASE_GRID}>
          <span className="dc-mono">#{c.number}</span>
          <Link href={`/v2/support/${c.id}`} className="dc-small-medium truncate text-dc-ink hover:underline">
            {c.subject || "No subject"}
          </Link>
          <span>
            <DcTag tone={c.status === "resolved" || c.status === "closed" ? "good" : "warn"}>{c.status}</DcTag>
          </span>
          <span>{dayLabel(c.updated_at)}</span>
        </ListRow>
      )}
    />
  );
}

/* P1 data the server doesn't send yet (PARITY §4 "P1 data", asked of the backend): all optional. */
/** "73% of past events": batch 9's past-attended over past (both null before deploy, so no caption). */
export function pastAttendedPct(s: { events_past?: number | null; events_past_attended?: number | null }): number | null {
  if (!s.events_past || s.events_past_attended == null) return null;
  return Math.round((s.events_past_attended / s.events_past) * 100);
}

type P1Registration = { is_attended?: boolean | null; is_refunded?: boolean | null; event: { event_datetime?: string | null; status?: string | null; is_cancelled?: boolean | null } };

const IST = "Asia/Kolkata";
const dShort = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { timeZone: IST, day: "numeric", month: "short" });
const dYear = (iso: string, weekday: boolean) =>
  new Date(iso).toLocaleDateString("en-GB", { timeZone: IST, day: "numeric", month: "short", year: "numeric", ...(weekday ? { weekday: "short" } : {}) }).replace(",", "");

/** "+91 98••• ••210": the middle hidden, as on Figma (exported for tests). */
export function maskPhone(phone: string | null | undefined): string {
  const d = (phone ?? "").replace(/\D/g, "");
  if (d.length < 6) return phone || "—";
  const local = d.slice(-10);
  const cc = d.length > 10 ? `+${d.slice(0, d.length - 10)} ` : "";
  return `${cc}${local.slice(0, 2)}••• ••${local.slice(-3)}`;
}

/** A registration's tag on P1 (exported for tests). */
export function registrationTag(r: P1Registration, now = new Date()): { label: string; tone: "neutral" | "info" | "good" | "warn" } {
  const e = r.event;
  if (e.is_cancelled || e.status === "cancelled") return { label: r.is_refunded ? "Cancelled · refunded" : "Cancelled", tone: "neutral" };
  if (r.is_attended) return { label: "Came", tone: "good" };
  const at = e.event_datetime ? new Date(e.event_datetime) : null;
  if (at && at > now) return { label: "Signed up", tone: "info" };
  if (r.is_attended === false) return { label: "No-show", tone: "warn" };
  return { label: "Signed up", tone: "info" };
}

/** "Today 9:42 · assigned to you", "12 Nov · solved by Kiran V." (exported for tests). */
export function caseLine(c: Pick<CaseRow, "status" | "created_at" | "updated_at" | "assignee">, meId: number | null | undefined, now = new Date()): string {
  const solved = c.status === "resolved" || c.status === "closed";
  const iso = (solved ? c.updated_at : c.created_at) ?? c.created_at;
  let when = "";
  if (iso) {
    const d = new Date(iso);
    const day = (x: Date) => x.toLocaleDateString("en-CA", { timeZone: IST });
    when = day(d) === day(now) ? `Today ${d.toLocaleTimeString("en-GB", { timeZone: IST, hour: "numeric", minute: "2-digit" })}` : dShort(iso);
  }
  const a = c.assignee as { id?: number | null; name?: string | null; full_name?: string | null } | null | undefined;
  const nm = (a?.name ?? a?.full_name ?? "").trim().split(/\s+/);
  const short = nm[0] ? (nm.length > 1 ? `${nm[0]} ${nm[nm.length - 1]![0]}.` : nm[0]) : null;
  const who = solved ? (short ? `solved by ${short}` : "solved") : a?.id != null && a.id === meId ? "assigned to you" : short ? `assigned to ${short}` : "not assigned";
  return [when, who].filter(Boolean).join(" · ");
}

function caseTag(status: string): { label: string; tone: "warn" | "good" | "info" } {
  if (status === "resolved" || status === "closed") return { label: "Solved", tone: "good" };
  if (status === "waiting") return { label: "Waiting on them", tone: "info" };
  return { label: "Open", tone: "warn" };
}

function OverviewEvents({ userId, total, onAll }: { userId: number; total: number; onAll: () => void }) {
  const q = useQuery({ queryKey: ["admin-v2", "people", "detail", String(userId), "events", "overview"], queryFn: () => fetchUserEvents(userId, { offset: 0, limit: 5 }) });
  return (
    <DcPanel>
      <PanelHead eyebrow="Events" meta={`${num(total)} · newest first`} action="See all" onAction={onAll} />
      {q.isError ? (
        <SectionError what="Their events" error={q.error} onRetry={() => void q.refetch()} retrying={q.isFetching} />
      ) : !q.data ? (
        <SectionLoading rows={3} />
      ) : q.data.items.length === 0 ? (
        <ListEmpty>Hasn’t signed up for an event yet.</ListEmpty>
      ) : (
        q.data.items.map((r) => {
          const e = r.event;
          const future = e.event_datetime ? new Date(e.event_datetime) > new Date() : false;
          const tag = registrationTag(r);
          return (
            <RecordRow key={r.ticket_id} href={`/v2/events/${e.id}`} title={e.name} line={[e.club?.name, e.event_datetime ? dYear(e.event_datetime, future) : null].filter(Boolean).join(" · ")}>
              <DcTag tone={tag.tone}>{tag.label}</DcTag>
            </RecordRow>
          );
        })
      )}
    </DcPanel>
  );
}

function OverviewCases({ email, onCount }: { email: string | null | undefined; onCount?: (n: number) => void }) {
  const { data: me } = useSession();
  const q = useQuery({
    queryKey: ["admin-v2", "support", "by-email", email ?? "", "overview"],
    enabled: Boolean(email),
    queryFn: () => fetchCases({ tab: "all", q: email ?? undefined, page: 1, pageSize: 5 }),
  });
  const total = q.data?.total;
  React.useEffect(() => {
    if (total != null) onCount?.(total);
  }, [total, onCount]);
  return (
    <DcPanel>
      <PanelHead eyebrow="Support cases" meta={total != null ? num(total) : undefined} action="Log a case" href={`/v2/support?new=1${email ? `&email=${encodeURIComponent(email)}` : ""}`} />
      {!email ? (
        <ListEmpty>No email on this account, so no cases can be matched.</ListEmpty>
      ) : q.isError ? (
        <SectionError what="Their support cases" error={q.error} onRetry={() => void q.refetch()} retrying={q.isFetching} />
      ) : !q.data ? (
        <SectionLoading rows={2} />
      ) : q.data.items.length === 0 ? (
        <ListEmpty>No support cases from this address.</ListEmpty>
      ) : (
        q.data.items.map((c) => {
          const t = caseTag(c.status);
          return (
            <RecordRow key={c.id} href={`/v2/support/${c.id}`} title={`#${String(c.number).padStart(4, "0")} · ${c.subject || "No subject"}`} line={caseLine(c, (me as { id?: number } | null | undefined)?.id)}>
              <DcTag tone={t.tone}>{t.label}</DcTag>
            </RecordRow>
          );
        })
      )}
    </DcPanel>
  );
}

function OwnerActions({ user }: { user: AdminUserDetail }) {
  const router = useRouter();
  const remove = useDeleteUser();
  const role = useAdminRole();
  const [open, setOpen] = React.useState<"signin" | "password" | "export" | "erase" | "delete" | null>(null);
  const { data: me } = useSession();
  const name = personName(user);
  const erasable = mayErase(user, (me as { id?: number } | null | undefined)?.id);
  const first = name.split(" ")[0] ?? name;
  const isClub = user.user_type === "club";
  const rows: { key: typeof open; title: string; line: string; button: string; cap: Parameters<typeof LimitedButton>[0]["cap"]; danger?: boolean }[] = [
    { key: "signin", title: `Sign in as ${first}`, line: "Asks for a reason first", button: "Sign in as…", cap: "impersonate" },
    { key: "password", title: "Set a new password", line: "One-time password to share", button: "Set password", cap: "reset_credentials" },
    // Owner, 9 Dec: "their", not Figma's sample "his".
    { key: "export", title: "Export their data", line: "Everything we hold", button: "Export", cap: "export_data" },
    // Batch 11: a DPDP erasure request (owners only; not admins, club accounts or yourself).
    ...(erasable ? [{ key: "erase" as const, title: "Erase (DPDP)", line: "Anonymise them everywhere", button: "Erase…", cap: "destroy" as const, danger: true }] : []),
    { key: "delete", title: "Delete this person", line: "Can’t be undone", button: "Delete…", cap: "destroy", danger: true },
  ];
  return (
    <DcPanel>
      <PanelHead eyebrow="Owner actions" meta={role && role !== "owner" ? "Owners only" : "Logged with a reason"} />
      {rows.map((r) => (
        <RecordRow key={r.key} title={r.title} line={r.line}>
          <LimitedButton cap={r.cap} danger={r.danger} onClick={() => setOpen(r.key)}>
            {r.button}
          </LimitedButton>
        </RecordRow>
      ))}
      {role && role !== "owner" ? <RoleReason role={role} page={`${name}’s page`} /> : null}
      <AdminConfirm
        open={open === "signin"}
        onOpenChange={(v) => setOpen(v ? "signin" : null)}
        spec={
          isClub
            ? { title: `Open a session as ${name}?`, body: "You’re signed in as this account in a new tab, on the clubs dashboard. This goes in the activity log against your name, with your reason.", confirmLabel: "Open session", reason: { label: "Why", placeholder: "Case #4512: they can’t publish an event", min: 10 } }
            : { title: `Sign in as ${name}?`, body: "Only club accounts can be opened this way (on the clubs dashboard). App users have no web dashboard to open.", confirmLabel: "Open session", valid: false }
        }
        onConfirm={async ({ reason }) => {
          const res = await api.post<{ token: string }>(`/api/v1/auth/admin/impersonate/${user.id}`, { reason: reason.trim() });
          window.open(`${CLUBS_APP}/impersonate?token=${encodeURIComponent(res.token)}`, "_blank", "noopener,noreferrer");
        }}
      />
      {open === "password" ? <ResetPasswordDialog open onOpenChange={(v: boolean) => setOpen(v ? "password" : null)} emailOrUsername={user.email || user.username} label={name} /> : null}
      <AdminConfirm
        open={open === "export"}
        onOpenChange={(v) => setOpen(v ? "export" : null)}
        spec={{
          title: `Export everything we hold on ${name}?`,
          body: "One file (NDJSON) with every row about this person: account, profile, follows, sign-ups, check-ins, payments, messages and reports. Passwords and keys are left out. The export and your reason go in the activity log.",
          confirmLabel: "Download",
          reason: { label: "Why (the request’s reference)", placeholder: "DPDP request by email, 8 Dec", min: 3 },
        }}
        onConfirm={async ({ reason }) => {
          if (!validExportReason(reason)) throw new Error("Write the reason in 3 to 300 characters.");
          // The browser downloads the server's file itself (streamed; nothing held in this tab).
          window.location.assign(personExportUrl(user.id, reason));
        }}
      />
      <AdminConfirm
        open={open === "erase"}
        onOpenChange={(v) => setOpen(v ? "erase" : null)}
        spec={{
          title: `Erase ${name} for good?`,
          body: "For a DPDP erasure request. Their account is deleted and every record about them is anonymised: clubs, exports and check-ins show “Deleted user”, payments stay for accounting without a name. This can’t be undone. The erase and your reason go in the activity log.",
          confirmLabel: "Erase",
          danger: true,
          reason: { label: "Why (the request’s reference)", placeholder: "DPDP request by email, 8 Dec", min: 3 },
          typed: { label: `Type ${name} to confirm`, value: name },
        }}
        onConfirm={async ({ reason }) => {
          if (!validExportReason(reason)) throw new Error("Write the reason in 3 to 300 characters.");
          try {
            const res = await api.post<EraseResult>(`/api/v1/admin/users/${user.id}/erase`, { reason: reason.trim() });
            toast.success(eraseSummary(res));
          } catch (e) {
            throw new Error(eraseRefusal(e));
          }
          router.push("/v2/people");
        }}
      />
      <AdminConfirm
        open={open === "delete"}
        onOpenChange={(v) => setOpen(v ? "delete" : null)}
        spec={{ title: `Delete ${name}?`, body: "Their account, profile and sign-ups are removed. This can’t be undone.", confirmLabel: "Delete", danger: true, typed: { label: `Type ${user.username} to confirm`, value: user.username } }}
        onConfirm={async () => {
          await remove.mutateAsync(user.id);
          router.push("/v2/people");
        }}
      />
    </DcPanel>
  );
}

function Overview({ user, onAllEvents, onCaseCount }: { user: AdminUserDetail; onAllEvents: () => void; onCaseCount: (n: number) => void }) {
  const router = useRouter();
  return (
    <TwoColumns
      main={
        <>
          <OverviewEvents userId={user.id} total={user.stats.events_registered} onAll={onAllEvents} />
          <OverviewCases email={user.email} onCount={onCaseCount} />
        </>
      }
      side={
        <>
          <Facts
            rows={[
              ["Email", user.email || "—"],
              ["Phone", maskPhone(user.phone)],
              ["College", user.profile?.org ? <Link href={`/v2/organisations/${user.profile.org.id}`} className="hover:underline">{user.profile.org.name}</Link> : "—"],
              ["Signs in with", providerLabel(user.provider)],
              ["Person ID", `u_${user.id}`],
              ["Status", user.is_active ? "Active" : "Suspended"],
            ]}
          />
          <DcPanel>
            <PanelHead eyebrow="Admin access" />
            <RecordRow title={user.admin_role ? `Admin · ${user.admin_role}` : "Not an admin"} line="Owners set roles in Admins & roles">
              <LimitedButton cap="manage_admins" tone="ghost" onClick={() => router.push(`/v2/admins${user.email ? `?invite=${encodeURIComponent(user.email)}` : ""}`)}>
                {user.admin_role ? "Change role" : "Give a role"}
              </LimitedButton>
            </RecordRow>
          </DcPanel>
          <OwnerActions user={user} />
        </>
      }
    />
  );
}

function providerLabel(p: string | null | undefined): string {
  if (!p) return "Email";
  return p.charAt(0).toUpperCase() + p.slice(1);
}

/** "App user · joined 12 Mar 2025 · signs in with Google · active" (exported for tests). */
export function personSubtitle(u: Pick<AdminUserDetail, "user_type" | "created_at" | "provider" | "is_active">): string {
  return [userTypeLabel(u.user_type), u.created_at ? `joined ${dYear(u.created_at, false)}` : null, `signs in with ${providerLabel(u.provider)}`, u.is_active ? "active" : "suspended"].filter(Boolean).join(" · ");
}

/** Suspend / let back in (moderate): Figma's outlined App Button; the reason goes in the log. */
function SuspendAction({ user }: { user: AdminUserDetail }) {
  const [open, setOpen] = React.useState(false);
  const setActive = useSetUserActive(user.id);
  const name = personName(user);
  return (
    <>
      <LimitedButton cap="moderate" size="md" onClick={() => setOpen(true)}>
        {user.is_active ? "Suspend" : "Let back in"}
      </LimitedButton>
      <AdminConfirm
        open={open}
        onOpenChange={setOpen}
        spec={
          user.is_active
            ? { title: `Suspend ${name}?`, body: "They’re signed out everywhere and can’t sign in until you let them back in. Their data stays.", confirmLabel: "Suspend", danger: true, reason: { label: "Reason (kept in the log)", min: 3 } }
            : { title: `Let ${name} back in?`, body: "They can sign in again.", confirmLabel: "Let back in", reason: { label: "Reason (kept in the log)", min: 3 } }
        }
        onConfirm={({ reason }) => setActive.mutateAsync({ isActive: !user.is_active, reason })}
      />
    </>
  );
}

function MoreActions({ user, onHistory }: { user: AdminUserDetail; onHistory: () => void }) {
  return (
    <DropdownMenu>
      {/* X1: greyed for a role without internal reads (its menu is the record's history and copies). */}
      <DropdownMenuTrigger asChild>
        <LimitedButton cap="see_internal" tone="ghost" size="md">
          More actions
        </LimitedButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="dc rounded-dc-xl border border-dc-line bg-dc-bg p-1 text-dc-ink">
        <DropdownMenuItem onSelect={() => void navigator.clipboard?.writeText(`u_${user.id}`)}>Copy person ID</DropdownMenuItem>
        {user.email ? <DropdownMenuItem onSelect={() => void navigator.clipboard?.writeText(user.email ?? "")}>Copy email</DropdownMenuItem> : null}
        <DropdownMenuItem onSelect={onHistory}>See history</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function Person({ userId }: { userId: number }) {
  const user = useUser(userId);
  const [tab, setTab] = useDetailTab<Tab>(TABS);
  const [cases, setCases] = React.useState<number | null>(null);
  const seesHistory = useCanV2("see_internal");
  const name = user.data ? personName(user.data) : "Person";
  useAdminCrumbs([{ label: "People", href: "/v2/people" }, { label: name }]);

  return (
    <DetailGate query={user} what="Person" back={{ href: "/v2/people", label: "People" }}>
      {(u) => {
        const s = u.stats;
        const pct = pastAttendedPct(s);
        return (
          <div className="flex flex-col gap-6">
            <AdminPageHeader
              title={personName(u)}
              subtitle={personSubtitle(u)}
              actions={
                <>
                  <MoreActions user={u} onHistory={() => setTab("history")} />
                  <SuspendAction user={u} />
                </>
              }
            />
            {!u.is_active ? (
              <DetailBanner tone="bad" title="This account is suspended">
                They are signed out everywhere and can’t sign in.{u.suspended_reason ? ` Reason: ${u.suspended_reason}.` : ""}
              </DetailBanner>
            ) : null}
            <DetailTabs
              label="Person"
              value={tab}
              onChange={setTab}
              items={[
                { value: "overview", label: "Overview" },
                { value: "activity", label: "Clubs & events", count: s.events_registered + s.clubs_following },
                { value: "badges", label: "Badges", count: s.badges_earned },
                { value: "payments", label: "Payments", count: s.payments_count ?? null },
                { value: "cases", label: "Support cases", count: cases },
                ...(seesHistory ? [{ value: "history" as const, label: "History" }] : []),
              ]}
            />
            <KpiRow>
              <DcKpiCard label="Clubs followed" value={num(s.clubs_following)} caption={s.latest_follow?.name ? `Latest: ${s.latest_follow.name}${s.latest_follow.at ? `, ${dShort(s.latest_follow.at)}` : ""}` : undefined} />
              <DcKpiCard label="Events signed up" value={num(s.events_registered)} caption={s.events_upcoming != null ? `${num(s.events_upcoming)} coming up` : undefined} />
              <DcKpiCard label="Came to" value={num(s.events_attended)} caption={pct != null ? `${pct}% of past events` : undefined} />
              <DcKpiCard label="Paid" value={rupees(s.total_paid)} caption={s.payments_count != null ? [`${num(s.payments_count)} payments`, s.payments_refunded ? `${num(s.payments_refunded)} refunded` : null].filter(Boolean).join(" · ") : undefined} />
            </KpiRow>
            {tab === "overview" ? <Overview user={u} onAllEvents={() => setTab("activity")} onCaseCount={setCases} /> : null}
            {tab === "activity" ? (
              <div className="grid gap-4 lg:grid-cols-2">
                <EventsPanel userId={u.id} />
                <ClubsPanel userId={u.id} />
              </div>
            ) : null}
            {tab === "badges" ? <BadgesPanel userId={u.id} /> : null}
            {tab === "payments" ? <PaymentsPanel userId={u.id} /> : null}
            {tab === "cases" ? <CasesPanel email={u.email} /> : null}
            {tab === "history" && seesHistory ? <RecordHistory entityType="user" entityId={u.id} label={personName(u)} /> : null}
          </div>
        );
      }}
    </DetailGate>
  );
}

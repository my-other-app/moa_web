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
import { DcKpiCard, DcPanel, DcPanelHeader, DcTag } from "@moa/dc";

import { fetchPayments } from "@/features/payments/api";
import { fetchCases } from "@/features/support";
import { ImpersonateButton, SuspendButton, UserAdminControls, fetchUserClubs, fetchUserEvents, useUser, useUserBadges, type AdminUserDetail } from "@/features/users";
import { personExportUrl } from "../data/console";
import { useAdminCrumbs } from "../shell/admin-shell";
import { AdminConfirm } from "../ui/confirm";
import { ActionsPanel, DetailBanner, DetailGate, DetailHeader, DetailTabs, Facts, KpiRow, TwoColumns, useDetailTab } from "../ui/detail";
import { dayLabel, num, rupees } from "../ui/list-screen";
import { PagedPanel, RecordHistory } from "../ui/record-lists";
import { LimitedButton, RoleReason, useCanV2 } from "../ui/role-limit";
import { SectionError, SectionLoading } from "../ui/section";
import { ListEmpty, ListRow, PersonCell } from "../ui/table";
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

function userTypeLabel(t: string): string {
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

function ExportDataButton({ user }: { user: AdminUserDetail }) {
  const [open, setOpen] = React.useState(false);
  const name = personName(user);
  return (
    <>
      <LimitedButton cap="export_data" onClick={() => setOpen(true)}>
        Export {name.split(" ")[0]}’s data
      </LimitedButton>
      <AdminConfirm
        open={open}
        onOpenChange={setOpen}
        spec={{
          title: `Export everything we hold on ${name}?`,
          body: "One file (NDJSON) with every row about this person: account, profile, follows, sign-ups, check-ins, payments, messages and reports. Passwords and keys are left out. The export and your reason go in the activity log.",
          confirmLabel: "Download",
          reason: { label: "Why (the request’s reference)", placeholder: "DPDP request from her email, 8 Dec", min: 3 },
        }}
        onConfirm={async ({ reason }) => {
          if (!validExportReason(reason)) throw new Error("Write the reason in 3 to 300 characters.");
          // The browser downloads the server's file itself (streamed; nothing held in this tab).
          window.location.assign(personExportUrl(user.id, reason));
        }}
      />
    </>
  );
}

function Overview({ user }: { user: AdminUserDetail }) {
  const role = useAdminRole();
  const canEdit = useCanV2("manage_admins");
  return (
    <TwoColumns
      main={
        <>
          <EventsPanel userId={user.id} pageSize={5} />
          <CasesPanel email={user.email} />
        </>
      }
      side={
        <>
          <Facts
            rows={[
              ["Email", user.email || "—"],
              ["Phone", user.phone || "—"],
              ["WhatsApp", user.profile?.whatsapp || null],
              ["Username", `@${user.username}`],
              ["Signs in with", user.provider || "Email"],
              ["Organisation", user.profile?.org ? <Link href={`/v2/organisations/${user.profile.org.id}`} className="text-dc-link hover:underline">{user.profile.org.name}</Link> : null],
              ["Joined", dayLabel(user.created_at)],
              ["Interests", user.interests?.length ? user.interests.map((i) => i.name).join(", ") : null],
            ]}
          />
          <ActionsPanel eyebrow="Admin access">
            <p className="dc-small w-full text-dc-text">{user.admin_role ? `Admin · ${user.admin_role}` : "Not an admin."}</p>
            {canEdit ? <UserAdminControls user={user} /> : null}
          </ActionsPanel>
          <ActionsPanel eyebrow="Owner actions" reason={role && role !== "owner" ? <RoleReason role={role} page={`${personName(user)}’s page`} /> : null}>
            <ImpersonateButton userId={user.id} name={personName(user)} userType={user.user_type} />
            <ExportDataButton user={user} />
          </ActionsPanel>
        </>
      }
    />
  );
}

export function Person({ userId }: { userId: number }) {
  const user = useUser(userId);
  const [tab, setTab] = useDetailTab<Tab>(TABS);
  const seesHistory = useCanV2("see_internal");
  const name = user.data ? personName(user.data) : "Person";
  useAdminCrumbs([{ label: "Platform" }, { label: "People", href: "/v2/people" }, { label: name }]);

  return (
    <DetailGate query={user} what="Person" back={{ href: "/v2/people", label: "People" }}>
      {(u) => {
        const s = u.stats;
        return (
          <div className="flex flex-col gap-5 p-6">
            <DetailHeader
              back={{ href: "/v2/people", label: "People" }}
              title={personName(u)}
              tags={
                <>
                  {!u.is_active ? <DcTag tone="bad">Suspended</DcTag> : null}
                  <DcTag tone="neutral" dot={false}>
                    {userTypeLabel(u.user_type)}
                  </DcTag>
                  {u.admin_role ? <DcTag tone="info">Admin · {u.admin_role}</DcTag> : null}
                </>
              }
              subtitle={[u.email, u.profile?.org?.name, `joined ${dayLabel(u.created_at)}`].filter(Boolean).join(" · ")}
              actions={<SuspendButton userId={u.id} name={personName(u)} isActive={u.is_active} />}
            />
            {!u.is_active ? (
              <DetailBanner tone="bad" title="This account is suspended">
                They are signed out everywhere and can’t sign in.{u.suspended_reason ? ` Reason: ${u.suspended_reason}.` : ""}
              </DetailBanner>
            ) : null}
            <KpiRow>
              <DcKpiCard label="Clubs followed" value={num(s.clubs_following)} />
              <DcKpiCard label="Signed up" value={num(s.events_registered)} caption={s.events_won ? `won ${num(s.events_won)}` : undefined} />
              <DcKpiCard label="Came" value={num(s.events_attended)} caption={s.events_registered ? `${Math.round((s.events_attended / s.events_registered) * 100)}% of sign-ups` : undefined} />
              <DcKpiCard label="Paid" value={rupees(s.total_paid)} caption={`${num(s.badges_earned)} badges`} />
            </KpiRow>
            <DetailTabs
              label="Person"
              value={tab}
              onChange={setTab}
              items={[
                { value: "overview", label: "Overview" },
                { value: "activity", label: "Clubs & events", count: s.events_registered + s.clubs_following },
                { value: "badges", label: "Badges", count: s.badges_earned },
                { value: "payments", label: "Payments" },
                { value: "cases", label: "Support cases" },
                ...(seesHistory ? [{ value: "history" as const, label: "History" }] : []),
              ]}
            />
            {tab === "overview" ? <Overview user={u} /> : null}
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

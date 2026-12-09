"use client";

/**
 * C1 Club page (696:3170) on GET /clubs/admin/{id}: Approve / Reject… and a
 * waiting banner for an application; tabs Overview / Events / Followers /
 * Plan & money / Messaging / Web address / Edit / History.
 *
 * Overview: the application's checks and similar clubs (backend batch 3,
 * GET /admin/clubs/{id}/checks), "After you approve", the details, the
 * club's standing (Warned / Blocked / pushes paused, O12 + O6) and Delete.
 * Events and Followers page on the server. Plan & money, Messaging, Web
 * address and Edit are today's tested panels inside the new frame (G49,
 * no frame for them).
 *
 * Batch 4 G + batch 5 item 2 (waits on deploy): Email owner… and the public
 * Verified tag (`club-extras.tsx`).
 *
 * Waits on deploy: checks, standing (batch 3). Not built: "why they want a
 * club" (D12: the sign-up doesn't store it); Developer access stays on
 * System › Developers.
 */

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DcKpiCard, DcPanel, DcPanelHeader, DcTag } from "@moa/dc";
import { cn } from "@moa/ui";

import { ClubEditForm, requestedPlanText, useApproveClub, useClub, useDeleteClub, type AdminClubDetail } from "@/features/clubs";
import { fetchClubEvents, fetchClubFollowers } from "@/features/clubs/api";
import { useRejectClub } from "@/features/clubs/queries";
import { ClubMailboxCard } from "@/features/club-mailbox";
import { ClubWhatsAppCard } from "@/features/club-whatsapp";
import { ClubCreditsPanel, ClubMessagesPanel } from "@/features/messages";
import { useOpsFeature } from "@/features/ops/queries";
import { ClubPlanPanel } from "@/features/subscriptions";
import { WebAddressCard } from "@/features/web-address";
import { CHECK_LABEL, CHECK_ORDER, checkPassed, checksSummary, pausedUntil, useClubChecks, useClubModeration, type ClubChecks } from "../data/console";
import { AdminPageHeader } from "../ui/page-header";
import { waitingFor } from "./clubs";
import { useAdminCrumbs } from "../shell/admin-shell";
import { AdminConfirm } from "../ui/confirm";
import { ActionsPanel, PanelHead, DetailBanner, DetailGate, DetailHeader, DetailTabs, Facts, KpiRow, LegacyTab, TwoColumns, useDetailTab } from "../ui/detail";
import { dayLabel, num, rupees } from "../ui/list-screen";
import { PagedPanel, RecordHistory } from "../ui/record-lists";
import { LimitedButton, useCanV2 } from "../ui/role-limit";
import { SectionError, SectionLoading } from "../ui/section";
import { ListRow, PersonCell } from "../ui/table";
import { EmailOwnerButton, VerifiedTagPanel } from "./club-extras";
import { ClubModerationPanel, ClubStateTags, untilLabel } from "./club-moderation";

const TABS = ["overview", "events", "followers", "plan", "messaging", "address", "developers", "edit", "history"] as const;
type Tab = (typeof TABS)[number];

const EVENT_GRID = "grid-cols-[minmax(0,2.4fr)_minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,0.8fr)]";
const FOLLOWER_GRID = "grid-cols-[minmax(0,2.4fr)_minmax(0,1fr)]";

/** "Devika S." from a full name; null without one. */
export function shortName(full: string | null | undefined): string | null {
  const w = (full ?? "").trim().split(/\s+/).filter(Boolean);
  if (w.length === 0) return null;
  return w.length === 1 ? w[0]! : `${w[0]} ${w[w.length - 1]![0]!.toUpperCase()}.`;
}

/** "Fri 4 Dec 2026" / "4 Dec" in India time. */
function dateIn(iso: string | null | undefined, withYear: boolean): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return withYear
    ? d.toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", year: "numeric" }).replace(",", "")
    : d.toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" });
}

/** C1's check rows: title, the line under it, Done / Waiting (exported for tests). */
export function checkRows(c: ClubChecks, club: Pick<AdminClubDetail, "slug" | "name">): { key: string; title: string; line: string; done: boolean | null }[] {
  const org = c.organisation;
  const similar = c.similar_clubs[0];
  const at = (k: keyof ClubChecks["checks"]) => checkPassed(k, c.checks[k]);
  return [
    { key: "email", title: "Owner’s email confirmed", line: at("email_confirmed") ? (c.email_confirmed_at ? `Confirmed ${dateIn(c.email_confirmed_at, false)}` : "Confirmed") : "Not confirmed yet", done: at("email_confirmed") },
    { key: "org", title: "College is a known organisation", line: org ? `${at("known_organisation") ? "Matches" : "Not verified:"} ${[org.short_name || org.name, org.city].filter(Boolean).join(", ")}` : "No organisation picked", done: at("known_organisation") },
    { key: "address", title: "Web address is free", line: club.slug ? `${club.slug}.myotherapp.in` : "No web address yet", done: at("web_address_free") },
    { key: "similar", title: "Similar club name", line: similar ? `“${similar.name}” already exists` : "No club with a close name", done: at("similar_name") },
  ];
}

function ApplicationChecks({ clubId, club }: { clubId: number; club: AdminClubDetail }) {
  const checks = useClubChecks(clubId);
  const data = checks.data;
  const rows = data ? checkRows(data, club) : [];
  const done = rows.filter((r) => r.done === true).length;
  const similar = data?.similar_clubs[0];
  return (
    <>
      <DcPanel>
        <PanelHead eyebrow="Checks" meta={data ? `${done} of ${rows.length} done` : undefined} />
        {checks.isError ? (
          <SectionError what="The checks" error={checks.error} onRetry={() => void checks.refetch()} retrying={checks.isFetching} />
        ) : checks.isPending ? (
          <SectionLoading rows={4} />
        ) : data === null ? (
          <p className="dc-small px-5 py-4 text-dc-muted">Application checks aren’t on this server yet (backend batch 3).</p>
        ) : (
          <ul className="flex flex-col border-t border-dc-line">
            {rows.map((r) => (
              <li key={r.key} className="border-b border-dc-line px-5 py-1.5 last:border-b-0">
                <div className={cn("flex h-[61px] items-center gap-3 border-t border-dc-line px-5", r.done === false && "bg-dc-warn-bg")}>
                  <div className="min-w-0 flex-1">
                    <p className="dc-small-medium truncate text-dc-ink">{r.title}</p>
                    <p className="dc-caption truncate text-dc-muted">{r.line}</p>
                  </div>
                  <DcTag tone={r.done === true ? "good" : r.done === false ? "warn" : "neutral"}>{r.done === true ? "Done" : r.done === false ? "Waiting" : "Unknown"}</DcTag>
                </div>
              </li>
            ))}
          </ul>
        )}
      </DcPanel>
      {similar ? (
        <DcPanel>
          <header className="flex h-[50px] items-center gap-3 border-b border-dc-line px-5">
            <h2 className="dc-eyebrow min-w-0 flex-1 text-dc-muted">Similar club</h2>
            <span className="dc-small text-dc-muted">Possible duplicate</span>
            <Link href={`/v2/clubs/${similar.id}`} className="dc-small-medium text-dc-link hover:underline">
              Compare
            </Link>
          </header>
          {data!.similar_clubs.map((s) => (
            <div key={s.id} className="flex h-[61px] items-center gap-3 border-t border-dc-line px-5">
              <Link href={`/v2/clubs/${s.id}`} className="min-w-0 flex-1 hover:underline">
                <p className="dc-small-medium truncate text-dc-ink">{s.name}</p>
                <p className="dc-caption truncate text-dc-muted">{[s.organisation?.name ?? s.org_name, s.followers_count != null ? `${num(s.followers_count)} followers` : null].filter(Boolean).join(" · ") || s.slug}</p>
              </Link>
              {s.is_verified ? <DcTag tone="good">Verified</DcTag> : <DcTag tone="warn">Waiting</DcTag>}
            </div>
          ))}
        </DcPanel>
      ) : null}
    </>
  );
}

/** C1's "After you approve" lines (exported for tests). */
export function afterApprove(club: Pick<AdminClubDetail, "owner" | "requested_plan" | "requested_cycle" | "requested_plan_trial_days" | "created_at">): [string, string][] {
  const first = (club.owner?.full_name ?? "").trim().split(/\s+/)[0] || "The owner";
  const plan = club.requested_plan ? (requestedPlanText(club.requested_plan, null) ?? club.requested_plan) : null;
  const days = club.requested_plan_trial_days ?? 0;
  const ends = days > 0 && club.created_at ? new Date(new Date(club.created_at).getTime() + days * 86_400_000).toISOString() : null;
  return [
    [`${first} gets an email`, "“You’re approved — publish your first event”"],
    ["They can publish events", plan && ends ? `Trial of ${plan} runs to ${dateIn(ends, true).replace(/^\w+ /, "")}` : plan ? `On ${plan}; nothing is charged until they check out` : "On the free plan"],
    ["It appears on myotherapp.in/clubs", "Within a few minutes"],
  ];
}

function ApplicationOverview({ club }: { club: AdminClubDetail }) {
  const checks = useClubChecks(club.id);
  const app = checks.data?.application;
  const plan = requestedPlanText(club.requested_plan, null);
  const days = club.requested_plan_trial_days;
  return (
    <TwoColumns
      main={
        <Facts
          eyebrow="Application"
          rows={[
            ["Owner", club.owner ? <Link href={`/v2/people/${club.owner.id}`} className="hover:underline">{[shortName(club.owner.full_name), club.owner.email].filter(Boolean).join(" · ")}</Link> : "—"],
            ["Organisation", club.org ? <Link href={`/v2/organisations/${club.org.id}`} className="hover:underline">{club.org.name}</Link> : "No organisation"],
            ["City", club.location_name || "—"],
            ["Plan picked", plan ? [plan, days ? `${days}-day trial` : club.requested_cycle].filter(Boolean).join(" · ") : "Free"],
            ["Web address", club.slug ? `${club.slug}.myotherapp.in` : "—"],
            ["Team at sign-up", app ? (app.team.length === 0 ? "Just the owner" : `${app.team.length} ${app.team.length === 1 ? "person" : "people"} invited`) : "—"],
          ]}
          after={
            app?.why ? (
              <div className="flex flex-col gap-1.5 border-t border-dc-line px-5 pt-3 pb-3.5">
                <p className="dc-small text-dc-text">Why they want a club</p>
                <p className="dc-body max-w-[540px] text-dc-ink">“{app.why}”</p>
              </div>
            ) : null
          }
        />
      }
      side={
        <>
          <ApplicationChecks clubId={club.id} club={club} />
          <DcPanel>
            <PanelHead eyebrow="After you approve" />
            {afterApprove(club).map(([t, l]) => (
              <div key={t} className="flex h-[61px] flex-col justify-center border-t border-dc-line px-5">
                <p className="dc-small-medium text-dc-ink">{t}</p>
                <p className="dc-caption text-dc-muted">{l}</p>
              </div>
            ))}
          </DcPanel>
        </>
      }
    />
  );
}

function ChecksPanel({ clubId }: { clubId: number }) {
  const checks = useClubChecks(clubId);
  return (
    <DcPanel>
      <DcPanelHeader eyebrow="Checks" meta={checks.data ? (checks.data.all_clear ? "All clear" : `${checksSummary(checks.data).failed} to look at`) : undefined} />
      {checks.isError ? (
        <SectionError what="The checks" error={checks.error} onRetry={() => void checks.refetch()} retrying={checks.isFetching} />
      ) : checks.isPending ? (
        <SectionLoading rows={4} />
      ) : checks.data === null ? (
        <p className="dc-small px-5 py-4 text-dc-muted">Application checks aren’t on this server yet (backend batch 3).</p>
      ) : checks.data ? (
        <>
          <ul className="flex flex-col">
            {CHECK_ORDER.map((k) => {
              const p = checkPassed(k, checks.data!.checks[k]);
              return (
                <li key={k} className="flex items-center gap-3 border-t border-dc-line px-5 py-2.5 first:border-t-0">
                  <DcTag tone={p === true ? "good" : p === false ? "warn" : "neutral"}>{p === false ? CHECK_LABEL[k].bad : p === true ? CHECK_LABEL[k].ok : `${CHECK_LABEL[k].ok}: unknown`}</DcTag>
                </li>
              );
            })}
          </ul>
          {checks.data.similar_clubs.length > 0 ? (
            <div className="border-t border-dc-line px-5 py-3">
              <p className="dc-eyebrow mb-2 text-dc-muted">Similar clubs</p>
              <ul className="flex flex-col gap-1.5">
                {checks.data.similar_clubs.map((s) => (
                  <li key={s.id} className="flex items-center gap-2">
                    <span className="dc-small-medium min-w-0 flex-1 truncate text-dc-ink">{s.name}</span>
                    {s.is_verified ? <DcTag tone="good">Verified</DcTag> : <DcTag tone="neutral">Waiting</DcTag>}
                    <Link href={`/v2/clubs/${s.id}`} className="dc-small-medium text-dc-link hover:underline">
                      Compare
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </>
      ) : null}
    </DcPanel>
  );
}

function EventsPanel({ clubId, pageSize = 10 }: { clubId: number; pageSize?: number }) {
  return (
    <PagedPanel
      eyebrow={(t) => (t == null ? "Events" : `${num(t)} events`)}
      queryKey={["admin-v2", "clubs", "detail", String(clubId), "events"]}
      fetch={async (offset, limit) => {
        const p = await fetchClubEvents(clubId, { offset, limit });
        return { items: p.items, total: p.total ?? null };
      }}
      grid={EVENT_GRID}
      head={["Event", "Date", "Signed up", "Came"]}
      pageSize={pageSize}
      what="The club’s events"
      empty="No events yet."
      renderRow={(e) => (
        <ListRow key={e.id} grid={EVENT_GRID}>
          <Link href={`/v2/events/${e.id}`} className="dc-small-medium truncate text-dc-ink hover:underline">
            {e.name}
          </Link>
          <span>{dayLabel(e.event_datetime)}</span>
          <span className="dc-mono">{num(e.registration_count)}</span>
          <span className="dc-mono">{num(e.attended_count)}</span>
        </ListRow>
      )}
    />
  );
}

function FollowersPanel({ clubId }: { clubId: number }) {
  return (
    <PagedPanel
      eyebrow={(t) => (t == null ? "Followers" : `${num(t)} followers`)}
      queryKey={["admin-v2", "clubs", "detail", String(clubId), "followers"]}
      fetch={async (offset, limit) => {
        const p = await fetchClubFollowers(clubId, { offset, limit });
        return { items: p.items, total: p.total ?? null };
      }}
      grid={FOLLOWER_GRID}
      head={["Person", "Since"]}
      pageSize={25}
      what="Followers"
      empty="No followers yet."
      renderRow={(f) => (
        <ListRow key={`${f.user?.id ?? ""}-${f.created_at ?? ""}`} grid={FOLLOWER_GRID}>
          {f.user?.id ? (
            <Link href={`/v2/people/${f.user.id}`} className="min-w-0 hover:underline">
              <PersonCell name={f.user.full_name || f.user.username || "Someone"} sub={f.user.email} />
            </Link>
          ) : (
            <PersonCell name="Someone" />
          )}
          <span>{dayLabel(f.created_at)}</span>
        </ListRow>
      )}
    />
  );
}

function Overview({ club }: { club: AdminClubDetail }) {
  if (!club.is_verified) return <ApplicationOverview club={club} />;
  return <ClubOverview club={club} />;
}

function ClubOverview({ club }: { club: AdminClubDetail }) {
  const router = useRouter();
  const remove = useDeleteClub();
  const [deleting, setDeleting] = React.useState(false);
  const waiting = !club.is_verified;
  return (
    <TwoColumns
      main={
        <>
          {waiting ? <ChecksPanel clubId={club.id} /> : null}
          {waiting ? (
            <DcPanel>
              <DcPanelHeader eyebrow="After you approve" />
              <ul className="dc-small flex list-disc flex-col gap-1 py-3 pr-5 pl-10 text-dc-text">
                <li>The club goes live in the app and on its web address.</li>
                <li>{club.owner?.email ? `${club.owner.email} is emailed` : "The owner is emailed"} and can publish events.</li>
                <li>{club.requested_plan ? `They asked for ${requestedPlanText(club.requested_plan, club.requested_cycle)}; nothing is charged until they check out.` : "They start on the free plan."}</li>
              </ul>
            </DcPanel>
          ) : null}
          <EventsPanel clubId={club.id} pageSize={5} />
        </>
      }
      side={
        <>
          <Facts
            rows={[
              ["Owner", club.owner ? <Link href={`/v2/people/${club.owner.id}`} className="text-dc-link hover:underline">{club.owner.full_name || club.owner.username || club.owner.email}</Link> : "—"],
              ["Signs in as", club.owner?.email || "—"],
              ["Contact", [club.contact_email, club.contact_phone].filter(Boolean).join(" · ") || "—"],
              ["Organisation", club.org ? <Link href={`/v2/organisations/${club.org.id}`} className="text-dc-link hover:underline">{club.org.name}</Link> : "—"],
              ["Where", club.location_name || null],
              ["Web address", club.slug ? `${club.slug}.myotherapp.in` : null],
              ["Asked for", club.requested_plan ? requestedPlanText(club.requested_plan, club.requested_cycle) : null],
              ["Topics", club.interests.length ? club.interests.map((i) => i.name).join(", ") : null],
              ["Applied", dayLabel(club.created_at)],
              ["About", club.about || null],
            ]}
          />
          <ClubModerationPanel clubId={club.id} clubName={club.name} />
          {club.is_verified ? <VerifiedTagPanel clubId={club.id} clubName={club.name} /> : null}
          <ActionsPanel eyebrow="Owner actions">
            <EmailOwnerButton clubId={club.id} clubName={club.name} ownerEmail={club.owner?.email} />
            <LimitedButton cap="destroy" danger onClick={() => setDeleting(true)}>
              Delete club…
            </LimitedButton>
          </ActionsPanel>
          <AdminConfirm
            open={deleting}
            onOpenChange={setDeleting}
            spec={{ title: `Delete ${club.name}?`, body: "It goes to Trash for 30 days and can be restored from there. Its events stop showing.", confirmLabel: "Delete", danger: true, typed: { label: `Type ${club.slug || club.name} to confirm`, value: club.slug || club.name } }}
            onConfirm={async () => {
              await remove.mutateAsync(club.id);
              router.push("/v2/clubs");
            }}
          />
        </>
      }
    />
  );
}

export function Club({ clubId }: { clubId: number }) {
  const club = useClub(clubId);
  const moderation = useClubModeration(clubId);
  const approve = useApproveClub();
  const reject = useRejectClub();
  const rejectOn = useOpsFeature("club_reject");
  const seesHistory = useCanV2("see_internal");
  const [tab, setTab] = useDetailTab<Tab>(TABS);
  const [act, setAct] = React.useState<"approve" | "reject" | null>(null);
  const name = club.data?.name ?? "Club";
  useAdminCrumbs([{ label: "Clubs", href: "/v2/clubs" }, { label: name }]);

  return (
    <DetailGate query={club} what="Club" back={{ href: "/v2/clubs", label: "Clubs" }}>
      {(c) => {
        const m = moderation.data;
        const paused = pausedUntil(m);
        return (
          <div className="flex flex-col gap-6">
            {c.is_verified ? (
              <DetailHeader
                title={c.name}
                tags={
                  <>
                    <DcTag tone="good">Verified</DcTag>
                    <ClubStateTags m={m} />
                  </>
                }
                subtitle={[c.org?.name, c.location_name, `since ${dayLabel(c.created_at)}`].filter(Boolean).join(" · ")}
              />
            ) : (
              <AdminPageHeader
                title={c.name}
                subtitle={`New club · ${[[c.org?.name, c.location_name?.split(",")[0]].filter(Boolean).join(", "), `applied ${dateIn(c.created_at, true)}`].filter(Boolean).join(" · ")}`}
                actions={
                  <>
                    {rejectOn ? (
                      <LimitedButton cap="moderate" size="md" onClick={() => setAct("reject")}>
                        Reject…
                      </LimitedButton>
                    ) : null}
                    <LimitedButton cap="moderate" size="md" tone="accent" onClick={() => setAct("approve")}>
                      Approve club
                    </LimitedButton>
                  </>
                }
              />
            )}
            {!c.is_verified ? (
              <DetailBanner tone="pending" title={`Waiting for approval · ${waitingFor(c.created_at)}`}>
                Until you approve, {c.name} can set up but not publish events. Approving emails {shortName(c.owner?.full_name) ?? "the owner"}; rejecting asks you for a reason that we send to them, and the club goes to Trash.
              </DetailBanner>
            ) : null}
            {m?.state === "blocked" ? (
              <DetailBanner tone="bad" title="Blocked">
                Hidden from the app, the website and search; no new events.{m.note ? ` Note to the club: “${m.note}”` : ""}
              </DetailBanner>
            ) : m?.state === "warned" ? (
              <DetailBanner tone="warn" title={`Warned ${dayLabel(m.at)}`}>
                {m.note ? `“${m.note}”` : "The club sees the note on its dashboard."}
              </DetailBanner>
            ) : null}
            {paused ? <DetailBanner tone="warn" title={`Pushes paused ${untilLabel(paused)}`}>{m?.pushes_note || "Posts and updates aren’t pushed to followers until then."}</DetailBanner> : null}
            {c.is_verified ? <KpiRow>
              <DcKpiCard label="Followers" value={num(c.followers_count)} />
              <DcKpiCard label="Events" value={num(c.total_events)} caption={`${num(c.live_events)} coming up · ${num(c.past_events)} past`} />
              <DcKpiCard label="Signed up" value={num(c.admin_stats.total_registrations)} caption={`${num(c.admin_stats.total_attended)} came`} />
              <DcKpiCard label="Ticket money" value={rupees(c.admin_stats.total_revenue)} caption="all time" />
            </KpiRow> : null}
            <DetailTabs
              label="Club"
              value={tab}
              onChange={setTab}
              items={[
                { value: "overview", label: "Overview" },
                { value: "events", label: "Events", count: c.total_events },
                { value: "followers", label: "Followers", count: c.followers_count },
                { value: "plan", label: "Plan & money" },
                { value: "messaging", label: "Messaging" },
                { value: "address", label: "Web address" },
                { value: "developers", label: "Developer access" },
                { value: "edit", label: "Edit" },
                ...(seesHistory ? [{ value: "history" as const, label: "History" }] : []),
              ]}
            />
            {tab === "overview" ? <Overview club={c} /> : null}
            {tab === "events" ? <EventsPanel clubId={c.id} /> : null}
            {tab === "followers" ? <FollowersPanel clubId={c.id} /> : null}
            {tab === "plan" ? (
              <LegacyTab>
                <ClubPlanPanel club={{ id: c.id, name: c.name, is_verified: c.is_verified }} />
                <div className="mt-4">
                  <Link href={`/v2/payouts/${c.id}`} className="dc-small-medium text-dc-link hover:underline">
                    Payout statement →
                  </Link>
                </div>
              </LegacyTab>
            ) : null}
            {tab === "messaging" ? (
              <LegacyTab>
                <div className="flex flex-col gap-4">
                  <ClubMessagesPanel clubId={c.id} />
                  <ClubCreditsPanel clubId={c.id} />
                  <ClubWhatsAppCard clubId={c.id} />
                  <ClubMailboxCard clubId={c.id} />
                </div>
              </LegacyTab>
            ) : null}
            {tab === "address" ? (
              <LegacyTab>
                <WebAddressCard kind="club" id={c.id} slug={c.slug} aliases={c.slug_aliases} />
              </LegacyTab>
            ) : null}
            {tab === "developers" ? (
              <LegacyTab note="Developer access is given per club on System › Developers.">
                <Link href={`/v2/developers?club=${c.id}`} className="dc-small-medium text-dc-link hover:underline">
                  Open {c.name} on Developers →
                </Link>
              </LegacyTab>
            ) : null}
            {tab === "edit" ? (
              <LegacyTab>
                <ClubEditForm club={c} />
              </LegacyTab>
            ) : null}
            {tab === "history" && seesHistory ? <RecordHistory entityType="club" entityId={c.id} label={c.name} /> : null}
            <AdminConfirm
              open={act != null}
              onOpenChange={(v) => (v ? undefined : setAct(null))}
              spec={
                act === "reject"
                  ? { title: `Reject ${c.name}?`, body: "The applicant is emailed your reason. The club goes to Trash for 30 days.", confirmLabel: "Reject", danger: true, reason: { label: "Reason (sent to the applicant)", placeholder: "What they’d need to change to apply again" } }
                  : { title: `Approve ${c.name}?`, body: "The club goes live, shows in the app and can publish events.", confirmLabel: "Approve" }
              }
              onConfirm={({ reason }) => (act === "reject" ? reject.mutateAsync({ clubId: c.id, reason }) : approve.mutateAsync(c.id))}
            />
          </div>
        );
      }}
    </DetailGate>
  );
}

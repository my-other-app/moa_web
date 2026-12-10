"use client";

/**
 * Club › Settings (Figma F37.1–F37.8): the club's profile, its team and
 * their roles, the signed-in account, the plan and message counts, the
 * club's own Razorpay, integrations, AI assistants and help.
 *
 * Every section reads the product's own endpoints: the club profile (PUT
 * /clubs/update, sent whole), Access, Security, the entitlements and plan
 * catalogue, message usage, the payments gateway, integrations keys and
 * webhooks, connected assistants, and the help desk. Flows that need their
 * own room — 2FA setup with its QR code, making or rotating API keys (the
 * secret shows once), webhooks, buying credits, the logo/cover/topics/map
 * pin of the profile — stay on their pages and are linked from here.
 *
 * What the design draws and the product doesn't have: PARITY G161–G172.
 */

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MoreHorizontalIcon } from "lucide-react";
import { cn, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@moa/ui";

import { useAccess, useAccessList, useMyAccess, type MemberRow } from "@/features/access";
import { useChangeMyPassword, useChangeRole, useInvite, useRemoveMember, useResendInvite } from "@/features/access/queries";
import { MEMBER_ROLES, MIN_PASSWORD, type MemberRole } from "@/features/access/schemas";
import { useTeamActions, useTeams, type Team } from "@/features/access/teams";
import { FREE_PLAN, LIMIT_FIELDS, trialView, useEntitlements, usePlans } from "@/features/billing";
import { BRAND_PRESETS, changePasswordSchema, clubProfileFormSchema, clubProfileValues, useChangePassword, useMyClub, useUpdateMyClub, type ClubSelf } from "@/features/club";
import { useHelpAnswers, useHelpOnServer, useRequests } from "@/features/help";
import { useHelpTopics, useSendRequest } from "@/features/help/queries";
import { requestContext, STATUS_TONE, statusLabel } from "@/features/help/schemas";
import { docsTab, useIntegrationsRole, useIntegrationsStatus } from "@/features/integrations";
import { useApiKeys, useEndpoints, useOpenDocs } from "@/features/integrations/queries";
import { integrationsVisible, keyStatus, scopeLabel, type ApiKey, type Endpoint } from "@/features/integrations/schemas";
import { connectedByLabel, MCP_URL, useConnectedApps, useDisconnectApp, type ConnectedApp } from "@/features/mcp";
import { HOW_TO, isMcpOff } from "@/features/mcp/schemas";
import { useMessageUsage, usedLine, type ChannelUsage } from "@/features/message-usage";
import { gatewayErrorMessage, hasAccount, useDisconnectGateway, useGateway, useSaveGateway, useVerifyGateway, type Gateway } from "@/features/payments";
import { PAYOUT_STATUS, usePayoutDetail, usePayouts } from "@/features/payouts";
import { useRevokeSession, useSecurity, useSignOutOthers } from "@/features/security";

import { useDcPage } from "../shell/dc-shell";
import { V2 } from "../shell/nav";
import { DcField, dcInput, DcAvatar, DcButton, DcPageHeader, DcPanel, DcPanelHeader, DcSelect, DcTag, type TagTone, DcCopyButton, DcErrorState, DcNoAccess } from "@moa/dc";

export type SettingsTab = "profile" | "people" | "account" | "plan" | "payments" | "integrations" | "ai" | "help";

const LABEL: Record<SettingsTab, string> = {
  profile: "Club profile",
  people: "People & roles",
  account: "Your account",
  plan: "Plan & messages",
  payments: "Payments",
  integrations: "Integrations",
  ai: "AI assistants",
  help: "Help",
};
const HREF: Record<SettingsTab, string> = {
  profile: `${V2}/settings`,
  people: `${V2}/settings/people`,
  account: `${V2}/settings/account`,
  plan: `${V2}/settings/plan`,
  payments: `${V2}/settings/payments`,
  integrations: `${V2}/settings/integrations`,
  ai: `${V2}/settings/ai`,
  help: `${V2}/settings/help`,
};
const TABS = Object.keys(LABEL) as SettingsTab[];

const n = (v: number) => v.toLocaleString("en-IN");
const dateFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" });
const dayFmt = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short" });
const timeFmt = new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false });
const date = (iso: string | null | undefined) => (iso ? dateFmt.format(new Date(iso)) : "—");
/** "now", "10:41 today", "yesterday", "Sun 20 Dec". */
function when(iso: string | null | undefined): string {
  if (!iso) return "—";
  const t = new Date(iso);
  const ms = Date.now() - t.getTime();
  if (ms >= 0 && ms < 5 * 60_000) return "now";
  const today = new Date();
  if (t.toDateString() === today.toDateString()) return `${timeFmt.format(t)} today`;
  const y = new Date(today.getTime() - 86_400_000);
  if (t.toDateString() === y.toDateString()) return "yesterday";
  return dayFmt.format(t);
}
const initials = (s: string) => s.replace(/@.*/, "").split(/[\s._-]+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";
const TH = "dc-eyebrow py-3 pr-3 text-left font-normal text-dc-muted";

export function DcSettings({ tab }: { tab: SettingsTab }) {
  useDcPage({ crumbs: tab === "profile" ? [{ label: "Settings" }] : [{ label: "Settings", href: `${V2}/settings` }, { label: LABEL[tab] }] });
  const usage = useMessageUsage();
  const percents = usage.data ? [usage.data.channels.email.percent, usage.data.channels.whatsapp.percent].filter((p): p is number => p != null) : [];
  const top = percents.length ? Math.max(...percents) : null;
  // On a phone the sections are a row of chips: the open one scrolls into sight.
  const current = React.useRef<HTMLAnchorElement>(null);
  React.useEffect(() => {
    current.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [tab]);

  return (
    <div className="flex flex-col gap-6">
      <DcPageHeader title="Settings" subtitle="Club-wide settings · only the owner can change Payments and Plan" />
      <div className="grid items-start gap-3.5 lg:grid-cols-[184px_minmax(0,1fr)]">
        <nav aria-label="Settings" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 lg:mx-0 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:rounded-dc-xl lg:border lg:border-dc-line lg:bg-dc-bg lg:p-1.5">
          {TABS.map((k) => {
            const on = k === tab;
            return (
              <Link
                key={k}
                ref={on ? current : undefined}
                href={HREF[k]}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "dc-small inline-flex h-8 shrink-0 items-center justify-between gap-2 rounded-full border px-3 whitespace-nowrap transition-colors lg:h-[30px] lg:rounded-dc-img lg:border-0 lg:px-2.5",
                  on ? "border-dc-accent-line bg-dc-accent-soft text-dc-ink lg:bg-dc-accent-soft" : "border-dc-line bg-dc-bg text-dc-text hover:text-dc-ink lg:hover:bg-dc-subtle"
                )}
              >
                {LABEL[k]}
                {k === "plan" && top != null && top >= 80 ? (
                  <span className="dc-mono rounded-full border border-dc-warn bg-dc-warn-bg px-2 text-[11px] leading-[18px] text-dc-warn-ink">{Math.round(top)}%</span>
                ) : null}
              </Link>
            );
          })}
        </nav>
        <div className="flex min-w-0 flex-col gap-3">
          {tab === "profile" ? (
            <Profile />
          ) : tab === "people" ? (
            <People />
          ) : tab === "account" ? (
            <Account />
          ) : tab === "plan" ? (
            <Plan />
          ) : tab === "payments" ? (
            <Payments />
          ) : tab === "integrations" ? (
            <Integrations />
          ) : tab === "ai" ? (
            <Assistants />
          ) : (
            <Help />
          )}
        </div>
      </div>
    </div>
  );
}

/* ── shared bits ───────────────────────────────────────────────────────── */

function SectionHead({ title, body, actions }: { title: string; body: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="dc-body-medium text-dc-ink">{title}</h2>
        <p className="dc-caption text-dc-text">{body}</p>
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

function Notice({ title, children, tone = "info", action }: { title: string; children?: React.ReactNode; tone?: "info" | "warn" | "good" | "bad" | "neutral"; action?: React.ReactNode }) {
  const bg = { info: "bg-dc-link-soft", warn: "bg-dc-warn-bg", good: "bg-dc-good-bg", bad: "bg-dc-bad-bg", neutral: "bg-dc-sunken" }[tone];
  return (
    <div className={cn("flex flex-wrap items-center gap-3 rounded-dc-xl px-4 py-3", bg)}>
      <span className="min-w-0 flex-1">
        <span className="dc-small-medium block text-dc-ink">{title}</span>
        {children ? <span className="dc-caption block text-dc-text">{children}</span> : null}
      </span>
      {action}
    </div>
  );
}

function Row({ title, body, children }: { title: React.ReactNode; body?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex min-h-[46px] items-center gap-3 px-4 py-2.5">
      <span className="min-w-0 flex-1">
        <span className="dc-small block break-words text-dc-ink">{title}</span>
        {body ? <span className="dc-caption block text-dc-muted">{body}</span> : null}
      </span>
      {children}
    </div>
  );
}

function RowMenu({ items }: { items: { label: string; onSelect: () => void; bad?: boolean }[] }) {
  if (!items.length) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="grid size-8 shrink-0 place-items-center rounded-dc-img text-dc-text hover:bg-dc-subtle" aria-label="More">
        <MoreHorizontalIcon className="size-4" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="dc border-dc-line bg-dc-bg text-dc-ink">
        {items.map((i) => (
          <DropdownMenuItem key={i.label} onSelect={i.onSelect} className={cn("dc-small", i.bad && "text-dc-bad-ink")}>
            {i.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Skeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-2 p-4">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-9 animate-pulse rounded-dc bg-dc-sunken" />
      ))}
    </div>
  );
}

function Confirm({ title, body, action, busy, onConfirm, onClose }: { title: string; body: string; action: string; busy: boolean; onConfirm: () => void; onClose: () => void }) {
  return (
    <Dialog open onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="dc gap-0 overflow-hidden border-dc-line bg-dc-bg p-0 text-dc-ink sm:max-w-[440px]">
        <DialogHeader className="gap-1 px-6 pt-6 pb-4 text-left">
          <DialogTitle className="dc-title-m text-dc-ink">{title}</DialogTitle>
          <DialogDescription className="dc-small text-dc-text">{body}</DialogDescription>
        </DialogHeader>
        <div className="flex justify-end gap-2 border-t border-dc-line px-6 py-4">
          <DcButton tone="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </DcButton>
          <DcButton tone="dark" disabled={busy} onClick={onConfirm}>
            {busy ? "Working…" : action}
          </DcButton>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ── F37.1 Club profile ────────────────────────────────────────────────── */

const HEX = /^#[0-9a-fA-F]{6}$/;

function Profile() {
  const club = useMyClub();
  if (club.isError) return <DcErrorState onRetry={() => void club.refetch()} />;
  if (!club.data)
    return (
      <DcPanel>
        <Skeleton rows={5} />
      </DcPanel>
    );
  return <ProfileForm key={club.data.id} club={club.data} />;
}

function ProfileForm({ club }: { club: ClubSelf }) {
  const { can } = useAccess();
  const update = useUpdateMyClub();
  const [v, setV] = React.useState(() => clubProfileValues(club));
  const [saved, setSaved] = React.useState<Date | null>(null);
  const [problem, setProblem] = React.useState<string | null>(null);
  const base = React.useMemo(() => clubProfileValues(club), [club]);
  const dirty = (["about", "location_name", "contact_email", "brand_primary"] as const).some((k) => (v[k] ?? "") !== (base[k] ?? ""));
  const edit = can.club_profile;
  const set = (k: "about" | "location_name" | "contact_email" | "brand_primary", value: string) => (setProblem(null), setV((x) => ({ ...x, [k]: value })));
  const colour = HEX.test(v.brand_primary ?? "") ? v.brand_primary! : null;

  const save = async () => {
    // PUT /clubs/update overwrites every field it reads: the whole profile goes, with only these four changed.
    const parsed = clubProfileFormSchema.safeParse(v);
    if (!parsed.success) return setProblem(parsed.error.issues[0]?.message ?? "Check the fields.");
    try {
      await update.mutateAsync(parsed.data);
      setSaved(new Date());
    } catch {
      setProblem("Not saved. Try again.");
    }
  };

  return (
    <>
      <DcPanel>
        <DcPanelHeader eyebrow="Club profile" meta="shown on the club page and every event" />
        <div className="grid gap-x-3 gap-y-4 p-4 sm:grid-cols-2">
          <DcField label="Club name" htmlFor="st-name" hint="Names change through support">
            <input id="st-name" value={club.name} readOnly className={cn(dcInput, "text-dc-text")} />
          </DcField>
          <DcField label="Handle" htmlFor="st-handle" hint={club.slug ? `${club.slug}.myotherapp.in` : "Not set"}>
            <input id="st-handle" value={club.slug ? `@${club.slug}` : ""} readOnly className={cn(dcInput, "text-dc-text")} />
          </DcField>
          <DcField label="About" htmlFor="st-about" hint={`Shown on your club page · ${n((v.about ?? "").length)} of 2,000 characters`} className="sm:col-span-2">
            <textarea id="st-about" value={v.about ?? ""} maxLength={2000} rows={2} disabled={!edit} onChange={(e) => set("about", e.target.value)} className={cn(dcInput, "h-auto min-h-[52px] py-2 leading-[1.45]")} />
          </DcField>
          <DcField label="City" htmlFor="st-city">
            <input id="st-city" value={v.location_name ?? ""} maxLength={200} disabled={!edit} onChange={(e) => set("location_name", e.target.value)} className={dcInput} />
          </DcField>
          <DcField label="Contact email" htmlFor="st-email" hint="Guests reply to this address">
            <input id="st-email" type="email" value={v.contact_email ?? ""} disabled={!edit} onChange={(e) => set("contact_email", e.target.value)} className={dcInput} />
          </DcField>
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
            <span className="size-12 shrink-0 rounded-dc-img border border-dc-line" style={{ background: colour ?? "var(--dc-sunken)" }} aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="dc-small block text-dc-ink">Brand colour{colour ? ` · ${colour.toLowerCase()}` : " · none"}</span>
              <span className="dc-caption block text-dc-muted">Used for event pages and certificates when an event has no design of its own</span>
            </span>
            {edit ? (
              <span className="flex gap-1.5" role="radiogroup" aria-label="Brand colour">
                {BRAND_PRESETS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    role="radio"
                    aria-checked={colour?.toLowerCase() === c}
                    aria-label={c}
                    onClick={() => set("brand_primary", c)}
                    className={cn("size-6 rounded-full border-2", colour?.toLowerCase() === c ? "border-dc-ink" : "border-transparent")}
                    style={{ background: c }}
                  />
                ))}
              </span>
            ) : null}
          </div>
        </div>
      </DcPanel>

      <Notice tone="neutral" title="Logo, cover, tagline, topics, map pin and social links" action={edit ? <DcButton href="/profile" size="sm">Edit on the profile page</DcButton> : undefined}>
        The rest of the club page is edited on the profile page.
      </Notice>

      <div className="flex flex-wrap items-center gap-3 rounded-dc-xl bg-dc-sunken px-4 py-2.5">
        <span className={cn("dc-small min-w-0 flex-1", problem ? "text-dc-bad-ink" : "text-dc-text")} role="status">
          <span key={problem ?? (update.isPending ? "saving" : dirty ? "dirty" : saved ? `saved${saved.getTime()}` : "clean")} className="dc-swap">
          {!edit ? "Only the owner and admins can change the profile." : problem ? problem : dirty ? "Unsaved changes" : saved ? `All changes saved · ${timeFmt.format(saved)}` : "All changes saved"}
          </span>
        </span>
        {edit ? (
          <>
            {dirty ? (
              <DcButton tone="ghost" size="sm" onClick={() => (setV(base), setProblem(null))} disabled={update.isPending}>
                Undo
              </DcButton>
            ) : null}
            <DcButton tone="accent" size="sm" disabled={!dirty || update.isPending} onClick={() => void save()}>
              {update.isPending ? "Saving…" : "Save"}
            </DcButton>
          </>
        ) : null}
      </div>
    </>
  );
}

/* ── F37.2 People & roles ──────────────────────────────────────────────── */

const ROLE_TONE: Record<string, TagTone> = { owner: "good", admin: "neutral", editor: "neutral", door: "neutral" };

function People() {
  const { can } = useAccess();
  const list = useAccessList();
  const resend = useResendInvite();
  const change = useChangeRole();
  const remove = useRemoveMember();
  const [inviting, setInviting] = React.useState(false);
  // O26 (BATCH6 E6): teams, when the server has them; owners and admins move people between them.
  const teamList = useTeams(Boolean(can.see_access));
  const teams: Team[] | null = teamList.data?.pages[0] === null || teamList.isError ? null : (teamList.data?.pages ?? []).flatMap((p) => p?.items ?? []);
  const teamActs = useTeamActions();
  const teamMoves = (current: number | null, go: (id: number | null) => void) =>
    can.manage_access && teams?.length
      ? [...teams.filter((t) => t.id !== current).map((t) => ({ label: `Put in ${t.name}`, onSelect: () => go(t.id) })), ...(current !== null ? [{ label: "Take off their team", onSelect: () => go(null) }] : [])]
      : [];
  const [removing, setRemoving] = React.useState<MemberRow | null>(null);
  if (!can.see_access) return <DcNoAccess what="the club’s team" />;
  if (list.isError) return <DcErrorState onRetry={() => void list.refetch()} />;
  const data = list.data;
  const members = (data?.members ?? []).filter((m) => m.status !== "removed");
  const count = (r: MemberRole) => members.filter((m) => m.role === r && m.status === "active").length;
  const waiting = members.filter((m) => m.status === "invited").length;
  const roleText = (k: string) => data?.roles.find((r) => r.key === k)?.description ?? "—";
  const summary = [
    ...MEMBER_ROLES.map((r) => [count(r), data?.roles.find((x) => x.key === r)?.label ?? r] as const)
      .filter(([c]) => c > 0)
      .map(([c, l]) => `${l}s ${c}`),
    waiting ? `${waiting} invite${waiting === 1 ? "" : "s"} waiting` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <>
      <SectionHead
        title="People & roles"
        body={summary || "Just the club account so far"}
        actions={
          data?.can_manage ? (
            <DcButton tone="accent" onClick={() => setInviting(true)}>
              Invite someone
            </DcButton>
          ) : undefined
        }
      />
      <DcPanel>
        <DcPanelHeader eyebrow="Club team" meta="roles carry over to every event" />
        {!data ? (
          <Skeleton />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px]">
              <thead className="border-b border-dc-line bg-dc-sunken">
                <tr>
                  <th className={cn(TH, "pl-4")}>Person</th>
                  <th className={TH}>Role</th>
                  <th className={TH}>Can also</th>
                  <th className="w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-dc-line">
                <tr>
                  <td className="py-2.5 pr-3 pl-4">
                    <span className="flex items-center gap-2.5">
                      <DcAvatar text="CA" />
                      <span className="min-w-0">
                        <span className="dc-small block text-dc-ink">Club account</span>
                        <span className="dc-caption block truncate text-dc-muted">{data.owner_email ?? "The club’s own login"}</span>
                      </span>
                    </span>
                  </td>
                  <td className="pr-3">
                    <DcTag tone="good" size="sm">
                      Owner
                    </DcTag>
                  </td>
                  <td className="dc-caption pr-3 text-dc-text">Move money, change the plan, decide who can sign in</td>
                  <td />
                </tr>
                {members.map((m) => {
                  const invited = m.status === "invited";
                  const others = MEMBER_ROLES.filter((r) => r !== m.role);
                  return (
                    <tr key={m.id}>
                      <td className="py-2.5 pr-3 pl-4">
                        <span className="flex items-center gap-2.5">
                          <DcAvatar text={initials(m.full_name ?? m.email)} />
                          <span className="min-w-0">
                            <span className="dc-small block truncate text-dc-ink">{invited || !m.full_name ? m.email : m.full_name}</span>
                            <span className="dc-caption block truncate text-dc-muted">
                              {invited ? `${m.invited_at ? `Invited ${date(m.invited_at)}` : "Invited"} · ${m.invite_expired ? "link expired" : "waiting"}` : m.email}
                            </span>
                          </span>
                        </span>
                      </td>
                      <td className="pr-3">
                        <DcTag tone={ROLE_TONE[m.role] ?? "neutral"} size="sm" dot={false}>
                          {m.role_label}
                        </DcTag>
                      </td>
                      <td className="dc-caption pr-3 text-dc-text">{invited ? "—" : roleText(m.role)}</td>
                      <td className="pr-2 text-right">
                        {data.can_manage ? (
                          <RowMenu
                            items={[
                              ...others.map((r) => ({ label: `Make ${data.roles.find((x) => x.key === r)?.label.toLowerCase() ?? r}`, onSelect: () => change.mutate({ id: m.id, role: r }) })),
                              ...teamMoves(m.team_id, (team_id) => teamActs.assign.mutate({ member_id: m.id, team_id })),
                              ...(invited ? [{ label: "Send the invite again", onSelect: () => resend.mutate(m.id) }] : []),
                              { label: invited ? "Cancel invite" : "Remove from the team", onSelect: () => setRemoving(m), bad: true },
                            ]}
                          />
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </DcPanel>
      {teams ? <Teams teams={teams} canEdit={Boolean(can.manage_access)} ownerTeam={data?.owner_team ?? null} onOwner={(team_id) => teamActs.assign.mutate({ member_id: null, team_id })} /> : null}
      <Notice title="One club account, named team logins">
        The owner is the club’s own login. Everyone else signs in as themselves with a role, so nobody shares a password.
      </Notice>

      {inviting && data ? <InviteDialog roles={data.roles} onClose={() => setInviting(false)} /> : null}
      {removing ? (
        <Confirm
          title={removing.status === "invited" ? `Cancel the invite to ${removing.email}?` : `Remove ${removing.full_name ?? removing.email}?`}
          body="They can no longer sign in to the club. Nothing they made is deleted."
          action={removing.status === "invited" ? "Cancel invite" : "Remove"}
          busy={remove.isPending}
          onConfirm={() => remove.mutate(removing.id, { onSuccess: () => setRemoving(null) })}
          onClose={() => setRemoving(null)}
        />
      ) : null}
    </>
  );
}

/** O26: named teams (labels, no permissions). The line under a name reads "Owner · Core team". */
function Teams({ teams, canEdit, ownerTeam, onOwner }: { teams: Team[]; canEdit: boolean; ownerTeam: { id: number; name: string } | null; onOwner: (teamId: number | null) => void }) {
  const acts = useTeamActions();
  const [name, setName] = React.useState("");
  const [renaming, setRenaming] = React.useState<Team | null>(null);
  const [newName, setNewName] = React.useState("");
  const [deleting, setDeleting] = React.useState<Team | null>(null);
  return (
    <DcPanel className="overflow-hidden">
      <DcPanelHeader eyebrow="Teams" meta={ownerTeam ? `The owner is in ${ownerTeam.name}` : teams.length ? `${teams.length} ${teams.length === 1 ? "team" : "teams"}` : "None yet"} />
      <p className="dc-caption border-t border-dc-line px-4 py-2.5 text-dc-text">Teams are names for groups (Core team, Volunteers). They don’t change what anyone can do; roles do.</p>
      {teams.length ? (
        <ul className="divide-y divide-dc-line border-t border-dc-line">
          {teams.map((t) => (
            <li key={t.id}>
              <Row title={t.name} body={`${t.members} ${t.members === 1 ? "person" : "people"}${t.has_owner ? " · the owner" : ""}`}>
                {canEdit ? (
                  <RowMenu
                    items={[
                      ...(ownerTeam?.id === t.id ? [] : [{ label: "Put the owner in it", onSelect: () => onOwner(t.id) }]),
                      { label: "Rename", onSelect: () => { setRenaming(t); setNewName(t.name); } },
                      { label: "Delete", onSelect: () => setDeleting(t), bad: true },
                    ]}
                  />
                ) : null}
              </Row>
            </li>
          ))}
        </ul>
      ) : null}
      {canEdit ? (
        <form
          className="flex gap-2 border-t border-dc-line px-4 py-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) acts.add.mutate(name, { onSuccess: () => setName("") });
          }}
        >
          <input aria-label="New team name" placeholder="New team, e.g. Core team" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} className={dcInput} />
          <DcButton type="submit" disabled={!name.trim() || acts.add.isPending}>
            Add team
          </DcButton>
        </form>
      ) : null}
      {renaming ? (
        <Dialog open onOpenChange={(o) => !o && setRenaming(null)}>
          <DialogContent className="dc gap-0 overflow-hidden border-dc-line bg-dc-bg p-0 text-dc-ink sm:max-w-[420px]">
            <DialogHeader className="gap-1 px-6 pt-6 pb-4 text-left">
              <DialogTitle className="dc-title-m text-dc-ink">Rename {renaming.name}</DialogTitle>
              <DialogDescription className="dc-small text-dc-text">Everyone in it keeps their place.</DialogDescription>
            </DialogHeader>
            <div className="px-6 pb-5">
              <input aria-label="Team name" value={newName} maxLength={60} onChange={(e) => setNewName(e.target.value)} className={dcInput} />
            </div>
            <div className="flex justify-end gap-2 border-t border-dc-line px-6 py-4">
              <DcButton tone="ghost" onClick={() => setRenaming(null)}>
                Cancel
              </DcButton>
              <DcButton tone="accent" disabled={!newName.trim() || acts.rename.isPending} onClick={() => acts.rename.mutate({ id: renaming.id, name: newName }, { onSuccess: () => setRenaming(null) })}>
                Save
              </DcButton>
            </div>
          </DialogContent>
        </Dialog>
      ) : null}
      {deleting ? (
        <Confirm
          title={`Delete ${deleting.name}?`}
          body="Its people stay at the club, on no team. Nobody’s role changes."
          action="Delete"
          busy={acts.remove.isPending}
          onConfirm={() => acts.remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
          onClose={() => setDeleting(null)}
        />
      ) : null}
    </DcPanel>
  );
}

function InviteDialog({ roles, onClose }: { roles: { key: MemberRole; label: string; description: string }[]; onClose: () => void }) {
  const invite = useInvite();
  const [email, setEmail] = React.useState("");
  const [name, setName] = React.useState("");
  const [role, setRole] = React.useState<MemberRole>("editor");
  const [error, setError] = React.useState<string | null>(null);
  const [link, setLink] = React.useState<string | null>(null);
  const send = async () => {
    setError(null);
    try {
      const r = await invite.mutateAsync({ email: email.trim(), full_name: name.trim() || undefined, role });
      setLink(r.invite_url);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Could not send the invite.");
    }
  };
  return (
    <Dialog open onOpenChange={(o) => !o && !invite.isPending && onClose()}>
      <DialogContent className="dc gap-0 overflow-hidden border-dc-line bg-dc-bg p-0 text-dc-ink sm:max-w-[480px]">
        <DialogHeader className="gap-1 px-6 pt-6 pb-4 text-left">
          <DialogTitle className="dc-title-m text-dc-ink">{link ? "Invite sent" : "Invite someone"}</DialogTitle>
          <DialogDescription className="dc-small text-dc-text">{link ? `We emailed ${email.trim()}. You can also send them this link.` : "They get an email to set a password and join with this role."}</DialogDescription>
        </DialogHeader>
        {link ? (
          <div className="flex gap-2 px-6 pb-5">
            <input readOnly value={link} className={cn(dcInput, "dc-mono text-[12px]")} aria-label="Invite link" />
            <DcCopyButton text={link} what="Invite link" size="md" />
          </div>
        ) : (
          <div className="grid gap-3 px-6 pb-5">
            <DcField label="Email" htmlFor="inv-email">
              <input id="inv-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={dcInput} />
            </DcField>
            <DcField label="Name (optional)" htmlFor="inv-name">
              <input id="inv-name" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} className={dcInput} />
            </DcField>
            <div className="flex flex-col gap-1.5">
              <span className="dc-small-medium text-dc-ink">Role</span>
              {roles.map((r) => (
                <label key={r.key} className={cn("flex cursor-pointer items-start gap-2.5 rounded-dc-img border px-3 py-2", role === r.key ? "border-dc-accent-line bg-dc-accent-soft" : "border-dc-line")}>
                  <input type="radio" name="inv-role" checked={role === r.key} onChange={() => setRole(r.key)} className="mt-1 accent-current" />
                  <span>
                    <span className="dc-small block text-dc-ink">{r.label}</span>
                    <span className="dc-caption block text-dc-text">{r.description}</span>
                  </span>
                </label>
              ))}
            </div>
            {error ? <p className="dc-caption text-dc-bad-ink">{error}</p> : null}
          </div>
        )}
        <div className="flex justify-end gap-2 border-t border-dc-line px-6 py-4">
          {link ? (
            <DcButton tone="accent" onClick={onClose}>
              Done
            </DcButton>
          ) : (
            <>
              <DcButton tone="ghost" onClick={onClose} disabled={invite.isPending}>
                Cancel
              </DcButton>
              <DcButton tone="accent" disabled={!email.includes("@") || invite.isPending} onClick={() => void send()}>
                {invite.isPending ? "Sending…" : "Send invite"}
              </DcButton>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ── F37.3 Your account ────────────────────────────────────────────────── */

function Account() {
  const me = useMyAccess();
  const [pw, setPw] = React.useState(false);
  const member = me.data?.member ?? null;

  return (
    <>
      <SectionHead title="Your account" body="Only you see this page" />
      {member ? (
        <>
          <DcPanel>
            <DcPanelHeader eyebrow="Sign-in" />
            <div className="grid gap-3 p-4 sm:grid-cols-2">
              <DcField label="Name" htmlFor="ac-name">
                <input id="ac-name" readOnly value={member.full_name ?? "—"} className={cn(dcInput, "text-dc-text")} />
              </DcField>
              <DcField label="Email" htmlFor="ac-email" hint="Sign-in and club notices go here">
                <input id="ac-email" readOnly value={member.email} className={cn(dcInput, "text-dc-text")} />
              </DcField>
            </div>
            <div className="divide-y divide-dc-line border-t border-dc-line">
              <Row title="Role" body={me.data?.role_description}>
                <DcTag tone="neutral" size="sm" dot={false}>
                  {me.data?.role_label}
                </DcTag>
              </Row>
              <Row title="Password" body={`At least ${MIN_PASSWORD} characters`}>
                <DcButton size="sm" onClick={() => setPw(true)}>
                  Change
                </DcButton>
              </Row>
            </div>
          </DcPanel>
          {pw ? <PasswordDialog member onClose={() => setPw(false)} /> : null}
        </>
      ) : (
        <ClubAccount onPassword={() => setPw(true)} pw={pw} onClosePw={() => setPw(false)} />
      )}
    </>
  );
}

function ClubAccount({ onPassword, pw, onClosePw }: { onPassword: () => void; pw: boolean; onClosePw: () => void }) {
  const sec = useSecurity();
  const revoke = useRevokeSession();
  const others = useSignOutOthers();
  if (sec.isError) return <DcErrorState onRetry={() => void sec.refetch()} />;
  const s = sec.data;
  const twoFactor = s?.two_factor.enabled ?? false;
  return (
    <>
      {s && !twoFactor ? (
        <Notice tone="warn" title="Turn on two-factor" action={<DcButton size="sm" href="/security">Turn on</DcButton>}>
          This login can move the club’s money. A code from your phone keeps it safe if the password leaks.
        </Notice>
      ) : null}
      <DcPanel>
        <DcPanelHeader eyebrow="Sign-in" />
        {!s ? (
          <Skeleton rows={2} />
        ) : (
          <>
            <div className="p-4">
              <DcField label="Club account" htmlFor="ac-acc" hint="The owner’s login — team members sign in as themselves">
                <input id="ac-acc" readOnly value={s.account} className={cn(dcInput, "text-dc-text")} />
              </DcField>
            </div>
            <div className="divide-y divide-dc-line border-t border-dc-line">
              <Row title="Password">
                <DcButton size="sm" onClick={onPassword}>
                  Change
                </DcButton>
              </Row>
              <Row title="Two-factor" body={twoFactor ? `On · ${s.two_factor.recovery_codes_remaining} recovery codes left` : "Off"}>
                <DcButton size="sm" href="/security">
                  {twoFactor ? "Manage" : "Set up"}
                </DcButton>
              </Row>
            </div>
          </>
        )}
      </DcPanel>
      <DcPanel>
        <DcPanelHeader eyebrow="Signed in on" meta={s ? `${n(s.sessions.length)} device${s.sessions.length === 1 ? "" : "s"}` : undefined} href="/security" action="History" />
        {!s ? (
          <Skeleton />
        ) : (
          <div className="divide-y divide-dc-line">
            {s.sessions.map((x) => (
              <Row key={x.id} title={x.device} body={[x.who, x.place ?? "Unknown place", when(x.last_seen_at ?? x.created_at)].filter(Boolean).join(" · ")}>
                {x.current ? (
                  <DcTag tone="good" size="sm">
                    This device
                  </DcTag>
                ) : (
                  <DcButton size="sm" tone="ghost" disabled={revoke.isPending} onClick={() => revoke.mutate(x.id)}>
                    Sign out
                  </DcButton>
                )}
              </Row>
            ))}
          </div>
        )}
      </DcPanel>
      {s && s.sessions.length > 1 ? (
        <div className="flex justify-end">
          <button type="button" disabled={others.isPending} onClick={() => others.mutate()} className="dc-small-medium h-9 rounded-dc-img border border-dc-bad-ink/30 bg-dc-bad-bg px-3.5 text-dc-bad-ink hover:border-dc-bad-ink/60 disabled:opacity-60">
            {others.isPending ? "Signing out…" : "Sign out everywhere else"}
          </button>
        </div>
      ) : null}
      {pw ? <PasswordDialog member={false} onClose={onClosePw} /> : null}
    </>
  );
}

function PasswordDialog({ member, onClose }: { member: boolean; onClose: () => void }) {
  const club = useChangePassword();
  const mine = useChangeMyPassword();
  const busy = club.isPending || mine.isPending;
  const [current, setCurrent] = React.useState("");
  const [next, setNext] = React.useState("");
  const [again, setAgain] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const min = member ? MIN_PASSWORD : 6;
  const save = async () => {
    setError(null);
    if (next.length < min) return setError(`Use at least ${min} characters.`);
    if (next !== again) return setError("The two new passwords don’t match.");
    try {
      if (member) await mine.mutateAsync({ current_password: current, new_password: next });
      else {
        const parsed = changePasswordSchema.safeParse({ old_password: current, new_password: next, confirm_password: again });
        if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "Check the fields.");
        await club.mutateAsync(parsed.data);
      }
      onClose();
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Could not change the password.");
    }
  };
  return (
    <Dialog open onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="dc gap-0 overflow-hidden border-dc-line bg-dc-bg p-0 text-dc-ink sm:max-w-[420px]">
        <DialogHeader className="gap-1 px-6 pt-6 pb-4 text-left">
          <DialogTitle className="dc-title-m text-dc-ink">Change password</DialogTitle>
          <DialogDescription className="dc-small text-dc-text">{member ? "Your own login." : "The club account’s login."}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 px-6 pb-5">
          <DcField label="Current password" htmlFor="pw-cur">
            <input id="pw-cur" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} className={dcInput} />
          </DcField>
          <DcField label="New password" htmlFor="pw-new">
            <input id="pw-new" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} className={dcInput} />
          </DcField>
          <DcField label="New password again" htmlFor="pw-again">
            <input id="pw-again" type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} className={dcInput} />
          </DcField>
          {error ? <p className="dc-caption text-dc-bad-ink">{error}</p> : null}
        </div>
        <div className="flex justify-end gap-2 border-t border-dc-line px-6 py-4">
          <DcButton tone="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </DcButton>
          <DcButton tone="accent" disabled={!current || !next || busy} onClick={() => void save()}>
            {busy ? "Saving…" : "Change password"}
          </DcButton>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ── F37.4 Plan & messages ─────────────────────────────────────────────── */

const PLAN_ROWS = ["events_per_month", "registrations_per_month", "registrations_per_event", "committee_seats", "emails_per_month", "whatsapp_per_month"] as const;
const cap = (v: number | null | undefined) => (v === null || v === undefined ? "No limit" : v === 0 ? "Not included" : n(v));

function Plan() {
  const { role } = useAccess();
  const ent = useEntitlements();
  const plans = usePlans();
  const usage = useMessageUsage();
  const owner = role === "owner";
  if (ent.isError) return <DcErrorState onRetry={() => void ent.refetch()} />;
  const e = ent.data;
  const trial = trialView(e);
  const free = plans.data?.plans.find((p) => p.key === FREE_PLAN);
  const ending = trial && trial.kind !== "ended" && !trial.chosen ? trial : null;
  const endDay = ending ? dayFmt.format(new Date(ending.endsAt)) : null;
  const label = (k: string) => LIMIT_FIELDS.find((f) => f.key === k)?.label ?? k;

  return (
    <>
      <SectionHead
        title="Plan & messages"
        body={owner ? "Only the owner can change the plan or buy credits" : "Only the club account can change the plan or buy credits"}
        actions={
          owner ? (
            <>
              <DcButton href="/billing">Compare plans</DcButton>
              <DcButton tone="accent" href="/billing#credits">
                Buy credits
              </DcButton>
            </>
          ) : undefined
        }
      />
      {trial && trial.kind !== "ended" ? (
        <Notice tone={trial.urgent ? "warn" : "info"} title={`Your ${trial.planName} trial ends ${dayFmt.format(new Date(trial.endsAt))}`}>
          {trial.chosen ? `Then ${trial.chosen.plan_name} starts, billed from ${date(trial.chosen.billing_starts_at)}.` : "Then the club moves to Free unless the owner picks a plan. Here’s what changes for you."}
        </Notice>
      ) : trial?.kind === "ended" ? (
        <Notice tone="warn" title="The free trial has ended">
          The club is on Free. Pick a plan to get its limits back.
        </Notice>
      ) : null}

      <DcPanel>
        <DcPanelHeader eyebrow={ending ? `What changes on ${endDay}` : `Your plan · ${e?.plan_name ?? "—"}`} />
        {!e ? (
          <Skeleton rows={4} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px]">
              <thead className="border-b border-dc-line bg-dc-sunken">
                <tr>
                  <th className={cn(TH, "pl-4")} />
                  <th className={TH}>Now</th>
                  {ending ? <th className={TH}>From {endDay}</th> : null}
                  <th className={TH}>You use</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dc-line">
                {PLAN_ROWS.map((k) => {
                  const now = e.limits[k];
                  const later = free?.limits[k];
                  const used = e.usage[k];
                  const over = used != null && ((ending && later != null && later > 0 && used > later) || (now != null && now > 0 && used >= now));
                  return (
                    <tr key={k}>
                      <td className="dc-small py-3 pr-3 pl-4 text-dc-ink">{label(k)}</td>
                      <td className="dc-small pr-3 text-dc-text">{cap(now)}</td>
                      {ending ? <td className="dc-small-medium pr-3 text-dc-ink">{free ? cap(later) : "—"}</td> : null}
                      <td className="pr-3">
                        {used != null ? (
                          <DcTag tone={over ? "warn" : "neutral"} size="sm" dot={over}>
                            {n(used)}
                          </DcTag>
                        ) : (
                          <span className="dc-caption text-dc-muted">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </DcPanel>

      <DcPanel>
        <DcPanelHeader eyebrow={`Messages · ${usage.data?.period_label ?? "this month"}`} meta="counts reset on the 1st" />
        {usage.isError ? (
          <DcErrorState onRetry={() => void usage.refetch()} />
        ) : !usage.data ? (
          <Skeleton rows={2} />
        ) : (
          <div className="divide-y divide-dc-line">
            <Usage title="Email" c={usage.data.channels.email} />
            <Usage title="WhatsApp" c={usage.data.channels.whatsapp} />
          </div>
        )}
        {!owner ? <p className="dc-caption border-t border-dc-line px-4 py-3 text-dc-muted">Only the club account can buy credits. Ask the owner when a count runs low.</p> : null}
      </DcPanel>
    </>
  );
}

function Usage({ title, c }: { title: string; c: ChannelUsage }) {
  const left = c.credits_remaining ? ` · ${n(c.credits_remaining)} bought credits left` : "";
  const pct = c.percent;
  return (
    <Row title={title} body={`${usedLine(c)}${c.limit ? " included" : ""}${left}`}>
      <span className={cn("dc-mono text-[12px]", pct != null && pct >= 80 ? "text-dc-warn-ink" : "text-dc-ink")}>{pct != null ? `${Math.round(pct)}%` : "–"}</span>
    </Row>
  );
}

/* ── F37.5 Payments ────────────────────────────────────────────────────── */

function Payments() {
  const gw = useGateway();
  if (gw.isError) return <DcErrorState onRetry={() => void gw.refetch()} />;
  const g = gw.data;
  return (
    <>
      <SectionHead title="Payments" body="Ticket money goes straight to the club’s own Razorpay account once it’s connected" />
      {!g ? (
        <DcPanel>
          <Skeleton rows={3} />
        </DcPanel>
      ) : !g.available ? (
        <Notice tone="neutral" title="Not on this server yet">
          Ticket payments go through MyOtherApp’s Razorpay.
        </Notice>
      ) : (
        <GatewayPanels g={g} />
      )}
      <Payouts />
      <Notice tone="neutral" title="Payouts and refunds" action={<DcButton size="sm" href="/finance">Open Finance</DcButton>}>
        Finance shows the club’s money; each event’s Closeout › Money shows where its money went.
      </Notice>
    </>
  );
}

const inr = (v: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: v % 1 ? 2 : 0 }).format(v);
const dateIn = (iso: string | null | undefined) => (iso ? new Date(iso.length === 10 ? `${iso}T12:00:00+05:30` : iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }) : "—");

/**
 * Payouts from MyOtherApp (owner, 8 Dec "PAYOUTS REVERSED"; BATCH7 item 5,
 * waits on deploy). Clubs selling through MyOtherApp's Razorpay are paid per
 * event, `hold_days` after it ends; a refund after the payout comes off the
 * next one. Hidden on a server without it, and for clubs on their own keys
 * (one line says nothing is owed). Money people only.
 */
function Payouts() {
  const { can } = useAccess();
  const q = usePayouts(Boolean(can.money));
  const [open, setOpen] = React.useState<number | null>(null);
  if (!can.money || q.isError) return null;
  const first = q.data?.pages[0];
  if (first === null) return null;
  if (!first) return (
    <DcPanel>
      <Skeleton rows={2} />
    </DcPanel>
  );
  if (first.payments_to === "club") {
    return (
      <Notice tone="neutral" title="Payouts">
        Ticket money goes straight to the club’s own Razorpay, so MyOtherApp owes nothing; refunds come from that account too.
      </Notice>
    );
  }
  const b = first.balance;
  const items = (q.data?.pages ?? []).flatMap((p) => p?.items ?? []);
  const tiles: { label: string; value: string; note: string }[] = [
    { label: "Held", value: inr(b.held), note: `until ${first.hold_days} days after each event` },
    b.available < 0 ? { label: "Carried forward", value: inr(b.available), note: "refunds after a payout; taken from the next one" } : { label: "Available", value: inr(b.available), note: "goes out in the next payout" },
    { label: "Owed", value: inr(b.owed), note: "payouts on their way" },
    { label: "Paid out this month", value: inr(b.paid_out_this_month), note: "sent to the club’s bank" },
  ];
  return (
    <DcPanel className="overflow-hidden">
      <DcPanelHeader eyebrow="Payouts from MyOtherApp" meta={first.next_payout ? `Next ${dateIn(first.next_payout.on)} · ${inr(first.next_payout.amount)}` : "No payout due"} />
      <div className="grid grid-cols-2 gap-px border-t border-dc-line bg-dc-line lg:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="flex flex-col gap-0.5 bg-dc-bg px-4 py-3">
            <span className="dc-caption text-dc-text">{t.label}</span>
            <span className="dc-body-medium text-dc-ink">{t.value}</span>
            <span className="dc-caption text-dc-muted">{t.note}</span>
          </div>
        ))}
      </div>
      <p className="dc-caption border-t border-dc-line px-4 py-2.5 text-dc-text">
        Each event is paid out {first.hold_days} days after it ends. A refund after that is taken from the club’s next payout.
      </p>
      {items.length ? (
        <ul className="divide-y divide-dc-line border-t border-dc-line">
          {items.map((p) => {
            const st = PAYOUT_STATUS[p.status] ?? { label: p.status, tone: "neutral" as const };
            const shown = open === p.id;
            return (
              <li key={p.id}>
                <Row title={inr(p.amount)} body={[p.paid_on ? `paid ${dateIn(p.paid_on)}` : p.run_on ? `made ${dateIn(p.run_on)}` : dateIn(p.created_at), p.reference ? `ref ${p.reference}` : null, p.failure_reason].filter(Boolean).join(" · ")}>
                  <DcTag tone={st.tone}>{st.label}</DcTag>
                  <DcButton size="sm" tone="ghost" aria-expanded={shown} onClick={() => setOpen(shown ? null : p.id)}>
                    {shown ? "Hide lines" : "Lines"}
                  </DcButton>
                </Row>
                {shown ? <PayoutLines id={p.id} /> : null}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="dc-small border-t border-dc-line px-4 py-3 text-dc-text">No payouts yet.</p>
      )}
      {q.hasNextPage ? (
        <div className="border-t border-dc-line p-2 text-center">
          <DcButton size="sm" tone="ghost" disabled={q.isFetchingNextPage} onClick={() => void q.fetchNextPage()}>
            Show more
          </DcButton>
        </div>
      ) : null}
    </DcPanel>
  );
}

/**
 * One payout's lines per event: sales, Razorpay's fee, MyOtherApp's
 * commission (BATCH8 item 2, waits on deploy; the line only shows when
 * there is one), refunds and what reached the club.
 */
function PayoutLines({ id }: { id: number }) {
  const q = usePayoutDetail(id);
  if (q.isError) return <p className="dc-caption border-t border-dc-line px-4 py-2.5 text-dc-text">The lines could not be loaded.</p>;
  if (!q.data) return <div className="border-t border-dc-line px-4 py-2.5"><Skeleton rows={1} /></div>;
  const d = q.data;
  return (
    <div className="border-t border-dc-line bg-dc-subtle px-4 py-2.5">
      {d.events.length ? (
        <ul className="flex flex-col gap-2">
          {d.events.map((e, i) => (
            <li key={e.event.id ?? `x${i}`} className="dc-caption text-dc-text">
              <span className="dc-small-medium block text-dc-ink">{e.event.name ?? "Event"}{e.paid_before ? " · paid before" : ""}</span>
              {[
                `${e.sales} sale${e.sales === 1 ? "" : "s"} ${inr(e.sales_amount)}`,
                e.fees_amount ? `Razorpay fee ${inr(e.fees_amount)}` : null,
                e.commission_amount ? `MyOtherApp commission ${inr(e.commission_amount)}` : null,
                e.refunds_amount ? `refunds ${inr(e.refunds_amount)}` : null,
                e.chargebacks_amount ? `chargebacks ${inr(e.chargebacks_amount)}` : null,
                `net ${inr(e.net_amount)}`,
              ].filter(Boolean).join(" · ")}
            </li>
          ))}
        </ul>
      ) : (
        <p className="dc-caption text-dc-text">No event lines in this payout.</p>
      )}
      {d.carried_forward.total ? <p className="dc-caption mt-2 text-dc-text">Carried forward {inr(d.carried_forward.total)}</p> : null}
    </div>
  );
}

function GatewayPanels({ g }: { g: Gateway }) {
  const save = useSaveGateway();
  const verify = useVerifyGateway();
  const disconnect = useDisconnectGateway();
  const [keyId, setKeyId] = React.useState("");
  const [secret, setSecret] = React.useState("");
  const [problem, setProblem] = React.useState<{ field: string | null; text: string } | null>(null);
  const [leaving, setLeaving] = React.useState(false);
  const account = hasAccount(g);
  const live = g.mode === "live";

  const submit = () => {
    setProblem(null);
    save.mutate({ key_id: keyId.trim(), key_secret: secret.trim() }, { onSuccess: () => (setKeyId(""), setSecret("")), onError: (e) => setProblem(gatewayErrorMessage(e)) });
  };

  return (
    <>
      {account && g.status === "active" ? (
        <Notice tone="good" title={`Razorpay is connected${g.mode ? ` in ${g.mode} mode` : ""}`} action={<DcTag tone="good" size="sm">Payments on</DcTag>}>
          New ticket payments go to the club’s account{g.verified_at ? ` · checked ${date(g.verified_at)}` : ""}.{!live && g.mode ? " Test mode takes no real money." : ""}
        </Notice>
      ) : account && g.status === "failed" ? (
        <Notice tone="bad" title="Razorpay refused the keys" action={g.can_manage ? <DcButton size="sm" disabled={verify.isPending} onClick={() => verify.mutate()}>Check again</DcButton> : undefined}>
          {g.last_error ?? "Paste new keys below."} Payments go through MyOtherApp’s Razorpay meanwhile.
        </Notice>
      ) : account && g.status === "disabled" ? (
        <Notice tone="warn" title="MyOtherApp turned this connection off">
          Payments go through MyOtherApp’s Razorpay. Write to support@myotherapp.in.
        </Notice>
      ) : (
        <Notice tone="info" title="Payments go through MyOtherApp’s Razorpay">
          Connect the club’s own account to take ticket money directly.
        </Notice>
      )}

      <DcPanel>
        <DcPanelHeader eyebrow="Keys" meta={g.can_manage ? "checked as you save" : "only the club account can change these"} />
        <div className="grid gap-3 p-4">
          <DcField label="Key ID" htmlFor="gw-id" hint={g.key_id ? `On file: ${g.key_id}` : "From Razorpay → Settings → API keys"} error={problem?.field === "key_id" ? problem.text : undefined}>
            <input id="gw-id" value={keyId} placeholder={g.key_id ?? "rzp_live_…"} disabled={!g.can_manage} onChange={(e) => setKeyId(e.target.value)} className={cn(dcInput, "dc-mono")} autoComplete="off" />
          </DcField>
          <DcField label="Key secret" htmlFor="gw-secret" hint={g.verified_at ? `Saved ${date(g.verified_at)} · hidden after saving` : "Hidden after saving"}>
            <input id="gw-secret" type="password" value={secret} placeholder={account ? "••••••••••••••••" : ""} disabled={!g.can_manage} onChange={(e) => setSecret(e.target.value)} className={cn(dcInput, "dc-mono")} autoComplete="off" />
          </DcField>
          {problem && problem.field !== "key_id" ? <p className="dc-caption text-dc-bad-ink">{problem.text}</p> : null}
          {g.can_manage ? (
            <div className="flex flex-wrap justify-end gap-2">
              {account ? (
                <DcButton tone="ghost" size="sm" onClick={() => setLeaving(true)}>
                  Disconnect
                </DcButton>
              ) : null}
              <DcButton tone="accent" size="sm" disabled={!keyId.trim() || !secret.trim() || save.isPending} onClick={submit}>
                {save.isPending ? "Checking…" : account ? "Replace keys" : "Connect"}
              </DcButton>
            </div>
          ) : null}
        </div>
        {account ? (
          <div className="divide-y divide-dc-line border-t border-dc-line">
            <Row title="Payment updates" body={g.last_webhook_at ? `Razorpay tells us about refunds and failed payments · last one ${when(g.last_webhook_at)}` : "Add the webhook below in Razorpay → Settings → Webhooks"}>
              <DcTag tone={g.last_webhook_at ? "good" : "warn"} size="sm">
                {g.last_webhook_at ? "Working" : "Not heard yet"}
              </DcTag>
            </Row>
            {g.webhook_url ? (
              <Row title="Webhook URL" body={<span className="dc-mono break-all">{g.webhook_url}</span>}>
                <DcCopyButton text={g.webhook_url} what="Webhook URL" tone="ghost" />
              </Row>
            ) : null}
            {g.webhook_secret && g.can_manage ? (
              <Row title="Webhook secret" body={<span className="dc-mono">••••••••{g.webhook_secret.slice(-4)}</span>}>
                <DcCopyButton text={g.webhook_secret} what="Webhook secret" tone="ghost" />
              </Row>
            ) : null}
          </div>
        ) : null}
      </DcPanel>

      {leaving ? (
        <Confirm
          title="Disconnect Razorpay?"
          body="New ticket payments go through MyOtherApp’s Razorpay again. Payments already taken stay in the club’s account."
          action="Disconnect"
          busy={disconnect.isPending}
          onConfirm={() => disconnect.mutate(undefined, { onSuccess: () => setLeaving(false) })}
          onClose={() => setLeaving(false)}
        />
      ) : null}
    </>
  );
}

/* ── F37.6 Integrations ────────────────────────────────────────────────── */

const SOON = 7 * 86_400_000;
const endsSoon = (iso: string) => new Date(iso).getTime() - Date.now() < SOON;

function Integrations() {
  const role = useIntegrationsRole();
  const status = useIntegrationsStatus(role.manage);
  const on = integrationsVisible(status.data);
  const keys = useApiKeys(role.manage && on);
  const hooks = useEndpoints(role.manage && on);
  const docs = useOpenDocs();
  if (!role.manage) return role.known ? <DcNoAccess what="integrations" /> : null;

  return (
    <>
      <SectionHead
        title="Integrations"
        body="Connect your college ERP, website or forms to events and sign-ups"
        actions={
          on ? (
            <DcButton tone="accent" href="/settings/integrations">
              New key
            </DcButton>
          ) : undefined
        }
      />
      {status.isPending ? (
        <DcPanel>
          <Skeleton />
        </DcPanel>
      ) : !on ? (
        <Notice tone="neutral" title="API access isn’t on for the club yet" action={<DcButton size="sm" href={`${V2}/settings/help`}>Ask us</DcButton>}>
          Keys and webhooks open once MyOtherApp turns them on for the club.
        </Notice>
      ) : (
        <>
          <DcPanel>
            <DcPanelHeader eyebrow="API keys" meta={keys.data ? n(keys.data.filter((k) => keyStatus(k) === "active").length) : undefined} />
            {keys.isError ? (
              <DcErrorState onRetry={() => void keys.refetch()} />
            ) : !keys.data ? (
              <Skeleton rows={2} />
            ) : keys.data.length === 0 ? (
              <p className="dc-small px-4 py-4 text-dc-text">No keys yet.</p>
            ) : (
              <div className="divide-y divide-dc-line">
                {keys.data.map((k) => (
                  <KeyRow key={k.id} k={k} />
                ))}
              </div>
            )}
          </DcPanel>
          <DcPanel>
            <DcPanelHeader eyebrow="Webhooks" meta={hooks.data ? n(hooks.data.length) : undefined} href="/settings/integrations" action="Manage" />
            {hooks.isError ? (
              <DcErrorState onRetry={() => void hooks.refetch()} />
            ) : !hooks.data ? (
              <Skeleton rows={1} />
            ) : hooks.data.length === 0 ? (
              <p className="dc-small px-4 py-4 text-dc-text">No webhooks yet.</p>
            ) : (
              <div className="divide-y divide-dc-line">
                {hooks.data.map((h) => (
                  <HookRow key={h.id} h={h} />
                ))}
              </div>
            )}
          </DcPanel>
          <Notice
            tone="neutral"
            title="Developer docs"
            action={
              <DcButton size="sm" disabled={docs.isPending} onClick={() => docs.mutate(docsTab.open())}>
                Get a link
              </DcButton>
            }
          >
            A private link for your developer — works for 7 days
          </Notice>
        </>
      )}
    </>
  );
}

function KeyRow({ k }: { k: ApiKey }) {
  const st = keyStatus(k);
  const soon = st === "active" && k.expires_at && endsSoon(k.expires_at);
  const scopes = k.scopes.length ? k.scopes.slice(0, 2).map(scopeLabel).join(", ") + (k.scopes.length > 2 ? ` +${k.scopes.length - 2}` : "") : "No scopes";
  const body = [scopes, k.mode, k.expires_at ? (st === "expired" ? `ended ${date(k.expires_at)}` : `ends ${date(k.expires_at)}`) : "never ends", k.ip_allowlist?.length ? `only from ${k.ip_allowlist.join(", ")}` : null]
    .filter(Boolean)
    .join(" · ");
  return (
    <Row title={k.name} body={body}>
      <DcTag tone={st === "revoked" ? "bad" : st === "expired" ? "neutral" : soon ? "warn" : "good"} size="sm">
        {st === "revoked" ? "Revoked" : st === "expired" ? "Expired" : soon ? "Ends soon" : "Active"}
      </DcTag>
      <Link href="/settings/integrations" className="dc-small-medium shrink-0 text-dc-ink hover:underline">
        Manage
      </Link>
    </Row>
  );
}

function HookRow({ h }: { h: Endpoint }) {
  const tone: TagTone = !h.enabled ? "neutral" : h.failing_since ? "bad" : "good";
  const events = h.events.includes("*") ? "Every event" : `${n(h.events.length)} event type${h.events.length === 1 ? "" : "s"}`;
  return (
    <Row title={<span className="dc-mono break-all">{h.url}</span>} body={[events, h.livemode ? "live" : "test", h.share_attendee_details ? "people’s contact details on" : "people’s contact details off", h.include_own_changes ? null : "your own API changes aren’t sent back"].filter(Boolean).join(" · ")}>
      <DcTag tone={tone} size="sm">
        {!h.enabled ? "Off" : h.failing_since ? "Failing" : "Delivering"}
      </DcTag>
    </Row>
  );
}

/* ── F37.7 AI assistants ───────────────────────────────────────────────── */

function Assistants() {
  const { can, known } = useAccess();
  const apps = useConnectedApps();
  const disconnect = useDisconnectApp();
  const [how, setHow] = React.useState(false);
  const [leaving, setLeaving] = React.useState<ConnectedApp | null>(null);
  if (known && !can.connected_apps) return <DcNoAccess what="the club’s AI assistants" />;
  const off = apps.isError && isMcpOff(apps.error);
  const list = apps.data?.apps ?? [];

  return (
    <>
      <SectionHead
        title="AI assistants"
        body="Let an assistant read your events and draft messages for you"
        actions={
          off ? undefined : (
            <DcButton tone="accent" onClick={() => setHow((x) => !x)}>
              Connect an assistant
            </DcButton>
          )
        }
      />
      <Notice tone="info" title="Assistants draft — you decide">
        Publishing an event, sending an announcement or issuing certificates waits for someone’s OK. Nothing goes out without you.
      </Notice>
      {off ? (
        <Notice tone="neutral" title="AI assistants aren’t on for the club" action={<DcButton size="sm" href="/billing">See plans</DcButton>} />
      ) : (
        <DcPanel>
          <DcPanelHeader eyebrow="Connected" meta={apps.data ? n(list.length) : undefined} />
          {apps.isError ? (
            <DcErrorState onRetry={() => void apps.refetch()} />
          ) : !apps.data ? (
            <Skeleton rows={1} />
          ) : list.length === 0 ? (
            <p className="dc-small px-4 py-4 text-dc-text">No assistant is connected yet.</p>
          ) : (
            <div className="divide-y divide-dc-line">
              {list.map((a) => (
                <div key={a.id} className="flex flex-col gap-2 px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="min-w-0 flex-1">
                      <span className="dc-small block text-dc-ink">{a.app.name}</span>
                      <span className="dc-caption block text-dc-muted">
                        Connected by {connectedByLabel(a.connected_by)} on {date(a.connected_at)}
                        {a.last_used_at ? ` · last used ${when(a.last_used_at)}` : ""}
                        {a.pending_actions ? ` · ${n(a.pending_actions)} waiting for an OK` : ""}
                      </span>
                    </span>
                    <DcTag tone="good" size="sm">
                      Connected
                    </DcTag>
                    <RowMenu items={[{ label: "Disconnect", onSelect: () => setLeaving(a), bad: true }]} />
                  </div>
                  {a.scopes.length ? (
                    <span className="flex flex-wrap gap-1.5">
                      {a.scopes.map((s) => (
                        <DcTag key={s.key} tone="neutral" size="sm" dot={false}>
                          {s.label}
                        </DcTag>
                      ))}
                    </span>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </DcPanel>
      )}
      {how && !off ? (
        <DcPanel>
          <DcPanelHeader eyebrow="How to connect" />
          <div className="grid gap-4 p-4 sm:grid-cols-3">
            {HOW_TO.map((h) => (
              <div key={h.app}>
                <p className="dc-small-medium text-dc-ink">{h.app}</p>
                <ol className="dc-caption mt-1 list-decimal pl-4 text-dc-text">
                  {h.steps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </DcPanel>
      ) : null}
      <div className="flex flex-wrap items-center gap-3 rounded-dc-xl bg-dc-sunken px-4 py-3">
        <span className="min-w-0 flex-1">
          <span className="dc-eyebrow block text-dc-muted">Club address for assistants</span>
          <span className="dc-mono block text-[13px] break-all text-dc-ink">{MCP_URL}</span>
          <span className="dc-caption block text-dc-text">Paste it into the assistant’s connector settings and sign in with your dashboard login. Each assistant gets its own sign-in.</span>
        </span>
        <DcCopyButton text={MCP_URL} what="Address" />
      </div>
      {leaving ? (
        <Confirm
          title={`Disconnect ${leaving.app.name}?`}
          body="It can no longer read the club or draft anything. Drafts already waiting stay until someone decides."
          action="Disconnect"
          busy={disconnect.isPending}
          onConfirm={() => disconnect.mutate(leaving.id, { onSuccess: () => setLeaving(null) })}
          onClose={() => setLeaving(null)}
        />
      ) : null}
    </>
  );
}

/* ── F37.8 Help ────────────────────────────────────────────────────────── */

const HELP_TONE: Record<string, TagTone> = { info: "info", warning: "warn", success: "good", default: "neutral" };

function Help() {
  const pathname = usePathname();
  const on = useHelpOnServer();
  const answers = useHelpAnswers();
  const topics = useHelpTopics();
  const requests = useRequests(on === true);
  const club = useMyClub();
  const send = useSendRequest();
  const [q, setQ] = React.useState("");
  const [topic, setTopic] = React.useState("");
  const [open, setOpen] = React.useState<number | null>(null);
  const [asked, setAsked] = React.useState(false);
  const topicKey = topic || (topics.data?.find((t) => t.key === "dashboard")?.key ?? topics.data?.[0]?.key ?? "");
  const words = q.toLowerCase().split(/\W+/).filter((w) => w.length > 2);
  const all = answers.data ?? [];
  const matches = words.length ? all.filter((a) => words.some((w) => `${a.question} ${a.answer}`.toLowerCase().includes(w))) : all;
  const shown = matches.slice(0, words.length ? 6 : 4);

  if (on === false)
    return (
      <>
        <SectionHead title="Help" body="Ask anything" />
        <Notice tone="neutral" title="Help isn’t on this server yet">
          Write to support@myotherapp.in.
        </Notice>
      </>
    );

  const ask = () => {
    if (!q.trim()) return;
    if (!asked && words.length && matches.length) return setAsked(true);
    if (!topicKey) return;
    send.mutate(
      { topic: topicKey, message: q.trim(), files: [], context: requestContext(pathname.replace(/^\/v2/, ""), window.location.origin, club.data?.id) },
      { onSuccess: () => (setQ(""), setAsked(false)) }
    );
  };

  return (
    <>
      <SectionHead title="Help" body="Ask anything — answers come from our guides first" />
      <DcPanel className="p-4">
        <DcField label="Ask a question" htmlFor="hp-q">
          <input id="hp-q" value={q} onChange={(e) => (setQ(e.target.value), setAsked(false))} onKeyDown={(e) => e.key === "Enter" && ask()} placeholder="How do I move a guest to another ticket type?" className={dcInput} />
        </DcField>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="dc-caption min-w-0 flex-1 text-dc-muted">
            {asked ? "Did one of these answer it? If not, send it to a person — usually answered within a day." : "Answers come from our guides first. Still stuck? It goes to a person."}
          </span>
          {asked && topics.data?.length ? <DcSelect label="Topic" value={topicKey} options={topics.data.map((t) => ({ value: t.key, label: t.label }))} onChange={setTopic} className="w-[160px]" /> : null}
          <DcButton tone="accent" size="sm" disabled={!q.trim() || send.isPending} onClick={ask}>
            {send.isPending ? "Sending…" : asked ? "Send to support" : "Ask"}
          </DcButton>
        </div>
      </DcPanel>

      <DcPanel>
        <DcPanelHeader eyebrow={words.length ? "Matching answers" : "Common questions"} />
        {answers.isError ? (
          <DcErrorState onRetry={() => void answers.refetch()} />
        ) : !answers.data ? (
          <Skeleton rows={3} />
        ) : shown.length === 0 ? (
          <p className="dc-small px-4 py-4 text-dc-text">Nothing matches — send it to us instead.</p>
        ) : (
          <div className="divide-y divide-dc-line">
            {shown.map((a) => (
              <div key={a.id}>
                <Row title={a.question} body={(topics.data?.find((t) => t.key === a.topic)?.label ?? a.topic) || undefined}>
                  <button type="button" onClick={() => setOpen(open === a.id ? null : a.id)} aria-expanded={open === a.id} className="dc-small-medium shrink-0 text-dc-ink hover:underline">
                    {open === a.id ? "Close" : "Read"}
                  </button>
                </Row>
                {open === a.id ? <p className="dc-small px-4 pb-3 whitespace-pre-line text-dc-text">{a.answer}</p> : null}
              </div>
            ))}
          </div>
        )}
      </DcPanel>

      <DcPanel>
        <DcPanelHeader eyebrow="Your requests" meta={requests.data ? n(requests.data.length) : undefined} href="/help" action="All" />
        {!requests.data ? (
          <Skeleton rows={2} />
        ) : requests.data.length === 0 ? (
          <p className="dc-small px-4 py-4 text-dc-text">No requests yet.</p>
        ) : (
          <div className="divide-y divide-dc-line">
            {requests.data.slice(0, 5).map((r) => (
              <Link key={r.id} href={`/help/requests/${r.id}`} className="block hover:bg-dc-subtle">
                <Row title={r.subject || `Request #${r.number}`} body={`#${r.number} · updated ${date(r.updated_at)}${r.unread ? " · new reply" : ""}`}>
                  <DcTag tone={HELP_TONE[STATUS_TONE[r.status] ?? "default"] ?? "neutral"} size="sm">
                    {statusLabel(r.status)}
                  </DcTag>
                </Row>
              </Link>
            ))}
          </div>
        )}
      </DcPanel>
    </>
  );
}

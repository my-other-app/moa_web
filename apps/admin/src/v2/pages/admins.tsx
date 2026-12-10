"use client";

/**
 * S1 Admins & roles (700:4717) on GET /admin/admins: role cards Owner /
 * Support / Finance / Content / Viewer with counts and what each reaches;
 * the table with two-factor (On / Off / Invite sent / Invite ran out), when
 * they joined, the role (owners change it; never their own), and per row
 * Resend invite, Reset two-factor… (Lost both, O5) and Remove… (typed);
 * "You can't remove yourself". Invite an admin with a name and any of the
 * five roles.
 *
 * Waits on deploy (backend batch 2): Finance and Content roles (an older
 * server refuses them with its own words), Reset two-factor, the no-role
 * state. Waits on deploy (batch 6 D21): "Last active" and two-factor
 * "Due by 14 Dec" (an older server sends neither: "—" and On / Off).
 *
 * The admin list is one small whole list (a handful of accounts), searched
 * in the browser. Viewers and roles without System get 403: X1's line.
 */

import * as React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useListParams } from "@moa/app-kit";
import { DcButton, DcPanel, DcSelect, DcTag } from "@moa/dc";
import { ApiError } from "@moa/api";
import { api } from "@moa/app-kit";

import { useAdmins, useRemoveAdmin, useResendInvite, type AdminAccount } from "@/features/admins";
import { setAdminRole } from "@/features/users/api";
import { lastActiveWord, twoFactorDue } from "../data/batch6";
import { ResetTwoFactorDialog } from "../security/reset-two-factor";
import { useAdminCrumbs } from "../shell/admin-shell";
import { ADMIN_ROLES_V2, ROLE_NAME, ROLE_REACH, type AdminRoleV2 } from "../roles";
import { AdminConfirm } from "../ui/confirm";
import { DetailBanner } from "../ui/detail";
import { AdminTextField } from "../ui/field";
import { ListScreen, dayLabel, localPage, matchesSearch, num } from "../ui/list-screen";
import { useAdminRole } from "../shell/use-admin-nav";
import { RoleReason } from "../ui/role-limit";
import { ListRow, PersonCell } from "../ui/table";

const GRID = "grid-cols-[minmax(0,256fr)_minmax(0,146fr)_minmax(0,146fr)_minmax(0,136fr)_minmax(0,106fr)_minmax(0,150fr)]";
const KEY = ["admin", "admins"] as const;

/** Figma's card lines (S1 700:4717); the longer reach lines stay for the invite and role dialogs. */
export const ROLE_CARD: Record<AdminRoleV2, string> = {
  owner: "Everything, including refunds, deletes, settings and roles",
  support: "Answer people, moderate, approve clubs, retry jobs",
  finance: "Refunds, plans, credits, payouts and exports",
  content: "Topics, badges, speakers, developer access",
  viewer: "Sees everything, changes nothing",
};

/** "Jan 2025" (Since), or "Invited 5 Dec" for an invite still out (exported for tests). */
export function sinceWord(a: Pick<AdminAccount, "created_at" | "invite">): string {
  const pending = a.invite && a.invite.state !== "accepted";
  const iso = pending ? (a.invite?.created_at ?? a.created_at) : a.created_at;
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  if (pending) return `Invited ${d.toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" })}`;
  return d.toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", month: "short", year: "numeric" });
}

/** Two-factor and invite in one word; "Due by 14 Dec" when batch 6 sends the date (exported for tests). */
export function accessWord(a: Pick<AdminAccount, "two_factor" | "invite"> & Partial<Pick<AdminAccount, "two_factor_due_by" | "two_factor_blocked">>): { label: string; tone: "good" | "warn" | "bad" | "neutral" | "info" } {
  if (a.invite && a.invite.state !== "accepted") {
    if (a.invite.state === "expired") return { label: "Invite ran out", tone: "bad" };
    if (a.invite.state === "revoked") return { label: "Invite taken back", tone: "neutral" };
    return { label: "Invite sent", tone: "info" };
  }
  const due = twoFactorDue(a);
  if (due) return due;
  return a.two_factor ? { label: "On", tone: "good" } : { label: "Off", tone: "bad" };
}

/** Admins per role, the no-role ones counted apart (exported for tests). */
export function roleCounts(items: readonly Pick<AdminAccount, "role" | "is_active">[]): Record<AdminRoleV2 | "none", number> {
  const out = { owner: 0, support: 0, finance: 0, content: 0, viewer: 0, none: 0 };
  for (const a of items) {
    if (!a.is_active) continue;
    const r = (ADMIN_ROLES_V2 as readonly string[]).includes(a.role) ? (a.role as AdminRoleV2) : "none";
    out[r] += 1;
  }
  return out;
}

/** Whether the last owner would lose the role (the server refuses too; exported for tests). */
export function lastOwner(a: Pick<AdminAccount, "role">, owners: number): boolean {
  return a.role === "owner" && owners <= 1;
}

function useChangeRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: number; role: AdminRoleV2 }) => setAdminRole(input.id, input.role),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: KEY });
      void qc.invalidateQueries({ queryKey: ["admin-v2", "activity"] });
    },
  });
}

function useInvite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { email: string; full_name: string; role: AdminRoleV2 }) =>
      api.post<unknown>("/api/v1/admin/admins/invite", { email: input.email.trim(), role: input.role, ...(input.full_name.trim() ? { full_name: input.full_name.trim() } : {}) }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: KEY }),
  });
}

const ROLE_OPTIONS = ADMIN_ROLES_V2.map((r) => ({ value: r, label: ROLE_NAME[r] }));

function InviteDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const invite = useInvite();
  const [email, setEmail] = React.useState("");
  const [name, setName] = React.useState("");
  const [role, setRole] = React.useState<AdminRoleV2>("support");
  const okEmail = /^\S+@\S+\.\S+$/.test(email.trim());
  return (
    <AdminConfirm
      open={open}
      onOpenChange={onOpenChange}
      spec={{
        title: "Invite an admin",
        body: "They get a link to set a password (good for 7 days) and set up two-factor on first sign-in. An existing app account is promoted.",
        confirmLabel: "Send invite",
        valid: okEmail,
        content: (
          <div className="flex flex-col gap-3">
            <AdminTextField label="Email" value={email} onChange={setEmail} inputMode="text" error={email && !okEmail ? "An email address" : null} />
            <AdminTextField label="Name (optional)" value={name} onChange={setName} maxLength={100} />
            <DcSelect label="Role" value={role} options={ROLE_OPTIONS} onChange={(v) => setRole(v as AdminRoleV2)} />
            <p className="dc-caption text-dc-muted">{ROLE_REACH[role]}</p>
          </div>
        ),
      }}
      onConfirm={async () => {
        try {
          await invite.mutateAsync({ email, full_name: name, role });
        } catch (e) {
          if (e instanceof ApiError && e.status === 422 && (role === "finance" || role === "content")) throw new Error(`${ROLE_NAME[role]} isn’t a role on this server yet (it arrives with the next server update). Pick another for now.`);
          throw e;
        }
        setEmail("");
        setName("");
      }}
    />
  );
}

export function Admins() {
  const params = useListParams({ pageSize: 25 });
  const me = useAdminRole();
  const list = useAdmins();
  const remove = useRemoveAdmin();
  const resend = useResendInvite();
  const change = useChangeRole();
  const [inviting, setInviting] = React.useState(false);
  const [removing, setRemoving] = React.useState<AdminAccount | null>(null);
  const [resetting, setResetting] = React.useState<AdminAccount | null>(null);
  const [roleTo, setRoleTo] = React.useState<{ a: AdminAccount; role: AdminRoleV2 } | null>(null);
  useAdminCrumbs([{ label: "System" }, { label: "Admins & roles" }]);
  const d = list.data;
  const manage = d?.can_manage === true;
  const roleFilter = params.param("role");
  const counts = d ? { ...roleCounts(d.items), ...(d.by_role ?? {}) } as Record<AdminRoleV2 | "none", number> : null;
  const data = localPage(d?.items, (a: AdminAccount) => (!roleFilter || a.role === roleFilter) && matchesSearch(params.search, a.full_name, a.email), params.offset, params.pageSize);
  const name = (a: AdminAccount) => a.full_name || a.email || `#${a.id}`;
  const forbidden = list.error instanceof ApiError && list.error.status === 403;

  const shown = data?.items.length ?? 0;
  // The whole list unless the server sent only some (its `total` is then larger than what came).
  const all = d && !roleFilter && !params.search.trim() && d.total != null && d.total > d.items.length ? d.total : data?.total ?? 0;
  return (
    <ListScreen<AdminAccount>
      title="Admins & roles"
      subtitle="Who can use this portal and what each person can do · changes are logged"
      actions={
        manage ? (
          <DcButton onClick={() => setInviting(true)}>
            Add an admin
          </DcButton>
        ) : null
      }
      above={
        forbidden ? (
          <DcPanel>
            <p className="dc-small px-5 pt-4 text-dc-text">Only owners and roles that reach System can see the admin list.</p>
            <RoleReason role={me ?? "viewer"} page="Admins & roles" />
          </DcPanel>
        ) : counts ? (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            {ADMIN_ROLES_V2.map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={roleFilter === r}
                onClick={() => params.setParam("role", roleFilter === r ? undefined : r)}
                className={`flex flex-col gap-1.5 rounded-dc-xl border px-4 py-3.5 text-left ${roleFilter === r ? "border-dc-accent-line bg-dc-accent-soft" : "border-dc-line bg-dc-bg hover:border-dc-line-hover"}`}
              >
                <span className="flex items-center gap-2">
                  <span className="dc-body-medium text-dc-ink">{ROLE_NAME[r]}</span>
                  <span className="dc-small inline-flex size-7 items-center justify-center rounded-full bg-dc-sunken text-dc-text">{num(counts[r])}</span>
                </span>
                <span className="dc-caption text-dc-text">{ROLE_CARD[r]}</span>
              </button>
            ))}
            {counts.none ? <p className="dc-caption col-span-full text-dc-bad-ink">{counts.none} admin{counts.none === 1 ? " has" : "s have"} no role yet and can’t open anything until an owner gives one.</p> : null}
          </div>
        ) : null
      }
      eyebrow={data ? `${num(all)} ${all === 1 ? "admin" : "admins"}${shown < all ? ` · showing ${num(shown)}` : ""}` : ""}
      meta={d ? <span className="dc-small text-dc-text">{d.without_two_factor ? `${num(d.without_two_factor)} without two-factor` : "Two-factor required for everyone"}</span> : undefined}
      grid={GRID}
      head={["Admin", "Role", "Two-factor", "Last active", "Since", ""]}
      query={forbidden ? { ...list, isError: false, data: { items: [], total: 0 } } : { ...list, data }}
      what="Admins"
      empty={forbidden ? "—" : params.search || roleFilter ? "No admin matches." : "No admins yet."}
      offset={params.offset}
      page={params.page}
      pageSize={params.pageSize}
      onPage={params.setPage}
      renderRow={(a) => {
        const access = accessWord(a);
        const pending = a.invite && a.invite.state !== "accepted";
        const roleName = ROLE_NAME[(ADMIN_ROLES_V2 as readonly string[]).includes(a.role) ? (a.role as AdminRoleV2) : "none"];
        const person = <PersonCell avatar={32} name={name(a)} sub={[a.full_name ? a.email : null, a.is_you ? "you" : null].filter(Boolean).join(" · ") || null} />;
        return (
          <ListRow key={a.id} grid={GRID} className="min-h-[61px] py-3">
            {/* Reset two-factor (Lost both, O5) has no place in Figma's row: the name opens it (owner question Q-S1-reset). */}
            {manage && !a.is_you && a.two_factor ? (
              <button type="button" className="min-w-0 text-left" aria-label={`Reset two-factor for ${name(a)}…`} onClick={() => setResetting(a)}>
                {person}
              </button>
            ) : (
              person
            )}
            <span>
              {manage && !a.is_you ? (
                <DcSelect
                  label={`Role of ${name(a)}`}
                  value={(ADMIN_ROLES_V2 as readonly string[]).includes(a.role) ? a.role : ""}
                  options={[...((ADMIN_ROLES_V2 as readonly string[]).includes(a.role) ? [] : [{ value: "", label: "No role yet" }]), ...ROLE_OPTIONS]}
                  onChange={(v) => (v ? setRoleTo({ a, role: v as AdminRoleV2 }) : undefined)}
                  className="w-[150px]"
                />
              ) : (
                <span className="dc-body text-dc-ink">{roleName}</span>
              )}
            </span>
            <span>
              <DcTag tone={access.tone}>{access.label}</DcTag>
            </span>
            <span>{lastActiveWord(a.last_active_at)}</span>
            <span>{sinceWord(a)}</span>
            <span className="flex flex-wrap justify-start gap-2">
              {manage && pending ? (
                <DcButton size="sm" disabled={resend.isPending} onClick={() => resend.mutate(a.id)}>
                  Resend
                </DcButton>
              ) : manage ? (
                a.is_you ? (
                  <span className="dc-small self-center text-dc-muted">You can’t remove yourself</span>
                ) : (
                  <DcButton size="sm" tone="ghost" disabled={lastOwner(a, d?.owners ?? 0)} onClick={() => setRemoving(a)}>
                    Remove
                  </DcButton>
                )
              ) : null}
            </span>
          </ListRow>
        );
      }}
    >
      <InviteDialog open={inviting} onOpenChange={setInviting} />
      <AdminConfirm
        open={roleTo != null}
        onOpenChange={(v) => (v ? undefined : setRoleTo(null))}
        spec={{
          title: `Make ${roleTo ? name(roleTo.a) : ""} ${roleTo ? ROLE_NAME[roleTo.role] : ""}?`,
          body: roleTo ? `${ROLE_REACH[roleTo.role]} It applies on their next page. The activity log keeps the change.` : undefined,
          confirmLabel: "Change role",
          danger: roleTo?.role === "owner",
        }}
        onConfirm={() => change.mutateAsync({ id: roleTo!.a.id, role: roleTo!.role })}
      />
      <AdminConfirm
        open={removing != null}
        onOpenChange={(v) => (v ? undefined : setRemoving(null))}
        spec={{
          title: `Remove ${removing ? name(removing) : ""} as an admin?`,
          body: "Their account stays as an app account; they are signed out of this portal. You can invite them again later.",
          confirmLabel: "Remove",
          danger: true,
          typed: { label: `Type ${removing?.email ?? "REMOVE"} to confirm`, value: removing?.email ?? "REMOVE" },
        }}
        onConfirm={() => remove.mutateAsync(removing!.id)}
      />
      <DetailBanner tone="link" title="Changing a role takes effect at their next click">
        Menus a role can’t use disappear; buttons inside pages show as disabled with the reason. Every change is in System › Activity log.
      </DetailBanner>
      <ResetTwoFactorDialog open={resetting != null} onOpenChange={(v) => (v ? undefined : setResetting(null))} admin={resetting ? { id: resetting.id, name: name(resetting) } : null} />
    </ListScreen>
  );
}

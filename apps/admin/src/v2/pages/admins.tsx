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
import { DcButton, DcPanel, DcSearchField, DcSelect, DcTag } from "@moa/dc";
import { ApiError } from "@moa/api";
import { api } from "@moa/app-kit";

import { useAdmins, useRemoveAdmin, useResendInvite, type AdminAccount } from "@/features/admins";
import { setAdminRole } from "@/features/users/api";
import { lastActiveWord, twoFactorDue } from "../data/batch6";
import { ResetTwoFactorDialog } from "../security/reset-two-factor";
import { useAdminCrumbs } from "../shell/admin-shell";
import { ADMIN_ROLES_V2, ROLE_NAME, ROLE_REACH, type AdminRoleV2 } from "../roles";
import { AdminConfirm } from "../ui/confirm";
import { AdminTextField } from "../ui/field";
import { ListScreen, dayLabel, localPage, matchesSearch, num } from "../ui/list-screen";
import { useAdminRole } from "../shell/use-admin-nav";
import { RoleReason } from "../ui/role-limit";
import { ListRow, PersonCell } from "../ui/table";

const GRID = "grid-cols-[minmax(0,2.2fr)_minmax(0,1.2fr)_minmax(0,1.1fr)_minmax(0,0.9fr)_minmax(0,0.9fr)_minmax(0,1.8fr)]";
const KEY = ["admin", "admins"] as const;

/** Two-factor and invite in one word; "Due by 14 Dec" when batch 6 sends the date (exported for tests). */
export function accessWord(a: Pick<AdminAccount, "two_factor" | "invite"> & Partial<Pick<AdminAccount, "two_factor_due_by" | "two_factor_blocked">>): { label: string; tone: "good" | "warn" | "bad" | "neutral" } {
  if (a.invite && a.invite.state !== "accepted") {
    if (a.invite.state === "expired") return { label: "Invite ran out", tone: "bad" };
    if (a.invite.state === "revoked") return { label: "Invite taken back", tone: "neutral" };
    return { label: "Invite sent", tone: "warn" };
  }
  const due = twoFactorDue(a);
  if (due) return due;
  return a.two_factor ? { label: "Two-factor on", tone: "good" } : { label: "Two-factor off", tone: "bad" };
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
  const counts = d ? roleCounts(d.items) : null;
  const data = localPage(d?.items, (a: AdminAccount) => (!roleFilter || a.role === roleFilter) && matchesSearch(params.search, a.full_name, a.email), params.offset, params.pageSize);
  const name = (a: AdminAccount) => a.full_name || a.email || `#${a.id}`;
  const forbidden = list.error instanceof ApiError && list.error.status === 403;

  return (
    <ListScreen<AdminAccount>
      title="Admins & roles"
      subtitle={d ? `${num(d.items.length)} admins · ${num(d.without_two_factor)} without two-factor` : "Who can open this portal, and what each role reaches"}
      actions={
        manage ? (
          <DcButton size="sm" tone="accent" onClick={() => setInviting(true)}>
            Invite an admin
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
                className={`flex flex-col gap-1 rounded-dc-xl border p-4 text-left ${roleFilter === r ? "border-dc-accent-line bg-dc-accent-soft" : "border-dc-line bg-dc-bg hover:border-dc-line-hover"}`}
              >
                <span className="flex items-center justify-between">
                  <span className="dc-small-medium text-dc-ink">{ROLE_NAME[r]}</span>
                  <span className="dc-mono text-dc-ink">{num(counts[r])}</span>
                </span>
                <span className="dc-caption text-dc-muted">{ROLE_REACH[r]}</span>
              </button>
            ))}
            {counts.none ? <p className="dc-caption col-span-full text-dc-bad-ink">{counts.none} admin{counts.none === 1 ? " has" : "s have"} no role yet and can’t open anything until an owner gives one.</p> : null}
          </div>
        ) : null
      }
      filters={<DcSearchField value={params.searchInput} onChange={params.setSearchInput} placeholder="Name or email…" label="Search admins" className="min-w-60 flex-1" />}
      eyebrow={data ? `${num(data.total)} ${data.total === 1 ? "admin" : "admins"}` : ""}
      grid={GRID}
      head={["Admin", "Role", "Access", "Last active", "Joined", ""]}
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
        return (
          <ListRow key={a.id} grid={GRID}>
            <PersonCell name={`${name(a)}${a.is_you ? " (you)" : ""}`} sub={a.full_name ? a.email : null} />
            <span>
              {manage && !a.is_you ? (
                <select
                  aria-label={`Role of ${name(a)}`}
                  value={(ADMIN_ROLES_V2 as readonly string[]).includes(a.role) ? a.role : ""}
                  onChange={(e) => setRoleTo({ a, role: e.target.value as AdminRoleV2 })}
                  className="dc-small h-8 rounded-dc-img border border-dc-field-line bg-dc-bg px-2 text-dc-ink"
                >
                  {(ADMIN_ROLES_V2 as readonly string[]).includes(a.role) ? null : <option value="">No role yet</option>}
                  {ROLE_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              ) : (
                <DcTag tone={a.role === "owner" ? "brand" : "neutral"} dot={false}>
                  {ROLE_NAME[(ADMIN_ROLES_V2 as readonly string[]).includes(a.role) ? (a.role as AdminRoleV2) : "none"]}
                </DcTag>
              )}
            </span>
            <span>
              <DcTag tone={access.tone}>{access.label}</DcTag>
            </span>
            <span>{lastActiveWord(a.last_active_at)}</span>
            <span>{dayLabel(a.created_at ?? null)}</span>
            <span className="flex flex-wrap justify-end gap-2">
              {manage && pending ? (
                <DcButton size="sm" tone="ghost" disabled={resend.isPending} onClick={() => resend.mutate(a.id)}>
                  Resend invite
                </DcButton>
              ) : null}
              {manage && !a.is_you && a.two_factor ? (
                <DcButton size="sm" tone="ghost" onClick={() => setResetting(a)}>
                  Reset two-factor…
                </DcButton>
              ) : null}
              {manage ? (
                a.is_you ? (
                  <span className="dc-caption self-center text-dc-muted">You can’t remove yourself</span>
                ) : (
                  <DcButton size="sm" tone="ghost" disabled={lastOwner(a, d?.owners ?? 0)} onClick={() => setRemoving(a)}>
                    Remove…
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
      <ResetTwoFactorDialog open={resetting != null} onOpenChange={(v) => (v ? undefined : setResetting(null))} admin={resetting ? { id: resetting.id, name: name(resetting) } : null} />
    </ListScreen>
  );
}

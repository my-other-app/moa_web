"use client";

/**
 * X1 role limits (711:11835): what a role can't do is shown, disabled, with
 * who can ("Ask an owner — Nikhil Varma or Rahul P. Your role, Support, can
 * suspend and answer but not do these."). Whole groups a role never uses
 * are hidden by the nav instead.
 *
 * The server still refuses (403 INSUFFICIENT_ADMIN_ROLE); this only says
 * so before the click.
 */

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@moa/ui";
import { DcButton } from "@moa/dc";

import { fetchAdmins } from "@/features/admins/api";

import { useOpsMe } from "@/features/ops/queries";

import { ROLE_NAME, askOwnerLine, roleCan, type CapabilityV2, type RoleOrNone } from "../roles";
import { useAdminRole } from "../shell/use-admin-nav";

/** Whether this admin's role reaches a capability; false while the role is still loading. */
export function useCanV2(cap: CapabilityV2): boolean {
  const role = useAdminRole();
  return role != null && roleCan(role, cap);
}

/** An owner someone can ask (name for the line, email for the ask). */
export interface OwnerContact {
  id: number;
  name: string;
  email: string | null;
}

/**
 * Owners for "Ask an owner — …". Owner decision (8 Dec, later): Support
 * SEES the owners' names and picks whom to ask. Two sources:
 *   - `owners` on GET /admin/ops/me, for every role (batch 4 item A, waits
 *     on deploy; ids + names, no addresses); when present it wins;
 *   - GET /admin/admins for roles that reach System (see_internal), as before.
 * A Viewer or Support on a server without the field gets an empty list and
 * the line "Ask an owner." with no names (the safe fallback).
 */
export function useOwners(): OwnerContact[] {
  const role = useAdminRole();
  const ops = useOpsMe();
  const fromOps = ops.data && "owners" in ops.data ? ops.data.owners : null;
  const admins = useQuery({ queryKey: ["admin", "admins"], queryFn: fetchAdmins, enabled: !fromOps && role != null && roleCan(role, "see_internal"), retry: false, staleTime: 60_000 });
  if (fromOps) return ownerContactsFromOps(fromOps);
  if (!admins.data) return [];
  return ownerContacts(admins.data.items);
}

export function useOwnerNames(): string[] {
  return useOwners().map((o) => o.name);
}

export function ownerContactsFromOps(items: { id: number; name?: string | null; email?: string | null }[]): OwnerContact[] {
  return items.map((o) => ({ id: o.id, name: o.name || o.email || "", email: o.email ?? null })).filter((o) => o.name);
}

/** Active owners who have accepted their invite. */
export function ownerContacts(items: { id?: number | string; role: string; is_active: boolean; full_name?: string | null; email?: string | null; invite?: { state: string } | null }[]): OwnerContact[] {
  return items
    .filter((a) => a.role === "owner" && a.is_active && (!a.invite || a.invite.state === "accepted"))
    .map((a) => ({ id: Number(a.id ?? 0), name: a.full_name || a.email || "", email: a.email ?? null }))
    .filter((o) => o.name);
}

/** Active owners who have accepted their invite, by name. */
export function ownerNames(items: { role: string; is_active: boolean; full_name?: string | null; email?: string | null; invite?: { state: string } | null }[]): string[] {
  return ownerContacts(items).map((o) => o.name);
}

/**
 * "Ask {owner}" as an email: subject names the page, body the role's line.
 * On a support case the ask is in-app (bell + email, `AskOwnerButton`, Q-ask
 * decided 9 Dec); elsewhere a mail when the address is known; exported for tests.
 */
export function askOwnerMailto(owner: OwnerContact, page: string, role: RoleOrNone): string | null {
  if (!owner.email) return null;
  const subject = `Admin: can you help with ${page}?`;
  const body = `Hi ${owner.name.split(" ")[0]},\n\nI need an owner for something on ${page}. My role is ${ROLE_NAME[role]}.\n\n`;
  return `mailto:${owner.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/** The owner picker under the reason: each owner's name; picking one opens a mail to them. */
export function AskOwnerPicker({ role, page }: { role: RoleOrNone; page: string }) {
  const owners = useOwners();
  const [picked, setPicked] = React.useState<number | null>(null);
  const withMail = owners.filter((o) => o.email);
  if (withMail.length === 0) return null;
  const chosen = withMail.find((o) => o.id === picked) ?? withMail[0]!;
  const href = askOwnerMailto(chosen, page, role);
  return (
    <div className="flex flex-wrap items-center gap-2 px-5 pb-3.5">
      <label className="dc-caption text-dc-muted" htmlFor="ask-owner">
        Ask
      </label>
      <select id="ask-owner" value={chosen.id} onChange={(e) => setPicked(Number(e.target.value))} className="dc-small h-8 rounded-dc-img border border-dc-field-line bg-dc-bg px-2 text-dc-ink">
        {withMail.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </select>
      {href ? (
        <DcButton size="sm" tone="ghost" href={href}>
          Write to {chosen.name.split(" ")[0]}
        </DcButton>
      ) : null}
    </div>
  );
}

/** The reason line under a panel of limited actions (X1 "reason": 10 top, 14 bottom, a rule above). */
export function RoleReason({ role, className, page }: { role: RoleOrNone; className?: string; page?: string }) {
  const owners = useOwnerNames();
  return (
    <>
      <p className={cn("dc-caption border-t border-dc-line px-5 pt-2.5 pb-3.5 text-dc-muted", className)}>{askOwnerLine(role, owners)}</p>
      {page && role !== "none" ? <AskOwnerPicker role={role} page={page} /> : null}
    </>
  );
}

type LimitedProps = React.ComponentProps<typeof DcButton> & { cap: CapabilityV2; danger?: boolean };

/**
 * An action button that is drawn disabled (Figma opacity 45) when the role
 * can't do it, pointing at the reason; otherwise the button as given.
 */
export function LimitedButton({ cap, danger, className, ...rest }: LimitedProps) {
  const allowed = useCanV2(cap);
  const props = rest as React.ButtonHTMLAttributes<HTMLButtonElement>;
  return (
    <DcButton
      size="sm"
      {...(rest as object)}
      disabled={!allowed || props.disabled}
      aria-disabled={!allowed || undefined}
      title={!allowed ? "Your role can’t do this" : props.title}
      className={cn(danger && dangerButton, !allowed && "disabled:opacity-45", className)}
    />
  );
}

/** The red App Button (Figma tone Danger): bad-bg fill, bad-line edge, bad-ink text. */
export const dangerButton = "border-dc-bad-line bg-dc-bad-bg text-dc-bad-ink hover:border-dc-bad-ink hover:bg-dc-bad-bg";

/** O1: an admin account with no role yet sees this instead of any page. */
export function NoRoleYet() {
  return (
    <div className="flex flex-col items-center gap-2 rounded-dc-xl border border-dc-line bg-dc-bg px-6 py-14 text-center">
      <span aria-hidden="true" className="dc-title-m mb-2 grid size-14 place-items-center rounded-full bg-dc-sunken text-dc-ink">
        –
      </span>
      <p className="dc-title-m text-dc-ink">No role yet</p>
      <p className="dc-small max-w-[440px] text-dc-text">An owner has to give your account a role before you can open anything here. Ask the owner who invited you.</p>
    </div>
  );
}

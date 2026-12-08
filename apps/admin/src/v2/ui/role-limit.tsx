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

import { askOwnerLine, roleCan, type CapabilityV2, type RoleOrNone } from "../roles";
import { useAdminRole } from "../shell/use-admin-nav";

/** Whether this admin's role reaches a capability; false while the role is still loading. */
export function useCanV2(cap: CapabilityV2): boolean {
  const role = useAdminRole();
  return role != null && roleCan(role, cap);
}

/**
 * Owners' names for "Ask an owner — …" (GET /admin/admins). Since backend
 * batch 2 a Viewer gets 403 there (System is see_internal), and since batch 3
 * Support does too (owner, 8 Dec), so their line names no one ("Ask an
 * owner.") and the call isn't made. X1 names owners for Support: that needs
 * an owners-only lookup outside System (owner question, logged in PROGRESS).
 */
export function useOwnerNames(): string[] {
  const role = useAdminRole();
  const admins = useQuery({ queryKey: ["admin", "admins"], queryFn: fetchAdmins, enabled: role != null && roleCan(role, "see_internal"), retry: false, staleTime: 60_000 });
  if (!admins.data) return [];
  return ownerNames(admins.data.items);
}

/** Active owners who have accepted their invite, by name. */
export function ownerNames(items: { role: string; is_active: boolean; full_name?: string | null; email?: string | null; invite?: { state: string } | null }[]): string[] {
  return items
    .filter((a) => a.role === "owner" && a.is_active && (!a.invite || a.invite.state === "accepted"))
    .map((a) => a.full_name || a.email || "")
    .filter(Boolean);
}

/** The reason line under a panel of limited actions (X1 "reason": 10 top, 14 bottom, a rule above). */
export function RoleReason({ role, className }: { role: RoleOrNone; className?: string }) {
  const owners = useOwnerNames();
  return <p className={cn("dc-caption border-t border-dc-line px-5 pt-2.5 pb-3.5 text-dc-muted", className)}>{askOwnerLine(role, owners)}</p>;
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

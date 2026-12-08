/**
 * Admin roles in the redesign (Figma S1 role cards, X1 role limits).
 *
 * Owner decision O1 (8 Dec): two more roles, Finance and Content, and an
 * admin with no role gets no access until an owner gives one. Both are
 * backend changes (G13: the role enum, its capability map and a migration)
 * that have not landed; this file is ready for them:
 *
 *   - "finance" and "content" are known here, with the capabilities the
 *     backend already names (manage_money, manage_content);
 *   - `NO_ROLE` is what a backend that follows O1 says for an admin without
 *     a role (GET /admin/ops/me `role: null`), and it opens nothing.
 *
 * Until the backend changes, today's server answers `role_of()` for an
 * admin without a role as "owner", so /admin/ops/me never says null and
 * nothing here locks anyone out early.
 *
 * Presentation only: the server checks every capability itself (403
 * INSUFFICIENT_ADMIN_ROLE). This decides what is offered, never what is
 * allowed.
 */
import type { Capability } from "@moa/auth";

export const ADMIN_ROLES_V2 = ["owner", "support", "finance", "content", "viewer"] as const;
export type AdminRoleV2 = (typeof ADMIN_ROLES_V2)[number];

/** An admin account whose role is unset under O1: sees nothing until an owner gives one. */
export const NO_ROLE = "none" as const;
export type RoleOrNone = AdminRoleV2 | typeof NO_ROLE;

/** The server's two newer capabilities (backend batch 2), beside @moa/auth's. */
export type CapabilityV2 = Capability | "handle_disputes" | "see_internal";

/**
 * Exactly the server's ROLE_CAPABILITIES (app/core/auth/permissions.py,
 * backend batch 2, with batch 3's Support change). /admin/ops/me sends the role, not its capabilities, so
 * this copy is pinned by a test against the server's list.
 */
export const CAPS: Record<AdminRoleV2, readonly CapabilityV2[]> = {
  owner: ["view", "moderate", "manage_money", "destroy", "impersonate", "manage_admins", "manage_content", "reset_credentials", "export_data", "broadcast", "handle_disputes", "see_internal"],
  // Owner decision (8 Dec, later): Support does not see Sales or System, as
  // Figma X1 draws it; the server drops see_internal from Support in batch 3.
  support: ["view", "moderate", "handle_disputes"],
  finance: ["view", "manage_money", "handle_disputes", "see_internal"],
  content: ["view", "moderate", "manage_content", "see_internal"],
  viewer: ["view"],
};

/** The role a server value stands for. Unknown words get the least (viewer), as today's roleOf does. */
export function roleFrom(value: string | null | undefined): RoleOrNone {
  if (value === null || value === undefined || value === "" || value === NO_ROLE) return NO_ROLE;
  return (ADMIN_ROLES_V2 as readonly string[]).includes(value) ? (value as AdminRoleV2) : "viewer";
}

export function roleCan(role: RoleOrNone, cap: CapabilityV2): boolean {
  return role !== NO_ROLE && CAPS[role].includes(cap);
}

/** The role's name as the account menu and the sidebar show it ("Owner"). */
export const ROLE_NAME: Record<RoleOrNone, string> = {
  owner: "Owner",
  support: "Support",
  finance: "Finance",
  content: "Content",
  viewer: "Viewer",
  none: "No role yet",
};

/** One line on what the role reaches (S7 account menu, A0.4 invite). */
export const ROLE_REACH: Record<RoleOrNone, string> = {
  owner: "Full access, including refunds, deletes, settings and roles",
  support: "Support can answer cases, check people and clubs, and suspend accounts — not refunds, deletes or settings.",
  finance: "Finance can see and move money — payments, refunds, payouts, plans and disputes — not moderation, deletes or settings.",
  content: "Content can edit topics, badges, speakers and avatars and moderate flagged content — not money, deletes or settings.",
  viewer: "Viewer can read everything and change nothing.",
  none: "No role yet. An owner has to give you one before you can open anything.",
};

/** What a limited role can still do, in X1's words: "Your role, Support, can suspend and answer but not do these." */
export const ROLE_CAN_SAY: Record<RoleOrNone, string> = {
  owner: "can do everything",
  support: "can suspend and answer",
  finance: "can see and move money",
  content: "can edit the catalogue and moderate",
  viewer: "can read",
  none: "can’t open anything yet",
};

/**
 * Whole sidebar groups each role sees (X1: Support sees no Sales or System).
 * A group missing here is hidden, not disabled.
 */
export type NavGroupId = "home" | "needs" | "platform" | "money" | "catalogue" | "outreach" | "sales" | "system";

const GROUPS: Record<RoleOrNone, readonly NavGroupId[]> = {
  owner: ["home", "needs", "platform", "money", "catalogue", "outreach", "sales", "system"],
  support: ["home", "needs", "platform", "money", "catalogue", "outreach"],
  finance: ["home", "needs", "platform", "money"],
  content: ["home", "needs", "platform", "catalogue", "outreach"],
  viewer: ["home", "needs", "platform", "money", "catalogue", "outreach"],
  none: [],
};

export function roleSeesGroup(role: RoleOrNone, group: NavGroupId): boolean {
  return GROUPS[role].includes(group);
}

/**
 * X1's reason under a disabled control: "Ask an owner — Nikhil Varma or
 * Rahul P. Your role, Support, can suspend and answer but not do these."
 * `owners` are names from GET /admin/admins (up to two are named).
 */
export function askOwnerLine(role: RoleOrNone, owners: string[]): string {
  const named = owners.filter(Boolean).slice(0, 2);
  const who = named.length ? ` — ${named.join(" or ")}` : "";
  // "Rahul P." already ends the sentence.
  const stop = who.endsWith(".") ? "" : ".";
  return `Ask an owner${who}${stop} Your role, ${ROLE_NAME[role]}, ${ROLE_CAN_SAY[role]} but not do these.`;
}

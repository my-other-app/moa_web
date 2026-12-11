/**
 * The redesigned admin's navigation (PARITY §6, Figma "Admin Sidebar"
 * 692:2361): Home and seven job groups, one group open at a time.
 *
 * O15: the new admin is built complete beside the old one and replaces it
 * on one day. Until a page has its v2 build, its item opens today's page
 * (`legacy`); `built` flips per page as each lands. On the switch day the
 * /v2 prefix goes and the legacy routes redirect.
 *
 * Visibility = role (X1: whole groups hidden) AND the backend having the
 * tool (feature probes, as today's nav does).
 */
import {
  BookOpenIcon,
  Building2Icon,
  HomeIcon,
  InboxIcon,
  MegaphoneIcon,
  SettingsIcon,
  TrendingUpIcon,
  WalletIcon,
  type LucideIcon,
} from "lucide-react";

import type { OpsFeature } from "@/features/ops/schemas";
import { roleSeesGroup, type NavGroupId, type RoleOrNone } from "./roles";

export const V2 = "/v2";

/** Probes answered by a list endpoint rather than /admin/ops/me (same names as today's nav). */
export type V2Probe = "teamwork" | "speakers" | "integrations" | "mail" | "whatsapp";

export interface V2Item {
  id: string;
  label: string;
  /** The v2 route. */
  href: string;
  /** Today's page, opened until `built`. */
  legacy: string;
  built?: boolean;
  feature?: OpsFeature;
  probe?: V2Probe;
  /** Other v2 paths drawn under this item (GM1 Games sits under Events). */
  also?: string[];
}

export interface V2Group {
  id: NavGroupId;
  label: string;
  icon: LucideIcon;
  /** Home has no sub-items: the group is the link. */
  href?: string;
  legacy?: string;
  built?: boolean;
  items: V2Item[];
}

const it = (id: string, label: string, path: string, legacy: string, extra: Partial<V2Item> = {}): V2Item => ({ id, label, href: `${V2}${path}`, legacy, ...extra });

export const V2_NAV: V2Group[] = [
  { id: "home", label: "Home", icon: HomeIcon, href: V2, legacy: "/", built: true, items: [] },
  {
    id: "needs",
    label: "Needs you",
    icon: InboxIcon,
    items: [
      it("my-day", "My day", "/my-day", "/teamwork/my-day", { probe: "teamwork" }),
      it("support", "Support cases", "/support", "/teamwork/support", { probe: "teamwork" }),
      it("mail", "Mail", "/mail", "/mail", { probe: "mail" }),
      it("whatsapp", "WhatsApp", "/whatsapp", "/whatsapp", { probe: "whatsapp" }),
      it("flagged", "Flagged content", "/flagged", "/reports"),
    ],
  },
  {
    id: "platform",
    label: "Platform",
    icon: Building2Icon,
    items: [
      it("people", "People", "/people", "/users"),
      it("clubs", "Clubs", "/clubs", "/clubs"),
      it("organisations", "Organisations", "/organisations", "/organizations"),
      it("events", "Events", "/events", "/events", { also: [`${V2}/games`] }),
    ],
  },
  {
    id: "money",
    label: "Money",
    icon: WalletIcon,
    items: [
      it("money-overview", "Overview", "/money", "/v2/revenue"),
      it("payments", "Payments", "/payments", "/payments"),
      it("plans", "Plans & subscribers", "/plans", "/subscriptions"),
      it("payouts", "Payouts", "/payouts", "/payouts", { feature: "payouts" }),
      it("disputes", "Disputes", "/disputes", "/disputes", { feature: "disputes" }),
    ],
  },
  {
    id: "catalogue",
    label: "Catalogue",
    icon: BookOpenIcon,
    items: [
      it("topics", "Topics", "/topics", "/interests"),
      it("badges", "Badges", "/badges", "/badges"),
      it("speakers", "Speakers", "/speakers", "/speakers", { probe: "speakers" }),
      it("avatars", "Avatars", "/avatars", "/avatars"),
    ],
  },
  {
    id: "outreach",
    label: "Outreach",
    icon: MegaphoneIcon,
    items: [
      it("push", "Push to everyone", "/push", "/push", { feature: "push" }),
      it("announcements", "Club announcements", "/announcements", "/announcements"),
      it("delivery", "Delivery health", "/delivery", "/mail-suppressions", { feature: "suppressions" }),
    ],
  },
  {
    id: "sales",
    label: "Sales",
    icon: TrendingUpIcon,
    items: [
      it("leads", "Leads", "/leads", "/teamwork/leads", { probe: "teamwork" }),
      // O3: Team settings under Sales, as drawn: no item of its own; Team reports' header button opens it
      // and the item stays lit there (TS1, G31).
      it("team-reports", "Team reports", "/team-reports", "/teamwork/reports", { probe: "teamwork", also: [`${V2}/team-settings`, "/teamwork/settings"] }),
    ],
  },
  {
    id: "system",
    label: "System",
    icon: SettingsIcon,
    items: [
      it("admins", "Admins & roles", "/admins", "/admins", { feature: "admins" }),
      it("activity", "Activity log", "/activity", "/activity"),
      it("jobs", "Jobs", "/jobs", "/jobs", { feature: "jobs" }),
      it("developers", "Developers", "/developers", "/integrations", { probe: "integrations" }),
      it("backups", "Backups", "/backups", "/security"),
      it("trash", "Trash", "/trash", "/trash"),
      it("settings", "Settings", "/settings", "/settings", { feature: "settings" }),
    ],
  },
];

/** Pages outside the nav that have a v2 build (account menu, auth). */
export const V2_PAGES = {
  security: `${V2}/security`,
  login: `${V2}/login`,
  setup2fa: `${V2}/setup-2fa`,
  acceptInvite: `${V2}/accept-invite`,
  getBackIn: `${V2}/get-back-in`,
} as const;

/** Items with a v2 page. Kept here so one line flips an item over when its page lands. */
export const BUILT = new Set<string>(["people", "organisations", "clubs", "events", "speakers", "badges", "payments", "avatars", "topics", "activity", "delivery", "trash", "payouts", "disputes", "leads", "team-reports", "settings", "jobs", "developers", "money-overview", "plans", "push", "announcements", "backups", "admins", "my-day", "support", "mail", "whatsapp", "flagged"]);

export interface NavGate {
  role: RoleOrNone;
  features: readonly string[] | null | undefined;
  probes: Partial<Record<V2Probe, boolean>>;
}

/** Where an item opens now: its v2 page once built, today's page until then. */
export function target(item: { href?: string; legacy?: string; built?: boolean; id?: string }): string {
  const built = item.built || (item.id ? BUILT.has(item.id) : false);
  return (built ? item.href : item.legacy) ?? item.href ?? "/";
}

/** The groups and items this admin sees: role first (whole groups), then the backend's tools. */
export function visibleGroups(gate: NavGate, nav: V2Group[] = V2_NAV): V2Group[] {
  const out: V2Group[] = [];
  for (const g of nav) {
    if (!roleSeesGroup(gate.role, g.id)) continue;
    const items = g.items.filter((i) => (!i.feature || Boolean(gate.features?.includes(i.feature))) && (!i.probe || gate.probes[i.probe] === true));
    // A group whose every page is hidden goes too; Home has none by design.
    if (g.items.length > 0 && items.length === 0) continue;
    out.push({ ...g, items });
  }
  return out;
}

function under(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** The group and item the path belongs to (v2 or legacy path), for the open group and the marker. */
export function locate(pathname: string, groups: V2Group[]): { group?: NavGroupId; item?: string } {
  for (const g of groups) {
    if (g.items.length === 0) {
      if (pathname === g.href || pathname === g.legacy) return { group: g.id };
      continue;
    }
    for (const i of g.items) if (under(pathname, i.href) || (i.legacy !== "/" && under(pathname, i.legacy)) || (i.also ?? []).some((a) => under(pathname, a))) return { group: g.id, item: i.id };
  }
  return {};
}

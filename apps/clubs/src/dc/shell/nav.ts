import {
  CalendarDaysIcon,
  ClipboardCheckIcon,
  DoorOpenIcon,
  InboxIcon,
  LayoutDashboardIcon,
  MegaphoneIcon,
  MessagesSquareIcon,
  SettingsIcon,
  SlidersHorizontalIcon,
  TrendingUpIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";

/** Where the redesign lives until the switch-over: then this becomes "". */
export const V2 = "/v2";

export interface DcNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Match the path exactly rather than as a prefix. */
  exact?: boolean;
}

/** The club sidebar (Figma "Club Sidebar"): Home · Events, then the club's own pages. */
export const CLUB_TOP: DcNavItem[] = [
  { href: V2, label: "Home", icon: LayoutDashboardIcon, exact: true },
  { href: `${V2}/events`, label: "Events", icon: CalendarDaysIcon },
];

export const CLUB_GROUP: DcNavItem[] = [
  { href: `${V2}/people`, label: "People", icon: UsersIcon },
  { href: `${V2}/inbox`, label: "Inbox", icon: InboxIcon },
  { href: `${V2}/posts`, label: "Posts & templates", icon: MessagesSquareIcon },
  { href: `${V2}/grow`, label: "Grow", icon: TrendingUpIcon },
];

export const CLUB_SETTINGS: DcNavItem = { href: `${V2}/settings`, label: "Settings", icon: SettingsIcon };

/** The event menu (Figma "Event Menu"): seven sections, each designed before, on and after the day. */
export function eventNav(eventId: number | string): DcNavItem[] {
  const base = `${V2}/events/${eventId}`;
  return [
    { href: base, label: "Overview", icon: LayoutDashboardIcon, exact: true },
    { href: `${base}/setup`, label: "Setup", icon: SlidersHorizontalIcon },
    { href: `${base}/promotion`, label: "Promotion", icon: MegaphoneIcon },
    { href: `${base}/guests`, label: "Guests", icon: UsersIcon },
    { href: `${base}/messages`, label: "Messages", icon: MessagesSquareIcon },
    { href: `${base}/day`, label: "Event day", icon: DoorOpenIcon },
    { href: `${base}/closeout`, label: "Closeout", icon: ClipboardCheckIcon },
  ];
}

export function isActive(pathname: string, item: DcNavItem): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

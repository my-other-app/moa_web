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
  /** Sub-pages (Figma "Sub Nav Item"), shown under the section while it is open. */
  children?: DcNavItem[];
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
    {
      href: `${base}/setup`,
      label: "Setup",
      icon: SlidersHorizontalIcon,
      children: [
        { href: `${base}/setup`, label: "Details", icon: SlidersHorizontalIcon, exact: true },
        { href: `${base}/setup/tickets`, label: "Tickets & pricing", icon: SlidersHorizontalIcon },
        { href: `${base}/setup/form`, label: "Sign-up form", icon: SlidersHorizontalIcon },
        { href: `${base}/setup/agenda`, label: "Agenda", icon: SlidersHorizontalIcon },
        { href: `${base}/setup/sponsors`, label: "Sponsors", icon: SlidersHorizontalIcon },
        { href: `${base}/setup/team`, label: "Team & roles", icon: SlidersHorizontalIcon },
        { href: `${base}/setup/designs`, label: "Designs & look", icon: SlidersHorizontalIcon },
        { href: `${base}/setup/features`, label: "Features", icon: SlidersHorizontalIcon },
      ],
    },
    {
      href: `${base}/promotion`,
      label: "Promotion",
      icon: MegaphoneIcon,
      children: [
        { href: `${base}/promotion`, label: "Posts & share kit", icon: MegaphoneIcon, exact: true },
        { href: `${base}/promotion/links`, label: "Links", icon: MegaphoneIcon },
        { href: `${base}/promotion/posters`, label: "Guest posters", icon: MegaphoneIcon },
      ],
    },
    {
      href: `${base}/guests`,
      label: "Guests",
      icon: UsersIcon,
      children: [
        { href: `${base}/guests`, label: "Guest list", icon: UsersIcon, exact: true },
        { href: `${base}/guests/review`, label: "Review queue", icon: UsersIcon },
      ],
    },
    {
      href: `${base}/messages`,
      label: "Messages",
      icon: MessagesSquareIcon,
      children: [
        { href: `${base}/messages`, label: "Compose & sent", icon: MessagesSquareIcon, exact: true },
        { href: `${base}/messages/automatic`, label: "Automatic emails", icon: MessagesSquareIcon },
        { href: `${base}/messages/log`, label: "Delivery log", icon: MessagesSquareIcon },
      ],
    },
    {
      href: `${base}/day`,
      label: "Event day",
      icon: DoorOpenIcon,
      children: [
        { href: `${base}/day`, label: "Door", icon: DoorOpenIcon, exact: true },
        { href: `${base}/day/devices`, label: "Devices", icon: DoorOpenIcon },
        { href: `${base}/day/cards`, label: "ID cards", icon: DoorOpenIcon },
        { href: `${base}/day/live`, label: "Live room", icon: DoorOpenIcon },
        { href: `${base}/day/activities`, label: "Activities", icon: DoorOpenIcon },
        { href: `${base}/day/swag`, label: "Swag & merch", icon: DoorOpenIcon },
      ],
    },
    {
      href: `${base}/closeout`,
      label: "Closeout",
      icon: ClipboardCheckIcon,
      children: [
        { href: `${base}/closeout`, label: "Checklist & report", icon: ClipboardCheckIcon, exact: true },
        { href: `${base}/closeout/feedback`, label: "Feedback", icon: ClipboardCheckIcon },
        { href: `${base}/closeout/certificates`, label: "Certificates", icon: ClipboardCheckIcon },
        { href: `${base}/closeout/results`, label: "Results", icon: ClipboardCheckIcon },
        { href: `${base}/closeout/money`, label: "Money", icon: ClipboardCheckIcon },
        { href: `${base}/closeout/guest-data`, label: "Guest data", icon: ClipboardCheckIcon },
      ],
    },
  ];
}

export function isActive(pathname: string, item: DcNavItem): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

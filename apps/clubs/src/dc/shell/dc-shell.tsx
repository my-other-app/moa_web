"use client";

/**
 * The redesign's frame (Figma "Club Sidebar", "Event Menu", "Top Bar"):
 * a floating club sidebar, then one rounded main card holding the top bar
 * and the page. Inside an event the sidebar folds to its icon rail and the
 * event's own seven-section menu sits beside the page.
 *
 *   ≥1280  sidebar (264, or the 76 rail in an event) + event menu (244) + page
 *   ≥1024  the same with the rail always folded
 *   <1024  sidebar behind a menu button; the event menu becomes a switcher row (F25.2)
 */

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDownIcon, PlusIcon } from "lucide-react";
import { initials, useLogout } from "@moa/app-kit";
import type { SessionUser } from "@moa/auth";
import { cn } from "@moa/ui";
import { DcAvatar, DcButton, DcChip, DcNoAccess } from "@moa/dc";
import { DcCrumbs, DcFrame, DcNavLink, DcSidebar, DcSubNavLink, DcTopBar, isActive, useDcPath, type Crumb, type DcSidebarSlot } from "@moa/dc/shell";

import { blockedBy, useAccess } from "@/features/access";
import { useMyClub } from "@/features/club";
import { useMailSummary, useMailboxOnServer } from "@/features/mailbox/queries";
import { useSummary, useWhatsAppOnServer } from "@/features/whatsapp";
import { PlanLockHost } from "@/features/plan";
import { useClubNotVerified, AwaitingApproval } from "@/components/awaiting-approval";

import { DcBell } from "./dc-bell";
import { DcSearch } from "./dc-search";
import { DcEventJump } from "./event-jump";
import { DcHelp } from "./dc-help";
import { V2, CLUB_GROUP, CLUB_SETTINGS, CLUB_TOP, MONEY_HREF, eventNav } from "./nav";

/** The dev preview renders screens at /dc-preview/…; it names the /v2 path the screen stands for. */
export { DcPreviewPath } from "@moa/dc/shell";

/* ── Route gate ───────────────────────────────────────────────────────── */

/** A /v2 page the signed-in role can't use says so, as RouteGate does on the current pages. */
function DcRouteGate({ children }: { children: React.ReactNode }) {
  const path = useDcPath();
  const { can } = useAccess();
  const rule = blockedBy(path, can);
  if (!rule) return <>{children}</>;
  return <DcNoAccess what={rule.what} owner="the club’s owner" />;
}

/* ── Club Sidebar ─────────────────────────────────────────────────────── */

function ClubSidebar({ clubName, rail, onToggle, onNavigate, inEvent }: { clubName: string; inEvent: boolean } & DcSidebarSlot) {
  const router = useRouter();
  const logout = useLogout();
  const access = useAccess();
  const who = access.member ? `${access.member.full_name ?? access.member.email}` : clubName;
  // Figma D1/F42.1: the switcher names the club ("GC GDG Cloud Trivandrum"); the footer the person signed in.
  const club = useMyClub().data?.name || clubName;
  const awaiting = useInboxUnread(access.can);
  // O26: the server's "Owner · Core team" when the club has teams (BATCH6 E6); else the role, or the club's own login.
  const role = access.roleLine ?? (access.member ? access.roleLabel : "Owner · club account");

  async function signOut() {
    await logout.mutateAsync();
    router.replace("/login");
    router.refresh();
  }

  return (
    <DcSidebar
      label="Club"
      product="Clubs"
      rail={rail}
      onToggle={onToggle}
      onNavigate={onNavigate}
      switcher={
        <div className="flex w-full items-center gap-2.5 rounded-dc-img bg-dc-sunken px-2.5 py-2">
          <DcAvatar text={initials(club)} size={24} />
          <span className="dc-small-medium min-w-0 flex-1 truncate text-dc-ink">{club}</span>
          <ChevronDownIcon className="size-3.5 text-dc-muted" strokeWidth={1.75} aria-hidden="true" />
        </div>
      }
      groups={[{ items: CLUB_TOP }, { label: "Club", items: CLUB_GROUP.filter((i) => i.href !== MONEY_HREF || access.can.money) }]}
      // Inside an event the folded rail marks nothing: the event menu carries the place (Figma F1–F9).
      highlight={!inEvent}
      counts={awaiting ? { [`${V2}/inbox`]: awaiting } : undefined}
      footer={CLUB_SETTINGS}
      account={{ name: who, role, initials: initials(who), onSignOut: () => void signOut(), signingOut: logout.isPending, signOutMuted: true }}
    />
  );
}

/** Figma D1 "Inbox 3": what waits unread in the inbox (WhatsApp and mail), for those who may read it, as the current sidebar counts it. */
function useInboxUnread(can: ReturnType<typeof useAccess>["can"]): number {
  const whatsapp = useWhatsAppOnServer(Boolean(can.whatsapp));
  const mailbox = useMailboxOnServer(Boolean(can.mail));
  const wa = useSummary(Boolean(can.whatsapp_inbox) && whatsapp === true).data?.unread_total ?? 0;
  const mail = useMailSummary(Boolean(can.mail_inbox) && mailbox === true).data?.unread_total ?? 0;
  return wa + mail;
}

/* ── Event Menu ───────────────────────────────────────────────────────── */

/** The menu's path: the page's own, or the one it asked to mark (useDcPage `menuAs`) while it is open. */
function useMenuPath(): string {
  const real = useDcPath();
  const as = React.useContext(MenuAsCtx);
  return as && as.on === real ? as.as : real;
}

function EventMenu({ eventId, counts }: { eventId: string; counts?: Partial<Record<string, number>> }) {
  const pathname = useMenuPath();
  return (
    <nav aria-label="Event" className="flex flex-col gap-0.5">
      {/* Figma "Menu Back Link" (412:86533): 13/18 medium, 8px left, 10px under; the arrow is the text glyph. */}
      <Link href={`${V2}/events`} className="dc-small-medium self-start pb-2.5 pl-2 text-dc-link hover:underline">
        ← All events
      </Link>
      {eventNav(eventId).map((i) => (
        <React.Fragment key={i.href}>
          <DcNavLink item={i} pathname={pathname} count={counts?.[i.label]} />
          {i.children && isActive(pathname, i) ? i.children.map((c) => <DcSubNavLink key={c.href} item={c} pathname={pathname} count={counts?.[c.label]} />) : null}
        </React.Fragment>
      ))}
    </nav>
  );
}

/** The event menu folded into a row of App Chips, for tablets and phones (Figma F25.1 "sections"). */
function EventSwitcher({ eventId }: { eventId: string }) {
  const pathname = useMenuPath();
  return (
    <nav aria-label="Event" className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:-mx-1 sm:px-1">
      {eventNav(eventId).map((i) => (
        <DcChip key={i.href} href={i.href} on={isActive(pathname, i)} label={i.label} />
      ))}
    </nav>
  );
}

/** Under the switcher on tablets and phones: the open section's sub-pages (Setup › Details, Tickets…), as underline links. */
function EventSubSwitcher({ eventId }: { eventId: string }) {
  const pathname = useMenuPath();
  const section = eventNav(eventId).find((i) => i.children && isActive(pathname, i));
  if (!section?.children) return null;
  return (
    <nav aria-label={section.label} className="-mx-1 flex gap-4 overflow-x-auto border-b border-dc-line px-1 [scrollbar-width:none]">
      {section.children.map((c) => {
        const on = isActive(pathname, c);
        return (
          <Link key={c.href} href={c.href} aria-current={on ? "page" : undefined} className={cn("dc-small-medium -mb-px shrink-0 border-b-2 py-2 whitespace-nowrap", on ? "border-dc-indicator text-dc-ink" : "border-transparent text-dc-text")}>
            {c.label}
          </Link>
        );
      })}
    </nav>
  );
}

/* ── Top Bar ──────────────────────────────────────────────────────────── */

export type { Crumb };

function TopBar({ crumbs, eventId, onMenu, onSearch }: { crumbs: Crumb[]; eventId: string | null; onMenu: () => void; onSearch: () => void }) {
  return (
    <DcTopBar
      phone={
        eventId ? (
          // Figma F25.1 app bar: "‹ Events" back to the list, Menu opens the drawer.
          <>
            <Link href={`${V2}/events`} className="dc-body min-w-0 flex-1 truncate text-dc-text hover:text-dc-ink">
              ‹ Events
            </Link>
            <DcButton size="sm" onClick={onMenu}>
              Menu
            </DcButton>
          </>
        ) : undefined
      }
      onMenu={onMenu}
      onSearch={onSearch}
      searchPlaceholder="Search events, people, messages"
      crumbs={<DcCrumbs crumbs={crumbs} renderCrumb={(c, i) => (eventId && i === 1 && crumbs.length > 2 ? <DcEventJump label={c.label} eventId={eventId} /> : undefined)} />}
      actions={
        <Link
          href={`${V2}/events/new`}
          className="dc-small-medium hidden h-8 shrink-0 items-center gap-2 rounded-dc-img border border-dc-line bg-dc-bg px-3 text-dc-ink hover:border-dc-line-hover sm:inline-flex"
        >
          <PlusIcon className="size-4" strokeWidth={1.75} aria-hidden="true" /> New event
        </Link>
      }
      bell={<DcBell />}
    />
  );
}

/* ── Frame ────────────────────────────────────────────────────────────── */

type MenuCounts = Partial<Record<string, number>>;
type MenuAs = { on: string; as: string } | null;
const MenuAsCtx = React.createContext<MenuAs>(null);
const ShellCtx = React.createContext<{ setCrumbs: (c: Crumb[]) => void; setEvent: (id: string | null) => void; setCounts: (c: MenuCounts) => void; setMenuAs: (m: MenuAs) => void } | null>(null);

/**
 * A page names its breadcrumb; an event page names its event so the menu
 * appears, and may pass counts for the menu (by label: "Guests", "Closeout").
 * `menuAs` marks another menu entry while this page is open (Figma F4.4: a
 * closed event's Messages page is "After the event", under Automatic emails).
 */
export function useDcPage({ crumbs, eventId, counts, menuAs }: { crumbs: Crumb[]; eventId?: string | number | null; counts?: MenuCounts; menuAs?: string | null }) {
  const ctx = React.useContext(ShellCtx);
  const path = useDcPath();
  React.useEffect(() => {
    ctx?.setMenuAs(menuAs ? { on: path, as: menuAs } : null);
    return () => ctx?.setMenuAs(null);
  }, [ctx, path, menuAs]);
  const key = JSON.stringify(crumbs);
  const countKey = JSON.stringify(counts ?? null);
  React.useEffect(() => {
    ctx?.setCrumbs(JSON.parse(key) as Crumb[]);
    ctx?.setEvent(eventId == null ? null : String(eventId));
  }, [ctx, key, eventId]);
  React.useEffect(() => {
    const c = JSON.parse(countKey) as MenuCounts | null;
    if (c) ctx?.setCounts(c);
  }, [ctx, countKey]);
}

export function DcShell({ user, children }: { user: SessionUser; children: React.ReactNode }) {
  const clubName = user.full_name || user.username || "My Other App";
  const [crumbs, setCrumbs] = React.useState<Crumb[]>([{ label: "Home" }]);
  const [eventId, setEventState] = React.useState<string | null>(null);
  const [counts, setCounts] = React.useState<MenuCounts>({});
  const [menuAs, setMenuAs] = React.useState<MenuAs>(null);
  const notVerified = useClubNotVerified();
  const eventRef = React.useRef<string | null>(null);
  const ctx = React.useMemo(
    () => ({
      setCrumbs,
      setCounts,
      setMenuAs,
      // A different event (or none) starts with no counts. Checked here, not
      // inside a state updater, so a page's counts set just after aren't wiped.
      setEvent: (id: string | null) => {
        if (eventRef.current === id) return;
        eventRef.current = id;
        setCounts({});
        setEventState(id);
      },
    }),
    []
  );

  if (notVerified) return <AwaitingApproval />;

  const inEvent = eventId !== null;
  return (
    <ShellCtx.Provider value={ctx}>
      <MenuAsCtx.Provider value={menuAs}>
      <DcFrame
        railByDefault={inEvent}
        flushTopBar={inEvent}
        sidebar={(slot) => <ClubSidebar clubName={clubName} inEvent={inEvent} {...slot} />}
        topBar={({ onMenu }) => <TopBar crumbs={crumbs} eventId={eventId} onMenu={onMenu} onSearch={() => document.dispatchEvent(new CustomEvent("dc:search"))} />}
        secondary={inEvent ? <EventMenu eventId={eventId} counts={counts} /> : undefined}
        phoneNav={
          inEvent ? (
            <>
              <EventSwitcher eventId={eventId} />
              <EventSubSwitcher eventId={eventId} />
            </>
          ) : undefined
        }
        overlays={
          <>
            <PlanLockHost />
            <DcSearch eventId={eventId} />
            <DcHelp page={crumbs[crumbs.length - 1]?.label ?? "Dashboard"} />
          </>
        }
      >
        <DcRouteGate>{children}</DcRouteGate>
      </DcFrame>
      </MenuAsCtx.Provider>
    </ShellCtx.Provider>
  );
}

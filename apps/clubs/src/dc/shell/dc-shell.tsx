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
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeftIcon, ChevronDownIcon, LogOutIcon, MenuIcon, MoonIcon, PanelLeftCloseIcon, PanelLeftOpenIcon, PlusIcon, SearchIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { initials, useLogout } from "@moa/app-kit";
import type { SessionUser } from "@moa/auth";
import { Sheet, SheetContent, SheetHeader, SheetTitle, cn } from "@moa/ui";

import { blockedBy, useAccess } from "@/features/access";
import { PlanLockHost } from "@/features/plan";
import { useClubNotVerified, AwaitingApproval } from "@/components/awaiting-approval";

import { DcAvatar, DcIconButton } from "../ui/primitives";
import { DcNoAccess } from "../ui/states";
import { DcBell } from "./dc-bell";
import { DcOfflineBanner } from "./offline-banner";
import { DcSearch } from "./dc-search";
import { DcEventJump } from "./event-jump";
import { DcHelp } from "./dc-help";
import { useIsClient, useMedia } from "../ui/use-client";
import { CLUB_GROUP, CLUB_SETTINGS, CLUB_TOP, V2, eventNav, isActive, type DcNavItem } from "./nav";

/* ── Nav Item ─────────────────────────────────────────────────────────── */

/** The dev preview renders screens at /dc-preview/…; it names the /v2 path the screen stands for. */
export const DcPreviewPath = React.createContext<string | null>(null);
function useDcPath(): string {
  const real = usePathname();
  return React.useContext(DcPreviewPath) ?? real;
}

/** A /v2 page the signed-in role can't use says so, as RouteGate does on the current pages. */
function DcRouteGate({ children }: { children: React.ReactNode }) {
  const path = useDcPath();
  const { can } = useAccess();
  const rule = blockedBy(path, can);
  if (!rule) return <>{children}</>;
  return <DcNoAccess what={rule.what} owner="the club’s owner" />;
}

function NavItem({ item, pathname, rail, count, onNavigate }: { item: DcNavItem; pathname: string; rail?: boolean; count?: number; onNavigate?: () => void }) {
  // A section whose sub-page is open stays plain: the sub-item carries the marker (Figma F8/F12).
  const active = isActive(pathname, item) && !(item.children && !rail && item.children.some((c) => isActive(pathname, c)));
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      title={rail ? item.label : undefined}
      className={cn(
        "group relative flex h-11 shrink-0 items-center gap-3 rounded-dc-lg py-1.5 pr-3 pl-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-dc-link",
        active ? "bg-dc-accent-soft" : "hover:bg-dc-sunken",
        rail && "w-11 justify-center p-0"
      )}
    >
      <span
        className={cn(
          "grid size-8 shrink-0 place-items-center rounded-dc border",
          active ? "border-dc-accent-line bg-dc-accent text-dc-on-accent" : "border-transparent bg-dc-sunken text-dc-text group-hover:text-dc-ink"
        )}
      >
        <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
      </span>
      <span className={cn("dc-body-medium min-w-0 flex-1 truncate text-left", active ? "text-dc-ink" : "text-dc-text", rail && "sr-only")}>{item.label}</span>
      {count && !rail ? <span className="dc-mono text-dc-muted">{count}</span> : null}
      {active ? <span aria-hidden="true" className={cn("absolute top-3 h-5 w-[3px] rounded-dc-sm bg-dc-indicator", rail ? "-left-4" : "-left-3")} /> : null}
    </Link>
  );
}

/* ── Club Sidebar ─────────────────────────────────────────────────────── */

function ClubSidebar({ user, clubName, rail, onToggle, onNavigate }: { user: SessionUser; clubName: string; rail: boolean; onToggle?: () => void; onNavigate?: () => void }) {
  const pathname = useDcPath();
  const router = useRouter();
  const logout = useLogout();
  const access = useAccess();
  const who = access.member ? `${access.member.full_name ?? access.member.email}` : clubName;
  const role = access.member ? access.roleLabel : "Owner · club account";

  async function signOut() {
    await logout.mutateAsync();
    router.replace("/login");
    router.refresh();
  }

  return (
    <nav aria-label="Club" className={cn("flex h-full flex-col gap-1 p-4", rail && "items-center px-4")}>
      {/* brand */}
      <div className={cn("flex w-full items-center gap-2 pb-3", rail && "flex-col")}>
        <div className={cn("flex min-w-0 flex-1 items-center gap-2.5", rail && "flex-none")}>
          <span className="dc-title-m grid size-9 shrink-0 place-items-center rounded-dc-img border border-dc-accent-line bg-dc-accent text-dc-on-accent">M</span>
          {!rail ? (
            <span className="flex min-w-0 flex-col">
              <span className="dc-body-medium text-dc-ink">MyOtherApp</span>
              <span className="dc-eyebrow text-dc-muted">Clubs</span>
            </span>
          ) : null}
        </div>
        {onToggle ? <DcIconButton icon={rail ? PanelLeftOpenIcon : PanelLeftCloseIcon} label={rail ? "Expand menu" : "Collapse menu"} tone="plain" onClick={onToggle} className="hidden xl:grid" /> : null}
      </div>

      {/* club switcher */}
      {!rail ? (
        <div className="flex w-full items-center gap-2.5 rounded-dc-img bg-dc-sunken px-2.5 py-2">
          <DcAvatar text={initials(clubName)} size={24} />
          <span className="dc-small-medium min-w-0 flex-1 truncate text-dc-ink">{clubName}</span>
          <ChevronDownIcon className="size-3.5 text-dc-muted" strokeWidth={1.75} aria-hidden="true" />
        </div>
      ) : null}
      <div className="h-2" aria-hidden="true" />

      {CLUB_TOP.map((i) => (
        <NavItem key={i.href} item={i} pathname={pathname} rail={rail} onNavigate={onNavigate} />
      ))}
      {rail ? <div className="my-2 h-px w-10 bg-dc-line" aria-hidden="true" /> : <p className="dc-eyebrow w-full px-2.5 pt-3.5 pb-1.5 text-dc-muted">Club</p>}
      {CLUB_GROUP.map((i) => (
        <NavItem key={i.href} item={i} pathname={pathname} rail={rail} onNavigate={onNavigate} />
      ))}

      <div className="flex-1" />
      <div className={cn("h-px bg-dc-line", rail ? "my-2 w-10" : "w-[100px]")} aria-hidden="true" />
      <NavItem item={CLUB_SETTINGS} pathname={pathname} rail={rail} onNavigate={onNavigate} />

      {/* account */}
      <div className={cn("flex w-full items-center gap-2.5 p-2", rail && "flex-col p-0 pt-2")}>
        <DcAvatar text={initials(who)} size={32} />
        {!rail ? (
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="dc-small-medium truncate text-dc-ink">{who}</span>
            <span className="dc-caption truncate text-dc-muted">{role}</span>
          </span>
        ) : null}
        <DcIconButton icon={LogOutIcon} label="Sign out" tone="plain" onClick={signOut} disabled={logout.isPending} />
      </div>
    </nav>
  );
}

/* ── Event Menu ───────────────────────────────────────────────────────── */

function EventMenu({ eventId, counts }: { eventId: string; counts?: Partial<Record<string, number>> }) {
  const pathname = useDcPath();
  return (
    <nav aria-label="Event" className="flex flex-col gap-0.5">
      <Link href={`${V2}/events`} className="dc-small-medium mb-1 inline-flex items-center gap-1.5 pb-2.5 pl-2 text-dc-link hover:underline">
        <ArrowLeftIcon className="size-3.5" strokeWidth={1.75} aria-hidden="true" /> All events
      </Link>
      {eventNav(eventId).map((i) => (
        <React.Fragment key={i.href}>
          <NavItem item={i} pathname={pathname} count={counts?.[i.label]} />
          {i.children && isActive(pathname, i)
            ? i.children.map((c) => {
                const on = isActive(pathname, c);
                return (
                  <Link
                    key={c.href}
                    href={c.href}
                    aria-current={on ? "page" : undefined}
                    className={cn(
                      "relative flex h-[34px] items-center gap-2 rounded-dc-img pr-3 pl-12 transition-colors",
                      on ? "dc-small-medium bg-dc-accent-soft text-dc-ink" : "dc-small text-dc-text hover:bg-dc-sunken hover:text-dc-ink"
                    )}
                  >
                    {on ? <span aria-hidden="true" className="absolute top-[9px] left-[30px] h-4 w-0.5 rounded-dc-sm bg-dc-indicator" /> : null}
                    <span className="min-w-0 flex-1 truncate">{c.label}</span>
                    {counts?.[c.label] ? <span className="dc-mono text-dc-muted">{counts[c.label]}</span> : null}
                  </Link>
                );
              })
            : null}
        </React.Fragment>
      ))}
    </nav>
  );
}

/** The event menu folded into a horizontal switcher, for tablets and phones (F25.2). */
function EventSwitcher({ eventId }: { eventId: string }) {
  const pathname = useDcPath();
  return (
    <nav aria-label="Event" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
      {eventNav(eventId).map((i) => {
        const active = isActive(pathname, i);
        return (
          <Link
            key={i.href}
            href={i.href}
            aria-current={active ? "page" : undefined}
            className={cn("dc-small-medium shrink-0 rounded-dc-img border px-3 py-1.5 whitespace-nowrap", active ? "border-dc-accent-line bg-dc-accent text-dc-on-accent" : "border-dc-line bg-dc-bg text-dc-text")}
          >
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Under the switcher on tablets and phones: the open section's sub-pages (Setup › Details, Tickets…), as underline links. */
function EventSubSwitcher({ eventId }: { eventId: string }) {
  const pathname = useDcPath();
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

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const client = useIsClient();
  const dark = client && resolvedTheme === "dark";
  return (
    <DcIconButton
      icon={dark ? SunIcon : MoonIcon}
      label={dark ? "Switch to light" : "Switch to dark"}
      tone="sunken"
      className={dark ? "text-dc-accent" : undefined}
      onClick={() => setTheme(dark ? "light" : "dark")}
    />
  );
}

export interface Crumb {
  label: string;
  href?: string;
}

function TopBar({ crumbs, eventId, onMenu, onSearch }: { crumbs: Crumb[]; eventId: string | null; onMenu: () => void; onSearch: () => void }) {
  return (
    <div className="flex h-14 shrink-0 items-center gap-2.5 rounded-dc-xl bg-dc-sunken py-2.5 pr-2.5 pl-3 sm:pl-5">
      <DcIconButton icon={MenuIcon} label="Open menu" tone="plain" onClick={onMenu} className="lg:hidden" />
      <ol className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
        {crumbs.map((c, i) => (
          <li key={`${c.label}-${i}`} className="flex min-w-0 items-center gap-2">
            {i > 0 ? <span className="dc-body text-dc-muted" aria-hidden="true">/</span> : null}
            {eventId && i === 1 && crumbs.length > 2 ? (
              <DcEventJump label={c.label} eventId={eventId} />
            ) : c.href && i < crumbs.length - 1 ? (
              <Link href={c.href} className="dc-body truncate text-dc-text hover:text-dc-ink">
                {c.label}
              </Link>
            ) : (
              <span className="dc-body-medium truncate text-dc-ink" aria-current={i === crumbs.length - 1 ? "page" : undefined}>
                {c.label}
              </span>
            )}
          </li>
        ))}
      </ol>
      <button
        type="button"
        onClick={onSearch}
        className="hidden h-9 w-[300px] shrink-0 items-center gap-2 rounded-dc-2xl border border-dc-line bg-dc-sunken px-3 text-left hover:border-dc-line-hover md:flex"
      >
        <SearchIcon className="size-4 text-dc-muted" strokeWidth={1.75} aria-hidden="true" />
        <span className="dc-body min-w-0 flex-1 truncate text-dc-muted">Search events, people, messages</span>
        <kbd className="dc-mono rounded-dc-xs border border-dc-line bg-dc-bg px-1.5 py-0.5 text-dc-muted">⌘K</kbd>
      </button>
      <DcIconButton icon={SearchIcon} label="Search" onClick={onSearch} className="md:hidden" />
      <Link
        href={`${V2}/events/new`}
        className="dc-small-medium hidden h-8 shrink-0 items-center gap-2 rounded-dc-img border border-dc-line bg-dc-bg px-3 text-dc-ink hover:border-dc-line-hover sm:inline-flex"
      >
        <PlusIcon className="size-4" strokeWidth={1.75} aria-hidden="true" /> New event
      </Link>
      <DcBell />
      <ThemeToggle />
    </div>
  );
}

/* ── Frame ────────────────────────────────────────────────────────────── */

type MenuCounts = Partial<Record<string, number>>;
const ShellCtx = React.createContext<{ setCrumbs: (c: Crumb[]) => void; setEvent: (id: string | null) => void; setCounts: (c: MenuCounts) => void } | null>(null);

/**
 * A page names its breadcrumb; an event page names its event so the menu
 * appears, and may pass counts for the menu (by label: "Guests", "Closeout").
 */
export function useDcPage({ crumbs, eventId, counts }: { crumbs: Crumb[]; eventId?: string | number | null; counts?: MenuCounts }) {
  const ctx = React.useContext(ShellCtx);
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
  const pathname = useDcPath();
  const clubName = user.full_name || user.username || "My Other App";
  const [crumbs, setCrumbs] = React.useState<Crumb[]>([{ label: "Home" }]);
  const [eventId, setEventState] = React.useState<string | null>(null);
  const [counts, setCounts] = React.useState<MenuCounts>({});
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [railPref, setRailPref] = React.useState<boolean | null>(null);
  const notVerified = useClubNotVerified();
  const eventRef = React.useRef<string | null>(null);
  const ctx = React.useMemo(
    () => ({
      setCrumbs,
      setCounts,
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

  const inEvent = eventId !== null;
  const wide = useMedia("(min-width: 1280px)");
  // Below 1280 the sidebar is always its rail; above, it folds inside an event so the event menu has room (F1.3).
  const rail = !wide || (railPref ?? inEvent);

  const mainRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [pathname]);

  if (notVerified) return <AwaitingApproval />;

  return (
    <ShellCtx.Provider value={ctx}>
      <div className="dc flex h-dvh gap-4 overflow-clip p-2 sm:p-4">
        <aside className={cn("hidden shrink-0 overflow-y-auto rounded-dc-3xl border border-dc-line bg-dc-bg transition-[width] duration-200 lg:block", rail ? "w-[76px]" : "w-[264px]")}>
          <ClubSidebar user={user} clubName={clubName} rail={rail} onToggle={() => setRailPref(!rail)} />
        </aside>

        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent side="left" className="dc w-[280px] border-none bg-dc-bg p-0">
            <SheetHeader className="sr-only">
              <SheetTitle>Menu</SheetTitle>
            </SheetHeader>
            <ClubSidebar user={user} clubName={clubName} rail={false} onNavigate={() => setMobileOpen(false)} />
          </SheetContent>
        </Sheet>

        <div className="flex min-w-0 flex-1 flex-col overflow-clip rounded-dc-4xl border border-dc-line bg-dc-bg">
          {/* Inside an event the bar sits flush on the card's top edge (F1.x); elsewhere it is inset (D1, E1). */}
          <div className={cn("shrink-0", inEvent ? "p-0" : "p-2 sm:p-4 sm:pb-0")}>
            <TopBar crumbs={crumbs} eventId={eventId} onMenu={() => setMobileOpen(true)} onSearch={() => document.dispatchEvent(new CustomEvent("dc:search"))} />
          </div>
          <div className="flex min-h-0 flex-1">
            {inEvent ? (
              <aside className="hidden w-[260px] shrink-0 overflow-y-auto border-r border-dc-line px-3.5 pt-5 pb-6 lg:block">
                <EventMenu eventId={eventId} counts={counts} />
              </aside>
            ) : null}
            <div ref={mainRef} className="min-w-0 flex-1 overflow-y-auto">
              <div className={cn("mx-auto w-full max-w-[1200px]", inEvent ? "px-4 pt-5 pb-8 sm:px-7" : "px-4 pt-5 pb-12 sm:px-8 sm:pt-7")}>
                {inEvent ? (
                  <div className="mb-5 flex flex-col gap-3 lg:hidden">
                    <EventSwitcher eventId={eventId} />
                    <EventSubSwitcher eventId={eventId} />
                  </div>
                ) : null}
                <DcOfflineBanner />
                <main>
                  <DcRouteGate>{children}</DcRouteGate>
                </main>
              </div>
            </div>
          </div>
        </div>
        <PlanLockHost />
        <DcSearch eventId={eventId} />
        <DcHelp page={crumbs[crumbs.length - 1]?.label ?? "Dashboard"} />
      </div>
    </ShellCtx.Provider>
  );
}


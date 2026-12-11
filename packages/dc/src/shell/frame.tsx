"use client";

/**
 * The redesign's frame (Figma "Club Sidebar", "Event Menu", "Top Bar"): a
 * floating sidebar, then one rounded main card holding the top bar and the
 * page. A page may add a secondary menu (the clubs' event menu) beside it.
 *
 *   ≥1280  sidebar (264, or the 76 rail) + secondary menu (260) + page
 *   ≥1024  the same with the rail always folded
 *   <1024  sidebar behind the menu button (a left drawer over a scrim, RS4);
 *          the secondary menu's own form comes in through `phoneNav`
 *   <640   phone (RS3, F25.1): no floating cards, the page sits on --dc-subtle
 *          with 16px margins and the top bar loses its strip
 *
 * Nothing here knows the product: the sidebar, top bar, menus and overlays
 * are passed in.
 */

import * as React from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, cn } from "@moa/ui";

import { DcOfflineBanner } from "../ui/offline-banner";
import { useMedia } from "../ui/use-client";
import { DC_MEDIA } from "../ui/breakpoints";
import { useDcPath } from "./path";

export interface DcSidebarSlot {
  rail: boolean;
  /** Fold / unfold (desktop only). */
  onToggle?: () => void;
  /** Close the drawer after a tap (phone only). */
  onNavigate?: () => void;
}

export function DcFrame({
  sidebar,
  topBar,
  secondary,
  phoneNav,
  flushTopBar,
  railByDefault,
  overlays,
  railWidth = 76,
  drawerClassName,
  className,
  drawerClose = true,
  drawerScrimClassName,
  children,
}: {
  sidebar: (slot: DcSidebarSlot) => React.ReactNode;
  topBar: (slot: { onMenu: () => void }) => React.ReactNode;
  /** A menu beside the page from lg up (the event menu). */
  secondary?: React.ReactNode;
  /** Above the page below lg: the secondary menu as switcher rows. */
  phoneNav?: React.ReactNode;
  /** The top bar sits flush on the card's top edge (inside an event, F1.x); otherwise inset (D1, E1). */
  flushTopBar?: boolean;
  /** Above 1280 the sidebar starts folded (inside an event, so the event menu has room: F1.3). */
  railByDefault?: boolean;
  /** Dialogs and hosts that live beside the frame (search, help, plan locks). */
  overlays?: React.ReactNode;
  /** The folded sidebar's width: clubs 76 (220:7837), admin 68 (RS2 "Admin Rail"). */
  railWidth?: number;
  /** The phone drawer's own frame (admin RS4: a floating 300px card). */
  drawerClassName?: string;
  /** The frame's own classes (admin RS3: the phone page on --dc-sunken). */
  className?: string;
  /** The drawer's own ✕ (default); off when the sidebar draws its own close (admin RS4). */
  drawerClose?: boolean;
  /** The drawer's scrim (admin RS4: Figma's ink at 50% in both themes). */
  drawerScrimClassName?: string;
  children: React.ReactNode;
}) {
  const pathname = useDcPath();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [railPref, setRailPref] = React.useState<boolean | null>(null);
  const wide = useMedia(DC_MEDIA.desktop);
  // Below 1280 the sidebar is always its rail; above, the app's default unless toggled.
  const rail = !wide || (railPref ?? Boolean(railByDefault));

  React.useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);

  const hasSecondary = secondary != null;

  return (
    // Figma's model (clubs and admin): the page scrolls as a document; the
    // sidebar is a fixed-height card that stays put, and the content card
    // ends 16px under its content (admin H1: 941 tall in a 1024 frame).
    <div className={cn("dc flex min-h-dvh items-start gap-4 sm:p-4", className)}>
      <aside className="sticky top-4 hidden h-[calc(100dvh-32px)] shrink-0 overflow-y-auto rounded-dc-3xl border border-dc-line bg-dc-bg transition-[width] duration-200 lg:block" style={{ width: rail ? railWidth : 264 }}>
        {sidebar({ rail, onToggle: () => setRailPref(!rail) })}
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" showClose={drawerClose} overlayClassName={drawerScrimClassName} className={cn("dc w-[280px] border-none bg-dc-bg p-0", drawerClassName)}>
          <SheetHeader className="sr-only">
            <SheetTitle>Menu</SheetTitle>
          </SheetHeader>
          {sidebar({ rail: false, onNavigate: () => setMobileOpen(false) })}
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col overflow-clip sm:rounded-dc-4xl sm:border sm:border-dc-line sm:bg-dc-bg">
        <div className={cn("shrink-0 max-sm:p-4 max-sm:pb-0", flushTopBar ? "sm:p-0" : "sm:p-4 sm:pb-0")}>{topBar({ onMenu: () => setMobileOpen(true) })}</div>
        <div className="flex flex-1">
          {hasSecondary ? <aside className="hidden w-[260px] shrink-0 overflow-y-auto border-r border-dc-line px-3.5 pt-5 pb-6 lg:block">{secondary}</aside> : null}
          <div className="min-w-0 flex-1">
            <div className={cn("mx-auto w-full max-w-[1200px] px-4 pt-4", hasSecondary ? "pb-8 sm:px-7 sm:pt-5" : "pb-12 sm:px-8 sm:pt-7")}>
              {phoneNav ? <div className="mb-4 flex flex-col gap-3 sm:mb-5 lg:hidden">{phoneNav}</div> : null}
              <DcOfflineBanner />
              <main>{children}</main>
            </div>
          </div>
        </div>
      </div>
      {overlays}
    </div>
  );
}

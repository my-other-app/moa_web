"use client";

/**
 * The redesigned admin's frame: @moa/dc's DcFrame with the admin's own
 * sidebar (264 / 68 rail at 1024, RS2 / a floating 300px drawer on a phone,
 * RS4), the top bar (crumbs, the ⌘K search slot, the bell slot, the theme
 * toggle), the account menu (S7) and today's ops banners (two-factor grace,
 * maintenance) in the top bar's slot (G60).
 *
 * Crumbs come from the nav (group › page); a page with its own trail sets
 * it with useAdminCrumbs().
 */

import * as React from "react";
import { useRouter } from "next/navigation";
import { BellIcon } from "lucide-react";
import type { SessionUser } from "@moa/auth";
import { initials, useLogout } from "@moa/app-kit";
import { DcIconButton } from "@moa/dc";
import { DcCrumbs, DcFrame, DcTopBar, useDcPath, type Crumb } from "@moa/dc/shell";

import { CommandPalette } from "@/components/command-palette";
import { OpsBanners } from "@/features/ops";
import { useUnreadCount } from "@/features/notifications";

import { V2, V2_PAGES, locate, type V2Group } from "../nav";
import { ROLE_NAME } from "../roles";
import { NoRoleYet } from "../ui/role-limit";
import { AccountMenu } from "./account-menu";
import { AdminSidebar } from "./admin-sidebar";
import { useAdminNav } from "./use-admin-nav";

const CrumbsContext = React.createContext<{ set: (c: Crumb[] | null) => void } | null>(null);

/** A page's own trail ("Money / Overview / Revenue"); the nav's group › page otherwise. */
export function useAdminCrumbs(crumbs: Crumb[] | null) {
  const ctx = React.useContext(CrumbsContext);
  const key = JSON.stringify(crumbs);
  React.useEffect(() => {
    ctx?.set(crumbs);
    return () => ctx?.set(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on the trail's content
  }, [ctx, key]);
}

/** Pages outside the nav, by path. */
const PAGE_NAMES: Record<string, string> = { [V2_PAGES.security]: "My security" };

export function navCrumbs(pathname: string, groups: V2Group[]): Crumb[] {
  if (PAGE_NAMES[pathname]) return [{ label: PAGE_NAMES[pathname]! }];
  const { group, item } = locate(pathname, groups);
  const g = groups.find((x) => x.id === group);
  if (!g) return [{ label: "Home", href: V2 }];
  const i = g.items.find((x) => x.id === item);
  return i ? [{ label: g.label }, { label: i.label }] : [{ label: g.label }];
}

/** The bell slot: unread alerts as a dot; opens the notifications page (NT1's panel comes in W3). */
function Bell() {
  const router = useRouter();
  const count = useUnreadCount().data?.unread ?? 0;
  return <DcIconButton icon={BellIcon} label={count > 0 ? `Notifications, ${count} unread` : "Notifications"} badge={count > 0} onClick={() => router.push("/notifications")} />;
}

export function AdminShell({ user, children }: { user: SessionUser; children: React.ReactNode }) {
  const router = useRouter();
  const pathname = useDcPath();
  const logout = useLogout();
  const { role, groups, counts, needsTotal } = useAdminNav();
  const [crumbs, setCrumbs] = React.useState<Crumb[] | null>(null);
  const crumbsCtx = React.useMemo(() => ({ set: setCrumbs }), []);
  const [searchOpen, setSearchOpen] = React.useState(false);

  const name = user.full_name || user.username;
  const shownRole = role ?? "viewer";

  async function signOut() {
    try {
      await logout.mutateAsync();
    } finally {
      router.replace(V2_PAGES.login);
      router.refresh();
    }
  }

  const account = (side: "top" | "right") => ({
    name,
    roleName: role ? ROLE_NAME[role] : "",
    initials: initials(name),
    onSignOut: signOut,
    signingOut: logout.isPending,
    menu: (trigger: React.ReactElement) => (
      <AccountMenu trigger={trigger} userId={user.id} name={name} role={shownRole} onSignOut={signOut} signingOut={logout.isPending} side={side} />
    ),
  });

  return (
    <CrumbsContext.Provider value={crumbsCtx}>
      <DcFrame
        railWidth={68}
        drawerClassName="top-3 bottom-3 left-2 h-auto w-[300px] rounded-dc-3xl border border-dc-line"
        sidebar={({ rail, onToggle, onNavigate }) => (
          <AdminSidebar groups={groups} counts={counts} needsTotal={needsTotal} account={account(rail ? "right" : "top")} rail={rail} onToggle={onToggle} onNavigate={onNavigate} />
        )}
        topBar={({ onMenu }) => (
          <DcTopBar
            crumbs={<DcCrumbs crumbs={crumbs ?? navCrumbs(pathname, groups)} />}
            onMenu={onMenu}
            onSearch={() => setSearchOpen(true)}
            searchPlaceholder="Search people, clubs, events, payments…"
            bell={<Bell />}
          />
        )}
        overlays={<CommandPalette open={searchOpen} onOpenChange={setSearchOpen} hideTrigger />}
      >
        <OpsBanners />
        {role === "none" ? <NoRoleYet /> : children}
      </DcFrame>
    </CrumbsContext.Provider>
  );
}

"use client";

/**
 * Figma "Admin Sidebar" (692:2361) and "Admin Rail" (RS2 727:23081).
 *
 * Full (264): brand + fold toggle, Home and the seven job groups as Nav
 * Items (44 high, gap 4), the open group's pages as Sub Nav Items (34 high,
 * gap 2, 6 under the last), a spacer, a 100px rule and the account row.
 * One group open at a time: the one the page belongs to, or the one last
 * clicked. "Needs you" carries the total of what waits; its pages carry
 * their own counts.
 *
 * Rail (68): the mark, then a 44px tile per group (24px icon, gap 6) and a
 * dot on "Needs you" when anything waits; the account's initials at the foot.
 */

import * as React from "react";
import Link from "next/link";
import { LogOutIcon, PanelLeftCloseIcon } from "lucide-react";
import { cn } from "@moa/ui";
import { DcIconButton } from "@moa/dc";
import { DcSubNavLink, useDcPath } from "@moa/dc/shell";

import { locate, target, type V2Group } from "../nav";
import type { NavGroupId } from "../roles";
import type { NeedsCounts } from "./use-admin-nav";

export interface SidebarAccount {
  name: string;
  roleName: string;
  initials: string;
  /** Wraps the account row (or the rail's initials) in the account menu's trigger. */
  menu: (trigger: React.ReactElement) => React.ReactNode;
  onSignOut: () => void;
  signingOut?: boolean;
}

function Mark() {
  return <span className="dc-title-m grid size-9 shrink-0 place-items-center rounded-dc-img border border-dc-accent-line bg-dc-accent text-dc-on-accent">M</span>;
}

function SmallAvatar({ text }: { text: string }) {
  return <span className="dc-caption grid size-6 shrink-0 place-items-center rounded-dc-lg border-[1.5px] border-dc-bg bg-dc-accent-soft text-dc-ink">{text}</span>;
}

function groupHref(g: V2Group): string {
  if (g.items.length === 0) return target({ href: g.href, legacy: g.legacy, built: g.built, id: g.id });
  return target(g.items[0]!);
}

/** One group row (Figma "Nav Item"): active only when it is the page itself (Home); a group with an open page stays plain. */
function GroupRow({ g, active, count, onClick }: { g: V2Group; active: boolean; count?: number; onClick: () => void }) {
  const Icon = g.icon;
  return (
    <Link
      href={groupHref(g)}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex h-11 w-full shrink-0 items-center gap-3 rounded-dc-lg py-1.5 pr-3 pl-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-dc-link",
        active ? "bg-dc-accent-soft" : "hover:bg-dc-sunken"
      )}
    >
      <span className={cn("grid size-8 shrink-0 place-items-center rounded-dc border", active ? "border-dc-accent-line bg-dc-accent text-dc-on-accent" : "border-transparent bg-dc-sunken text-dc-text group-hover:text-dc-ink")}>
        <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
      </span>
      <span className={cn("dc-body-medium min-w-0 flex-1 truncate text-left", active ? "text-dc-ink" : "text-dc-text")}>{g.label}</span>
      {count ? <span className="dc-mono text-dc-muted">{count}</span> : null}
      {active ? <span aria-hidden="true" className="absolute top-3 -left-3 h-5 w-[3px] rounded-dc-sm bg-dc-indicator" /> : null}
    </Link>
  );
}

export function AdminSidebar({
  groups,
  counts,
  needsTotal,
  account,
  rail,
  onToggle,
  onNavigate,
}: {
  groups: V2Group[];
  counts: NeedsCounts;
  needsTotal: number;
  account: SidebarAccount;
  rail: boolean;
  onToggle?: () => void;
  onNavigate?: () => void;
}) {
  const pathname = useDcPath();
  const here = locate(pathname, groups);
  const [picked, setPicked] = React.useState<NavGroupId | null>(null);
  // A new page settles the open group again.
  const [seenPath, setSeenPath] = React.useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    setPicked(null);
  }
  // RS4: in the phone drawer, a page without sub-items (Home) leaves Needs you open (O7: phone = Home + Needs you).
  const hereHasItems = (groups.find((g) => g.id === here.group)?.items.length ?? 0) > 0;
  const open = picked ?? (onNavigate && !hereHasItems ? "needs" : here.group);

  if (rail) {
    return (
      <nav aria-label="Main" className="flex h-full flex-col items-center gap-1.5 px-2.5 py-4">
        {onToggle ? (
          <button type="button" onClick={onToggle} aria-label="Expand menu" title="Expand menu" className="rounded-dc-lg focus-visible:outline-2 focus-visible:outline-dc-link">
            <SmallAvatar text="M" />
          </button>
        ) : (
          <SmallAvatar text="M" />
        )}
        <span className="h-2.5 w-px shrink-0" aria-hidden="true" />
        {groups.map((g) => {
          const Icon = g.icon;
          const on = here.group === g.id;
          return (
            <Link
              key={g.id}
              href={groupHref(g)}
              onClick={onNavigate}
              title={g.label}
              aria-current={on ? "page" : undefined}
              className={cn("relative grid size-11 shrink-0 place-items-center rounded-dc-img text-dc-text transition-colors focus-visible:outline-2 focus-visible:outline-dc-link", on ? "bg-dc-accent-soft text-dc-ink" : "hover:bg-dc-sunken hover:text-dc-ink")}
            >
              <Icon className="size-6" strokeWidth={2} aria-hidden="true" />
              <span className="sr-only">{g.label}</span>
              {g.id === "needs" && needsTotal > 0 ? <span aria-hidden="true" className="absolute top-2 left-[30px] size-2 rounded-full bg-dc-live" /> : null}
            </Link>
          );
        })}
        <span className="flex-1" aria-hidden="true" />
        {account.menu(
          <button type="button" aria-label={`${account.name}: account menu`} className="rounded-dc-lg focus-visible:outline-2 focus-visible:outline-dc-link">
            <SmallAvatar text={account.initials} />
          </button>
        )}
      </nav>
    );
  }

  return (
    <nav aria-label="Main" className="flex h-full flex-col gap-1 p-4">
      <div className="flex w-full items-center gap-2 pb-3">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <Mark />
          <span className="flex min-w-0 flex-col">
            <span className="dc-body-medium text-dc-ink">MyOtherApp</span>
            <span className="dc-eyebrow text-dc-muted">Admin</span>
          </span>
        </div>
        {onToggle ? <DcIconButton icon={PanelLeftCloseIcon} label="Collapse menu" tone="plain" onClick={onToggle} /> : onNavigate ? <DcIconButton icon={PanelLeftCloseIcon} label="Close menu" tone="plain" onClick={onNavigate} /> : null}
      </div>
      <div className="h-2 shrink-0" aria-hidden="true" />

      {groups.map((g) => {
        const isOpen = open === g.id && g.items.length > 0;
        const active = g.items.length === 0 && here.group === g.id;
        return (
          <React.Fragment key={g.id}>
            <GroupRow
              g={g}
              active={active}
              count={g.id === "needs" ? needsTotal : undefined}
              onClick={() => {
                setPicked(g.id);
                onNavigate?.();
              }}
            />
            {isOpen ? (
              <div className="flex w-full shrink-0 flex-col gap-0.5 pb-1.5">
                {g.items.map((i) => (
                  <span key={i.id} onClickCapture={onNavigate} className="contents">
                    <DcSubNavLink
                      item={{ href: target(i), label: i.label, icon: g.icon }}
                      pathname={here.item === i.id ? target(i) : pathname}
                      count={counts[i.id as keyof NeedsCounts] || undefined}
                    />
                  </span>
                ))}
              </div>
            ) : null}
          </React.Fragment>
        );
      })}

      <div className="flex-1" />
      <div className="h-px w-[100px] shrink-0 bg-dc-line" aria-hidden="true" />
      <div className="flex w-full items-center gap-2.5 p-2">
        {account.menu(
          <button type="button" aria-label={`${account.name}: account menu`} className="flex min-w-0 flex-1 items-center gap-2.5 rounded-dc-lg text-left focus-visible:outline-2 focus-visible:outline-dc-link">
            <span className="dc-small-medium grid size-8 shrink-0 place-items-center rounded-dc-xl border-2 border-dc-bg bg-dc-accent-soft text-dc-ink">{account.initials}</span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="dc-small-medium truncate text-dc-ink">{account.name}</span>
              <span className="dc-caption truncate text-dc-muted">{account.roleName}</span>
            </span>
          </button>
        )}
        <DcIconButton icon={LogOutIcon} label="Sign out" tone="plain" onClick={account.onSignOut} disabled={account.signingOut} />
      </div>
    </nav>
  );
}

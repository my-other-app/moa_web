"use client";

import * as React from "react";
import { LogOutIcon, PanelLeftCloseIcon, PanelLeftOpenIcon } from "lucide-react";
import { cn } from "@moa/ui";

import { DcAvatar, DcIconButton } from "../ui/primitives";
import { DcNavLink } from "./nav-item";
import type { DcNavGroup, DcNavItem } from "./nav";
import { useDcPath } from "./path";

export interface DcSidebarAccount {
  name: string;
  /** Under the name: "Owner · club account", "Support". */
  role: string;
  initials: string;
  onSignOut: () => void;
  signingOut?: boolean;
  /** The sign-out icon in the muted grey (the club's Figma sidebar); ink otherwise. */
  signOutMuted?: boolean;
}

/**
 * Figma "Club Sidebar" (and admin's twin): the brand, an optional switcher,
 * nav groups, a footer item (Settings) and the account row. `rail` folds it
 * to the 76px icon rail. Everything product-specific comes in as props.
 */
export function DcSidebar({
  product,
  switcher,
  groups,
  footer,
  account,
  rail,
  onToggle,
  onNavigate,
  dots,
  counts,
  highlight = true,
  label = "Main",
}: {
  /** The word under "MyOtherApp": "Clubs", "Admin". */
  product: string;
  /** Under the brand when unfolded: the club switcher. */
  switcher?: React.ReactNode;
  groups: DcNavGroup[];
  footer?: DcNavItem;
  account: DcSidebarAccount;
  rail: boolean;
  onToggle?: () => void;
  onNavigate?: () => void;
  /** hrefs that carry an attention dot. */
  dots?: ReadonlySet<string>;
  /** A count beside an item, by href (the club's Inbox: posts awaiting a reply, Figma D1). */
  counts?: Readonly<Record<string, number>>;
  /** False: no item is drawn as current (inside an event the event menu carries the place). */
  highlight?: boolean;
  label?: string;
}) {
  const pathname = useDcPath();
  return (
    <nav aria-label={label} className={cn("flex h-full flex-col gap-1", rail ? "items-center px-3.5 py-4" : "p-4")}>
      {/* brand (Figma: the rail puts the fold toggle under the mark, the full sidebar beside the name) */}
      <div className="flex w-full items-center gap-2 pb-3">
        <div className={cn("flex min-w-0 flex-1 items-center gap-2.5", rail && "justify-center")}>
          <span className="dc-title-m grid size-9 shrink-0 place-items-center rounded-dc-img border border-dc-accent-line bg-dc-accent text-dc-on-accent">M</span>
          {!rail ? (
            <span className="flex min-w-0 flex-col">
              <span className="dc-body-medium text-dc-ink">MyOtherApp</span>
              <span className="dc-eyebrow text-dc-muted">{product}</span>
            </span>
          ) : null}
        </div>
        {onToggle && !rail ? <DcIconButton icon={PanelLeftCloseIcon} label="Collapse menu" tone="plain" onClick={onToggle} className="hidden xl:grid" /> : null}
      </div>
      {onToggle && rail ? <DcIconButton icon={PanelLeftOpenIcon} label="Expand menu" tone="plain" onClick={onToggle} className="hidden xl:grid" /> : null}

      {!rail && switcher ? switcher : null}
      {!rail ? <div className="h-2" aria-hidden="true" /> : null}

      {groups.map((g, gi) => (
        <React.Fragment key={g.label ?? gi}>
          {gi > 0 ? rail ? <div className="h-px w-12 shrink-0 bg-dc-line" aria-hidden="true" /> : g.label ? <p className="dc-eyebrow w-full px-2.5 pt-3.5 pb-1.5 text-dc-muted">{g.label}</p> : null : null}
          {g.items.map((i) => (
            <DcNavLink key={i.href} item={i} pathname={pathname} rail={rail} highlight={highlight} onNavigate={onNavigate} dot={dots?.has(i.href)} count={counts?.[i.href]} />
          ))}
        </React.Fragment>
      ))}

      <div className="flex-1" />
      {footer ? (
        <>
          <div className="h-px w-[100px] shrink-0 bg-dc-line" aria-hidden="true" />
          <DcNavLink item={footer} pathname={pathname} rail={rail} bare={rail} highlight={highlight} onNavigate={onNavigate} />
        </>
      ) : null}

      {/* account */}
      <div className={cn("flex w-full items-center", rail ? "flex-col gap-1" : "gap-2.5 p-2")}>
        <DcAvatar text={account.initials} size={32} />
        {!rail ? (
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="dc-small-medium truncate text-dc-ink">{account.name}</span>
            <span className="dc-caption truncate text-dc-muted">{account.role}</span>
          </span>
        ) : null}
        <DcIconButton icon={LogOutIcon} label="Sign out" tone="plain" className={account.signOutMuted ? "text-dc-muted" : undefined} onClick={account.onSignOut} disabled={account.signingOut} />
      </div>
    </nav>
  );
}

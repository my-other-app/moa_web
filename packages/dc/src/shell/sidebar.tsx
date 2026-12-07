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
  label?: string;
}) {
  const pathname = useDcPath();
  return (
    <nav aria-label={label} className={cn("flex h-full flex-col gap-1 p-4", rail && "items-center px-4")}>
      {/* brand */}
      <div className={cn("flex w-full items-center gap-2 pb-3", rail && "flex-col")}>
        <div className={cn("flex min-w-0 flex-1 items-center gap-2.5", rail && "flex-none")}>
          <span className="dc-title-m grid size-9 shrink-0 place-items-center rounded-dc-img border border-dc-accent-line bg-dc-accent text-dc-on-accent">M</span>
          {!rail ? (
            <span className="flex min-w-0 flex-col">
              <span className="dc-body-medium text-dc-ink">MyOtherApp</span>
              <span className="dc-eyebrow text-dc-muted">{product}</span>
            </span>
          ) : null}
        </div>
        {onToggle ? <DcIconButton icon={rail ? PanelLeftOpenIcon : PanelLeftCloseIcon} label={rail ? "Expand menu" : "Collapse menu"} tone="plain" onClick={onToggle} className="hidden xl:grid" /> : null}
      </div>

      {!rail && switcher ? switcher : null}
      <div className="h-2" aria-hidden="true" />

      {groups.map((g, gi) => (
        <React.Fragment key={g.label ?? gi}>
          {gi > 0 ? rail ? <div className="my-2 h-px w-10 bg-dc-line" aria-hidden="true" /> : g.label ? <p className="dc-eyebrow w-full px-2.5 pt-3.5 pb-1.5 text-dc-muted">{g.label}</p> : null : null}
          {g.items.map((i) => (
            <DcNavLink key={i.href} item={i} pathname={pathname} rail={rail} onNavigate={onNavigate} dot={dots?.has(i.href)} />
          ))}
        </React.Fragment>
      ))}

      <div className="flex-1" />
      {footer ? (
        <>
          <div className={cn("h-px bg-dc-line", rail ? "my-2 w-10" : "w-[100px]")} aria-hidden="true" />
          <DcNavLink item={footer} pathname={pathname} rail={rail} onNavigate={onNavigate} />
        </>
      ) : null}

      {/* account */}
      <div className={cn("flex w-full items-center gap-2.5 p-2", rail && "flex-col p-0 pt-2")}>
        <DcAvatar text={account.initials} size={32} />
        {!rail ? (
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="dc-small-medium truncate text-dc-ink">{account.name}</span>
            <span className="dc-caption truncate text-dc-muted">{account.role}</span>
          </span>
        ) : null}
        <DcIconButton icon={LogOutIcon} label="Sign out" tone="plain" onClick={account.onSignOut} disabled={account.signingOut} />
      </div>
    </nav>
  );
}

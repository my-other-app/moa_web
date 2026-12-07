"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "@moa/ui";

import { isActive, type DcNavItem } from "./nav";

/**
 * Figma "Nav Item": a 32px icon tile and a label. `rail` hides the label
 * (the folded sidebar). A section whose sub-page is open stays plain: the
 * sub-item carries the marker (Figma F8/F12).
 */
export function DcNavLink({
  item,
  pathname,
  rail,
  count,
  dot,
  bare,
  highlight = true,
  onNavigate,
}: {
  item: DcNavItem;
  pathname: string;
  rail?: boolean;
  count?: number;
  /** A small attention dot on the icon (admin's "Needs you" on the rail). */
  dot?: boolean;
  /** No tile behind the icon: the folded rail's Settings (Figma 220:7837). */
  bare?: boolean;
  /** False: never drawn as the current page (the rail inside an event). */
  highlight?: boolean;
  onNavigate?: () => void;
}) {
  const active = highlight && isActive(pathname, item) && !(item.children && !rail && item.children.some((c) => isActive(pathname, c)));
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
        rail && "w-12 justify-center p-0"
      )}
    >
      <span
        className={cn(
          "relative grid size-8 shrink-0 place-items-center rounded-dc border",
          active ? "border-dc-accent-line bg-dc-accent text-dc-on-accent" : cn("border-transparent text-dc-text group-hover:text-dc-ink", !bare && "bg-dc-sunken")
        )}
      >
        <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
        {dot ? <span aria-hidden="true" className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-dc-live ring-2 ring-dc-bg" /> : null}
      </span>
      <span className={cn("dc-body-medium min-w-0 flex-1 truncate text-left", active ? "text-dc-ink" : "text-dc-text", rail && "sr-only")}>{item.label}</span>
      {count && !rail ? <span className="dc-mono text-dc-muted">{count}</span> : null}
      {active ? <span aria-hidden="true" className={cn("absolute top-3 h-5 w-[3px] rounded-dc-sm bg-dc-indicator", rail ? "-left-3.5" : "-left-3")} /> : null}
    </Link>
  );
}

/** Figma "Sub Nav Item": a 34px row under an open section, the marker at x 30. */
export function DcSubNavLink({ item, pathname, count }: { item: DcNavItem; pathname: string; count?: number }) {
  const on = isActive(pathname, item);
  return (
    <Link
      href={item.href}
      aria-current={on ? "page" : undefined}
      className={cn(
        "relative flex h-[34px] items-center gap-2 rounded-dc-img pr-3 pl-12 transition-colors",
        on ? "dc-small-medium bg-dc-accent-soft text-dc-ink" : "dc-small text-dc-text hover:bg-dc-sunken hover:text-dc-ink"
      )}
    >
      {on ? <span aria-hidden="true" className="absolute top-[9px] left-[30px] h-4 w-0.5 rounded-dc-sm bg-dc-indicator" /> : null}
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      {count ? <span className="dc-mono text-dc-muted">{count}</span> : null}
    </Link>
  );
}

"use client";

import * as React from "react";
import Link from "next/link";
import { MenuIcon, MoonIcon, SearchIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@moa/ui";

import { DcIconButton } from "../ui/primitives";
import { useIsClient } from "../ui/use-client";

export interface Crumb {
  label: string;
  href?: string;
}

/** Light ↔ dark, instantly (Figma MO1: no fade). */
export function DcThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const client = useIsClient();
  const dark = client && resolvedTheme === "dark";
  return (
    <DcIconButton
      icon={dark ? SunIcon : MoonIcon}
      label={dark ? "Switch to light" : "Switch to dark"}
      tone="sunken"
      // Figma Theme Toggle (134:110) draws the moon and the sun as solid glyphs.
      className={dark ? "text-dc-accent [&_svg]:fill-current" : "[&_svg]:fill-current"}
      onClick={() => setTheme(dark ? "light" : "dark")}
    />
  );
}

/**
 * The breadcrumb: earlier crumbs link, the last is the page. `renderCrumb`
 * lets an app swap one crumb for its own control (the clubs' event jump).
 */
export function DcCrumbs({ crumbs, renderCrumb }: { crumbs: Crumb[]; renderCrumb?: (c: Crumb, i: number) => React.ReactNode | undefined }) {
  return (
    <ol className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
      {crumbs.map((c, i) => (
        // On a phone only the page's own name shows (Figma RS3: "Home").
        <li key={`${c.label}-${i}`} className={cn("flex min-w-0 items-center gap-2", i < crumbs.length - 1 && "max-sm:hidden")}>
          {i > 0 ? (
            <span className="dc-body text-dc-muted max-sm:hidden" aria-hidden="true">
              /
            </span>
          ) : null}
          {renderCrumb?.(c, i) ??
            (c.href && i < crumbs.length - 1 ? (
              <Link href={c.href} className="dc-body truncate text-dc-text hover:text-dc-ink">
                {c.label}
              </Link>
            ) : (
              <span className="dc-body-medium truncate text-dc-ink" aria-current={i === crumbs.length - 1 ? "page" : undefined}>
                {c.label}
              </span>
            ))}
        </li>
      ))}
    </ol>
  );
}

/**
 * Figma "Top Bar": a 56px sunken strip. Left: the menu button (below lg)
 * and the breadcrumb. Right: the search trigger, the app's own actions,
 * the bell and the theme toggle.
 */
export function DcTopBar({
  crumbs,
  onMenu,
  onSearch,
  searchPlaceholder = "Search",
  actions,
  bell,
  phone,
  className,
}: {
  crumbs: React.ReactNode;
  onMenu: () => void;
  onSearch?: () => void;
  searchPlaceholder?: string;
  /** Between search and the bell: "New event". */
  actions?: React.ReactNode;
  bell?: React.ReactNode;
  /** Replaces the whole bar below 640 (the clubs' event pages: "‹ Events" + Menu, Figma F25.1). */
  phone?: React.ReactNode;
  className?: string;
}) {
  return (
    <>
      {phone ? <div className="flex h-9 items-center gap-2 sm:hidden">{phone}</div> : null}
      {/* Below 640 the bar loses its strip (Figma RS3): menu, page name, search and the bell on the page. */}
      <div
        className={cn(
          "flex shrink-0 items-center gap-2.5 sm:h-14 sm:rounded-dc-xl sm:bg-dc-sunken sm:py-2.5 sm:pr-2.5 sm:pl-5 max-sm:h-9 max-sm:gap-2",
          phone && "max-sm:hidden",
          className
        )}
      >
      <DcIconButton icon={MenuIcon} label="Open menu" onClick={onMenu} className="lg:hidden" />
      {crumbs}
      {onSearch ? (
        <>
          <button
            type="button"
            onClick={onSearch}
            className="hidden h-9 w-[300px] shrink-0 items-center gap-2 rounded-dc-2xl border border-dc-line bg-dc-sunken px-3 text-left hover:border-dc-line-hover md:flex"
          >
            <SearchIcon className="size-4 text-dc-muted" strokeWidth={1.75} aria-hidden="true" />
            <span className="dc-body min-w-0 flex-1 truncate text-dc-muted">{searchPlaceholder}</span>
            <kbd className="dc-mono inline-flex h-5 w-[29px] shrink-0 items-center justify-center rounded-dc-xs border border-dc-line bg-dc-bg text-dc-muted">⌘K</kbd>
          </button>
          <DcIconButton icon={SearchIcon} label="Search" onClick={onSearch} className="md:hidden" />
        </>
      ) : null}
      {actions}
      {bell}
      <span className="contents max-sm:hidden">
        <DcThemeToggle />
      </span>
      </div>
    </>
  );
}

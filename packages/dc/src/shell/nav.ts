import type { LucideIcon } from "lucide-react";

/** One sidebar or menu entry (Figma "Nav Item"). */
export interface DcNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Match the path exactly rather than as a prefix. */
  exact?: boolean;
  /** Sub-pages (Figma "Sub Nav Item"), shown under the section while it is open. */
  children?: DcNavItem[];
}

/** A labelled run of items in the sidebar: no label = no eyebrow (the top group). */
export interface DcNavGroup {
  label?: string;
  items: DcNavItem[];
}

export function isActive(pathname: string, item: DcNavItem): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

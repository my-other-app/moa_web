"use client";

/**
 * Notifications in the top bar (Figma "Top Bar" → notifications; F30.1).
 * Same alerts as the current bell, grouped by event, in the redesign’s button: a 36px outlined
 * square with a red dot while anything is unread.
 */

import * as React from "react";
import Link from "next/link";
import { BellIcon, CheckCheckIcon } from "lucide-react";
import { cn, Popover, PopoverContent, PopoverTrigger } from "@moa/ui";

import { actionLabel, ago, alertLink, useClubAlerts, useMarkClubAlertsRead, type ClubAlert } from "@/features/club-alerts";

import { DcIconButton } from "../ui/primitives";

export function DcBell() {
  const [open, setOpen] = React.useState(false);
  const alerts = useClubAlerts();
  const mark = useMarkClubAlertsRead();
  const items = alerts.data?.items ?? [];
  const unread = alerts.data?.unread ?? 0;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <DcIconButton icon={BellIcon} label={unread ? `Notifications: ${unread} unread` : "Notifications"} badge={unread > 0} />
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="dc w-[min(380px,calc(100vw-24px))] rounded-dc-xl border border-dc-line bg-dc-bg p-0 text-dc-ink">
        <div className="flex items-center justify-between gap-2 border-b border-dc-line px-4 py-3">
          <span className="dc-title-m">Notifications</span>
          {unread > 0 ? (
            <button type="button" className="dc-small-medium flex items-center gap-1 text-dc-link hover:underline" disabled={mark.isPending} onClick={() => mark.mutate(undefined)}>
              <CheckCheckIcon className="size-3.5" aria-hidden="true" /> Mark all read
            </button>
          ) : null}
        </div>
        {items.length === 0 ? (
          <p className="dc-small px-4 py-6 text-center text-dc-muted">Nothing needs you right now.</p>
        ) : (
          <div className="max-h-[440px] overflow-y-auto">
            {groups(items).map(([group, list]) => (
              <section key={group}>
                <p className="dc-eyebrow px-4 pt-3 pb-1.5 text-dc-muted">{group}</p>
                <ul>
                  {list.map((a) => {
                    const href = alertLink(a);
                    const action = href ? actionLabel(a) : null;
                    return (
                      <li key={a.id} className={cn("flex items-start gap-2.5 px-4 py-2.5", a.read ? "" : "bg-dc-accent-soft")}>
                        <span aria-hidden="true" className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", a.read ? "bg-transparent" : "bg-dc-live")} />
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span className="dc-small-medium text-dc-ink">{a.title}</span>
                          {a.body ? <span className="dc-caption text-dc-text">{a.body}</span> : null}
                          {href && action ? (
                            <Link href={href} onClick={() => setOpen(false)} className="dc-caption w-fit text-dc-link hover:underline">
                              {action} →
                            </Link>
                          ) : null}
                        </span>
                        <span className="dc-caption shrink-0 rounded-full border border-dc-line bg-dc-bg px-2 py-0.5 text-dc-text">{ago(a.created_at)}</span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}
        <p className="dc-caption border-t border-dc-line px-4 py-3 text-dc-muted">Only things that need you show up here.</p>
      </PopoverContent>
    </Popover>
  );
}

/** Grouped by the event an alert is about (its data names it), the club's own last; newest first within each. */
function groups(items: ClubAlert[]): [string, ClubAlert[]][] {
  const by = new Map<string, ClubAlert[]>();
  for (const a of items) {
    const name = typeof a.data.event_name === "string" && a.data.event_name ? a.data.event_name : "Club";
    by.set(name, [...(by.get(name) ?? []), a]);
  }
  return [...by.entries()].sort(([a], [b]) => (a === "Club" ? 1 : b === "Club" ? -1 : 0));
}

"use client";

/**
 * Notifications in the top bar (Figma "Top Bar" → notifications; F30.1).
 * Same alerts as the current bell, in the redesign's button: a 36px outlined
 * square with a red dot while anything is unread.
 */

import * as React from "react";
import Link from "next/link";
import { BellIcon, CheckCheckIcon } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@moa/ui";

import { actionLabel, ago, alertLink, useClubAlerts, useMarkClubAlertsRead } from "@/features/club-alerts";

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
          <p className="dc-small px-4 py-6 text-center text-dc-muted">Only things that need you show up here.</p>
        ) : (
          <ul className="max-h-[420px] divide-y divide-dc-line overflow-y-auto">
            {items.map((a) => {
              const href = alertLink(a);
              const action = href ? actionLabel(a) : null;
              return (
                <li key={a.id} className="flex flex-col gap-1 px-4 py-3">
                  <span className="dc-small-medium text-dc-ink">{a.title}</span>
                  {a.body ? <span className="dc-caption text-dc-text">{a.body}</span> : null}
                  <span className="dc-caption flex items-center gap-2 text-dc-muted">
                    {ago(a.created_at)}
                    {href && action ? (
                      <Link href={href} onClick={() => setOpen(false)} className="dc-small-medium text-dc-link hover:underline">
                        {action} →
                      </Link>
                    ) : null}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}

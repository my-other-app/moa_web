"use client";

/**
 * NT1 Bell panel (718:18746): Unread / All, kind chips, Mark all read, each
 * alert with its one action, "See all" → NT2. On backend batch 3's own bell
 * (`/admin/my-alerts`, waits on deploy) the read state is this admin's; on
 * an older server it reads the shared `/admin/alerts` as today. Motion per
 * MO1: fade + drop 4 px, 140 ms (the popover's own).
 */

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BellIcon } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger, cn } from "@moa/ui";
import { DcButton, DcChip, DcIconButton } from "@moa/dc";

import { alertLabel, kindLabel } from "@/features/notifications/schemas";
import { alertAction, alertHref, useAlertActions, useBellPanel, useBellUnread, type BellAlert } from "../data/alerts";
import { whenLabel } from "../pages/support-list";
import { SectionError, SectionLoading } from "../ui/section";

/** The kinds offered as chips in the panel (the commonest), "All kinds" first. */
export const PANEL_KINDS = ["owner_asked", "club_applied", "content_reported", "payment_disputed", "job_dead"] as const;

export function AlertRow({ n, onOpen, onRead, compact }: { n: BellAlert; onOpen: (href: string | null) => void; onRead: () => void; compact?: boolean }) {
  const href = alertHref(n);
  return (
    <li className={cn("flex gap-3 border-t border-dc-line px-4 py-3 first:border-t-0", !n.read && "bg-dc-accent-soft/40")}>
      <span aria-hidden="true" className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-dc-live")} />
      <div className="min-w-0 flex-1">
        <p className="dc-small-medium text-dc-ink">{n.kind === "owner_asked" ? `Asked: ${n.title}` : n.title || alertLabel(n)}</p>
        {n.body ? <p className={cn("dc-caption text-dc-text", compact && "line-clamp-2")}>{n.body}</p> : null}
        <p className="dc-caption text-dc-muted">
          {kindLabel(n.kind)}
          {n.club ? ` · ${n.club.name}` : ""} · {whenLabel(n.created_at)}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        {href ? (
          <DcButton size="sm" tone="ghost" onClick={() => onOpen(href)}>
            {alertAction(n.kind)}
          </DcButton>
        ) : null}
        {!n.read ? (
          <button type="button" onClick={onRead} className="dc-caption text-dc-muted hover:text-dc-ink hover:underline">
            Mark read
          </button>
        ) : null}
      </div>
    </li>
  );
}

export function BellPanel() {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [unreadOnly, setUnreadOnly] = React.useState(true);
  const [kind, setKind] = React.useState<string | undefined>(undefined);
  const unread = useBellUnread().data ?? 0;
  const list = useBellPanel(unreadOnly, kind, open);
  const actions = useAlertActions(list.data?.mode);
  const items = list.data?.items ?? [];

  function go(href: string | null, n?: BellAlert) {
    if (n && !n.read) actions.read.mutate(n.id);
    setOpen(false);
    if (href) router.push(href);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <DcIconButton icon={BellIcon} label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"} badge={unread > 0} />
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="dc w-[min(420px,calc(100vw-24px))] overflow-hidden rounded-dc-xl border border-dc-line bg-dc-bg p-0">
        <div className="flex items-center gap-2 px-4 pt-3">
          <p className="dc-small-medium flex-1 text-dc-ink">Notifications{unread ? ` · ${unread} unread` : ""}</p>
          <button type="button" disabled={unread === 0 || actions.readAll.isPending} onClick={() => actions.readAll.mutate(kind)} className="dc-caption text-dc-muted hover:text-dc-ink hover:underline disabled:opacity-45">
            Mark all read
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5 px-4 py-2">
          <DcChip on={unreadOnly} label="Unread" onClick={() => setUnreadOnly(true)} />
          <DcChip on={!unreadOnly} label="All" onClick={() => setUnreadOnly(false)} />
          <span className="mx-1 w-px bg-dc-line" aria-hidden="true" />
          <DcChip on={!kind} label="All kinds" onClick={() => setKind(undefined)} />
          {PANEL_KINDS.map((k) => (
            <DcChip key={k} on={kind === k} label={kindLabel(k)} onClick={() => setKind(k)} />
          ))}
        </div>
        <div className="max-h-[420px] overflow-y-auto border-t border-dc-line">
          {list.isError ? (
            <SectionError what="Notifications" error={list.error} onRetry={() => void list.refetch()} retrying={list.isFetching} />
          ) : !list.data ? (
            <SectionLoading rows={3} />
          ) : items.length === 0 ? (
            <p className="dc-small px-4 py-6 text-center text-dc-muted">{unreadOnly ? "You’re all caught up." : "Nothing here yet."}</p>
          ) : (
            <ul>
              {items.map((n) => (
                <AlertRow key={n.id} n={n} compact onOpen={(h) => go(h, n)} onRead={() => actions.read.mutate(n.id)} />
              ))}
            </ul>
          )}
        </div>
        <div className="flex items-center justify-between border-t border-dc-line px-4 py-2.5">
          <span className="dc-caption text-dc-muted">{list.data?.mode === "shared" ? "Read state is shared by every admin on this server." : "Only changes your own bell."}</span>
          <Link href="/v2/notifications" onClick={() => setOpen(false)} className="dc-small-medium text-dc-ink hover:underline">
            See all
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}

"use client";

/**
 * NT1 Bell panel (718:18746): "N new", Mark all read, Unread / All with
 * counts, the newest alerts (a row opens its page and is marked read),
 * "N more unread" and "See all notifications" → NT2 (where the kind filter
 * and each row's action live). On backend batch 3's own bell
 * (`/admin/my-alerts`, waits on deploy) the read state is this admin's; on
 * an older server it reads the shared `/admin/alerts` as today. Motion per
 * MO1: fade + drop 4 px, 140 ms (the popover's own).
 */

import * as React from "react";
import { useRouter } from "next/navigation";
import { BellIcon } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger, cn } from "@moa/ui";
import { DcButton, DcChip, DcIconButton, DcTag, type TagTone } from "@moa/dc";

import { alertLabel, kindLabel, kindTone, type KindTone } from "@/features/notifications/schemas";
import { alertAction, alertHref, dayGroup, useAlertActions, useBellPanel, useBellUnread, type BellAlert } from "../data/alerts";
import { SectionError, SectionLoading } from "../ui/section";

/** Figma's short tag per kind (NT1/NT2): its word and tone; others fall back to today's label and colour. */
const TAGS: Record<string, { label: string; tone: TagTone }> = {
  owner_asked: { label: "Asked of you", tone: "brand" },
  payment_disputed: { label: "Dispute", tone: "bad" },
  job_stuck: { label: "Job stuck", tone: "warn" },
  job_dead: { label: "Job failed", tone: "bad" },
  content_reported: { label: "Reported", tone: "warn" },
  club_applied: { label: "Club applied", tone: "info" },
  payment_failed: { label: "Charge failed", tone: "bad" },
  payment_received: { label: "Payment", tone: "good" },
  daily_takings: { label: "Payment", tone: "good" },
  webhook_failing: { label: "Webhook", tone: "warn" },
  club_domain_active: { label: "Domain live", tone: "good" },
  payment_gateway_connected: { label: "Gateway", tone: "neutral" },
  payment_gateway_disconnected: { label: "Gateway", tone: "neutral" },
  payment_gateway_failed: { label: "Gateway", tone: "bad" },
};
const TONE: Record<KindTone, TagTone> = { failure: "bad", grace: "warn", application: "info", money: "good", change: "neutral", ended: "neutral" };

/** An alert's tag (exported for tests). */
export function alertTag(kind: string): { label: string; tone: TagTone } {
  return TAGS[kind] ?? { label: kindLabel(kind), tone: TONE[kindTone(kind)] };
}

/** "9:52" / "23:59" by India time (NT1/NT2 rows); a day before today adds its day in the bell (exported for tests). */
export function alertTime(iso: string, withDay: boolean, now = new Date()): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit", hourCycle: "h23" }).formatToParts(d).map((p) => [p.type, p.value]));
  const time = `${Number(parts.hour)}:${parts.minute}`;
  const day = dayGroup(iso, now);
  return withDay && day !== "Today" ? `${day}, ${time}` : time;
}

/**
 * One alert (Figma's "notification" row, NT1 in the bell, NT2 on the page): the unread dot,
 * the kind's tag with the time, the title and the line under it. The bell's row opens on
 * click (and is marked read); the page's row has Figma's one action on the right.
 */
export function AlertRow({ n, onOpen, page }: { n: BellAlert; onOpen: (href: string | null) => void; page?: boolean }) {
  const href = alertHref(n);
  const tag = alertTag(n.kind);
  const inner = (
    <>
      <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-[var(--chart-data)]")} />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex items-center gap-2">
          <DcTag tone={tag.tone} dot={false}>
            {tag.label}
          </DcTag>
          <span className="flex-1" />
          <span className="dc-caption shrink-0 text-dc-muted">{alertTime(n.created_at, !page)}</span>
        </span>
        <span className="text-[13px] leading-[18px] font-medium text-dc-ink">{n.kind === "owner_asked" ? `Asked: ${n.title}` : n.title || alertLabel(n)}</span>
        {n.body ? <span className={cn("dc-caption text-dc-text", !page && "line-clamp-2")}>{n.body}</span> : null}
      </span>
      <span className="sr-only">{n.read ? "" : "Unread. "}</span>
    </>
  );
  if (!page) {
    return (
      <li className="border-t border-dc-line">
        <button type="button" onClick={() => onOpen(href)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-dc-subtle focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-dc-link">
          {inner}
        </button>
      </li>
    );
  }
  return (
    <li className="flex items-center gap-3 border-t border-dc-line px-5 py-3">
      {inner}
      {href ? (
        <DcButton size="sm" onClick={() => onOpen(href)}>
          {alertAction(n.kind)}
        </DcButton>
      ) : null}
    </li>
  );
}

export function BellPanel() {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [unreadOnly, setUnreadOnly] = React.useState(true);
  const unread = useBellUnread().data ?? 0;
  const list = useBellPanel(unreadOnly, undefined, open);
  const actions = useAlertActions(list.data?.mode);
  const items = list.data?.items ?? [];
  const total = list.data?.total ?? null;
  const shownUnread = items.filter((n) => !n.read).length;
  const more = unread - shownUnread;

  function go(href: string | null, n: BellAlert) {
    if (!n.read) actions.read.mutate(n.id);
    setOpen(false);
    if (href) router.push(href);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <DcIconButton icon={BellIcon} label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"} badge={unread > 0} />
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="dc flex w-[min(420px,calc(100vw-24px))] flex-col overflow-hidden rounded-[14px] border border-dc-line !bg-dc-bg p-0 text-dc-ink shadow-[0_12px_36px_rgb(0_0_0/0.16)]">
        <div className="flex items-center gap-2 px-4 py-3">
          <p className="text-[14px] leading-5 font-medium text-dc-ink">Notifications</p>
          {unread > 0 ? (
            <DcTag tone="brand" dot={false}>
              {unread.toLocaleString("en-IN")} new
            </DcTag>
          ) : null}
          <span className="flex-1" />
          <DcButton size="sm" tone="ghost" disabled={unread === 0 || actions.readAll.isPending} onClick={() => actions.readAll.mutate(undefined)}>
            Mark all read
          </DcButton>
        </div>
        <div className="flex gap-2 px-4 pb-3">
          <DcChip on={unreadOnly} label="Unread" count={unread.toLocaleString("en-IN")} onClick={() => setUnreadOnly(true)} />
          <DcChip on={!unreadOnly} label="All" count={total != null ? total.toLocaleString("en-IN") : undefined} onClick={() => setUnreadOnly(false)} />
        </div>
        <div className="max-h-[min(480px,calc(100dvh-240px))] overflow-y-auto">
          {list.isError ? (
            <SectionError what="Notifications" error={list.error} onRetry={() => void list.refetch()} retrying={list.isFetching} />
          ) : !list.data ? (
            <SectionLoading rows={3} />
          ) : items.length === 0 ? (
            <p className="dc-small border-t border-dc-line px-4 py-6 text-center text-dc-muted">{unreadOnly ? "You’re all caught up." : "Nothing here yet."}</p>
          ) : (
            <ul>
              {items.map((n) => (
                <AlertRow key={n.id} n={n} onOpen={(h) => go(h, n)} />
              ))}
            </ul>
          )}
        </div>
        <div className="flex items-center gap-2 border-t border-dc-line bg-dc-sunken px-4 py-2.5">
          <span className="dc-caption min-w-0 flex-1 text-dc-text">
            {list.data?.mode === "shared" ? "Read state is shared by every admin on this server." : more > 0 ? `${more.toLocaleString("en-IN")} more unread` : ""}
          </span>
          <DcButton
            size="sm"
            tone="ghost"
            onClick={() => {
              setOpen(false);
              router.push("/v2/notifications");
            }}
          >
            See all notifications
          </DcButton>
        </div>
      </PopoverContent>
    </Popover>
  );
}

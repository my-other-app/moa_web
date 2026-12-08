"use client";

/**
 * N4 WhatsApp (704:7565) on /admin/whatsapp/inbox: Waiting (unread) / All
 * chats, search by name or number, club, server paging (30 a page), the
 * chat list and the reader side by side. The reader is today's thread (the
 * 24-hour window note, free text inside it, approved templates outside it,
 * marking read), already wired and tested. Owners and Support only.
 *
 * Batch 6 D10 (waits on deploy): the "Wrote STOP" view (`opted_out=true`)
 * with when they wrote it; an older server ignores the filter, so the view
 * keeps only the page's opted-out chats and says it can't filter yet.
 * Waits on backend: Any event picker
 * (the server takes event_id; no event picker for it yet), Turn into a case
 * (thread → case, batch 3), "also case #…" on the header.
 */

import * as React from "react";
import { LockIcon, ServerOffIcon } from "lucide-react";
import { DcEmptyState, DcPanel, DcSearchField, DcTag } from "@moa/dc";
import { cn } from "@moa/ui";

import { ClubPicker } from "@/components/club-picker";
import { WhatsAppThread, useMayReadWhatsApp, useWhatsAppUnread, windowLeft, type Conversation } from "@/features/platform-whatsapp";
import { useConversations } from "@/features/platform-whatsapp/queries";
import { ViewChips } from "../ui/list-screen";
import { AdminPageHeader } from "../ui/page-header";
import { SectionError, SectionLoading } from "../ui/section";
import { ListEmpty, ListPager } from "../ui/table";
import { whenLabel } from "./support-list";
import { shortDay } from "../data/batch6";

const PAGE = 30;

/** "+91 98••• ••432": a number shown without its middle (exported for tests). */
export function maskPhone(phone: string | null | undefined): string {
  if (!phone) return "";
  const d = phone.replace(/\s+/g, "");
  const m = /^(\+\d{2})(\d{2})\d+(\d{3})$/.exec(d);
  return m ? `${m[1]} ${m[2]}••• ••${m[3]}` : phone;
}

/** The STOP view got every chat back: the server ignored `opted_out` (exported for tests). */
export function stopFilterIgnored(view: string, rows: readonly Pick<Conversation, "opted_out">[]): boolean {
  return view === "stop" && rows.some((c) => !c.opted_out);
}

/** "Wrote STOP 7 Dec" (batch 6), else today's "Unsubscribed" (exported for tests). */
export function stopTag(at: string | null | undefined): string {
  const day = shortDay(at);
  return day ? `Wrote STOP ${day}` : "Unsubscribed";
}

function Row({ c, active, onPick, now }: { c: Conversation; active: boolean; onPick: () => void; now: Date }) {
  const left = c.can_send.text ? windowLeft(c.can_send.window_expires_at, now) : null;
  return (
    <li>
      <button type="button" onClick={onPick} aria-current={active || undefined} className={cn("flex w-full flex-col gap-1.5 border-t border-dc-line px-4 py-3 text-left hover:bg-dc-subtle", active && "bg-dc-sunken")}>
        <span className="flex items-center gap-2">
          <span className={cn("dc-small-medium min-w-0 flex-1 truncate text-dc-ink", c.unread_count > 0 && "font-semibold")}>{c.name && c.name !== "WhatsApp user" ? c.name : maskPhone(c.phone)}</span>
          <span className="dc-caption text-dc-muted">{whenLabel(c.last_message_at, now)}</span>
        </span>
        {c.last_preview ? <span className="dc-small truncate text-dc-text">{c.last_direction === "in" ? `“${c.last_preview}”` : c.last_preview}</span> : null}
        <span className="flex flex-wrap gap-1.5">
          {c.about.event_name || c.about.club_name ? <DcTag tone="neutral" dot={false}>{c.about.event_name ?? c.about.club_name}</DcTag> : null}
          {c.opted_out ? <DcTag tone="bad">{stopTag(c.opted_out_at)}</DcTag> : left ? <DcTag tone="info">{left}</DcTag> : null}
          {c.unread_count > 0 ? <DcTag tone="warn">{c.unread_count} new</DcTag> : null}
        </span>
      </button>
    </li>
  );
}

export function WhatsApp() {
  const may = useMayReadWhatsApp();
  const unread = useWhatsAppUnread(may === true);
  const [view, setView] = React.useState<"waiting" | "all" | "stop">("waiting");
  const [search, setSearch] = React.useState("");
  const [club, setClub] = React.useState<{ id: number; name: string } | null>(null);
  const [page, setPage] = React.useState(1);
  const [open, setOpen] = React.useState<number | null>(null);
  const [now] = React.useState(() => new Date());
  const list = useConversations({ unread: view === "waiting", opted_out: view === "stop", q: search, club_id: club?.id ?? null, page });
  const all = list.data?.items ?? [];
  /* An older server ignores opted_out=true and sends every chat: keep the STOP ones, and say so. */
  const ignored = stopFilterIgnored(view, all);
  const rows = ignored ? all.filter((c) => c.opted_out) : all;
  const total = list.data?.total ?? 0;
  const reset = () => {
    setPage(1);
    setOpen(null);
  };

  if (may === false) return <div><DcEmptyState icon={LockIcon} title="WhatsApp is for owners and support" body="Chats on the platform number are read and answered by admins with the owner or support role." /></div>;
  if (unread.data === null) return <div><DcEmptyState icon={ServerOffIcon} title="WhatsApp isn’t on this server yet" body="The platform number’s inbox arrives with a newer version of the API." /></div>;
  const waiting = unread.data?.unread_conversations;

  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader title="WhatsApp" subtitle={`Platform number${waiting != null ? ` · ${waiting} chat${waiting === 1 ? "" : "s"} waiting` : ""} · automatic messages show here too`} />
      <ViewChips views={[{ id: "waiting", label: "Waiting", count: waiting ?? null }, { id: "all", label: "All chats" }, { id: "stop", label: "Wrote STOP" }]} value={view} onPick={(v) => { setView(v); reset(); }} />
      <div className="flex flex-col items-start gap-4 lg:flex-row">
        <DcPanel className="w-full lg:w-[380px] lg:shrink-0">
          <div className="flex flex-col gap-2 p-3">
            <DcSearchField value={search} onChange={(v) => { setSearch(v); reset(); }} placeholder="Name or phone number" label="Search chats" />
            <ClubPicker label="Club" value={club} onChange={(c) => { setClub(c ? { id: c.id, name: c.name } : null); reset(); }} />
          </div>
          {ignored ? <p className="dc-caption px-4 pb-2 text-dc-muted">This server can’t list STOP chats yet; showing the ones on this page.</p> : null}
          {list.isError && !list.data ? (
            <SectionError what="Chats" error={list.error} onRetry={() => void list.refetch()} retrying={list.isFetching} />
          ) : !list.data ? (
            <SectionLoading rows={5} />
          ) : rows.length === 0 ? (
            <ListEmpty>{search ? "No chat matches that." : view === "waiting" ? "No chat is waiting for an answer." : view === "stop" ? "Nobody has written STOP." : "No chats yet."}</ListEmpty>
          ) : (
            <ul aria-label="Chats">{rows.map((c) => <Row key={c.id} c={c} active={open === c.id} onPick={() => setOpen(c.id)} now={now} />)}</ul>
          )}
          {list.data && rows.length > 0 && !ignored ? (
            <ListPager offset={(page - 1) * PAGE} shown={rows.length} total={total} hasPrev={page > 1} hasNext={(page - 1) * PAGE + rows.length < total} onPrev={() => setPage(page - 1)} onNext={() => setPage(page + 1)} busy={list.isPlaceholderData} />
          ) : null}
        </DcPanel>
        <DcPanel className="flex min-h-[460px] min-w-0 flex-1 flex-col">
          {open === null ? <p className="dc-small m-auto p-6 text-dc-muted">Pick a chat.</p> : <WhatsAppThread key={open} id={open} onBack={() => setOpen(null)} />}
        </DcPanel>
      </div>
    </div>
  );
}

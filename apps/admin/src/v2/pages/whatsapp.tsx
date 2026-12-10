"use client";

/**
 * N4 WhatsApp (704:7565) on /admin/whatsapp/inbox: Waiting / All chats /
 * Wrote STOP chips with counts, search by name or number, Any club / Any
 * event (built from the chats loaded; the server filters by id), the chat
 * list (newest open by default) and the reader (`whatsapp-reader.tsx`) side
 * by side. Owners and Support only. Paging shows only past one page (30).
 *
 * Proposed backend fields (read as optional): `user_id` (Open their page),
 * `support_case_id/number` (Open case / "also case #…"),
 * `opted_out_conversations` (the STOP count). Turn into a case posts to
 * /inbox/{id}/to-case (batch 3, waits on deploy). An older server ignores
 * `opted_out`: the view keeps the page's STOP chats and says so.
 */

import * as React from "react";
import { LockIcon, ServerOffIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { DcChip, DcEmptyState, DcPanel, DcSearchField, DcSelect, DcTag } from "@moa/dc";
import { cn } from "@moa/ui";

import { useMayReadWhatsApp, useWhatsAppUnread, type Conversation } from "@/features/platform-whatsapp";
import { useConversations } from "@/features/platform-whatsapp/queries";
import { mailWhen } from "./mail-reader";
import { WhatsAppReader, maskPhone, windowEnds } from "./whatsapp-reader";
import { AdminPageHeader } from "../ui/page-header";
import { SectionError, SectionLoading } from "../ui/section";
import { ListEmpty, ListPager } from "../ui/table";
import { shortDay } from "../data/batch6";

const PAGE = 30;

export { maskPhone } from "./whatsapp-reader";

/** The STOP view got every chat back: the server ignored `opted_out` (exported for tests). */
export function stopFilterIgnored(view: string, rows: readonly Pick<Conversation, "opted_out">[]): boolean {
  return view === "stop" && rows.some((c) => !c.opted_out);
}

/** "Wrote STOP 7 Dec" (batch 6), else today's "Unsubscribed" (exported for tests). */
export function stopTag(at: string | null | undefined): string {
  const day = shortDay(at);
  return day ? `Wrote STOP ${day}` : "Unsubscribed";
}

/** Figma's row: who, when, what was said (theirs in quotes), the event or club, the window or "Unsubscribed". */
function Row({ c, active, onPick, now }: { c: Conversation; active: boolean; onPick: () => void; now: Date }) {
  const ends = c.opted_out ? null : windowEnds(c, now);
  const preview = c.opted_out && c.last_direction === "in" ? "Wrote STOP" : c.last_preview ? (c.last_direction === "in" ? `“${c.last_preview}”` : c.last_preview) : "";
  return (
    <li>
      <button
        type="button"
        onClick={onPick}
        aria-current={active || undefined}
        className={cn("flex w-full flex-col gap-1.5 border-b border-dc-line px-4 py-3.5 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-dc-link", active ? "bg-dc-accent-soft" : "hover:bg-dc-subtle")}
      >
        <span className="flex w-full items-start justify-between gap-3">
          <span className="dc-body-medium min-w-0 truncate text-dc-ink">{c.name && c.name !== "WhatsApp user" ? c.name : maskPhone(c.phone)}</span>
          <span className="dc-caption shrink-0 text-dc-muted">{mailWhen(c.last_message_at, now).replace(/^0/, "")}</span>
        </span>
        {preview ? <span className="dc-small truncate text-dc-text">{preview}</span> : null}
        <span className="flex flex-wrap gap-1.5">
          {c.about.event_name || c.about.club_name ? (
            <DcTag tone="neutral" dot={false}>
              {c.about.event_name ?? c.about.club_name}
            </DcTag>
          ) : null}
          {c.opted_out ? (
            <span title={stopTag(c.opted_out_at)}>
              <DcTag tone="warn">Unsubscribed</DcTag>
            </span>
          ) : ends ? (
            <DcTag tone="info">{ends}</DcTag>
          ) : null}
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
  const router = useRouter();
  const [club, setClub] = React.useState<{ id: number; name: string } | null>(null);
  const [event, setEvent] = React.useState<{ id: number; name: string } | null>(null);
  const [page, setPage] = React.useState(1);
  const [open, setOpen] = React.useState<number | null>(null);
  const [now] = React.useState(() => new Date());
  const list = useConversations({ unread: view === "waiting", opted_out: view === "stop", q: search, club_id: club?.id ?? null, event_id: event?.id ?? null, page });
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

  const stopCount = unread.data?.opted_out_conversations ?? null;
  // Any club / Any event: the clubs and events of the chats loaded (the server filters by id).
  const clubs = new Map<number, string>();
  const events = new Map<number, string>();
  for (const c of all) {
    if (c.about.club_id && c.about.club_name) clubs.set(c.about.club_id, c.about.club_name);
    if (c.about.event_id && c.about.event_name) events.set(c.about.event_id, c.about.event_name);
  }
  if (club) clubs.set(club.id, club.name);
  if (event) events.set(event.id, event.name);
  const shownId = open ?? rows[0]?.id ?? null;

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader title="WhatsApp" subtitle={`Platform number${waiting != null ? ` · ${waiting} chat${waiting === 1 ? "" : "s"} waiting` : ""} · automatic messages show here too`} />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Views">
        {(
          [
            { id: "waiting", label: "Waiting", count: waiting ?? null },
            { id: "all", label: "All chats", count: null },
            { id: "stop", label: "Wrote STOP", count: stopCount },
          ] as const
        ).map((v) => (
          <DcChip
            key={v.id}
            on={view === v.id}
            label={v.label}
            count={v.count != null ? v.count.toLocaleString("en-IN") : undefined}
            onClick={() => {
              setView(v.id);
              reset();
            }}
          />
        ))}
      </div>
      <div className="flex flex-col items-start gap-4 lg:flex-row">
        <DcPanel className="w-full rounded-xl lg:w-[380px] lg:shrink-0">
          <div className="flex flex-col gap-2 border-b border-dc-line p-3">
            <DcSearchField
              value={search}
              onChange={(v) => {
                setSearch(v);
                reset();
              }}
              placeholder="Name or phone number"
              label="Search chats"
              className="w-full"
            />
            <div className="flex gap-2">
              <DcSelect
                label="Club"
                className="w-auto min-w-0 flex-1"
                value={club ? String(club.id) : ""}
                options={[{ value: "", label: "Any club" }, ...[...clubs].map(([id, name]) => ({ value: String(id), label: name }))]}
                onChange={(v) => {
                  setClub(v ? { id: Number(v), name: clubs.get(Number(v)) ?? "" } : null);
                  reset();
                }}
              />
              <DcSelect
                label="Event"
                className="w-auto min-w-0 flex-1"
                value={event ? String(event.id) : ""}
                options={[{ value: "", label: "Any event" }, ...[...events].map(([id, name]) => ({ value: String(id), label: name }))]}
                onChange={(v) => {
                  setEvent(v ? { id: Number(v), name: events.get(Number(v)) ?? "" } : null);
                  reset();
                }}
              />
            </div>
          </div>
          {ignored ? <p className="dc-caption px-4 py-2 text-dc-muted">This server can’t list STOP chats yet; showing the ones on this page.</p> : null}
          {list.isError && !list.data ? (
            <SectionError what="Chats" error={list.error} onRetry={() => void list.refetch()} retrying={list.isFetching} />
          ) : !list.data ? (
            <SectionLoading rows={5} />
          ) : rows.length === 0 ? (
            <ListEmpty>{search ? "No chat matches that." : view === "waiting" ? "No chat is waiting for an answer." : view === "stop" ? "Nobody has written STOP." : "No chats yet."}</ListEmpty>
          ) : (
            <ul aria-label="Chats" className="-mb-px">
              {rows.map((c) => (
                <Row key={c.id} c={c} active={shownId === c.id} onPick={() => setOpen(c.id)} now={now} />
              ))}
            </ul>
          )}
          {list.data && rows.length > 0 && !ignored && total > PAGE ? (
            <ListPager offset={(page - 1) * PAGE} shown={rows.length} total={total} hasPrev={page > 1} hasNext={(page - 1) * PAGE + rows.length < total} onPrev={() => setPage(page - 1)} onNext={() => setPage(page + 1)} busy={list.isPlaceholderData} />
          ) : null}
        </DcPanel>
        <DcPanel className="flex min-w-0 flex-1 flex-col rounded-xl">
          {shownId === null ? <p className="dc-small m-auto p-6 text-dc-muted">Pick a chat.</p> : <WhatsAppReader key={shownId} id={shownId} onOpenCase={(id) => router.push(`/v2/support/${id}`)} />}
        </DcPanel>
      </div>
    </div>
  );
}

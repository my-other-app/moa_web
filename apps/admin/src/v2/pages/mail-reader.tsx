"use client";

/**
 * N3's own list row and reader (703:8252, 703:8243), drawn on @moa/mail-ui's
 * data (useThread, mark read / unread, move, delete) in the admin's Figma:
 * - Row: sender (· organisation), time, subject, the mailbox tag and "Unread".
 *   Mark unread / Archive / Spam / Delete sit on the row's ⋯, shown on hover
 *   or focus only (Figma draws the list at rest).
 * - Reader: subject with Turn into a case (POST …/to-case; "Open case" once it
 *   is one) and Turn into a lead, who wrote to which address and when, each
 *   mail's text (older mails fold to one line), "{lead} is already a lead"
 *   with Open lead, and Forward · "Replies go out from {mailbox}@" · Reply.
 */

import * as React from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { MoreHorizontalIcon } from "lucide-react";
import { toast } from "sonner";
import { ApiError, isRouteMissing } from "@moa/api";
import { api } from "@moa/app-kit";
import {
  MailHtml,
  textBlocks,
  useDeleteThread,
  useMarkRead,
  useMarkUnread,
  useMoveThread,
  useThread,
  type ComposeMode,
  type MailMessage,
  type MailThread,
} from "@moa/mail-ui";
import { DcButton, DcTag } from "@moa/dc";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, cn } from "@moa/ui";

import { useThreadLeadMatch } from "../data/batch6";
import { AdminConfirm } from "../ui/confirm";
import { SectionError, SectionLoading } from "../ui/section";

const IST = "Asia/Kolkata";
const ymd = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: IST });

/** "10:12" today, "Yesterday", "Sat" within the week, then "28 Nov" (exported for tests). */
export function mailWhen(iso: string | null | undefined, now = new Date()): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  if (ymd(d) === ymd(now)) return d.toLocaleTimeString("en-GB", { timeZone: IST, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const days = Math.round((Date.parse(ymd(now)) - Date.parse(ymd(d))) / 86_400_000);
  if (days === 1) return "Yesterday";
  if (days > 1 && days < 7) return d.toLocaleDateString("en-GB", { timeZone: IST, weekday: "short" });
  return d.toLocaleDateString("en-GB", { timeZone: IST, day: "numeric", month: "short" });
}

/** "Today 10:12" / "Yesterday 18:40" / "Sat 5 Dec, 09:02" for the reader's line (exported for tests). */
export function mailWhenLong(iso: string | null | undefined, now = new Date()): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const time = d.toLocaleTimeString("en-GB", { timeZone: IST, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const days = Math.round((Date.parse(ymd(now)) - Date.parse(ymd(d))) / 86_400_000);
  if (days === 0) return `Today ${time}`;
  if (days === 1) return `Yesterday ${time}`;
  return `${d.toLocaleDateString("en-GB", { timeZone: IST, weekday: "short", day: "numeric", month: "short" }).replace(",", "")}, ${time}`;
}

export function MailRow({
  t,
  sent,
  active,
  onPick,
  now,
  tag,
  canDelete,
  onGone,
}: {
  t: MailThread;
  sent: boolean;
  active: boolean;
  onPick: () => void;
  now: Date;
  tag?: string;
  canDelete: boolean;
  onGone: (id: number) => void;
}) {
  const unread = useMarkUnread();
  const move = useMoveThread();
  const remove = useDeleteThread();
  const [deleting, setDeleting] = React.useState(false);
  const at = sent ? (t.last_outbound_at ?? t.last_message_at) : t.last_message_at;
  const who = sent ? `To ${t.participants.slice(0, 2).join(", ") || "—"}${t.participants.length > 2 ? ` +${t.participants.length - 2}` : ""}` : [t.last_from || "Someone", t.from_org].filter(Boolean).join(" · ");
  const moveTo = (folder: "inbox" | "archive" | "spam", said: string) => move.mutate({ id: t.id, folder }, { onSuccess: () => (toast.success(said), onGone(t.id)) });
  return (
    <li className={cn("group relative border-b border-dc-line", active ? "bg-dc-accent-soft" : "hover:bg-dc-subtle")}>
      <button type="button" onClick={onPick} aria-current={active || undefined} className="flex w-full flex-col gap-1.5 px-4 py-3.5 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-dc-link">
        <span className="flex w-full items-start justify-between gap-3">
          <span className="dc-body-medium min-w-0 truncate text-dc-ink">{who}</span>
          {at ? <time className="dc-caption shrink-0 text-dc-muted" dateTime={at}>{mailWhen(at, now)}</time> : null}
        </span>
        <span className="dc-small truncate text-dc-text">{t.subject || "(no subject)"}</span>
        {tag || t.unread_count > 0 ? (
          <span className="flex gap-1.5">
            {tag ? (
              <DcTag tone="neutral" dot={false}>
                {tag}
              </DcTag>
            ) : null}
            {t.unread_count > 0 ? <DcTag tone="info">Unread</DcTag> : null}
          </span>
        ) : null}
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`More for ${t.subject || "this conversation"}`}
          className="absolute right-3 bottom-3.5 grid size-7 place-items-center rounded-dc-img border border-dc-line bg-dc-bg text-dc-text opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100"
        >
          <MoreHorizontalIcon className="size-4" strokeWidth={1.75} aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="dc">
          <DropdownMenuItem disabled={!t.last_inbound_at || unread.isPending} onSelect={() => unread.mutate(t.id, { onSuccess: () => toast.success("Marked unread") })}>
            Mark unread
          </DropdownMenuItem>
          {t.folder === "archive" || t.folder === "spam" ? (
            <DropdownMenuItem onSelect={() => moveTo("inbox", "Moved to the Inbox")}>{t.folder === "spam" ? "Not spam" : "Move to Inbox"}</DropdownMenuItem>
          ) : (
            <>
              <DropdownMenuItem onSelect={() => moveTo("archive", "Archived")}>Archive</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => moveTo("spam", "Moved to Spam")}>Spam</DropdownMenuItem>
            </>
          )}
          {canDelete ? (
            <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(true)}>
              Delete…
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      {canDelete ? (
        <AdminConfirm
          open={deleting}
          onOpenChange={setDeleting}
          spec={{ title: "Delete this conversation?", body: `Its ${t.message_count === 1 ? "mail" : `${t.message_count} mails`} and their files are deleted for good, for everyone on the team.`, confirmLabel: "Delete", danger: true }}
          onConfirm={async () => {
            await remove.mutateAsync(t.id);
            onGone(t.id);
          }}
        />
      ) : null}
    </li>
  );
}

function Body({ m }: { m: MailMessage }) {
  if (m.html) return <MailHtml html={m.html} attachments={m.attachments ?? []} hasRemoteImages={m.has_remote_images} />;
  const blocks = textBlocks(m.text.trimEnd());
  return (
    <div className="dc-body break-words whitespace-pre-wrap text-dc-ink">
      {blocks.map((b, i) => (
        <div key={i} className={cn(b.quoted && "border-l-2 border-dc-line pl-3 text-dc-muted")}>
          {b.lines.join("\n")}
        </div>
      ))}
    </div>
  );
}

function useToCase(threadId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const r = (await api.post<{ case?: { id?: number } }>(`/api/v1/admin/mail/threads/${threadId}/to-case`, {})) ?? {};
      return r.case?.id ?? null;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["mail"] }),
  });
}

export function MailReader({
  threadId,
  poll,
  mailboxWord,
  onAnswer,
  onMakeLead,
}: {
  threadId: number;
  poll: number;
  /** "info@" for the thread's mailbox. */
  mailboxWord: (t: MailThread) => string;
  onAnswer: (mode: ComposeMode, original: MailMessage | null, own: string[], thread: MailThread) => void;
  onMakeLead: () => void;
}) {
  const router = useRouter();
  const q = useThread(threadId, poll);
  const markRead = useMarkRead();
  const match = useThreadLeadMatch(threadId);
  const toCase = useToCase(threadId);
  const [openOld, setOpenOld] = React.useState<Set<number>>(new Set());
  const readOnce = React.useRef<number | null>(null);
  const [now] = React.useState(() => new Date());
  const thread = q.data?.thread;

  React.useEffect(() => {
    if (!thread || thread.unread_count <= 0 || readOnce.current === thread.id) return;
    readOnce.current = thread.id;
    markRead.mutate(thread.id);
  }, [thread, markRead]);

  if (q.isPending) return <SectionLoading rows={5} />;
  if (q.isError || !q.data || !thread) return <SectionError what="This conversation" error={q.error} onRetry={() => void q.refetch()} retrying={q.isFetching} />;

  const messages = q.data.messages;
  const last = messages[messages.length - 1];
  const head = [...messages].reverse().find((m) => m.direction === "in") ?? last;
  const box = mailboxWord(thread);
  const from = head ? (head.direction === "in" ? `${head.from_name ? `${head.from_name} <${head.from_address}>` : head.from_address}` : `MyOtherApp${head.sent_by ? ` (${head.sent_by})` : ""}`) : "";
  const lead = match.data?.leads[0];
  const caseId = thread.support_case_id ?? null;
  const reply = (mode: ComposeMode) => onAnswer(mode, last ?? null, q.data!.own_addresses, thread);

  return (
    <div className="flex flex-col">
      <div className="flex flex-col gap-3 border-b border-dc-line px-6 py-5">
        <div className="flex items-start gap-3">
          <h2 className="dc-title-m min-w-0 flex-1 text-dc-ink">{thread.subject || "(no subject)"}</h2>
          {caseId ? (
            <DcButton size="sm" href={`/v2/support/${caseId}`}>
              Open case
            </DcButton>
          ) : (
            <DcButton
              size="sm"
              disabled={toCase.isPending}
              onClick={() =>
                toCase.mutate(undefined, {
                  onSuccess: (id) => (id ? router.push(`/v2/support/${id}`) : toast.success("Turned into a case")),
                  onError: (e) => toast.error(isRouteMissing(e) ? "Turning mail into a case isn’t on this server yet." : e instanceof ApiError && e.message ? e.message : "That didn’t work. Try again."),
                })
              }
            >
              {toCase.isPending ? "Turning…" : "Turn into a case"}
            </DcButton>
          )}
          <DcButton size="sm" onClick={onMakeLead} disabled={match.data === null}>
            Turn into a lead
          </DcButton>
        </div>
        <p className="dc-small text-dc-text">
          {[from, box ? `to ${box}` : null, mailWhenLong(head?.sent_at ?? head?.created_at ?? thread.last_message_at, now)].filter(Boolean).join(" · ")}
        </p>
      </div>
      <div className="flex flex-col gap-3 px-6 py-[22px]">
        {messages.map((m) =>
          m.id === last?.id || openOld.has(m.id) || m.unread ? (
            <div key={m.id} className="flex flex-col gap-2">
              {m.id !== last?.id || messages.length > 1 ? (
                <p className="dc-caption text-dc-muted">
                  {m.direction === "in" ? m.from_name || m.from_address : `MyOtherApp${m.sent_by ? ` (${m.sent_by})` : ""}`} · {mailWhenLong(m.sent_at ?? m.created_at, now)}
                </p>
              ) : null}
              <Body m={m} />
            </div>
          ) : (
            <button key={m.id} type="button" onClick={() => setOpenOld((s) => new Set(s).add(m.id))} className="dc-caption truncate rounded-dc-img border border-dc-line px-3 py-2 text-left text-dc-muted hover:bg-dc-subtle">
              {m.direction === "in" ? m.from_name || m.from_address : "MyOtherApp"} · {mailWhenLong(m.sent_at ?? m.created_at, now)} · {m.snippet}
            </button>
          ),
        )}
        {lead ? (
          <div className="flex items-center gap-3 rounded-xl border border-dc-line px-4 py-3">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <p className="dc-small-medium truncate text-dc-ink">{lead.name} is already a lead</p>
              <p className="dc-caption truncate text-dc-muted">
                {[lead.owner_name ? `Owner ${lead.owner_name}` : null, lead.stage ? `stage: ${lead.stage.charAt(0).toUpperCase()}${lead.stage.slice(1).replace(/_/g, " ")}` : null, lead.last_contact_at ? `last contact ${new Date(lead.last_contact_at).toLocaleDateString("en-GB", { timeZone: IST, day: "numeric", month: "short" })}` : null]
                  .filter(Boolean)
                  .join(" · ") || (lead.via ? `Matched by ${lead.via}` : "")}
              </p>
            </div>
            <DcButton size="sm" tone="ghost" href={`/v2/leads/${lead.id}`}>
              Open lead
            </DcButton>
          </div>
        ) : null}
      </div>
      <div className="flex items-center gap-2 border-t border-dc-line px-6 py-4">
        <DcButton size="sm" tone="ghost" onClick={() => reply("forward")}>
          Forward
        </DcButton>
        <span className="flex-1" />
        <span className="dc-caption truncate text-dc-muted">Replies go out from {box || "our address"} as “MyOtherApp”</span>
        <DcButton size="sm" tone="accent" onClick={() => reply("reply")}>
          Reply
        </DcButton>
      </div>
    </div>
  );
}

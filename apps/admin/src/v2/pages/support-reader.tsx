"use client";

/**
 * N1's reader (694:2669, right column), drawn as Figma draws it: the case
 * head (title, Merge, Turn into a lead, who and how it came in, its tags),
 * the conversation with the record it is about, and the reply box (Reply /
 * Internal note, Insert a saved reply, "Sends from support@ · marks 'Waiting
 * on them'", Send reply).
 *
 * The case controls Figma leaves out (owner, 10 Dec) live in a Details panel
 * that the tags row opens: status, priority, assignee, topic, tags, timers,
 * take, Ask an owner and every linked record. Closed, the reader is Figma's
 * frame exactly; the tags already say what the panel sets.
 *
 * Files: dropped or pasted on the reply box, or "Attach files…" under
 * Insert a saved reply (Figma draws no paperclip; assumed, owner to confirm).
 * Send reply still shows the email before it goes (today's preview step).
 */

import * as React from "react";
import { ChevronDownIcon, LockIcon, PaperclipIcon } from "lucide-react";
import { DcButton, DcPanel, DcSegmented, DcTag, type TagTone } from "@moa/dc";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, cn, toast } from "@moa/ui";

import { CaseSidebar, LinkedPanel, MergeDialog, ToLeadDialog, canTake, canWork, requesterLabel, useCase, type CaseDetail, type CaseMessage } from "@/features/support";
import { AttachedFiles, PreviewDialog } from "@/features/support";
import type { UploadedFile } from "@/features/support/api";
import { usePostMessage, usePreviewReply, useUploadReplyFile } from "@/features/support/queries";
import { FRAME_SANDBOX, PANEL_SECTIONS, REPLY_FILES_MAX, REPLY_FILE_MAX_BYTES, attachmentHref, channelLabel, fileSize, itemAmount, itemName, itemStatus, panelItems, safePath, srcdocFor, type CaseLinks, type PanelItem, type ReplyPreview } from "@/features/support/schemas";
import { priorityLabel, usePublicTopics, useSavedReplies, useTeamRights, words } from "@/features/teamwork";
import { AskOwnerButton } from "../ui/ask-owner";
import { SectionError, SectionLoading } from "../ui/section";
import { replyDue, whenLabel } from "./support-list";

const rupees = (n: number) => `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

/* ── the record the case is about ───────────────────────────────────── */

const NOUN: Record<string, string> = { club: "club", registrations: "registration", tickets: "ticket", payments: "payment", refunds: "refund", disputes: "dispute", clubs: "club" };
const GOOD = new Set(["refunded", "paid", "captured", "attended", "settled", "won", "active", "approved"]);
const BAD = new Set(["failed", "lost", "disputed", "chargeback", "ticket_revoked", "suspended", "blocked", "cancelled"]);
const WARN = new Set(["pending", "processing", "open", "needs_response", "under_review", "created", "authorized"]);

/** A status word's tag tone (exported for tests). */
export function statusTone(s: string): TagTone {
  return GOOD.has(s) ? "good" : BAD.has(s) ? "bad" : WARN.has(s) ? "warn" : "neutral";
}

/** Panel rows the case is linked to by id (its payment, refund, …), each with the noun its Open button says (exported for tests). */
export function pinnedRecords(panel: Record<string, unknown> | null | undefined, links: CaseLinks): { item: PanelItem; noun: string }[] {
  const ids = new Set(Object.values(links ?? {}).filter((v) => v !== null && v !== undefined).map(String));
  if (ids.size === 0) return [];
  return PANEL_SECTIONS.flatMap((s) => panelItems(panel, s.key).filter((i) => i.id !== null && i.id !== undefined && ids.has(String(i.id))).map((item) => ({ item, noun: NOUN[s.key] ?? "record" })));
}

function Pinned({ item, noun }: { item: PanelItem; noun: string }) {
  const amount = itemAmount(item);
  const status = itemStatus(item);
  const href = safePath(item.path ?? item.admin_path);
  return (
    <div className="flex items-center gap-3 rounded-dc-lg border border-dc-line px-4 py-3">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="dc-small-medium truncate text-dc-ink">
          {itemName(item)}
          {amount !== null ? ` · ${rupees(amount)}` : ""}
        </p>
        {item.subtitle ? <p className="dc-caption truncate text-dc-muted">{item.subtitle}</p> : null}
      </div>
      {status ? <DcTag tone={statusTone(status)}>{words(status)}</DcTag> : null}
      {href ? (
        <DcButton size="sm" tone="ghost" href={href}>
          Open {noun}
        </DcButton>
      ) : null}
    </div>
  );
}

/* ── the conversation ───────────────────────────────────────────────── */

function MailFrame({ html }: { html: string }) {
  const doc = React.useMemo(() => srcdocFor(html), [html]);
  return <iframe title="The email as sent" sandbox={FRAME_SANDBOX} referrerPolicy="no-referrer" srcDoc={doc} className="h-[360px] w-full rounded-dc border border-dc-line bg-white" />;
}

const BUBBLE: Record<string, string> = {
  reply_in: "mr-6 bg-dc-sunken",
  reply_out: "ml-6 bg-dc-accent-soft",
  note: "mr-6 bg-dc-warn-bg",
};

function Message({ m }: { m: CaseMessage }) {
  const [formatted, setFormatted] = React.useState(false);
  if (m.kind === "system") {
    return (
      <li className="dc-caption py-1 text-center text-dc-muted">
        {m.body_text ?? "—"} · {whenLabel(m.created_at)}
      </li>
    );
  }
  const who = m.kind === "note" ? `Internal note · ${m.author_name ?? "The team"}` : (m.author_name ?? (m.kind === "reply_in" ? "Them" : "The team"));
  const failed = m.delivery_status === "bounced" || m.delivery_status === "complained" || m.delivery_status === "failed";
  return (
    <li className={cn("flex flex-col gap-1.5 rounded-dc-lg px-4 py-3", BUBBLE[m.kind] ?? BUBBLE.reply_in)} data-kind={m.kind}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="dc-small-medium text-dc-ink">{who}</span>
        <span className="dc-caption text-dc-muted">{whenLabel(m.created_at)}</span>
        {failed ? (
          <span className="dc-caption text-dc-bad-ink" title={m.delivery_error ?? undefined}>
            Not delivered
          </span>
        ) : m.delivery_status === "sending" ? (
          <span className="dc-caption text-dc-muted">Sending…</span>
        ) : null}
        {m.body_html && m.body_text !== null && m.body_text !== undefined ? (
          <button type="button" className="dc-caption ml-auto text-dc-link hover:underline" onClick={() => setFormatted((f) => !f)}>
            {formatted ? "Plain text" : "As sent"}
          </button>
        ) : null}
      </div>
      {m.body_text === null || m.body_text === undefined ? (
        <p className="dc-small text-dc-muted italic">Only the Support and Sales teams read what was written.</p>
      ) : formatted && m.body_html ? (
        <MailFrame html={m.body_html} />
      ) : (
        <p className="dc-body whitespace-pre-wrap text-dc-ink [overflow-wrap:anywhere]">{m.body_text}</p>
      )}
      {m.attachments.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {m.attachments.map((a, i) => {
            const href = attachmentHref(a.url);
            return (
              <li key={`${a.name}-${i}`} className="dc-caption inline-flex items-center gap-1.5 rounded-dc border border-dc-line bg-dc-bg px-2 py-1 text-dc-ink">
                <PaperclipIcon className="size-3.5" aria-hidden="true" />
                {href ? (
                  <a href={href} target="_blank" rel="noreferrer" className="hover:underline">
                    {a.name}
                  </a>
                ) : (
                  a.name
                )}
              </li>
            );
          })}
        </ul>
      ) : null}
    </li>
  );
}

/* ── the reply box ──────────────────────────────────────────────────── */

type Mode = "reply_out" | "note";
const BODY_MAX = 10_000;

function CaseComposer({ caseId, canReply, notDelivered }: { caseId: number; canReply: boolean; notDelivered: boolean }) {
  const replies = useSavedReplies();
  const preview = usePreviewReply(caseId);
  const post = usePostMessage(caseId);
  const upload = useUploadReplyFile(caseId);
  const [chosen, setMode] = React.useState<Mode>(canReply ? "reply_out" : "note");
  const mode: Mode = canReply ? chosen : "note";
  const [body, setBody] = React.useState("");
  const [savedId, setSavedId] = React.useState<number | undefined>(undefined);
  const [shown, setShown] = React.useState<ReplyPreview | null>(null);
  const [files, setFiles] = React.useState<UploadedFile[]>([]);
  const [uploading, setUploading] = React.useState(0);
  const picker = React.useRef<HTMLInputElement>(null);
  const ready = body.trim().length > 0 && uploading === 0;
  const full = files.length + uploading >= REPLY_FILES_MAX;
  const input = () => ({
    kind: mode,
    body: body.trim(),
    ...(savedId ? { saved_reply_id: savedId } : {}),
    ...(canReply && files.length > 0 ? { attachments: files.map((f) => f.key) } : {}),
  });
  const clear = () => {
    setBody("");
    setSavedId(undefined);
    setShown(null);
    setFiles([]);
  };
  const attach = (picked: File[]) => {
    if (!canReply) return;
    let room = REPLY_FILES_MAX - files.length - uploading;
    for (const file of picked) {
      if (room <= 0) {
        toast.error(`At most ${REPLY_FILES_MAX} files with one message.`);
        break;
      }
      if (file.size > REPLY_FILE_MAX_BYTES) {
        toast.error(`${file.name} is ${fileSize(file.size)}: each file can be 9 MB at most.`);
        continue;
      }
      if (file.size === 0) {
        toast.error(`${file.name} is empty.`);
        continue;
      }
      room -= 1;
      setUploading((n) => n + 1);
      upload
        .mutateAsync(file)
        .then((done) => setFiles((list) => [...list, done]))
        .catch(() => undefined)
        .finally(() => setUploading((n) => Math.max(0, n - 1)));
    }
  };
  const insert = (id: number) => {
    const picked = replies.data?.find((r) => r.id === id);
    if (!picked) return;
    setBody((b) => (b.trim() ? `${b.trimEnd()}\n\n${picked.body}` : picked.body));
    setSavedId(picked.id);
  };
  const saved = replies.data ?? [];

  return (
    <section className="flex flex-col gap-3 border-t border-dc-line px-6 pt-4 pb-5" aria-label="Reply box">
      <div className="flex">
        {canReply ? (
          <DcSegmented
            label="Reply or note"
            value={mode}
            options={[
              { value: "reply_out", label: "Reply" },
              { value: "note", label: "Internal note" },
            ]}
            onChange={setMode}
          />
        ) : (
          <span className="dc-small-medium inline-flex h-9 items-center gap-1.5 text-dc-text">
            <LockIcon className="size-3.5" aria-hidden="true" /> Internal note
          </span>
        )}
      </div>
      {notDelivered && mode === "reply_out" ? (
        <p className="dc-small rounded-dc border border-dc-warn-line bg-dc-warn-bg px-3 py-2 text-dc-warn-ink">Our last reply didn’t reach them. Try another way (a call, WhatsApp) and log it as a note.</p>
      ) : null}
      <textarea
        aria-label={mode === "note" ? "Internal note" : "Reply"}
        rows={3}
        maxLength={BODY_MAX}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        onDrop={(e) => {
          if (!canReply || e.dataTransfer.files.length === 0) return;
          e.preventDefault();
          attach(Array.from(e.dataTransfer.files));
        }}
        onPaste={(e) => {
          if (canReply && e.clipboardData.files.length > 0) attach(Array.from(e.clipboardData.files));
        }}
        placeholder={mode === "note" ? "Only the team sees this." : "Write to them. **bold**, *italic*, links and lists work."}
        className={cn(
          "dc-body block min-h-[86px] w-full resize-none rounded-dc border border-dc-field-line py-3 pr-px pl-3.5 text-dc-ink outline-none [field-sizing:content] placeholder:text-dc-muted focus:border-dc-ink focus:shadow-[0_0_0_3px_var(--dc-focus-halo)]",
          mode === "note" ? "bg-dc-warn-bg" : "bg-dc-bg"
        )}
      />
      {canReply ? <AttachedFiles files={files} uploading={uploading} onRemove={(key) => setFiles((list) => list.filter((f) => f.key !== key))} /> : null}
      {canReply ? (
        <input
          ref={picker}
          type="file"
          multiple
          className="sr-only"
          aria-label="Attach files"
          tabIndex={-1}
          disabled={full}
          onChange={(e) => {
            const picked = Array.from(e.currentTarget.files ?? []);
            e.currentTarget.value = "";
            attach(picked);
          }}
        />
      ) : null}
      <div className="flex h-[100px] items-center gap-2">
        {saved.length > 0 ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <DcButton size="sm" tone="ghost">
                Insert a saved reply
              </DcButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="dc max-h-80 overflow-y-auto rounded-dc-xl border border-dc-line bg-dc-bg p-1 text-dc-ink">
              {saved.map((r) => (
                <DropdownMenuItem key={r.id} onSelect={() => insert(r.id)}>
                  {r.title}
                </DropdownMenuItem>
              ))}
              {canReply ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem disabled={full} onSelect={() => picker.current?.click()}>
                    <PaperclipIcon className="size-4" aria-hidden="true" /> Attach files…
                  </DropdownMenuItem>
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : canReply ? (
          <DcButton size="sm" tone="ghost" icon={PaperclipIcon} disabled={full} onClick={() => picker.current?.click()}>
            Attach files
          </DcButton>
        ) : null}
        <span className="flex-1" />
        <span className="dc-caption text-right text-dc-muted">{mode === "note" ? "Only the team sees notes" : "Sends from support@ · marks “Waiting on them”"}</span>
        {mode === "note" ? (
          <DcButton size="sm" tone="accent" disabled={!ready || post.isPending} onClick={() => post.mutate(input(), { onSuccess: clear })}>
            Add note
          </DcButton>
        ) : (
          <DcButton size="sm" tone="accent" disabled={!ready || preview.isPending} onClick={() => preview.mutate(input(), { onSuccess: setShown })}>
            Send reply
          </DcButton>
        )}
      </div>
      <PreviewDialog preview={shown} files={canReply ? files : []} sending={post.isPending} onClose={() => setShown(null)} onSend={() => post.mutate(input(), { onSuccess: clear })} />
    </section>
  );
}

/* ── the reader ─────────────────────────────────────────────────────── */

export function Reader({ id }: { id: number }) {
  const q = useCase(id);
  const rights = useTeamRights();
  const topics = usePublicTopics();
  const [merging, setMerging] = React.useState(false);
  const [leading, setLeading] = React.useState(false);
  const [details, setDetails] = React.useState(false);
  const panelId = React.useId();
  if (q.isError) {
    return (
      <DcPanel className="min-w-0 flex-1">
        <SectionError what="This case" error={q.error} onRetry={() => void q.refetch()} retrying={q.isFetching} />
      </DcPanel>
    );
  }
  if (!q.data) {
    return (
      <DcPanel className="min-w-0 flex-1">
        <SectionLoading rows={6} />
      </DcPanel>
    );
  }
  const c: CaseDetail = q.data;
  const work = canWork(c, rights);
  const note = work || rights.support;
  const topic = topics.data?.find((t) => t.key === c.topic)?.label ?? (c.topic ? words(c.topic) : null);
  const due = replyDue(c);
  const mine = Boolean(c.assignee?.id && c.assignee.id === rights.meId);
  const pinned = pinnedRecords(c.panel, c.links);
  return (
    <DcPanel className="min-w-0 flex-1 overflow-hidden">
      <header className="flex flex-col gap-2 border-b border-dc-line px-6 pt-5 pb-4">
        <div className="flex items-center gap-3">
          <h2 className="dc-title-m min-w-0 flex-1 text-dc-ink">
            #{c.number} · {c.subject || "(no subject)"}
          </h2>
          {work ? (
            <DcButton size="sm" onClick={() => setMerging(true)}>
              Merge
            </DcButton>
          ) : null}
          {rights.caseToLead && !c.lead_id ? (
            <DcButton size="sm" onClick={() => setLeading(true)}>
              Turn into a lead
            </DcButton>
          ) : null}
          {c.lead_id ? (
            <DcButton size="sm" href={`/v2/leads/${c.lead_id}`}>
              Its lead
            </DcButton>
          ) : null}
          {c.merged_into_id ? (
            <DcButton size="sm" href={`/v2/support/${c.merged_into_id}`}>
              Merged into #{c.merged_into_id}
            </DcButton>
          ) : null}
        </div>
        <p className="dc-small text-dc-text">
          {[c.requester.name || requesterLabel(c.requester), c.requester.email].filter(Boolean).join(" · ")} · came in by {channelLabel(c.channel).toLowerCase()} at {whenLabel(c.created_at)}
        </p>
        <button
          type="button"
          aria-expanded={details}
          aria-controls={panelId}
          aria-label={details ? "Hide the case’s details" : "Show the case’s details: status, priority, assignee, topic, tags, timers and linked records"}
          title={details ? "Hide details" : "Details: status, priority, assignee, topic, tags, linked records"}
          onClick={() => setDetails((d) => !d)}
          className="flex flex-wrap gap-2 self-start rounded-full text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dc-link"
        >
          {c.priority === "high" || c.priority === "urgent" ? <DcTag tone="bad">{priorityLabel(c.priority)} priority</DcTag> : null}
          {topic ? <DcTag tone="info">{topic}</DcTag> : null}
          {mine ? (
            <DcTag tone="brand" dot={false}>
              Assigned to you
            </DcTag>
          ) : c.assignee?.name ? (
            <DcTag tone="neutral" dot={false}>
              {c.assignee.name}
            </DcTag>
          ) : (
            <DcTag tone="neutral" dot={false}>
              Unassigned
            </DcTag>
          )}
          {due ? <DcTag tone={due.tone}>{due.label}</DcTag> : c.status === "resolved" || c.status === "closed" ? <DcTag tone="good">{c.status === "resolved" ? "Resolved" : "Closed"}</DcTag> : null}
          {details ? (
            <span className="dc-small-medium inline-flex h-7 items-center gap-1 px-1 text-dc-text">
              Hide details <ChevronDownIcon className="size-4 rotate-180" aria-hidden="true" />
            </span>
          ) : null}
        </button>
      </header>
      {details ? (
        <div id={panelId} className="flex flex-col gap-4 border-b border-dc-line bg-dc-subtle px-6 py-4" aria-label="Details">
          {note ? (
            <div className="flex flex-wrap items-center gap-2">
              <AskOwnerButton caseId={c.id} />
            </div>
          ) : null}
          <div className="grid gap-4 xl:grid-cols-2">
            <CaseSidebar c={c} />
            <LinkedPanel panel={c.panel} links={c.links} />
          </div>
        </div>
      ) : null}
      <div className="flex flex-col gap-3.5 px-6 py-5">
        {c.purged_at ? (
          <p className="dc-small text-dc-muted">This case’s messages were deleted after the retention period; its counts stay for the reports.</p>
        ) : c.messages.length === 0 ? (
          <p className="dc-small text-dc-muted">No messages yet.</p>
        ) : (
          <ol className="flex flex-col gap-3.5" aria-label="Conversation">
            {c.messages.map((m) => (
              <Message key={m.id} m={m} />
            ))}
          </ol>
        )}
        {pinned.map((p, i) => (
          <Pinned key={`${p.noun}-${String(p.item.id ?? i)}`} item={p.item} noun={p.noun} />
        ))}
      </div>
      {note && !c.purged_at ? (
        <CaseComposer key={`${c.id}-${work}`} caseId={c.id} canReply={work} notDelivered={c.flags.includes("not_delivered")} />
      ) : !rights.isPending && !work && canTake(c, rights) ? (
        <p className="dc-small border-t border-dc-line px-6 py-4 text-dc-muted">Take the case to answer it (Details).</p>
      ) : null}
      {work ? <MergeDialog c={c} open={merging} onOpenChange={setMerging} /> : null}
      {rights.caseToLead ? <ToLeadDialog c={c} open={leading} onOpenChange={setLeading} /> : null}
    </DcPanel>
  );
}

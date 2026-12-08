"use client";

/**
 * N3 Mail — shared inbox (703:7933) on /admin/mail through @moa/mail-ui:
 * views All / each platform address (unread counts) / Sent, search, the
 * conversation list (server-paged, Load more) and the reader side by side,
 * Reply / Forward / New email from a platform address. Owners and Support
 * only (X1); an older server says Mail isn't on it yet.
 *
 * Batch 6 N3 / D9 (waits on deploy): above the open thread, "Already a
 * lead: X (same contact / same email domain) — Open" from GET
 * …/lead-match, and "Make a lead" (POST …/to-lead: the thread's case, then
 * the lead; a likely repeat lists the leads with "Create anyway"). An older
 * server answers 404: the bar stays away. Waits on deploy: Turn into a case
 * (thread → case, batch 3).
 */

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { LockIcon, ServerOffIcon } from "lucide-react";
import { ApiError } from "@moa/api";
import { Composer, MailProvider, ThreadRow, ThreadView, threadsOf, useDebounced, useThreads, type ComposeMode, type ComposeTarget, type Folder, type MailMessage, type MailThread } from "@moa/mail-ui";
import { DcButton, DcEmptyState, DcPanel, DcSearchField, DcSelect, DcTag } from "@moa/dc";

import { PLATFORM_MAIL, addressOf, defaultFrom, useMailOverview, useMayReadMail, type MailAddress } from "@/features/platform-mail";
import { DuplicateLeadError, type DuplicateMatch } from "@/features/leads/schemas";
import { LEAD_TYPES, LEAD_TYPE_LABEL } from "@/features/teamwork/schemas";
import { LEAD_VIA_WORD, useThreadLeadMatch, useThreadToLead } from "../data/batch6";
import { AdminConfirm } from "../ui/confirm";
import { useCanV2 } from "../ui/role-limit";
import { ViewChips } from "../ui/list-screen";
import { AdminPageHeader } from "../ui/page-header";
import { SectionError, SectionLoading } from "../ui/section";

const LIST_POLL_MS = 30_000;
const THREAD_POLL_MS = 20_000;
const PAGE = 25;

/** A view chip: "all", a mailbox, or the Sent folder (exported for tests). */
export function viewOf(value: string | undefined, addresses: MailAddress[]): { mailbox: string | null; folder: Folder; id: string } {
  if (value === "sent") return { mailbox: null, folder: "sent", id: "sent" };
  if (value && addresses.some((a) => a.mailbox === value)) return { mailbox: value, folder: "inbox", id: value };
  return { mailbox: null, folder: "inbox", id: "all" };
}

/** "Shared inbox for admin@, info@ and developers@ · 3 unread". */
export function inboxLine(addresses: MailAddress[], unread: number): string {
  const names = addresses.map((a) => `${a.mailbox}@`);
  const list = names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
  return `Shared inbox for ${list || "the platform’s addresses"}${unread ? ` · ${unread.toLocaleString("en-IN")} unread` : ""}`;
}

const LEAD_TYPE_OPTIONS = LEAD_TYPES.map((t) => ({ value: t, label: LEAD_TYPE_LABEL[t] }));

/** N3 / D9: "Already a lead" and "Make a lead" over the open thread (batch 6; nothing on an older server). */
function LeadBar({ threadId }: { threadId: number }) {
  const router = useRouter();
  const match = useThreadLeadMatch(threadId);
  const toLead = useThreadToLead(threadId);
  const [making, setMaking] = React.useState(false);
  const [type, setType] = React.useState<string>("sponsor");
  const [repeats, setRepeats] = React.useState<DuplicateMatch[] | null>(null);
  const m = match.data;
  if (!m) return null;
  const first = m.leads[0];
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-dc-line px-5 py-2.5">
      {first ? (
        <>
          <DcTag tone="info">Already a lead</DcTag>
          <span className="dc-small min-w-0 flex-1 truncate text-dc-text">
            {first.name}
            {first.via ? ` · ${LEAD_VIA_WORD[first.via] ?? first.via}` : ""}
            {m.leads.length > 1 ? ` · and ${m.leads.length - 1} more` : ""}
          </span>
          <DcButton size="sm" tone="ghost" href={`/v2/leads/${first.id}`}>
            Open
          </DcButton>
        </>
      ) : (
        <span className="dc-small min-w-0 flex-1 text-dc-muted">{m.email ? `${m.email} isn’t a lead yet.` : "The sender isn’t a lead yet."}</span>
      )}
      <DcButton size="sm" tone="secondary" onClick={() => setMaking(true)}>
        Make a lead
      </DcButton>
      <AdminConfirm
        open={making}
        onOpenChange={(v) => {
          setMaking(v);
          if (!v) setRepeats(null);
        }}
        spec={{
          title: repeats ? "This may already be a lead" : "Make a lead from this email",
          body: repeats ? "Sales may have it already (the same name, or the same email domain). Open one of these, or create a new lead anyway." : "Sales gets the sender as a lead. The email becomes a support case linked to it.",
          confirmLabel: repeats ? "Create anyway" : "Make a lead",
          content: repeats ? (
            <ul className="flex flex-col gap-1">
              {repeats.map((r) => (
                <li key={r.id} className="dc-small">
                  <Link href={`/v2/leads/${r.id}`} className="text-dc-link hover:underline">
                    {r.name}
                  </Link>
                  {r.city ? ` · ${r.city}` : ""}
                </li>
              ))}
            </ul>
          ) : (
            <DcSelect label="What kind of lead" value={type} options={LEAD_TYPE_OPTIONS} onChange={setType} />
          ),
        }}
        onConfirm={async () => {
          try {
            const lead = await toLead.mutateAsync({ type, force: repeats != null });
            router.push(`/v2/leads/${lead.id}`);
          } catch (e) {
            const existing = e instanceof ApiError && e.errorCode === "ALREADY_A_LEAD" ? Number((e.fieldErrors as Record<string, unknown> | null)?.lead_id) : NaN;
            if (Number.isInteger(existing) && existing > 0) {
              router.push(`/v2/leads/${existing}`);
              return;
            }
            if (e instanceof DuplicateLeadError) {
              setRepeats(e.matches);
              throw new Error("Pick one to open, or press Create anyway.");
            }
            throw e;
          }
        }}
      />
    </div>
  );
}

function Inbox({ addresses, total, canDelete }: { addresses: MailAddress[]; total: number; canDelete: boolean }) {
  const params = useSearchParams();
  const [viewId, setViewId] = React.useState<string | undefined>(undefined);
  const view = viewOf(viewId, addresses);
  const [search, setSearch] = React.useState("");
  const q = useDebounced(search);
  const [openId, setOpenId] = React.useState<number | null>(Number(params?.get("t") ?? "") || null);
  const [compose, setCompose] = React.useState<{ key: number; target: ComposeTarget; from: string | null } | null>(null);
  const list = useThreads({ folder: view.folder, q, mailbox: view.mailbox }, LIST_POLL_MS, true, PAGE);
  const items = React.useMemo(() => threadsOf(list.data), [list.data]);
  const [now] = React.useState(() => new Date());
  const answer = (mode: ComposeMode, original: MailMessage | null, own: string[], thread?: MailThread) =>
    setCompose({ key: Date.now(), target: { mode, original, ownAddresses: own }, from: defaultFrom(addresses, original?.mailbox, thread?.mailbox, view.mailbox) });

  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader title="Mail" subtitle={inboxLine(addresses, total)} actions={<DcButton size="sm" tone="dark" disabled={!addresses.length} onClick={() => answer("new", null, [])}>New email</DcButton>} />
      <ViewChips
        views={[{ id: "all", label: "All", count: total || null }, ...addresses.map((a) => ({ id: a.mailbox, label: `${a.mailbox}@`, count: a.unread || null })), { id: "sent", label: "Sent" }]}
        value={view.id}
        onPick={(v) => {
          setViewId(v);
          setOpenId(null);
        }}
      />
      <div className="flex flex-col items-start gap-4 lg:flex-row">
        <DcPanel className="w-full lg:w-[380px] lg:shrink-0">
          <div className="p-3">
            <DcSearchField value={search} onChange={setSearch} placeholder="Subject, sender or words" label="Search mail" />
          </div>
          {list.isError && !list.data ? (
            <SectionError what="Mail" error={list.error} onRetry={() => void list.refetch()} retrying={list.isFetching} />
          ) : list.isPending ? (
            <SectionLoading rows={5} />
          ) : items.length === 0 ? (
            <p className="dc-small border-t border-dc-line px-5 py-4 text-dc-muted">{q ? "Nothing matches that." : view.folder === "sent" ? "Nothing sent yet." : `Nothing yet. Mail sent to ${view.mailbox ? addressOf(view.mailbox, addresses) : "the platform’s addresses"} shows here.`}</p>
          ) : (
            <>
              <ul aria-label="Conversations" className="border-t border-dc-line">
                {items.map((t) => (
                  <ThreadRow key={t.id} t={t} folder={view.folder} active={openId === t.id} onPick={() => setOpenId(t.id)} now={now} tag={!view.mailbox && t.mailbox ? `${t.mailbox}@` : undefined} />
                ))}
              </ul>
              {list.hasNextPage ? (
                <div className="flex justify-center border-t border-dc-line p-3">
                  <DcButton size="sm" tone="ghost" disabled={list.isFetchingNextPage} onClick={() => void list.fetchNextPage()}>
                    {list.isFetchingNextPage ? "Loading…" : "Load more"}
                  </DcButton>
                </div>
              ) : null}
            </>
          )}
        </DcPanel>
        <DcPanel className="flex min-h-[460px] min-w-0 flex-1 flex-col">
          {openId === null ? (
            <p className="dc-small m-auto p-6 text-dc-muted">Pick a conversation.</p>
          ) : (
            <>
              <LeadBar key={`lead-${openId}`} threadId={openId} />
              <ThreadView
                key={openId}
                threadId={openId}
                poll={THREAD_POLL_MS}
                canSend
                canDelete={canDelete}
                onBack={() => setOpenId(null)}
                onAnswer={(mode, original, own, thread) => answer(mode, original, own, thread)}
                onGone={() => setOpenId(null)}
                tag={(t) => addressOf(t.mailbox, addresses)}
              />
            </>
          )}
        </DcPanel>
      </div>
      <p className="dc-caption text-dc-muted">Replies go out as “MyOtherApp” from the address picked under From.</p>
      {compose ? (
        <Composer
          key={compose.key}
          target={compose.target}
          open
          onOpenChange={(o) => (o ? null : setCompose(null))}
          fromLine="From one of MyOtherApp's addresses."
          from={{ choices: addresses.map((a) => ({ value: a.mailbox, label: `MyOtherApp <${a.address}>` })), initial: compose.from }}
          onSent={(m) => {
            if (compose.target.mode === "new" || compose.target.mode === "forward") setViewId("sent");
            setOpenId(m.thread_id);
          }}
        />
      ) : null}
    </div>
  );
}

export function Mail() {
  const may = useMayReadMail();
  const overview = useMailOverview(may === true);
  const owner = useCanV2("destroy");
  if (may === undefined || (may && overview.isPending)) {
    return (
      <div>
        <DcPanel>
          <SectionLoading rows={6} />
        </DcPanel>
      </div>
    );
  }
  if (!may || (overview.error instanceof ApiError && overview.error.isForbidden)) {
    return (
      <div>
        <DcEmptyState icon={LockIcon} title="Mail is for owners and support" body="admin@, developer@, developers@ and info@myotherapp.in are read and answered by admins with the owner or support role. Ask an owner if you need to." />
      </div>
    );
  }
  if (overview.data === null) {
    return (
      <div>
        <DcEmptyState icon={ServerOffIcon} title="Mail isn’t on this server yet" body="The platform’s inbox arrives with a newer version of the API. Once the server is updated it appears here on its own." />
      </div>
    );
  }
  if (overview.isError || !overview.data) {
    return (
      <div>
        <DcPanel>
          <SectionError what="Mail" error={overview.error} onRetry={() => void overview.refetch()} retrying={overview.isFetching} />
        </DcPanel>
      </div>
    );
  }
  return (
    <MailProvider config={PLATFORM_MAIL}>
      <Inbox addresses={overview.data.addresses} total={overview.data.unread_total} canDelete={overview.data.can_delete ?? owner} />
    </MailProvider>
  );
}

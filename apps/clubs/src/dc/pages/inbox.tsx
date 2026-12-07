"use client";

/**
 * Club › Inbox (Figma F34.1, F34.3): WhatsApp and the club's mail in one
 * list, three chips — Waiting, Mine, Done — and the open conversation on the
 * right.
 *
 * - Waiting: WhatsApp chats nobody has answered, and mail whose last word is
 *   the guest's.
 * - Mine: WhatsApp chats assigned to you (mail has no assignee: G147).
 * - Done: closed WhatsApp chats and archived mail.
 *
 * The open conversation is the product's own thread for each channel (the
 * WhatsApp thread with its reply box, team tools and 24-hour window; the mail
 * thread with reply and forward), so nothing a channel needs is lost. When
 * neither is set up, the page says where to connect them; the four-step
 * connect flow (F34.2) is still Settings › WhatsApp (G146).
 */

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { InfiniteData } from "@tanstack/react-query";
import { CalendarPlusIcon } from "lucide-react";
import { cn } from "@moa/ui";

import { ClubMail, Composer as MailComposer, ThreadView, useMailbox, type ComposeMode, type ComposeTarget, type MailMessage, type MailThread } from "@/features/mailbox";
import { useThreads } from "@/features/mailbox/queries";
import { contactName, Thread, useAccount, type Conversation } from "@/features/whatsapp";
import { conversationsOf, useConversations, useSavedReplies } from "@/features/whatsapp/queries";

import { useDcPage } from "../shell/dc-shell";
import { DcButton, DcPageHeader, DcPanel, DcPanelHeader, DcTag } from "../ui/primitives";

type Chip = "waiting" | "mine" | "done";
type Row = { key: string; kind: "wa" | "mail"; id: number; name: string; preview: string; at: string | null; unread: boolean };
const POLL = 15_000;
const n = (v: number) => v.toLocaleString("en-IN");
const clock = new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false });
const weekday = new Intl.DateTimeFormat("en-IN", { weekday: "short" });
const day = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" });
function stamp(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const ago = Date.now() - d.getTime();
  return ago < 864e5 && d.getDate() === new Date().getDate() ? clock.format(d) : ago < 6 * 864e5 ? weekday.format(d) : day.format(d);
}
const t = (iso?: string | null) => (iso ? new Date(iso).getTime() : 0);

function threadsOf<T>(data: InfiniteData<{ items: T[] }> | undefined): T[] {
  return data?.pages.flatMap((p) => p.items) ?? [];
}

export function DcInbox() {
  return (
    <ClubMail>
      <Inbox />
    </ClubMail>
  );
}

function Inbox() {
  useDcPage({ crumbs: [{ label: "Inbox" }] });
  const params = useSearchParams();
  const [chip, setChip] = React.useState<Chip>("waiting");
  const [open, setOpen] = React.useState<{ kind: "wa" | "mail"; id: number } | null>(() => {
    const wa = Number(params?.get("c") ?? "");
    const mail = Number(params?.get("t") ?? "");
    return wa ? { kind: "wa", id: wa } : mail ? { kind: "mail", id: mail } : null;
  });
  const [compose, setCompose] = React.useState<{ key: number; target: ComposeTarget } | null>(null);

  const account = useAccount();
  const mailbox = useMailbox();
  const wa = account.data ?? null;
  const mb = mailbox.data ?? null;
  const waOn = Boolean(wa?.connected);
  const mailOn = Boolean(mb?.on_server && mb.available && mb.can_mail && mb.set_up && mb.state !== "expired" && mb.state !== "reserved");
  const canSend = Boolean(mb && mb.plan_allows && mb.state === "open");

  const waiting = useConversations("unanswered", "", POLL, waOn);
  const mine = useConversations("mine", "", POLL, waOn);
  const closed = useConversations("closed", "", POLL, waOn && chip === "done");
  const inbox = useThreads("inbox", "", false, POLL, mailOn);
  const archive = useThreads("archive", "", false, POLL, mailOn && chip === "done");

  const waRow = (c: Conversation): Row => ({ key: `wa${c.id}`, kind: "wa", id: c.id, name: contactName(c), preview: c.last_message?.preview ?? "", at: c.last_message?.at ?? c.last_inbound_at ?? null, unread: c.unread_count > 0 });
  const mailRow = (m: MailThread): Row => ({ key: `m${m.id}`, kind: "mail", id: m.id, name: m.last_from || m.participants[0] || "Someone", preview: m.subject || m.snippet, at: m.last_message_at, unread: m.unread_count > 0 });
  const mailWaiting = threadsOf<MailThread>(inbox.data).filter((m) => t(m.last_inbound_at) > t(m.last_outbound_at));
  const lists: Record<Chip, Row[]> = {
    waiting: [...conversationsOf(waiting.data).map(waRow), ...mailWaiting.map(mailRow)],
    mine: conversationsOf(mine.data).map(waRow),
    done: [...conversationsOf(closed.data).map(waRow), ...threadsOf<MailThread>(archive.data).map(mailRow)],
  };
  const rows = [...lists[chip]].sort((a, b) => t(b.at) - t(a.at));
  const counts: Record<Chip, number | null> = {
    waiting: (waiting.data?.pages[0]?.total ?? 0) + mailWaiting.length,
    mine: mine.data?.pages[0]?.total ?? 0,
    done: chip === "done" ? rows.length : null,
  };
  const loading = (waOn && (chip === "waiting" ? waiting : chip === "mine" ? mine : closed).isPending) || (mailOn && chip !== "mine" && (chip === "done" ? archive : inbox).isPending);
  const ready = !account.isPending && !mailbox.isPending;
  const answer = (mode: ComposeMode, original?: MailMessage | null, own: string[] = []) => setCompose({ key: Date.now(), target: { mode, original: original ?? null, ownAddresses: own } });

  const sub = !ready ? " " : !waOn && !mailOn ? "WhatsApp and email in one place" : `WhatsApp and email in one place · ${counts.waiting ? `${n(counts.waiting)} waiting for a reply` : "nothing waiting"}`;

  return (
    <div className="flex flex-col gap-6">
      <DcPageHeader
        title="Inbox"
        subtitle={sub}
        actions={
          mailOn && canSend ? (
            <DcButton onClick={() => answer("new")}>New email</DcButton>
          ) : null
        }
      />
      {ready && !waOn && !mailOn ? (
        <Connect waAvailable={Boolean(wa?.available)} mailAvailable={Boolean(mb?.on_server && mb.available)} mailSetUp={Boolean(mb?.set_up)} />
      ) : (
        <>
          <div role="group" aria-label="Show" className="-mt-1 flex flex-wrap gap-2">
            {(["waiting", "mine", "done"] as const).map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={chip === c}
                onClick={() => (setChip(c), setOpen(null))}
                className={cn("dc-small-medium inline-flex h-8 items-center gap-1.5 rounded-full border px-3 transition-colors", chip === c ? "border-dc-accent-line bg-dc-accent text-dc-on-accent" : "border-dc-line bg-dc-bg text-dc-ink hover:border-dc-line-hover")}
              >
                {{ waiting: "Waiting", mine: "Mine", done: "Done" }[c]}
                {counts[c] != null && (c !== "mine" || waOn) ? <span className={cn("dc-mono text-[11px]", chip === c ? "opacity-70" : "text-dc-muted")}>{n(counts[c]!)}</span> : null}
              </button>
            ))}
          </div>

          {!loading && rows.length === 0 && chip === "waiting" && !open ? (
            <CaughtUp waOn={waOn} wa={wa} mailOn={mailOn} address={mb?.address ?? null} credits={mb?.credits_left ?? null} />
          ) : (
            <div className="grid min-h-[480px] gap-4 lg:grid-cols-[380px_minmax(0,1fr)]">
              <DcPanel className={cn("self-start", open && "max-lg:hidden")}>
                <ul className="divide-y divide-dc-line" aria-label="Conversations">
                  {loading && !rows.length
                    ? Array.from({ length: 4 }, (_, i) => (
                        <li key={i} className="px-4 py-3">
                          <div className="h-10 animate-pulse rounded-dc bg-dc-sunken" />
                        </li>
                      ))
                    : rows.map((r) => {
                        const on = open?.kind === r.kind && open.id === r.id;
                        return (
                          <li key={r.key}>
                            <button type="button" onClick={() => setOpen({ kind: r.kind, id: r.id })} aria-current={on ? "true" : undefined} className={cn("flex w-full items-start gap-3 px-4 py-3.5 text-left", on ? "bg-dc-accent-soft" : "hover:bg-dc-subtle")}>
                              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                                <span className={cn("dc-small truncate text-dc-ink", r.unread && "font-semibold")}>{r.name}</span>
                                <span className="dc-caption truncate text-dc-text">{r.preview || "—"}</span>
                              </span>
                              <span className="flex shrink-0 flex-col items-end gap-1">
                                <span className="dc-mono text-[11px] text-dc-muted">{stamp(r.at)}</span>
                                <DcTag tone="neutral" dot={false} size="sm">
                                  {r.kind === "wa" ? "WhatsApp" : "Email"}
                                </DcTag>
                              </span>
                            </button>
                          </li>
                        );
                      })}
                  {!loading && !rows.length ? <li className="dc-small px-4 py-6 text-center text-dc-text">{chip === "mine" ? "Nothing assigned to you." : chip === "done" ? "Nothing finished yet." : "Nothing waiting."}</li> : null}
                </ul>
              </DcPanel>
              <DcPanel className={cn("min-h-[480px]", !open && "max-lg:hidden")}>
                {!open ? (
                  <div className="dc-small grid flex-1 place-items-center p-6 text-dc-muted">Pick a conversation.</div>
                ) : open.kind === "wa" ? (
                  <div className="flex h-[calc(100dvh-16rem)] min-h-[480px] flex-col">
                    <Thread key={`wa${open.id}`} conversationId={open.id} poll={POLL} onBack={() => setOpen(null)} />
                  </div>
                ) : (
                  <div className="flex h-[calc(100dvh-16rem)] min-h-[480px] flex-col">
                    <ThreadView key={`m${open.id}`} threadId={open.id} poll={POLL} canSend={canSend} onBack={() => setOpen(null)} onAnswer={(m, original, own) => answer(m, original, own)} onGone={() => setOpen(null)} />
                  </div>
                )}
              </DcPanel>
            </div>
          )}
        </>
      )}
      {compose ? (
        <MailComposer
          key={compose.key}
          target={compose.target}
          signature={mb?.signature}
          open
          onOpenChange={(o) => (o ? null : setCompose(null))}
          onSent={(m) => setOpen({ kind: "mail", id: m.thread_id })}
        />
      ) : null}
    </div>
  );
}

/* ── F34.3 All caught up ──────────────────────────────────────────────── */

function CaughtUp({ waOn, wa, mailOn, address, credits }: { waOn: boolean; wa: { display_phone_number?: string | null; verified_name?: string | null } | null; mailOn: boolean; address: string | null; credits: number | null }) {
  const replies = useSavedReplies(waOn);
  const items = replies.data?.items ?? [];
  return (
    <>
      <div className="flex flex-col items-center gap-2 rounded-dc-xl border border-dashed border-dc-line px-6 py-12 text-center">
        <span className="grid size-12 place-items-center rounded-dc-lg bg-dc-sunken text-dc-text">
          <CalendarPlusIcon className="size-5" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <p className="dc-body-medium text-dc-ink">All caught up</p>
        <p className="dc-small max-w-[400px] text-dc-text">Nothing is waiting for a reply. New WhatsApp messages and emails to the club show up here.</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <DcPanel>
          <DcPanelHeader eyebrow="Saved replies" meta={waOn ? `${items.length} saved` : undefined} action="Manage" href="/whatsapp/settings" />
          <ul className="divide-y divide-dc-line">
            {items.slice(0, 5).map((r) => (
              <li key={r.id} className="px-5 py-3">
                <p className="dc-small-medium text-dc-ink">{r.title}</p>
                <p className="dc-caption truncate text-dc-text">{r.body}</p>
              </li>
            ))}
            {!items.length ? <li className="dc-small px-5 py-4 text-dc-text">{waOn ? "No saved replies yet." : "Saved replies come with WhatsApp."}</li> : null}
          </ul>
        </DcPanel>
        <DcPanel className="self-start">
          <DcPanelHeader eyebrow="Where messages come from" />
          <ul className="divide-y divide-dc-line">
            <Source title="WhatsApp" body={waOn ? [wa?.display_phone_number, "the club’s own number"].filter(Boolean).join(" · ") : "Not connected"} on={waOn} href="/whatsapp/settings" />
            <Source title="Email" body={mailOn ? [address, credits != null ? `${n(credits)} credits left` : null].filter(Boolean).join(" · ") : "No club address yet"} on={mailOn} href="/mail/settings" />
          </ul>
        </DcPanel>
      </div>
    </>
  );
}

function Source({ title, body, on, href }: { title: string; body: string; on: boolean; href: string }) {
  return (
    <li className="flex items-center justify-between gap-3 px-5 py-3">
      <span className="min-w-0">
        <span className="dc-small-medium block text-dc-ink">{title}</span>
        <span className="dc-caption block truncate text-dc-text">{body}</span>
      </span>
      {on ? (
        <DcTag tone="good" size="sm">
          Connected
        </DcTag>
      ) : (
        <Link href={href} className="dc-small-medium shrink-0 text-dc-link hover:underline">
          Set up
        </Link>
      )}
    </li>
  );
}

/* ── Nothing connected ────────────────────────────────────────────────── */

function Connect({ waAvailable, mailAvailable, mailSetUp }: { waAvailable: boolean; mailAvailable: boolean; mailSetUp: boolean }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <DcPanel className="gap-3 p-5">
        <p className="dc-eyebrow text-dc-muted">WhatsApp</p>
        <p className="dc-body-medium text-dc-ink">Use the club’s own number</p>
        <p className="dc-small text-dc-text">Connect it with the keys from Meta Business Suite › WhatsApp › API setup. Replies land here next to email.</p>
        {waAvailable ? (
          <DcButton tone="accent" className="self-start" href="/whatsapp/settings">
            Connect WhatsApp
          </DcButton>
        ) : (
          <p className="dc-caption text-dc-muted">Not on this server yet.</p>
        )}
      </DcPanel>
      <DcPanel className="gap-3 p-5">
        <p className="dc-eyebrow text-dc-muted">Email</p>
        <p className="dc-body-medium text-dc-ink">{mailSetUp ? "Mail isn’t open to you" : "Pick the club’s address"}</p>
        <p className="dc-small text-dc-text">{mailSetUp ? "Mail needs the Mail permission — the owner gives it on People & roles." : "Your club gets one address. Mail sent to it shows here, and the team answers from the dashboard."}</p>
        {!mailSetUp && mailAvailable ? (
          <DcButton className="self-start" href="/mail/settings">
            Pick the address
          </DcButton>
        ) : !mailSetUp ? (
          <p className="dc-caption text-dc-muted">Not on this server yet.</p>
        ) : null}
      </DcPanel>
    </div>
  );
}

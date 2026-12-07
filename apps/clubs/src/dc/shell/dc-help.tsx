"use client";

/**
 * Help for the page you're on (Figma F30.4): a panel under the top bar with
 * the answers MyOtherApp keeps that fit this page, then "Still stuck?" —
 * a question to the team, sent as a help request with the page attached.
 *
 * Opens from the search palette's "Help" row, the "?" key, or the
 * `dc:help` event. The design draws no button for it (PARITY G136; per-page answers G137). Only on
 * an API with the help desk; elsewhere the panel says where to write.
 */

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDownIcon } from "lucide-react";
import { cn } from "@moa/ui";

import { useMyClub } from "@/features/club";
import { requestContext, useHelpAnswers, useHelpOnServer, type HelpAnswer } from "@/features/help";
import { useHelpTopics, useSendRequest } from "@/features/help/queries";

import { dcInput } from "../ui/form";
import { DcButton } from "../ui/primitives";

const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

export function DcHelp({ page }: { page: string }) {
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => {
    const show = () => setOpen(true);
    const key = (e: KeyboardEvent) => {
      if (e.key === "?" && !e.metaKey && !e.ctrlKey && !typing(e.target)) (e.preventDefault(), setOpen((o) => !o));
      else if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("dc:help", show);
    window.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("dc:help", show);
      window.removeEventListener("keydown", key);
    };
  }, []);
  return open ? <Panel page={page} onClose={() => setOpen(false)} /> : null;
}

/** Answers that mention the page first; then the dashboard's own. */
function forPage(answers: HelpAnswer[], page: string): HelpAnswer[] {
  const words = page.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 3);
  const score = (a: HelpAnswer) => {
    const q = `${a.question} ${a.topic ?? ""}`.toLowerCase();
    return words.some((w) => q.includes(w)) ? 2 : a.topic === "dashboard" ? 1 : 0;
  };
  return [...answers].sort((a, b) => score(b) - score(a)).slice(0, 3);
}

function Panel({ page, onClose }: { page: string; onClose: () => void }) {
  const pathname = usePathname();
  const on = useHelpOnServer();
  const answers = useHelpAnswers();
  const topics = useHelpTopics();
  const club = useMyClub();
  const send = useSendRequest();
  const [openId, setOpenId] = React.useState<number | null>(null);
  const [text, setText] = React.useState("");
  const [topic, setTopic] = React.useState("");
  const list = forPage(answers.data ?? [], page);
  const topicKey = topic || (topics.data?.find((t) => t.key === "dashboard")?.key ?? topics.data?.[0]?.key ?? "");
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const down = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [onClose]);

  const ask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || !topicKey) return;
    send.mutate(
      { topic: topicKey, message: text.trim(), files: [], context: requestContext(pathname.replace(/^\/v2/, ""), window.location.origin, club.data?.id) },
      { onSuccess: () => (setText(""), onClose()) }
    );
  };

  return (
    <div ref={ref} role="dialog" aria-label={`Help · ${page}`} className="dc fixed top-[72px] right-3 z-50 flex max-h-[calc(100dvh-88px)] w-[min(300px,calc(100vw-24px))] flex-col overflow-y-auto rounded-dc-xl border border-dc-line bg-dc-bg text-dc-ink shadow-lg sm:right-6 sm:w-[300px]">
      <div className="flex items-center justify-between gap-3 border-b border-dc-line px-4 py-3">
        <span className="dc-small-medium truncate">Help · {page}</span>
        <button type="button" onClick={onClose} className="dc-small-medium text-dc-ink hover:underline">
          Close
        </button>
      </div>

      {on === false ? (
        <p className="dc-small px-4 py-4 text-dc-text">
          Help isn’t on this server yet. Write to <a className="text-dc-link underline" href="mailto:support@myotherapp.in">support@myotherapp.in</a>.
        </p>
      ) : (
        <>
          <p className="dc-eyebrow px-4 pt-3 pb-1 text-dc-muted">For this page</p>
          <ul>
            {list.map((a) => {
              const shown = openId === a.id;
              return (
                <li key={a.id}>
                  <button type="button" onClick={() => setOpenId(shown ? null : a.id)} aria-expanded={shown} className="flex w-full items-start justify-between gap-2 px-4 py-2.5 text-left hover:bg-dc-subtle">
                    <span className="dc-small-medium text-dc-ink">{a.question}</span>
                    <ChevronDownIcon className={cn("mt-0.5 size-3.5 shrink-0 text-dc-muted transition-transform", shown && "rotate-180")} strokeWidth={1.75} aria-hidden="true" />
                  </button>
                  {shown ? <p className="dc-caption px-4 pb-3 whitespace-pre-line text-dc-text">{a.answer}</p> : null}
                </li>
              );
            })}
            {!answers.isPending && !list.length ? <li className="dc-caption px-4 py-2 text-dc-muted">No answers written for this yet.</li> : null}
          </ul>
          <Link href="/help" onClick={onClose} className="dc-caption px-4 pt-1 pb-3 text-dc-link hover:underline">
            All answers and your requests ›
          </Link>

          <form onSubmit={ask} className="flex flex-col gap-2 border-t border-dc-line px-4 pt-3 pb-4">
            <p className="dc-eyebrow text-dc-muted">Still stuck?</p>
            <p className="dc-caption text-dc-text">Ask the MyOtherApp team — we answer by email and in Help.</p>
            {topics.data && topics.data.length > 1 ? (
              <select aria-label="What it’s about" value={topicKey} onChange={(e) => setTopic(e.target.value)} className={dcInput}>
                {topics.data.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label}
                  </option>
                ))}
              </select>
            ) : null}
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} placeholder="Ask a question…" aria-label="Your question" className={cn(dcInput, "resize-none")} maxLength={5000} />
            <DcButton type="submit" size="sm" className="self-start" disabled={!text.trim() || !topicKey || send.isPending}>
              {send.isPending ? "Sending…" : "Send"}
            </DcButton>
            <p className="dc-caption text-dc-muted">We see which page you’re on — not your guests’ details. Never send passwords or OTPs.</p>
          </form>
        </>
      )}
    </div>
  );
}

"use client";

/**
 * N4's reader (704:7869) on today's WhatsApp data (thread, mark read, reply,
 * templates): the person with Open their page and Turn into a case (POST
 * …/to-case; Open case once it is one), the number · event guest · "also case
 * #", 408-wide bubbles (ours on the right in accent-soft with "Sent
 * automatically · template … · day"; theirs on the left with the time), the
 * 24-hour window banner, and the composer (free text inside the window,
 * Choose a template for an approved one; only a template outside it).
 */

import * as React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError, isRouteMissing } from "@moa/api";
import { api } from "@moa/app-kit";
import { DcButton, DcSelect } from "@moa/dc";
import { cn } from "@moa/ui";

import { WA_KEY, useManualTemplates, useMarkRead, useSendReply, useThread } from "@/features/platform-whatsapp/queries";
import { PARAM_LABEL, labelText, type CanSend, type Conversation, type Message } from "@/features/platform-whatsapp/schemas";
import { AdminTextField } from "../ui/field";
import { SectionError, SectionLoading } from "../ui/section";

const IST = "Asia/Kolkata";
const ymd = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: IST });
const hm = (d: Date) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: IST, hour: "numeric", minute: "2-digit", hourCycle: "h23" }).formatToParts(d).map((x) => [x.type, x.value]));
  return `${Number(p.hour)}:${p.minute}`;
};

/** "+91 98••• ••432": a number shown without its middle (exported for tests). */
export function maskPhone(phone: string | null | undefined): string {
  if (!phone) return "";
  const d = phone.replace(/\s+/g, "");
  const m = /^(\+\d{2})(\d{2})\d+(\d{3})$/.exec(d);
  return m ? `${m[1]} ${m[2]}••• ••${m[3]}` : phone;
}

/** "9:15 today" / "9:15 tomorrow" / "9:15 Tue" (exported for tests). */
export function clockWords(iso: string | null | undefined, now = new Date()): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const days = Math.round((Date.parse(ymd(d)) - Date.parse(ymd(now))) / 86_400_000);
  const day = days === 0 ? "today" : days === 1 ? "tomorrow" : d.toLocaleDateString("en-GB", { timeZone: IST, weekday: "short" });
  return `${hm(d)} ${day}`;
}

/** A chat's open 24-hour window: "Window ends 9:15 tomorrow"; null once closed (exported for tests). */
export function windowEnds(c: Pick<Conversation, "can_send" | "window_expires_at">, now = new Date()): string | null {
  const at = c.can_send.window_expires_at ?? c.window_expires_at;
  if (!c.can_send.text || !at || new Date(at).getTime() <= now.getTime()) return null;
  const words = clockWords(at, now);
  return words ? `Window ends ${words}` : null;
}

/** The line under a bubble (exported for tests). */
export function bubbleMeta(m: Message, now = new Date()): string {
  const at = m.at ? new Date(m.at) : null;
  const when = at && !Number.isNaN(at.getTime()) ? (ymd(at) === ymd(now) ? hm(at) : at.toLocaleDateString("en-GB", { timeZone: IST, day: "numeric", month: "short" })) : "";
  if (m.direction === "in") return when;
  const how = m.automatic ? "Sent automatically" : m.sent_by ? `Sent by ${m.sent_by}` : "Sent";
  const tpl = m.template_name ? `template “${m.label?.kind_label || m.template_name}”` : null;
  const status = m.status === "failed" ? "Not sent" : null;
  return [how, tpl, when, status].filter(Boolean).join(" · ");
}

function Bubble({ m, now }: { m: Message; now: Date }) {
  const out = m.direction === "out";
  const body = m.body ?? (m.automatic ? `${m.label?.kind_label ?? "Message"} sent automatically` : m.media ? (m.media.filename ?? `${m.type} (${m.media.mime ?? "file"})`) : m.template_name ? `Template: ${m.template_name}` : "");
  const about = !out && m.probably_about ? `Probably about ${labelText({ ...m.probably_about, kind_label: "" })}` : out ? labelText(m.label) : "";
  return (
    <li className={cn("flex w-full", out ? "justify-end" : "justify-start")}>
      <div className={cn("flex w-[408px] max-w-[85%] flex-col gap-1 rounded-xl px-3.5 py-2.5", out ? "bg-dc-accent-soft" : "bg-dc-sunken")}>
        <p className="dc-body break-words whitespace-pre-wrap text-dc-ink">{body}</p>
        <p className="dc-caption text-dc-muted">
          {bubbleMeta(m, now)}
          {about && !m.automatic ? <span className="sr-only"> · {about}</span> : null}
        </p>
        {m.error ? <p className="dc-caption text-dc-bad-ink">{m.error}</p> : null}
      </div>
    </li>
  );
}

function Composer({ id, can, now }: { id: number; can: CanSend; now: Date }) {
  const send = useSendReply(id);
  const templates = useManualTemplates();
  const [text, setText] = React.useState("");
  const freeText = can.text && Boolean(can.window_expires_at) && new Date(can.window_expires_at!).getTime() > now.getTime();
  const [picking, setPicking] = React.useState(!freeText);
  const [template, setTemplate] = React.useState("");
  const [params, setParams] = React.useState<Record<string, string>>({});
  const chosen = templates.data?.find((t) => t.name === template);
  const problem = send.isError ? (send.error instanceof Error && send.error.message ? send.error.message : "Couldn’t send it. Try again.") : null;

  if (!can.text && !can.template) {
    return <p role="status" className="dc-small border-t border-dc-line px-6 py-4 text-dc-warn-ink">{can.reason || "Nothing can be sent to them now."}</p>;
  }
  const useTemplate = picking || !freeText;
  const ready = useTemplate ? Boolean(chosen) && !chosen!.params.some((p) => !params[p]?.trim()) : Boolean(text.trim());
  return (
    <form
      className="flex flex-col gap-3 border-t border-dc-line px-6 py-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!ready || send.isPending) return;
        if (useTemplate && chosen) send.mutate({ mode: "template", template: chosen.name, params }, { onSuccess: () => setParams({}) });
        else send.mutate({ mode: "text", text }, { onSuccess: () => setText("") });
      }}
    >
      {useTemplate ? (
        <div className="flex flex-col gap-3">
          <DcSelect label="Template" className="w-full" value={template} options={[{ value: "", label: "Choose a template" }, ...(templates.data ?? []).map((t) => ({ value: t.name, label: t.label || t.name }))]} onChange={setTemplate} />
          {chosen?.params.length ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {chosen.params.map((p) => (
                <AdminTextField key={p} label={PARAM_LABEL[p] ?? p} value={params[p] ?? ""} onChange={(v) => setParams((x) => ({ ...x, [p]: v }))} />
              ))}
            </div>
          ) : null}
        </div>
      ) : (
        <textarea
          aria-label="Reply"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={2}
          placeholder="Write a reply"
          className="dc-body field-sizing-content min-h-[66px] w-full resize-none rounded-lg border border-dc-field-line bg-dc-bg px-3.5 py-3 text-dc-ink outline-none placeholder:text-dc-muted focus:border-2 focus:border-dc-link-blue focus:px-[13px] focus:py-[11px]"
        />
      )}
      {problem ? <p role="alert" className="dc-small text-dc-bad-ink">{problem}</p> : null}
      <div className="flex items-center gap-2">
        {freeText ? (
          <DcButton size="sm" tone="ghost" onClick={() => setPicking((v) => !v)} aria-pressed={picking}>
            {picking ? "Write a reply" : "Choose a template"}
          </DcButton>
        ) : (
          <span className="dc-caption text-dc-muted">More than 24 hours since they last wrote: only an approved template can be sent.</span>
        )}
        <span className="flex-1" />
        <DcButton size="sm" tone="accent" type="submit" disabled={send.isPending}>
          {send.isPending ? "Sending…" : "Send"}
        </DcButton>
      </div>
    </form>
  );
}

function useToCase(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => ((await api.post<{ case?: { id?: number } }>(`/api/v1/admin/whatsapp/inbox/${id}/to-case`, {})) ?? {}).case?.id ?? null,
    onSuccess: () => void qc.invalidateQueries({ queryKey: WA_KEY }),
  });
}

export function WhatsAppReader({ id, onOpenCase }: { id: number; onOpenCase: (caseId: number) => void }) {
  const thread = useThread(id);
  const read = useMarkRead();
  const toCase = useToCase(id);
  const [now] = React.useState(() => new Date());
  const conv = thread.data?.conversation;
  const unread = conv?.unread_count ?? 0;
  const { mutate } = read;
  React.useEffect(() => {
    if (unread > 0) mutate(id);
  }, [id, unread, mutate]);

  if (thread.isPending) return <SectionLoading rows={5} />;
  if (thread.isError || !conv) return <SectionError what="This chat" error={thread.error} onRetry={() => void thread.refetch()} retrying={thread.isFetching} />;

  const name = conv.name && conv.name !== "WhatsApp user" ? conv.name : maskPhone(conv.phone);
  const caseNo = conv.support_case_number ?? conv.support_case_id;
  const meta = [maskPhone(conv.phone), conv.about.event_name ? `${conv.about.event_name} guest` : conv.about.club_name, caseNo ? `also case #${caseNo}` : null].filter(Boolean).join(" · ");
  const until = conv.can_send.text ? clockWords(conv.can_send.window_expires_at, now) : null;
  const items = [...thread.data.items].sort((a, b) => Date.parse(a.at ?? "") - Date.parse(b.at ?? ""));

  return (
    <div className="flex flex-col">
      <div className="flex flex-col gap-3 border-b border-dc-line px-6 py-[18px]">
        <div className="flex items-center gap-3">
          <h2 className="dc-title-m min-w-0 flex-1 truncate text-dc-ink">{name}</h2>
          {conv.user_id ? (
            <DcButton size="sm" tone="ghost" href={`/v2/people/${conv.user_id}`}>
              Open their page
            </DcButton>
          ) : null}
          {conv.support_case_id ? (
            <DcButton size="sm" onClick={() => onOpenCase(conv.support_case_id!)}>
              Open case
            </DcButton>
          ) : (
            <DcButton
              size="sm"
              disabled={toCase.isPending}
              onClick={() =>
                toCase.mutate(undefined, {
                  onSuccess: (caseId) => (caseId ? onOpenCase(caseId) : toast.success("Turned into a case")),
                  onError: (e) => toast.error(isRouteMissing(e) ? "Turning a chat into a case isn’t on this server yet." : e instanceof ApiError && e.message ? e.message : "That didn’t work. Try again."),
                })
              }
            >
              {toCase.isPending ? "Turning…" : "Turn into a case"}
            </DcButton>
          )}
        </div>
        {meta ? <p className="dc-small truncate text-dc-text">{meta}</p> : null}
      </div>
      <div className="flex flex-col gap-2.5 px-6 py-[18px]">
        {items.length ? (
          <ul className="flex flex-col gap-2.5" aria-label="Messages">
            {items.map((m) => (
              <Bubble key={m.id} m={m} now={now} />
            ))}
          </ul>
        ) : (
          <p className="dc-small text-dc-muted">No messages yet.</p>
        )}
        {until ? (
          <div className="flex flex-col gap-0.5 rounded-xl bg-dc-link-soft px-4 py-3.5" role="status">
            <p className="dc-small-medium text-dc-ink">You can reply freely until {until}</p>
            <p className="dc-caption text-dc-text">WhatsApp allows free replies for 24 hours after their last message. After that, only an approved template can be sent.</p>
          </div>
        ) : null}
      </div>
      <Composer key={conv.id} id={conv.id} can={conv.can_send} now={now} />
    </div>
  );
}

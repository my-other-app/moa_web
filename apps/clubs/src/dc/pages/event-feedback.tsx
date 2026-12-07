"use client";

/**
 * Closeout › Feedback (Figma F9.5).
 *
 * The survey's results: would recommend (NPS), the overall rating, how many
 * answered; each rating question's average; what people wrote (the survey's
 * text answers and the app's reviews). Before it has gone: when it sends,
 * the questions, send it now (with a confirm). Writing the questions stays in
 * the current editor (/events/{id}/live?view=feedback).
 *
 * Not in the product (PARITY G112–G113): pick-up-to-two choice questions
 * ("Best parts", "What to fix"), choosing reviews for the club page.
 */

import * as React from "react";
import { cn } from "@moa/ui";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@moa/ui";

import { SURVEY_DELAYS, SURVEY_KIND_LABEL, useFeedback, useFeedbackMutations } from "@/features/live";
import { useEventReviews } from "@/features/reviews";

import { dayLabel } from "../event/event-frame";
import { DcBarRow } from "../ui/blocks";
import { DcSwitch } from "../ui/form";
import { DcButton, DcKpiCard, DcPanel, DcPanelHeader, DcSelect, DcTag } from "../ui/primitives";
import { CloseoutFrame, CloseoutTitle, OVERLAY, n, plural } from "./closeout-frame";

export function DcEventFeedback({ eventId }: { eventId: number }) {
  return <CloseoutFrame eventId={eventId} crumb="Feedback">{({ detail, summary }) => <Body eventId={detail.id} came={summary?.checked_in ?? 0} />}</CloseoutFrame>;
}

function Body({ eventId, came }: { eventId: number; came: number }) {
  const fb = useFeedback(eventId);
  const reviews = useEventReviews(eventId);
  const mut = useFeedbackMutations(eventId);
  const [confirm, setConfirm] = React.useState(false);
  const [all, setAll] = React.useState(false);
  const f = fb.data;
  const editor = `/events/${eventId}/live?view=feedback`;
  if (!f) return <p className="dc-small text-dc-muted">{fb.isError ? "Couldn’t read the survey." : "Loading…"}</p>;
  const r = f.results;
  const written = [...r.texts.map((t, i) => ({ id: `t${i}`, text: t, by: "Survey" })), ...(reviews.data?.pages.flatMap((p) => p.items) ?? []).filter((x) => x.review?.trim()).map((x) => ({ id: x.id, text: x.review!.trim(), by: `${x.user?.full_name ?? "A guest"} · ${x.rating} ${plural(x.rating, "star")}` }))];
  const overall = r.averages.find((a) => a.average != null);
  const answered = f.sent_count ? Math.round((r.responses / f.sent_count) * 100) : 0;
  const sent = Boolean(f.sent_at);
  return (
    <>
      <CloseoutTitle
        title="Feedback"
        subtitle={sent ? `${n(r.responses)} ${plural(r.responses, "answer")} from the ${n(f.sent_count)} it went to · sent ${dayLabel(f.sent_at)}` : f.auto_send ? `Sends itself ${SURVEY_DELAYS.find((x) => x.value === f.delay_minutes)?.label.toLowerCase() ?? `${f.delay_minutes} minutes after the end`}` : "Not set to send yet"}
        actions={
          <DcButton href={editor} tone={sent ? "secondary" : "ghost"}>
            Edit questions
          </DcButton>
        }
      />
      {sent ? (
        <>
          <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
            <DcKpiCard compact label="Would recommend" value={r.nps ? `${r.nps.score > 0 ? "+" : ""}${r.nps.score}` : "—"} caption={r.nps && r.nps.count ? `${Math.round((r.nps.promoters / r.nps.count) * 100)}% would · ${Math.round((r.nps.detractors / r.nps.count) * 100)}% wouldn’t` : "No 0–10 question"} />
            <DcKpiCard compact label={overall?.label ?? "Overall"} value={overall?.average != null ? `${overall.average.toFixed(1)} / 5` : "—"} caption={overall ? `From ${n(overall.count)} ${plural(overall.count, "rating")}` : "No rating question"} />
            <DcKpiCard compact label="Answered" value={`${answered}%`} caption={`${n(r.responses)} of ${n(f.sent_count)}`} />
          </div>
          <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
            <DcPanel className="overflow-hidden">
              <DcPanelHeader eyebrow="Ratings" meta="out of 5" />
              <div className="flex flex-col gap-3.5 px-5 py-4">
                {r.averages.length ? (
                  r.averages.map((a, i) => <DcBarRow key={a.key} label={a.label} value={a.average != null ? a.average.toFixed(1) : "—"} share={(a.average ?? 0) / 5} caption={`${n(a.count)} ${plural(a.count, "rating")}`} muted={i > 0} />)
                ) : (
                  <p className="dc-small text-dc-muted">No rating questions.</p>
                )}
                {f.previous ? (
                  <p className="dc-caption text-dc-muted">
                    Last time ({f.previous.event_name}): {f.previous.nps ? `would recommend ${f.previous.nps.score > 0 ? "+" : ""}${f.previous.nps.score}, ` : ""}
                    {n(f.previous.responses)} answers.
                  </p>
                ) : null}
              </div>
            </DcPanel>
            <DcPanel className="overflow-hidden">
              <DcPanelHeader eyebrow="What people said" meta={`${n(all ? written.length : Math.min(3, written.length))} of ${n(written.length)} ${plural(written.length, "comment")}`} action={written.length > 3 ? (all ? "Fewer" : "All") : undefined} onAction={() => setAll((v) => !v)} />
              {written.length ? (
                <ul className="flex flex-col gap-4 px-5 py-4">
                  {(all ? written : written.slice(0, 3)).map((w) => (
                    <li key={w.id} className="flex flex-col gap-0.5">
                      <span className="dc-small text-dc-ink">“{w.text}”</span>
                      <span className="dc-caption text-dc-muted">{w.by}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="dc-small px-5 py-5 text-dc-muted">Nobody wrote anything.</p>
              )}
            </DcPanel>
          </div>
        </>
      ) : (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
          <DcPanel className="overflow-hidden">
            <DcPanelHeader eyebrow="The survey" meta={`${n(f.questions.length)} ${plural(f.questions.length, "question")}`} action="Edit" href={editor} />
            <ul className="divide-y divide-dc-line">
              {f.questions.map((q) => (
                <li key={q.key} className="flex items-center justify-between gap-3 px-5 py-3">
                  <span className="dc-body text-dc-ink">{q.label}</span>
                  <DcTag tone="neutral" dot={false}>
                    {SURVEY_KIND_LABEL[q.kind]}
                  </DcTag>
                </li>
              ))}
            </ul>
          </DcPanel>
          <DcPanel className="overflow-hidden">
            <DcPanelHeader eyebrow="When it goes" />
            <div className="flex flex-col gap-4 px-5 py-4">
              <div className="flex items-center justify-between gap-3">
                <span className="flex flex-col">
                  <span className="dc-small-medium text-dc-ink">Send it by itself</span>
                  <span className="dc-caption text-dc-muted">After the event ends</span>
                </span>
                <DcSwitch label="Send it by itself after the event" on={f.auto_send} disabled={mut.save.isPending} onChange={(v) => mut.save.mutate({ auto_send: v })} />
              </div>
              <DcSelect label="When" value={f.delay_minutes} options={SURVEY_DELAYS.map((x) => ({ value: x.value, label: x.label }))} onChange={(v) => mut.save.mutate({ delay_minutes: v })} className={cn("w-full", !f.auto_send && "opacity-50")} />
              <p className="dc-caption text-dc-muted">{f.checked_in || came ? `It goes to everyone who checked in — ${n(f.checked_in || came)} so far.` : "It goes to everyone who checks in."}</p>
              {f.checked_in || came ? (
                <DcButton onClick={() => setConfirm(true)} disabled={mut.send.isPending}>
                  Send it now
                </DcButton>
              ) : null}
            </div>
          </DcPanel>
        </div>
      )}
      {confirm ? (
        <Dialog open onOpenChange={(o) => !o && !mut.send.isPending && setConfirm(false)}>
          <DialogContent className={cn(OVERLAY, "sm:max-w-[440px]")}>
            <DialogHeader>
              <DialogTitle>Send the survey now?</DialogTitle>
              <DialogDescription>It goes by email to the {n(f.checked_in || came)} people who checked in. It can’t be unsent.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DcButton tone="ghost" onClick={() => setConfirm(false)} disabled={mut.send.isPending}>
                Not yet
              </DcButton>
              <DcButton tone="accent" disabled={mut.send.isPending} onClick={() => mut.send.mutate(undefined, { onSettled: () => setConfirm(false) })}>
                {mut.send.isPending ? "Sending…" : "Send it"}
              </DcButton>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
    </>
  );
}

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

import { feedbackExportUrl, SURVEY_DELAYS, SURVEY_KIND_LABEL, useFeedback, useFeedbackMutations, type SurveyQuote } from "@/features/live";
import type { SurveyResults } from "@/features/live/schemas";
import { reviewerName, useEventReviews } from "@/features/reviews";
import { usePreviewFigures } from "@/dc/preview/figures";

import { dayLabel } from "../event/event-frame";
import { DcBarRow, DcDataBar, DcSwitch, DcButton, DcKpiCard, DcPanel, DcPanelHeader, DcSelect, DcTag } from "@moa/dc";
import { CloseoutFrame, CloseoutTitle, OVERLAY, n, plural } from "./closeout-frame";

export function DcEventFeedback({ eventId }: { eventId: number }) {
  return <CloseoutFrame eventId={eventId} crumb="Feedback" quiet={false}>{({ detail, summary }) => <Body eventId={detail.id} came={summary?.checked_in ?? 0} />}</CloseoutFrame>;
}

function Body({ eventId, came }: { eventId: number; came: number }) {
  const fb = useFeedback(eventId);
  const reviews = useEventReviews(eventId);
  const mut = useFeedbackMutations(eventId);
  const fig = usePreviewFigures();
  const [confirm, setConfirm] = React.useState(false);
  const [all, setAll] = React.useState(false);
  const f = fb.data;
  const editor = `/events/${eventId}/live?view=feedback`;
  if (!f) return <p className="dc-small text-dc-muted">{fb.isError ? "Couldn’t read the survey." : "Loading…"}</p>;
  const r = f.results;
  const written = [...r.texts.map((t, i) => ({ id: `t${i}`, text: t, by: "Survey" })), ...(reviews.data?.pages.flatMap((p) => p.items) ?? []).filter((x) => x.review?.trim()).map((x) => ({ id: x.id, text: x.review!.trim(), by: `${reviewerName(x)} · ${x.rating} ${plural(x.rating, "star")}` }))];
  const overall = r.averages.find((a) => a.average != null);
  // O24 precedent: a /dc-preview carries Figma's percentage; live pages work it out.
  const answered = fig.answeredPct ?? (f.sent_count ? Math.round((r.responses / f.sent_count) * 100) : 0);
  const sent = Boolean(f.sent_at);
  return (
    <>
      <CloseoutTitle
        title="Feedback"
        subtitle={sent ? `${n(r.responses)} ${plural(r.responses, "answer")} from the ${n(f.sent_count)} who came · ${surveyWhen(f.sent_at, fig.surveyClosed)}` : f.auto_send ? `Sends itself ${SURVEY_DELAYS.find((x) => x.value === f.delay_minutes)?.label.toLowerCase() ?? `${f.delay_minutes} minutes after the end`}` : "Not set to send yet"}
        actions={
          sent ? (
            // O18: the file has every response, no emails (BATCH8 item 5); waits on deploy.
            <DcButton href={feedbackExportUrl(eventId)} tone="secondary">
              Download CSV
            </DcButton>
          ) : (
            <DcButton href={editor} tone="ghost">
              Edit questions
            </DcButton>
          )
        }
      />
      {sent ? (
        <>
          <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
            <DcKpiCard compact label="Would recommend" value={r.nps ? `${r.nps.score > 0 ? "+" : ""}${r.nps.score}` : "—"} caption={r.nps && r.nps.count ? `${Math.round((r.nps.promoters / r.nps.count) * 100)}% would · ${Math.round((r.nps.detractors / r.nps.count) * 100)}% wouldn’t` : "No 0–10 question"} />
            <DcKpiCard compact label={overall?.label ?? "Overall"} value={overall?.average != null ? `${overall.average.toFixed(1)} / 5` : "—"} caption={overall ? `From ${n(overall.count)} ${plural(overall.count, "rating")}` : "No rating question"} />
            <DcKpiCard compact label="Answered" value={`${answered}%`} caption={`${n(r.responses)} of ${n(f.sent_count)}`} />
          </div>
          {r.choices.length ? (
            // O18 (owner, 8 Dec): Figma's multi-choice results beside what people said and the club-page switch.
            <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_340px]">
              {r.choices.slice(0, 2).map((c, i) => (
                <ChoicePanel key={c.key} c={c} tone={i === 0 ? "data" : "warn"} />
              ))}
              {r.choices.length === 1 ? <div className="max-xl:hidden" /> : null}
              <div className="flex flex-col gap-4 xl:col-start-3 xl:row-start-1">
                <Quotes eventId={eventId} quotes={r.quotes} fallback={written} all={all} setAll={setAll} />
                <ClubPage eventId={eventId} quotes={r.quotes} onPick={() => setAll(true)} />
              </div>
              {r.choices.slice(2).map((c) => (
                <ChoicePanel key={c.key} c={c} tone="data" />
              ))}
            </div>
          ) : (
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
              <div className="flex flex-col gap-4">
                <Quotes eventId={eventId} quotes={r.quotes} fallback={written} all={all} setAll={setAll} />
                {r.quotes.length ? <ClubPage eventId={eventId} quotes={r.quotes} onPick={() => setAll(true)} /> : null}
              </div>
            </div>
          )}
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

/** The feedback window closes 7 days after the survey went out (BATCH10 item 2): "survey closed 23 Dec", else "sent …". */
const SURVEY_OPEN_DAYS = 7;
function surveyWhen(sentAt: string | null | undefined, previewClosed?: string) {
  if (previewClosed) return `survey closed ${previewClosed}`;
  if (!sentAt) return "";
  const closes = new Date(sentAt).getTime() + SURVEY_OPEN_DAYS * 86_400_000;
  return Date.now() >= closes ? `survey closed ${new Date(closes).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}` : `sent ${dayLabel(sentAt)}`;
}

const pct = (count: number, of: number) => (of ? Math.round((count / of) * 100) : 0);

/** One choice question: each option's share of the people who answered it, biggest first. */
function ChoicePanel({ c, tone }: { c: SurveyResults["choices"][number]; tone: "data" | "warn" }) {
  const rows = [...c.options].sort((a, b) => b.count - a.count);
  return (
    <DcPanel className="overflow-hidden">
      <DcPanelHeader eyebrow={c.label} meta={c.multiple ? (c.max ? `pick up to ${c.max}` : "pick any") : "pick one"} />
      {/* Figma F9.5: the bar runs to the panel's inner edge; only the label row keeps the right padding. */}
      <div className="flex flex-col gap-3.5 py-5 pl-5">
        {rows.length ? (
          rows.map((o, i) => (
            <div key={o.option} className="flex flex-col gap-1.5">
              <div className={cn("flex items-start gap-2 pr-5 text-dc-ink", i === 0 ? "dc-small-medium" : "dc-small")}>
                <span className="min-w-0 flex-1">{o.option}</span>
                <span className="shrink-0">{pct(o.count, c.answered)}%</span>
              </div>
              <DcDataBar share={c.answered ? o.count / c.answered : 0} tone={tone} className={i > 0 ? "[&>span]:bg-dc-chart-muted" : undefined} />
            </div>
          ))
        ) : (
          <p className="dc-small pr-5 text-dc-muted">Nobody answered.</p>
        )}
      </div>
    </DcPanel>
  );
}

type Written = { id: string; text: string; by: string };

/**
 * What people said. With O18 on the server, the survey's quotes: the session
 * under each, and a name only when the guest shared it (BATCH8 item 5).
 * Before it, the written answers and reviews as before.
 */
function Quotes({ eventId, quotes, fallback, all, setAll }: { eventId: number; quotes: SurveyQuote[]; fallback: Written[]; all: boolean; setAll: (v: boolean) => void }) {
  const mut = useFeedbackMutations(eventId);
  const rows: (Written & { q?: SurveyQuote })[] = quotes.length
    ? quotes.map((q) => ({ id: q.response_id + q.key, text: q.text, by: [q.name_shown && q.name ? q.name : null, q.session?.title ?? "General"].filter(Boolean).join(" · "), q }))
    : fallback;
  const shown = all ? rows : rows.slice(0, 3);
  return (
    <DcPanel className="overflow-hidden">
      <DcPanelHeader eyebrow="What people said" meta={`${n(shown.length)} of ${n(rows.length)} ${plural(rows.length, "comment")}`} action={rows.length > 3 ? (all ? "Fewer" : "All →") : undefined} onAction={() => setAll(!all)} />
      {rows.length ? (
        <ul className="flex flex-col gap-[14px] px-5 py-5">
          {shown.map((w) => (
            <li key={w.id} className="flex items-start gap-3">
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="dc-small text-dc-ink">“{w.text}”</span>
                <span className="dc-caption text-dc-muted">{w.by}</span>
              </span>
              {all && w.q ? (
                <DcButton size="sm" tone={w.q.show_on_club_page ? "secondary" : "ghost"} disabled={mut.show.isPending} onClick={() => mut.show.mutate({ id: w.q!.response_id, show: !w.q!.show_on_club_page, key: w.q!.key || undefined })}>
                  {w.q.show_on_club_page ? "On club page" : "Show"}
                </DcButton>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="dc-small px-5 py-5 text-dc-muted">Nobody wrote anything.</p>
      )}
    </DcPanel>
  );
}

/**
 * O18 "On the club page": the club picks which quotes show on its page
 * (`show_on_club_page`, BATCH3 item 21, waits on deploy). Off takes every
 * chosen one down; on opens the list to pick.
 */
function ClubPage({ eventId, quotes, onPick }: { eventId: number; quotes: SurveyQuote[]; onPick: () => void }) {
  const mut = useFeedbackMutations(eventId);
  const chosen = quotes.filter((q) => q.show_on_club_page);
  const on = chosen.length > 0;
  return (
    <DcPanel className="overflow-hidden">
      <DcPanelHeader eyebrow="On the club page" />
      <div className="flex items-center justify-between gap-3 px-5 py-5">
        <span className="flex flex-col gap-0.5">
          <span className="dc-small-medium text-dc-ink">Show chosen reviews</span>
          <span className="dc-caption text-dc-muted">You pick which ones · {n(chosen.length)} chosen</span>
        </span>
        <DcSwitch
          label="Show chosen reviews on the club page"
          className="h-[26px]" /* Figma F9.5 draws this toggle 44×26 */
          on={on}
          disabled={mut.show.isPending}
          onChange={(v) => (v ? onPick() : chosen.forEach((q) => mut.show.mutate({ id: q.response_id, show: false, key: q.key || undefined })))}
        />
      </div>
    </DcPanel>
  );
}

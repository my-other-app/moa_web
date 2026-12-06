"use client";

/**
 * Event day › Live room (Figma F6.1–F6.4).
 *
 * Three views, opened on the one the event is at:
 * - Prepare (F6.1): the quiz's questions, the polls and the feedback survey,
 *   and the look on the big screen;
 * - Run (F6.2, F6.3): what's on air (a live poll or quiz) with close or host,
 *   or "nothing on air yet"; Q&A to review (approve / reject), on the board
 *   (mark answered), up next (go live), how guests join;
 * - Results (F6.4): players, poll votes, questions; the quiz leaderboard,
 *   a poll's results, Q&A still open.
 * Writing a question, a poll or the look opens the current live editor
 * (/events/{id}/live?view=…); hosting a quiz opens the presenter screen.
 *
 * On the live APIs. Not in the product (PARITY G97–G100): a count of guests
 * who joined on their phones, pings left today, Q&A spam flags, a Q&A
 * open/closed switch.
 */

import * as React from "react";
import { CheckIcon, DoorOpenIcon, MoreHorizontalIcon, PlusIcon } from "lucide-react";
import type { EventSummary } from "@moa/app-kit";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, cn, toast } from "@moa/ui";

import { useAccess } from "@/features/access";
import { useQr } from "@/features/links";
import type { EventDetail } from "@/features/events";
import {
  NOTIFY_RULE,
  roomAddress,
  roomUrl,
  useFeedback,
  usePollMutations,
  usePolls,
  useQAMutations,
  useQuestions,
  useQuiz,
  useRoundHost,
  useRounds,
  useWinners,
  type Poll,
  type Question,
  type QuizQuestion,
} from "@/features/live";

import { DcEventHeader, stageOf, useDcEvent, type StageKey } from "../event/event-frame";
import { V2 } from "../shell/nav";
import { useDcPage } from "../shell/dc-shell";
import { DcSegmented } from "../ui/controls";
import { DcButton, DcKpiCard, DcPanel, DcPanelHeader, DcTag, type TagTone } from "../ui/primitives";
import { DcErrorState, DcSkeletonPage } from "../ui/states";
import { useIsClient } from "../ui/use-client";

const n = (v: number) => v.toLocaleString("en-IN");
type View = "prepare" | "run" | "results";
const KIND: Record<NonNullable<QuizQuestion["kind"]>, string> = { single: "One right answer", multi: "Several right", true_false: "True or false", type: "Typed answer", order: "Order", poll: "Poll · no score" };
const POLL_KIND: Record<Poll["kind"], string> = { choice: "Multiple choice", words: "Word cloud", rating: "Rating", ranking: "Ranking", text: "Open text" };
const POLL_STATUS: Record<Poll["status"], { tone: TagTone; word: string }> = { draft: { tone: "neutral", word: "Draft" }, live: { tone: "bad", word: "On air" }, closed: { tone: "good", word: "Closed" } };
const editor = (eventId: number, view: string) => `/events/${eventId}/live?view=${view}`;

export function DcEventLive({ eventId, view }: { eventId: number; view?: View }) {
  const { detail, summary } = useDcEvent(eventId);
  const client = useIsClient();
  const [now] = React.useState(() => Date.now());
  const d = detail.data;
  useDcPage({
    crumbs: [{ label: "Events", href: `${V2}/events` }, { label: d?.name ?? "Event", href: `${V2}/events/${eventId}` }, { label: "Live room" }],
    eventId,
  });
  if (detail.isError) return <DcErrorState onRetry={() => detail.refetch()} />;
  if (!d || !client) return <DcSkeletonPage />;
  const stage = stageOf(d, summary.data);
  return (
    <div className="flex flex-col gap-5">
      <DcEventHeader detail={d} summary={summary.data} stage={stage} now={now} />
      <Body key={stage} detail={d} summary={summary.data} stage={stage} initial={view ?? (stage === "live" ? "run" : stage === "closed" || stage === "cancelled" ? "results" : "prepare")} />
    </div>
  );
}

function Body({ detail: d, summary: s, stage, initial }: { detail: EventDetail; summary: EventSummary | undefined; stage: StageKey; initial: View }) {
  const [view, setView] = React.useState<View>(initial);
  const { can } = useAccess();
  const edit = Boolean(can.edit_events);
  const after = stage === "closed" || stage === "cancelled";
  const subtitle =
    view === "prepare"
      ? after
        ? "What was prepared for the room"
        : "Get it ready now — nothing reaches phones or the big screen until you go live on the day"
      : view === "run"
        ? `${n(s?.checked_in ?? 0)} in the house`
        : after
          ? "Read-only now · what happened on phones and the big screen"
          : "So far · what’s happened on phones and the big screen";
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="dc-title-l text-dc-ink">Live room</h2>
          <p className="dc-small text-dc-text">{subtitle}</p>
        </div>
        <DcSegmented
          label="Live room view"
          options={[
            { value: "prepare", label: "Prepare" },
            { value: "run", label: "Run" },
            { value: "results", label: "Results" },
          ]}
          value={view}
          onChange={setView}
        />
      </div>
      {view === "prepare" ? <Prepare eventId={d.id} edit={edit && !after} /> : view === "run" ? <Run detail={d} edit={edit && !after} after={after} /> : <Results eventId={d.id} s={s} />}
    </div>
  );
}

/* ── Prepare (F6.1) ───────────────────────────────────────────────────── */

function Prepare({ eventId, edit }: { eventId: number; edit: boolean }) {
  const quiz = useQuiz(eventId);
  const polls = usePolls(eventId);
  const feedback = useFeedback(eventId);
  const qs = quiz.data?.questions ?? [];
  const seconds = [...new Set(qs.map((q) => q.seconds))];
  const drafts = (polls.data ?? []).filter((p) => p.status === "draft").length;
  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
      <DcPanel className="overflow-hidden">
        <DcPanelHeader eyebrow={quiz.data ? `Quiz — ${quiz.data.title}` : "Quiz"} meta={qs.length ? `${n(qs.length)} questions${seconds.length === 1 ? ` · ${seconds[0]} s each` : ""}` : undefined} action={edit ? "Rules" : undefined} href={editor(eventId, "quiz")} />
        {qs.length ? (
          <ol className="divide-y divide-dc-line">
            {qs.map((q, i) => (
              <li key={q.id} className="grid grid-cols-[24px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 px-5 py-3.5 md:grid-cols-[24px_minmax(0,1fr)_auto_32px]">
                <span className="dc-small text-dc-muted">{i + 1}</span>
                <span className="dc-body min-w-0 text-dc-ink">{q.prompt}</span>
                <span className="max-md:col-start-2 max-md:row-start-2">
                  <DcTag tone="neutral" dot={false}>
                    {KIND[q.kind ?? "single"]}
                  </DcTag>
                </span>
                {edit ? <Menu label={q.prompt} items={[{ label: "Edit in the quiz editor", href: editor(eventId, "quiz") }]} /> : <span className="max-md:hidden" />}
              </li>
            ))}
          </ol>
        ) : (
          <p className="dc-small px-5 py-6 text-dc-muted">{quiz.isLoading ? "Loading…" : "No quiz yet. A few quick questions keep a room together between talks."}</p>
        )}
        {edit ? (
          <div className="flex flex-wrap items-center gap-3 border-t border-dc-line px-5 py-3.5">
            <DcButton size="sm" icon={PlusIcon} href={editor(eventId, "quiz")}>
              {qs.length ? "Add question" : "Write a quiz"}
            </DcButton>
            <span className="dc-caption text-dc-muted">Four to six quick ones work best.</span>
          </div>
        ) : null}
      </DcPanel>
      <div className="flex flex-col gap-5">
        <DcPanel className="overflow-hidden">
          <DcPanelHeader eyebrow="Polls & survey" meta={drafts ? `${n(drafts)} ${drafts === 1 ? "draft" : "drafts"}` : undefined} action={edit ? "New poll" : undefined} href={editor(eventId, "polls")} />
          <ul className="divide-y divide-dc-line">
            {(polls.data ?? []).map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                <span className="dc-body min-w-0 truncate text-dc-ink" title={POLL_KIND[p.kind]}>
                  {p.prompt}
                </span>
                <DcTag tone={POLL_STATUS[p.status].tone}>{POLL_STATUS[p.status].word}</DcTag>
              </li>
            ))}
            <li className="flex items-center justify-between gap-3 px-5 py-3.5">
              <span className="dc-body min-w-0 text-dc-ink" title={feedback.data?.auto_send ? `Sends itself ${feedback.data.delay_minutes} min after the end` : undefined}>
                Feedback survey
              </span>
              <DcTag tone={feedback.data?.questions.length ? "good" : "neutral"}>{feedback.data?.questions.length ? "Ready" : "Not set up"}</DcTag>
            </li>
          </ul>
        </DcPanel>
        <DcPanel className="overflow-hidden">
          <DcPanelHeader eyebrow="Look on the big screen" action={edit ? "Edit →" : undefined} href={editor(eventId, "look")} />
          <div className="flex flex-col gap-3 px-5 py-4">
            <div className="rounded-dc-lg bg-dc-sunken p-3.5">
              <p className="dc-eyebrow text-dc-muted">{qs.length ? `Question 1 of ${qs.length}` : "A question"}</p>
              <p className="dc-body-medium mt-1 text-dc-ink">{qs[0]?.prompt ?? "Your question shows here"}</p>
              <div className="mt-3 grid grid-cols-4 gap-1.5">
                {[
                  ["A", "bg-[#d92d20]"],
                  ["B", "bg-[#1570ef]"],
                  ["C", "bg-[#dc6803]"],
                  ["D", "bg-[#079455]"],
                ].map(([k, bg]) => (
                  <span key={k} className={cn("dc-small-medium rounded-dc-sm px-2 py-1.5 text-white", bg)}>
                    {k}
                  </span>
                ))}
              </div>
            </div>
            <p className="dc-caption text-dc-muted">Answer colours keep a letter for colour-blind players.</p>
          </div>
        </DcPanel>
      </div>
    </div>
  );
}

/* ── Run (F6.2, F6.3) ─────────────────────────────────────────────────── */

function Run({ detail: d, edit, after }: { detail: EventDetail; edit: boolean; after: boolean }) {
  const eventId = d.id;
  const polls = usePolls(eventId);
  const rounds = useRounds(eventId);
  const qa = useQuestions(eventId);
  const pollMut = usePollMutations(eventId);
  const qaMut = useQAMutations(eventId);
  const onAirPoll = (polls.data ?? []).find((p) => p.status === "live");
  const onAirQuiz = (rounds.data ?? []).find((r) => r.status === "live");
  const onAir = Boolean(onAirPoll || onAirQuiz);
  const next: NextItem[] = [
    ...(rounds.data ?? []).filter((r) => r.status === "draft").map((r) => ({ key: `q${r.id}`, title: `Quiz — ${r.title}`, note: `${n(r.questions)} questions · hosted from the presenter`, quiz: true, id: r.id })),
    ...(polls.data ?? []).filter((p) => p.status === "draft").map((p) => ({ key: `p${p.id}`, title: `${p.kind === "choice" ? "Poll" : POLL_KIND[p.kind]} — ${p.prompt}`, note: POLL_KIND[p.kind], quiz: false, id: p.id })),
  ];
  const board = qa.data?.board ?? [];
  const review = qa.data?.to_review ?? [];
  const moderate = (q: Question, action: "approve" | "reject" | "answered") => qaMut.moderate.mutate({ id: q.id, action });
  const launch = (x: NextItem, compact: boolean) =>
    !edit ? null : x.quiz ? (
      <DcButton size="sm" href={`/present/${eventId}`} className={compact ? undefined : "self-center"}>
        Go live
      </DcButton>
    ) : (
      <DcButton size="sm" disabled={pollMut.status.isPending || Boolean(onAirPoll)} onClick={() => pollMut.status.mutate({ id: x.id, status: "live" })}>
        Go live
      </DcButton>
    );

  const reviewPanel = (
    <DcPanel className="overflow-hidden">
      <DcPanelHeader eyebrow="Q&A — to review" meta={qa.data ? (qa.data.approve_first ? `${n(review.length)} waiting · approve before showing` : "questions show as they’re asked") : undefined} />
      {review.length ? (
        <ul className="divide-y divide-dc-line">
          {review.map((q) => (
            <li key={q.id} className="grid grid-cols-[28px_minmax(0,1fr)] items-center gap-x-3 gap-y-2 px-5 py-4 md:grid-cols-[28px_minmax(0,1fr)_auto]">
              <span className="dc-mono text-dc-muted">{n(q.votes)}</span>
              <span className="flex min-w-0 flex-col">
                <span className="dc-body text-dc-ink">{q.text}</span>
                <span className="dc-caption text-dc-muted">{q.author_name || "Anonymous"}</span>
              </span>
              {edit ? (
                <span className="flex gap-1 max-md:col-start-2">
                  <DcButton size="sm" icon={CheckIcon} disabled={qaMut.moderate.isPending} onClick={() => moderate(q, "approve")}>
                    Approve
                  </DcButton>
                  <DcButton size="sm" tone="ghost" disabled={qaMut.moderate.isPending} onClick={() => moderate(q, "reject")}>
                    Reject
                  </DcButton>
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="dc-small px-5 py-6 text-dc-muted">{qa.data?.approve_first ? "Nothing to review. New questions wait here before the room sees them." : "Questions go straight to the board — turn on approval in the Q&A editor to review them first."}</p>
      )}
    </DcPanel>
  );

  const boardPanel = (
    <DcPanel className="overflow-hidden">
      <DcPanelHeader eyebrow="On the board" meta={n(board.length)} />
      {board.length ? (
        <ul className="divide-y divide-dc-line">
          {board.map((q) => (
            <li key={q.id} className="flex items-center justify-between gap-4 px-5 py-3">
              <span className="dc-small min-w-0 text-dc-ink">{q.text}</span>
              {edit ? (
                <button type="button" disabled={qaMut.moderate.isPending} onClick={() => moderate(q, "answered")} className="dc-small-medium shrink-0 rounded-dc-img px-2 py-1 text-dc-ink hover:bg-dc-sunken">
                  Answered
                </button>
              ) : (
                <span className="dc-mono shrink-0 text-dc-muted">{n(q.votes)}</span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="dc-small px-5 py-5 text-dc-muted">Approved questions show here, most votes first.</p>
      )}
    </DcPanel>
  );

  if (onAir)
    return (
      <div className="flex flex-col gap-5">
        {onAirPoll ? (
          <OnAir kind="Poll" title={`${onAirPoll.prompt} — ${n(onAirPoll.results.responses)} ${onAirPoll.results.responses === 1 ? "vote" : "votes"}`}>
            <DcButton size="sm" href={`/screen/${eventId}`}>
              Big screen
            </DcButton>
            {edit ? (
              <DcButton size="sm" tone="accent" disabled={pollMut.status.isPending} onClick={() => pollMut.status.mutate({ id: onAirPoll.id, status: "closed" })}>
                Close poll
              </DcButton>
            ) : null}
          </OnAir>
        ) : onAirQuiz ? (
          <OnAir kind="Quiz" title={`${onAirQuiz.title} — ${n(onAirQuiz.players)} playing`}>
            <DcButton size="sm" tone="accent" href={`/present/${eventId}`}>
              Host it
            </DcButton>
          </OnAir>
        ) : null}
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
          {reviewPanel}
          <div className="flex flex-col gap-5">
            {boardPanel}
            {next.length ? (
              <DcPanel className="overflow-hidden">
                <DcPanelHeader eyebrow="Up next" />
                <ul className="flex flex-col gap-3 px-5 py-4">
                  {next.map((x) => (
                    <li key={x.key} className="flex items-center justify-between gap-3">
                      <span className="flex min-w-0 flex-col">
                        <span className="dc-small-medium truncate text-dc-ink">{x.title}</span>
                        <span className="dc-caption truncate text-dc-muted">{x.note}</span>
                      </span>
                      {launch(x, true)}
                    </li>
                  ))}
                </ul>
              </DcPanel>
            ) : null}
          </div>
        </div>
      </div>
    );

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="flex min-w-0 flex-col gap-5">
        {!after ? (
          <div className="flex flex-col items-center gap-3 rounded-dc-xl border border-dashed border-dc-line-hover px-6 py-12 text-center">
            <span className="grid size-12 place-items-center rounded-full bg-dc-sunken text-dc-ink">
              <DoorOpenIcon className="size-5" strokeWidth={1.75} />
            </span>
            <p className="dc-title-m text-dc-ink">Nothing on air yet</p>
            <p className="dc-small max-w-[440px] text-dc-text">Guests can already ask questions from their phones. Launch something you prepared when you’re ready — phones get one ping when you go live.</p>
            <span className="mt-1 flex flex-wrap justify-center gap-2">
              <DcButton tone="accent" href={`/present/${eventId}`}>
                Open presenter
              </DcButton>
              <DcButton href={`/screen/${eventId}`}>Open big screen</DcButton>
            </span>
          </div>
        ) : null}
        {review.length ? reviewPanel : null}
        {next.length ? (
          <DcPanel className="overflow-hidden">
            <DcPanelHeader eyebrow="Ready to launch" meta={`From Prepare · ${n(next.length)} ${next.length === 1 ? "item" : "items"}`} action={edit ? "Edit in Prepare →" : undefined} href={editor(eventId, "polls")} />
            <ul className="divide-y divide-dc-line">
              {next.map((x) => (
                <li key={x.key} className="flex items-center justify-between gap-3 px-5 py-4">
                  <span className="flex min-w-0 flex-col">
                    <span className="dc-body-medium truncate text-dc-ink">{x.title}</span>
                    <span className="dc-caption text-dc-muted">{x.note}</span>
                  </span>
                  {launch(x, false)}
                </li>
              ))}
            </ul>
          </DcPanel>
        ) : null}
        {board.length ? boardPanel : null}
      </div>
      <div className="flex flex-col gap-5">
        <JoinPanel detail={d} />
        <DcPanel className="overflow-hidden">
          <DcPanelHeader eyebrow="Phone pings" />
          <p className="dc-small px-5 py-4 text-dc-text">{NOTIFY_RULE} Each go-live can ping phones once, so save them for the quiz and the closing.</p>
        </DcPanel>
      </div>
    </div>
  );
}

type NextItem = { key: string; title: string; note: string; quiz: boolean; id: string };

function JoinPanel({ detail: d }: { detail: EventDetail }) {
  const room = { id: d.id, slug: (d as { slug?: string | null }).slug ?? null };
  const url = roomUrl(room);
  const qr = useQr(url, 384, { level: "H", margin: 4 });
  return (
    <DcPanel className="overflow-hidden">
      <DcPanelHeader eyebrow="How guests join" action="Copy link" onAction={() => void navigator.clipboard?.writeText(url).then(() => toast.success("Link copied"))} />
      <div className="flex flex-col items-center gap-3 px-5 py-5">
        <span className="grid size-[132px] place-items-center rounded-dc-img border border-dc-line bg-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {qr ? <img src={qr} alt={`QR code to join the live room at ${roomAddress(room)}`} className="size-[128px]" /> : null}
        </span>
        <span className="dc-mono w-full truncate text-center text-dc-link" title={url}>
          {roomAddress(room)}
        </span>
        <p className="dc-caption text-center text-dc-muted">Shown on the big screen the moment you go live.</p>
      </div>
    </DcPanel>
  );
}

function OnAir({ kind, title, children }: { kind: string; title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-dc-xl bg-dc-hero px-5 py-4 text-dc-on-dark">
      <span className="size-2.5 shrink-0 rounded-full bg-dc-live" aria-hidden="true" />
      <span className="flex min-w-0 flex-1 basis-[240px] flex-col">
        <span className="dc-eyebrow text-dc-accent">On air · {kind}</span>
        <span className="dc-body-medium sm:truncate">{title}</span>
      </span>
      <span className="flex gap-2 max-sm:w-full max-sm:pl-6.5">{children}</span>
    </div>
  );
}

/* ── Results (F6.4) ───────────────────────────────────────────────────── */

function Results({ eventId, s }: { eventId: number; s: EventSummary | undefined }) {
  const rounds = useRounds(eventId);
  const polls = usePolls(eventId);
  const qa = useQuestions(eventId);
  const quiz = useQuiz(eventId);
  const played = (rounds.data ?? []).filter((r) => r.status !== "draft");
  const round = played.at(-1) ?? null;
  const winners = useWinners(eventId, round?.id ?? null, 10);
  const host = useRoundHost(eventId, null, false, !round);
  const players = Math.max(0, ...played.map((r) => r.players), quiz.data?.players ?? 0);
  const pollList = (polls.data ?? []).filter((p) => p.status !== "draft");
  const votes = pollList.reduce((t, p) => t + p.results.responses, 0);
  const answered = qa.data?.answered.length ?? 0;
  const open = [...(qa.data?.board ?? [])].sort((a, b) => b.votes - a.votes);
  const asked = open.length + answered + (qa.data?.to_review.length ?? 0) + (qa.data?.rejected ?? 0);
  const shown = pollList.find((p) => p.results.choices?.length) ?? pollList[0];
  const total = round?.questions ?? quiz.data?.questions.length ?? 0;
  const rows: Row[] = winners.data ? winners.data.map((w) => ({ ...w, winner: Boolean(w.registration?.position) })) : (host.data?.leaderboard ?? []).map((r) => ({ ...r, winner: false }));
  const words = pollList.filter((p) => p.kind === "words").length;
  const others = pollList.length - words;
  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <DcKpiCard compact label="In the house" value={n(s?.checked_in ?? 0)} caption={s?.registered ? `of ${n(s.registered)} registered` : undefined} />
        <DcKpiCard compact label="Quiz players" value={n(players)} caption={total ? `${n(total)} questions` : "No quiz"} />
        <DcKpiCard compact label="Poll votes" value={n(votes)} caption={pollList.length ? [others ? `${n(others)} ${others === 1 ? "poll" : "polls"}` : "", words ? `${n(words)} word ${words === 1 ? "cloud" : "clouds"}` : ""].filter(Boolean).join(" + ") : "No polls"} />
        <DcKpiCard compact label="Questions" value={n(asked)} caption={`${n(answered)} answered on stage · ${n(open.length)} open`} />
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
        <DcPanel className="overflow-hidden">
          <DcPanelHeader eyebrow={round ? `Quiz — ${round.title}` : "Quiz"} meta={players ? `${n(players)} played` : undefined} action={rows.length ? "Download CSV" : undefined} onAction={() => downloadBoard(rows, eventId)} />
          {rows.length ? (
            <ol className="divide-y divide-dc-line">
              {rows.map((r) => (
                <li key={`${r.rank}-${r.name}`} className="grid grid-cols-[24px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-5 py-3.5 md:grid-cols-[24px_minmax(0,1fr)_48px_96px_96px]">
                  <span className="dc-small text-dc-muted">{r.rank}</span>
                  <span className="dc-body min-w-0 truncate text-dc-ink">
                    {r.name}
                    {r.team ? <span className="dc-small text-dc-muted"> · {r.team}</span> : null}
                  </span>
                  <span className="dc-small text-dc-text max-md:hidden">{r.correct != null && total ? `${r.correct}/${total}` : ""}</span>
                  <span className="dc-small text-dc-ink">{n(r.score)} pts</span>
                  <span className="flex justify-end max-md:col-start-2 max-md:justify-start max-md:empty:hidden">{r.winner ? <DcTag tone="good">Winner</DcTag> : null}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="dc-small px-5 py-6 text-dc-muted">Nobody played a quiz.</p>
          )}
          <p className="dc-caption border-t border-dc-line bg-dc-sunken px-5 py-3 text-dc-muted">Winners are marked from the quiz editor and show on their registration.</p>
        </DcPanel>
        <div className="flex flex-col gap-5">
          {shown ? (
            <DcPanel className="overflow-hidden">
              <DcPanelHeader eyebrow={`Poll — ${shown.prompt.length > 30 ? `${shown.prompt.slice(0, 29).trimEnd()}…` : shown.prompt}`} meta={`${n(shown.results.responses)} votes`} />
              <div className="flex flex-col gap-3.5 px-5 py-4">
                {(shown.results.choices ?? []).map((c, i) => (
                  <div key={c.label} className="flex flex-col gap-1.5">
                    <span className="flex items-center justify-between gap-3">
                      <span className="dc-small text-dc-ink">{c.label}</span>
                      <span className={cn("dc-small text-dc-ink", i === 0 && "font-medium")}>{Math.round(c.pct)}%</span>
                    </span>
                    <span className="block h-2 overflow-hidden rounded-dc-sm bg-dc-sunken">
                      <span className={cn("block h-full rounded-dc-sm", i === 0 ? "bg-dc-chart" : "bg-dc-chart-muted")} style={{ width: `${Math.min(100, c.pct)}%` }} />
                    </span>
                  </div>
                ))}
                {(shown.results.words ?? []).length ? <p className="dc-small text-dc-ink">{(shown.results.words ?? []).slice(0, 12).map((w) => w.word).join(" · ")}</p> : null}
              </div>
            </DcPanel>
          ) : null}
          <DcPanel className="overflow-hidden">
            <DcPanelHeader eyebrow="Q&A — still open" meta={`${n(open.length)} ${open.length === 1 ? "question" : "questions"}`} />
            {open.length ? (
              <ul className="divide-y divide-dc-line">
                {open.slice(0, 8).map((q) => (
                  <li key={q.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <span className="dc-small min-w-0 text-dc-ink">{q.text}</span>
                    <span className="dc-small shrink-0 text-dc-text">
                      {n(q.votes)} {q.votes === 1 ? "vote" : "votes"}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="dc-small px-5 py-5 text-dc-muted">Every question was answered.</p>
            )}
          </DcPanel>
          <div className="flex items-center justify-between gap-3 rounded-dc-lg border border-dc-info-line bg-dc-link-soft px-4 py-3">
            <span className="flex min-w-0 flex-col">
              <span className="dc-small-medium text-dc-ink">Looking for the feedback survey?</span>
              <span className="dc-caption text-dc-text">It lives in Closeout with the ratings and reviews.</span>
            </span>
            <DcButton size="sm" href={`${V2}/events/${eventId}/closeout`} className="shrink-0">
              Open Closeout
            </DcButton>
          </div>
        </div>
      </div>
    </div>
  );
}

type Row = { rank: number; name: string; score: number; correct?: number | null; team?: string | null; winner: boolean };

function downloadBoard(rows: Row[], eventId: number) {
  const esc = (v: string | number) => `"${String(v).replaceAll('"', '""')}"`;
  const lines = [["Rank", "Name", "Team", "Correct", "Score", "Winner"], ...rows.map((r) => [r.rank, r.name, r.team ?? "", r.correct ?? "", r.score, r.winner ? "Yes" : ""])];
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([lines.map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv" }));
  a.download = `quiz-${eventId}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

function Menu({ label, items }: { label: string; items: { label: string; href: string }[] }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-label={`More for ${label}`} className="grid size-8 place-items-center justify-self-end rounded-dc-img text-dc-text hover:bg-dc-sunken hover:text-dc-ink max-md:hidden">
          <MoreHorizontalIcon className="size-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[200px]">
        {items.map((it) => (
          <DropdownMenuItem key={it.label} asChild>
            <a href={it.href}>{it.label}</a>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

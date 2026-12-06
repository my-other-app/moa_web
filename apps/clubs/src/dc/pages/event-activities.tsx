"use client";

/**
 * Event day › Activities (Figma F19.1–F19.4).
 *
 * Things guests do on the day: the competition (hackathon), the quest, the
 * live room's quiz and the games add-on, filtered by kind.
 * - Before (F19.1): every activity with kind, when, prize and whether it's
 *   ready; the hackathon's set-up (tracks, teams, judges, scoring).
 * - Live, competition (F19.2): submitted, office hours, quest players; the
 *   teams not submitted first. Judging (F19.3): the board as judges score,
 *   each judge's progress, ties.
 * - After (F19.4): one figure per activity, results to publish, projects.
 * Editing anything opens the current pages (/events/{id}/competition,
 * /quests, /games, /live).
 *
 * Not in the product (PARITY G101–G104): matching solo people into teams,
 * reminding judges or teams from here, a judge's own scoring link, an
 * activity's time and prize outside the competition.
 */

import * as React from "react";
import { MoreHorizontalIcon, PlusIcon } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, cn } from "@moa/ui";

import { useCompetition, type Competition, type Team } from "@/features/competition";
import type { EventDetail } from "@/features/events";
import { useGamesSettings } from "@/features/games";
import { useQuiz } from "@/features/live";
import { useQuestAdmin, useQuestDashboard } from "@/features/quests";

import { DcEventHeader, stageOf, useDcEvent, type StageKey } from "../event/event-frame";
import { V2 } from "../shell/nav";
import { useDcPage } from "../shell/dc-shell";
import { DcSegmented } from "../ui/controls";
import { DcButton, DcDataBar, DcKpiCard, DcPanel, DcPanelHeader, DcTag, type TagTone } from "../ui/primitives";
import { DcErrorState, DcSkeletonPage } from "../ui/states";
import { useIsClient } from "../ui/use-client";

const n = (v: number) => v.toLocaleString("en-IN");
const hm = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false }) : null);
const left = (iso: string, now: number) => {
  const m = Math.round((new Date(iso).getTime() - now) / 60_000);
  if (m <= 0) return "closed";
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min left` : `${m} min left`;
};
type Kind = "competition" | "quest" | "quiz" | "game";
const KIND_LABEL: Record<Kind, string> = { competition: "Competition", quest: "Quest", quiz: "Quiz", game: "Game" };
type Activity = { key: string; kind: Kind; title: string; note: string; when: string; prize: string; tag: { tone: TagTone; word: string }; href: string };
const OVERLAY = "dc border-dc-line bg-dc-bg text-dc-ink";
const old = (id: number, page: string, view?: string) => `/events/${id}/${page}${view ? `?view=${view}` : ""}`;

export function DcEventActivities({ eventId, view }: { eventId: number; view?: "teams" | "judging" }) {
  const { detail, summary } = useDcEvent(eventId);
  const client = useIsClient();
  const [now] = React.useState(() => Date.now());
  const d = detail.data;
  useDcPage({
    crumbs: [{ label: "Events", href: `${V2}/events` }, { label: d?.name ?? "Event", href: `${V2}/events/${eventId}` }, { label: "Activities" }],
    eventId,
  });
  if (detail.isError) return <DcErrorState onRetry={() => detail.refetch()} />;
  if (!d || !client) return <DcSkeletonPage />;
  const stage = stageOf(d, summary.data);
  return (
    <div className="flex flex-col gap-5">
      <DcEventHeader detail={d} summary={summary.data} stage={stage} now={now} />
      <Body key={stage} detail={d} stage={stage} now={now} view={view} />
    </div>
  );
}

function useActivities(eventId: number) {
  const comp = useCompetition(eventId);
  const quest = useQuestAdmin(eventId);
  const dash = useQuestDashboard(eventId, Boolean(quest.data?.enabled));
  const quiz = useQuiz(eventId);
  const games = useGamesSettings(eventId);
  const list: Activity[] = [];
  const c = comp.data;
  if (c?.settings.enabled) {
    const close = hm(c.settings.submissions_close_at);
    const prizes = c.tracks.map((t) => t.prize).filter(Boolean) as string[];
    const noJudges = !c.judges.length;
    list.push({
      key: "competition",
      kind: "competition",
      title: "Hackathon",
      note: [c.tracks.length ? `${n(c.tracks.length)} ${c.tracks.length === 1 ? "track" : "tracks"}` : "No tracks yet", `teams of ${c.settings.team_min}–${c.settings.team_max}`, close ? `submit by ${close}` : null].filter(Boolean).join(" · "),
      when: close ? `until ${close}` : "—",
      prize: prizes.length === 1 ? prizes[0]! : prizes.length ? `${n(prizes.length)} track prizes` : "—",
      tag: noJudges ? { tone: "warn", word: "No judges yet" } : !c.tracks.length ? { tone: "warn", word: "No tracks yet" } : { tone: "good", word: "Ready" },
      href: old(eventId, "competition"),
    });
  }
  const q = quest.data;
  if (q && (q.enabled || q.tasks.length)) {
    const unlinked = q.stations.filter((s) => s.active && !s.link).length;
    const reward = q.milestones.flatMap((m) => m.rewards)[0]?.name;
    const from = hm(q.starts_at);
    const to = hm(q.ends_at);
    list.push({
      key: "quest",
      kind: "quest",
      title: q.title || "Quest",
      note: `${n(q.tasks.length)} ${q.tasks.length === 1 ? "task" : "tasks"}${q.milestones.length ? ` · ${n(q.milestones.length)} ${q.milestones.length === 1 ? "milestone" : "milestones"}` : ""}`,
      when: from && to ? `${from}–${to}` : from ? `from ${from}` : "All day",
      prize: reward ?? "—",
      tag: !q.enabled ? { tone: "neutral", word: "Draft" } : unlinked ? { tone: "warn", word: `${n(unlinked)} ${unlinked === 1 ? "station needs" : "stations need"} a link` } : { tone: "good", word: "Ready" },
      href: old(eventId, "quests"),
    });
  }
  const z = quiz.data;
  if (z && z.questions.length) {
    list.push({ key: "quiz", kind: "quiz", title: z.title || "Quiz", note: `${n(z.questions.length)} questions on the Live room screen`, when: "—", prize: "—", tag: z.status === "ended" ? { tone: "neutral", word: "Played" } : z.status === "live" ? { tone: "bad", word: "On air" } : { tone: "good", word: "Ready" }, href: `${V2}/events/${eventId}/day/live` });
  }
  const g = games.data;
  if (g?.cards_on) list.push({ key: "cards", kind: "game", title: g.cards_name || "Hero Cards", note: "Collect cards by meeting people", when: "All day", prize: "—", tag: { tone: "good", word: "On" }, href: old(eventId, "games") });
  if (g?.hunt_on) list.push({ key: "hunt", kind: "game", title: g.hunt_name || "Scavenger Hunt", note: "Find the codes around the venue", when: "All day", prize: "—", tag: { tone: "good", word: "On" }, href: old(eventId, "games") });
  return { list, comp: c, quest: q, dash: dash.data, quiz: z, loading: comp.isLoading || quest.isLoading };
}

function Body({ detail: d, stage, now, view }: { detail: EventDetail; stage: StageKey; now: number; view?: "teams" | "judging" }) {
  const a = useActivities(d.id);
  const live = stage === "live";
  const after = stage === "closed" || stage === "cancelled";
  const [kind, setKind] = React.useState<Kind | "all">(live && a.comp?.settings.enabled ? "competition" : "all");
  const [sub, setSub] = React.useState<"teams" | "judging">(view ?? "teams");
  if (after) return <After eventId={d.id} a={a} />;
  const kinds = (Object.keys(KIND_LABEL) as Kind[]).filter((k) => a.list.some((x) => x.kind === k));
  const shown = kind === "all" ? a.list : a.list.filter((x) => x.kind === kind);
  const hack = live && kind === "competition" && a.comp;
  const c = a.comp;
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="dc-title-l text-dc-ink">{hack ? (sub === "judging" ? "Judging" : "Hackathon") : "Activities"}</h2>
          <p className="dc-small text-dc-text">
            {hack && c
              ? sub === "judging"
                ? `${n(c.judges.length)} ${c.judges.length === 1 ? "judge" : "judges"} · ${n(c.figures.submitted)} projects`
                : c.settings.submissions_open
                  ? c.settings.submissions_close_at
                    ? `Submissions close at ${hm(c.settings.submissions_close_at)} · ${left(c.settings.submissions_close_at, now)}`
                    : "Submissions are open"
                  : "Submissions are closed"
              : "Things guests do on the day — they join from their ticket page, nothing to install"}
          </p>
        </div>
        {hack ? (
          <DcSegmented
            label="Hackathon view"
            options={[
              { value: "teams", label: "Teams" },
              { value: "judging", label: "Judging" },
            ]}
            value={sub}
            onChange={setSub}
          />
        ) : (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <DcButton tone="accent" icon={PlusIcon}>
                Add activity
              </DcButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className={cn(OVERLAY, "min-w-[220px]")}>
              {[
                { label: "Hackathon", href: old(d.id, "competition") },
                { label: "Quest", href: old(d.id, "quests") },
                { label: "Quiz or poll", href: `${V2}/events/${d.id}/day/live` },
                { label: "Hero Cards or Scavenger Hunt", href: old(d.id, "games") },
              ].map((it) => (
                <DropdownMenuItem key={it.label} asChild>
                  <a href={it.href}>{it.label}</a>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      {kinds.length ? (
        <div className="flex flex-wrap gap-2">
          <Chip on={kind === "all"} label="All" count={a.list.length} onClick={() => setKind("all")} />
          {kinds.map((k) => (
            <Chip key={k} on={kind === k} label={KIND_LABEL[k]} count={a.list.filter((x) => x.kind === k).length} onClick={() => setKind(k)} />
          ))}
        </div>
      ) : null}
      {hack && c ? (
        sub === "judging" ? (
          <Judging c={c} eventId={d.id} />
        ) : (
          <Teams c={c} eventId={d.id} questPlaying={a.dash?.participants ?? null} questDone={a.dash?.milestones.at(-1)?.unlocked ?? null} />
        )
      ) : (
        <>
          <Planned list={shown} loading={a.loading} eventId={d.id} />
          {c?.settings.enabled && (kind === "all" || kind === "competition") ? <SetUp c={c} eventId={d.id} /> : null}
          <div className="rounded-dc-lg border border-dc-info-line bg-dc-link-soft px-4 py-3">
            <p className="dc-small-medium text-dc-ink">Guests take part from their ticket</p>
            <p className="dc-caption text-dc-text">Team sign-up, quest progress and quiz answers all live on the guest’s ticket page.</p>
          </div>
        </>
      )}
    </div>
  );
}

/* ── Before (F19.1) ───────────────────────────────────────────────────── */

const ROW = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-5 py-3.5 md:grid-cols-[minmax(0,1fr)_112px_104px_150px_200px_32px]";

function Planned({ list, loading, eventId }: { list: Activity[]; loading: boolean; eventId: number }) {
  return (
    <DcPanel className="overflow-hidden">
      <DcPanelHeader eyebrow="Planned" meta={`${n(list.length)} ${list.length === 1 ? "activity" : "activities"}`} />
      {list.length ? (
        <>
          <div className={cn(ROW, "dc-caption border-b border-dc-line bg-dc-sunken py-2.5 text-dc-muted uppercase max-md:hidden")}>
            <span>Activity</span>
            <span>Kind</span>
            <span>When</span>
            <span>Prize</span>
            <span />
            <span />
          </div>
          <ul className="divide-y divide-dc-line">
            {list.map((x) => (
              <li key={x.key} className={ROW}>
                <span className="flex min-w-0 flex-col">
                  <span className="dc-body text-dc-ink">{x.title}</span>
                  <span className="dc-caption truncate text-dc-muted">{x.note}</span>
                </span>
                <span className="dc-small text-dc-ink max-md:hidden">{KIND_LABEL[x.kind]}</span>
                <span className="dc-mono text-dc-ink max-md:hidden">{x.when}</span>
                <span className="dc-small truncate text-dc-ink max-md:hidden">{x.prize}</span>
                <span className="flex justify-end max-md:row-span-2 max-md:col-start-2 max-md:row-start-1">
                  <DcTag tone={x.tag.tone} dot={x.tag.tone !== "neutral"}>
                    {x.tag.word}
                  </DcTag>
                </span>
                <Menu label={x.title} items={[{ label: "Open", href: x.href }]} />
              </li>
            ))}
          </ul>
        </>
      ) : (
        <div className="flex flex-col items-start gap-3 px-5 py-6">
          <p className="dc-small text-dc-muted">{loading ? "Loading…" : "Nothing planned yet. A hackathon, a booth quest or a quick quiz gives people a reason to talk."}</p>
          {!loading ? (
            <span className="flex flex-wrap gap-2">
              <DcButton size="sm" href={old(eventId, "competition")}>
                Set up a hackathon
              </DcButton>
              <DcButton size="sm" href={old(eventId, "quests")}>
                Make a quest
              </DcButton>
              <DcButton size="sm" href={`${V2}/events/${eventId}/day/live`}>
                Write a quiz
              </DcButton>
            </span>
          ) : null}
        </div>
      )}
    </DcPanel>
  );
}

function SetUp({ c, eventId }: { c: Competition; eventId: number }) {
  const pending = c.judges.filter((j) => j.scored === 0);
  const rows = [
    { title: "Tracks", body: c.tracks.length ? c.tracks.map((t) => t.name).join(" · ") : "No tracks yet", action: "Edit", href: old(eventId, "competition", "tracks") },
    { title: "Teams", body: `${n(c.figures.teams)} ${c.figures.teams === 1 ? "team" : "teams"} formed · ${n(c.figures.seekers)} ${c.figures.seekers === 1 ? "person" : "people"} still looking for a team`, action: c.figures.seekers ? `See ${n(c.figures.seekers)} looking` : "Open", href: old(eventId, "competition", "teams") },
    { title: "Judges", body: c.judges.length ? `${n(c.judges.length)} ${c.judges.length === 1 ? "judge" : "judges"}${pending.length && c.figures.scored_pairs ? ` · ${pending.map((j) => j.name).join(", ")} not scored yet` : ""}` : "No judges yet", action: c.judges.length ? "Edit" : "Add judges", href: old(eventId, "competition", "judging") },
    { title: "Scoring", body: c.settings.rubric.length ? `${c.settings.rubric.map((r) => `${r.label} ${r.weight}`).join(" · ")} — out of ${c.settings.rubric.reduce((t, r) => t + r.weight, 0)}` : "No rubric yet", action: "Edit", href: old(eventId, "competition", "judging") },
  ];
  return (
    <DcPanel className="overflow-hidden">
      <DcPanelHeader eyebrow="Hackathon set-up" meta={c.settings.teams_locked ? "teams are locked" : "teams form before the day"} />
      <ul className="divide-y divide-dc-line">
        {rows.map((r) => (
          <li key={r.title} className="flex items-center justify-between gap-4 px-5 py-3.5">
            <span className="flex min-w-0 flex-col">
              <span className="dc-body text-dc-ink">{r.title}</span>
              <span className="dc-caption text-dc-muted">{r.body}</span>
            </span>
            <DcButton size="sm" href={r.href} className="shrink-0">
              {r.action}
            </DcButton>
          </li>
        ))}
      </ul>
    </DcPanel>
  );
}

/* ── Live (F19.2, F19.3) ──────────────────────────────────────────────── */

function teamState(t: Team): { tone: TagTone; word: string } {
  if (t.submission.status === "complete") return { tone: "good", word: "Sent in" };
  if (t.submission.status === "in_progress") return { tone: "warn", word: t.submission.missing.length ? `Missing ${t.submission.missing.length === 1 ? t.submission.missing[0] : `${t.submission.missing.length} things`}` : "In progress" };
  return { tone: "neutral", word: "Not started" };
}
const TEAM = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-5 py-3.5 md:grid-cols-[minmax(0,1fr)_180px_72px_80px_190px_32px]";

function Teams({ c, eventId, questPlaying, questDone }: { c: Competition; eventId: number; questPlaying: number | null; questDone: number | null }) {
  const order = { nothing: 0, in_progress: 1, complete: 2 } as const;
  const teams = [...c.teams].sort((a, b) => order[a.submission.status] - order[b.submission.status] || a.name.localeCompare(b.name));
  const last = c.teams.map((t) => t.submission.completed_at).filter(Boolean).sort().at(-1);
  const slots = c.mentors.flatMap((m) => m.slots);
  const booked = slots.filter((x) => x.team_id).length;
  const notIn = c.figures.teams - c.figures.submitted;
  const fieldLabel = Object.fromEntries(c.settings.requirements.map((r) => [r.key, r.label]));
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        <DcKpiCard compact label="Submitted" value={`${n(c.figures.submitted)} of ${n(c.figures.teams)}`} caption={last ? `Last one at ${hm(last)}` : "None yet"} />
        <DcKpiCard compact label="Office hours" value={slots.length ? `${n(booked)} booked` : "None"} caption={slots.length ? `of ${n(slots.length)} slots · ${n(c.mentors.length)} ${c.mentors.length === 1 ? "mentor" : "mentors"}` : "No mentors set up"} href={old(eventId, "competition", "hours")} />
        {questPlaying != null ? <DcKpiCard compact label="Quest" value={`${n(questPlaying)} playing`} caption={questDone != null ? `${n(questDone)} reached the last milestone` : undefined} href={old(eventId, "quests")} /> : <DcKpiCard compact label="People in teams" value={n(c.figures.people)} caption={`${n(c.figures.seekers)} still looking`} />}
      </div>
      {notIn > 0 && c.settings.submissions_open ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-dc-lg border border-dc-warn-line bg-dc-warn-bg px-4 py-3">
          <span className="flex min-w-0 flex-col">
            <span className="dc-small-medium text-dc-ink">
              {n(notIn)} {notIn === 1 ? "team hasn’t" : "teams haven’t"} submitted
            </span>
            <span className="dc-caption text-dc-text">Send them a message from Messages, or close submissions when time’s up.</span>
          </span>
          <DcButton size="sm" href={`${V2}/events/${eventId}/messages`} className="shrink-0">
            Message guests
          </DcButton>
        </div>
      ) : null}
      <DcPanel className="overflow-hidden">
        <DcPanelHeader eyebrow="Teams" meta="not submitted first" action="Open teams" href={old(eventId, "competition", "submissions")} />
        <div className={cn(TEAM, "dc-caption border-b border-dc-line bg-dc-sunken py-2.5 text-dc-muted uppercase max-md:hidden")}>
          <span>Team</span>
          <span>Track</span>
          <span>People</span>
          <span>Sent in</span>
          <span />
          <span />
        </div>
        <ul className="divide-y divide-dc-line">
          {teams.map((t) => {
            const st = teamState(t);
            const added = Object.keys(t.submission.fields).filter((k) => t.submission.fields[k]);
            return (
              <li key={t.id} className={TEAM}>
                <span className="flex min-w-0 flex-col">
                  <span className="dc-body text-dc-ink">{t.name}</span>
                  <span className="dc-caption truncate text-dc-muted">{added.length ? added.map((k) => fieldLabel[k] ?? k).join(" · ") : "Nothing added yet"}</span>
                </span>
                <span className="dc-small text-dc-ink max-md:hidden">{t.track ?? "—"}</span>
                <span className="dc-small text-dc-ink max-md:hidden">{n(t.members.length)}</span>
                <span className="dc-mono text-dc-ink max-md:hidden">{hm(t.submission.completed_at) ?? "—"}</span>
                <span className="flex justify-end max-md:col-start-2 max-md:row-start-1">
                  <DcTag tone={st.tone} dot={st.tone !== "neutral"}>
                    {st.word}
                  </DcTag>
                </span>
                <Menu label={t.name} items={[{ label: "Open the team", href: old(eventId, "competition", "teams") }]} />
              </li>
            );
          })}
        </ul>
      </DcPanel>
    </>
  );
}

function Judging({ c, eventId }: { c: Competition; eventId: number }) {
  const entries = c.board.filter((r) => r.score != null);
  const scoredTotal = c.figures.scored_pairs;
  const possible = c.judges.length * c.figures.submitted;
  const ties = entries.filter((r, i) => entries.some((o, j) => j !== i && o.rank === r.rank));
  const tiedRank = ties[0]?.rank;
  const tiedNames = ties.filter((r) => r.rank === tiedRank).map((r) => r.name);
  const ord = (k: number) => `${k}${k % 10 === 1 && k !== 11 ? "st" : k % 10 === 2 && k !== 12 ? "nd" : k % 10 === 3 && k !== 13 ? "rd" : "th"}`;
  return (
    <>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <DcPanel className="overflow-hidden">
          <DcPanelHeader eyebrow="Leaderboard" meta="updates as judges score" action="Open judging" href={old(eventId, "competition", "leaderboard")} />
          <div className="dc-caption grid grid-cols-[28px_minmax(0,1fr)_72px_64px] gap-x-3 border-b border-dc-line bg-dc-sunken px-5 py-2.5 text-dc-muted uppercase md:grid-cols-[28px_minmax(0,1.4fr)_minmax(0,1fr)_72px_64px]">
            <span>#</span>
            <span>Team</span>
            <span className="max-md:hidden">Track</span>
            <span className="text-right">Scored</span>
            <span className="text-right">Average</span>
          </div>
          {entries.length ? (
            <ol className="divide-y divide-dc-line">
              {entries.map((r) => (
                <li key={r.team_id} className={cn("grid grid-cols-[28px_minmax(0,1fr)_72px_64px] items-center gap-x-3 px-5 py-3 md:grid-cols-[28px_minmax(0,1.4fr)_minmax(0,1fr)_72px_64px]", r.rank === tiedRank && "bg-dc-link-soft")}>
                  <span className="dc-small text-dc-ink">{r.rank ?? "–"}</span>
                  <span className="dc-body-medium truncate text-dc-ink">{r.name}</span>
                  <span className="dc-small truncate text-dc-text max-md:hidden">{r.track ?? "—"}</span>
                  <span className="dc-mono text-right text-dc-text">
                    {r.judges_scored} / {r.judges_total}
                  </span>
                  <span className="dc-mono-medium text-right text-dc-ink">{r.score?.toFixed(1)}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="dc-small px-5 py-6 text-dc-muted">No scores yet. The board fills in as judges score.</p>
          )}
        </DcPanel>
        <DcPanel className="overflow-hidden">
          <DcPanelHeader eyebrow="Judges" meta={possible ? `${n(scoredTotal)} of ${n(possible)} scores in` : undefined} />
          {c.judges.length ? (
            <ul className="divide-y divide-dc-line">
              {c.judges.map((j) => {
                const share = c.figures.submitted ? j.scored / c.figures.submitted : 0;
                return (
                  <li key={j.id} className="flex items-center justify-between gap-4 px-5 py-3">
                    <span className="flex min-w-0 flex-col">
                      <span className="dc-small-medium text-dc-ink">{j.name}</span>
                      <span className="dc-caption text-dc-muted">
                        {n(j.scored)} of {n(c.figures.submitted)} scored
                      </span>
                    </span>
                    <DcDataBar share={share} tone={share >= 1 ? "good" : share < 0.4 ? "warn" : "data"} className="w-[72px] shrink-0" />
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="dc-small px-5 py-5 text-dc-muted">No judges yet.</p>
          )}
        </DcPanel>
      </div>
      {tiedNames.length > 1 && tiedRank ? (
        <div className="rounded-dc-lg border border-dc-info-line bg-dc-link-soft px-4 py-3">
          <p className="dc-small-medium text-dc-ink">
            {tiedNames.slice(0, -1).join(", ")} and {tiedNames.at(-1)} are tied for {ord(tiedRank)}
          </p>
          <p className="dc-caption text-dc-text">A tie can settle as the last judges score. You can also break it yourself in Results before publishing.</p>
        </div>
      ) : null}
    </>
  );
}

/* ── After (F19.4) ────────────────────────────────────────────────────── */

function After({ eventId, a }: { eventId: number; a: ReturnType<typeof useActivities> }) {
  const c = a.comp;
  const projects = c ? [...c.teams].filter((t) => t.submission.status === "complete").sort((x, y) => (y.score ?? -1) - (x.score ?? -1)) : [];
  const req = c?.settings.requirements ?? [];
  const linkKey = req.find((r) => /repo|github|code|link|url/i.test(r.key))?.key;
  const titleKey = req.find((r) => /name|title/i.test(r.key))?.key;
  const pitchKey = req.find((r) => /pitch|desc|summary|about/i.test(r.key))?.key;
  const close = c ? hm(c.settings.submissions_closed_at ?? c.settings.submissions_close_at) : null;
  const tiles: { label: string; value: string; caption?: string; href?: string }[] = [];
  if (c?.settings.enabled) tiles.push({ label: "Hackathon", value: `${n(c.figures.submitted)} projects`, caption: `${n(c.figures.teams)} teams · ${n(c.figures.people)} people`, href: old(eventId, "competition") });
  if (a.quest?.enabled && a.dash) tiles.push({ label: a.quest.title || "Quest", value: `${n(a.dash.milestones.at(-1)?.unlocked ?? 0)} finished`, caption: `${n(a.dash.rewards.reduce((t, r) => t + r.collected, 0))} rewards collected`, href: old(eventId, "quests") });
  if (a.quiz?.questions.length) tiles.push({ label: a.quiz.title || "Quiz", value: `${n(a.quiz.players)} played`, caption: `${n(a.quiz.questions.length)} questions`, href: `${V2}/events/${eventId}/day/live` });
  return (
    <div className="flex flex-col gap-5">
      <div className="flex min-w-0 flex-col gap-1">
        <h2 className="dc-title-l text-dc-ink">Activities</h2>
        <p className="dc-small text-dc-text">{close ? `Submissions closed at ${close}` : "Everything’s closed"}</p>
      </div>
      {tiles.length ? (
        <div className={cn("grid gap-3 sm:gap-4", tiles.length >= 3 ? "sm:grid-cols-3" : tiles.length === 2 ? "sm:grid-cols-2" : "")}>
          {tiles.map((t) => (
            <DcKpiCard compact key={t.label} label={t.label} value={t.value} caption={t.caption} href={t.href} />
          ))}
        </div>
      ) : (
        <p className="dc-small text-dc-muted">No activities ran at this event.</p>
      )}
      {c?.settings.enabled && c.board.some((r) => r.score != null) ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-dc-lg border border-dc-info-line bg-dc-link-soft px-4 py-3">
          <span className="flex min-w-0 flex-col">
            <span className="dc-small-medium text-dc-ink">Winners are ready to announce</span>
            <span className="dc-caption text-dc-text">Check them and set places in Results.</span>
          </span>
          <DcButton size="sm" href={`/events/${eventId}/results`} className="shrink-0">
            Go to Results
          </DcButton>
        </div>
      ) : null}
      {projects.length ? (
        <DcPanel className="overflow-hidden">
          <DcPanelHeader eyebrow="Projects" meta={`${n(projects.length)} sent in`} action="Open submissions" href={old(eventId, "competition", "submissions")} />
          <div className="dc-caption grid grid-cols-[minmax(0,1fr)_64px] gap-x-4 border-b border-dc-line bg-dc-sunken px-5 py-2.5 text-dc-muted uppercase md:grid-cols-[minmax(0,2.4fr)_minmax(0,1fr)_64px_96px]">
            <span>Project</span>
            <span className="max-md:hidden">Track</span>
            <span className="text-right">Score</span>
            <span className="max-md:hidden" />
          </div>
          <ul className="divide-y divide-dc-line">
            {projects.map((t) => {
              const f = t.submission.fields;
              const link = linkKey ? f[linkKey] : undefined;
              return (
                <li key={t.id} className="grid grid-cols-[minmax(0,1fr)_64px] items-center gap-x-4 px-5 py-3.5 md:grid-cols-[minmax(0,2.4fr)_minmax(0,1fr)_64px_96px]">
                  <span className="flex min-w-0 flex-col">
                    <span className="dc-body text-dc-ink">{(titleKey && f[titleKey]) || t.name}</span>
                    <span className="dc-caption truncate text-dc-muted">{[titleKey && f[titleKey] ? t.name : null, pitchKey ? f[pitchKey] : null].filter(Boolean).join(" · ") || `${n(t.members.length)} people`}</span>
                  </span>
                  <span className="dc-small text-dc-ink max-md:hidden">{t.track ?? "—"}</span>
                  <span className="dc-mono-medium text-right text-dc-ink">{t.score != null ? t.score.toFixed(1) : "–"}</span>
                  <span className="text-right max-md:hidden">
                    {link && /^https?:\/\//.test(link) ? (
                      <a href={link} target="_blank" rel="noreferrer" className="dc-small-medium text-dc-ink hover:underline">
                        {linkKey && /repo|github|code/i.test(linkKey) ? "Open repo" : "Open link"}
                      </a>
                    ) : null}
                  </span>
                </li>
              );
            })}
          </ul>
        </DcPanel>
      ) : null}
    </div>
  );
}

function Chip({ on, label, count, onClick }: { on: boolean; label: string; count: number; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn("dc-small-medium inline-flex h-8 items-center gap-1.5 rounded-full border px-3 transition-colors", on ? "border-dc-accent-line bg-dc-accent text-dc-on-accent" : "border-dc-line bg-dc-bg text-dc-ink hover:border-dc-line-hover")}
    >
      {label}
      <span className={cn("dc-mono text-[11px]", on ? "opacity-70" : "text-dc-muted")}>{n(count)}</span>
    </button>
  );
}

function Menu({ label, items }: { label: string; items: { label: string; href: string }[] }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-label={`More for ${label}`} className="grid size-8 place-items-center justify-self-end rounded-dc-img text-dc-text hover:bg-dc-sunken hover:text-dc-ink max-md:hidden">
          <MoreHorizontalIcon className="size-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={cn(OVERLAY, "min-w-[180px]")}>
        {items.map((it) => (
          <DropdownMenuItem key={it.label} asChild>
            <a href={it.href}>{it.label}</a>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

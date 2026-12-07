"use client";

/**
 * Closeout › Results (Figma F20.1–F20.4).
 *
 * Hackathons: the prizes (one per track, with its reward), the winners per
 * track from the judges' scores with each team's place (1st / 2nd / 3rd),
 * ties called out, and showing the leaderboard on the event page. Other
 * events: the guests placed, from their panel in Guests.
 *
 * Runs on features/results (placings) and features/competition (tracks,
 * scores, leaderboard_public). Not in the product (PARITY): telling winners
 * / everyone when results go out (G115), a "Winner" line on certificates
 * (G116), prizes picked by an audience vote (G117); prize money is G111.
 */

import * as React from "react";
import { cn } from "@moa/ui";

import { useCompetition, type Competition } from "@/features/competition";
import { usePatchSettings } from "@/features/competition/queries";
import { PLACE_LABEL, useResults, useSetGuestPlacing, useSetTeamPlacing, type ResultTrack } from "@/features/results";

import { V2 } from "../shell/nav";
import { DcButton, DcPanel, DcPanelHeader, DcSelect, DcTag } from "../ui/primitives";
import { DcSkeletonPage } from "../ui/states";
import { CloseoutFrame, CloseoutTitle, Note, n, plural } from "./closeout-frame";

const PLACE_OPTIONS = [
  { value: "0", label: "—" },
  { value: "1", label: "1st" },
  { value: "2", label: "2nd" },
  { value: "3", label: "3rd" },
] as const;

export function DcEventResults({ eventId }: { eventId: number }) {
  return <CloseoutFrame eventId={eventId} crumb="Results">{({ detail }) => <Body eventId={detail.id} />}</CloseoutFrame>;
}

function Body({ eventId }: { eventId: number }) {
  const results = useResults(eventId);
  const comp = useCompetition(eventId);
  if (results.isPending || comp.isPending) return <DcSkeletonPage />;
  const c = comp.data;
  if (c?.settings.enabled) return <Hackathon eventId={eventId} c={c} tracks={results.data?.tracks ?? []} />;
  return <Guests eventId={eventId} />;
}

type Entry = { id: number; name: string; project: string | null; score: number | null; position: number | null };

function Hackathon({ eventId, c, tracks }: { eventId: number; c: Competition; tracks: ResultTrack[] }) {
  const patch = usePatchSettings(eventId);
  const activities = `${V2}/events/${eventId}/day/activities`;
  const placed = tracks.some((t) => t.teams.some((x) => x.position));
  const scored = c.teams.some((t) => t.score != null);
  const shown = c.settings.leaderboard_public;
  const expected = c.figures.submitted * c.figures.judges;
  const groups = c.tracks.map((tr) => {
    const placings = new Map((tracks.find((t) => t.id === tr.id)?.teams ?? []).map((t) => [t.id, t.position]));
    const entries: Entry[] = c.teams
      .filter((t) => t.track_id === tr.id)
      .map((t) => ({ id: t.id, name: t.name, project: (t.submission.fields as Record<string, string | undefined>).project_name ?? null, score: t.score, position: placings.get(t.id) ?? null }))
      .sort((a, b) => (a.position ?? 9) - (b.position ?? 9) || (b.score ?? -1) - (a.score ?? -1));
    const top = entries.filter((e) => e.position || e.score != null).slice(0, Math.max(3, entries.filter((e) => e.position).length));
    const ranked = entries.filter((e) => e.score != null).sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
    const tie: [Entry, Entry] | null = ranked.length > 1 && ranked[0]!.score === ranked[1]!.score ? [ranked[0]!, ranked[1]!] : null;
    return { track: tr, entries: top, tie };
  });
  const ties = groups.filter((g) => g.tie);

  return (
    <>
      <CloseoutTitle
        title="Results"
        subtitle={shown && placed ? "The winners are on the event page" : placed ? "Check the winners, then show them" : scored ? "Scores are in — place the winners" : "Who won — guests see it on the event page once you show it"}
        actions={
          placed ? (
            shown ? (
              <DcButton tone="ghost" disabled={patch.isPending} onClick={() => patch.mutate({ leaderboard_public: false })}>
                Hide from the event page
              </DcButton>
            ) : (
              <DcButton tone="accent" disabled={patch.isPending} onClick={() => patch.mutate({ leaderboard_public: true })}>
                Show the winners
              </DcButton>
            )
          ) : (
            <DcButton tone="accent" href={activities}>
              Add a prize
            </DcButton>
          )
        }
      />
      {shown && placed ? <Note tone="good" title="The winners are out" body="The event page shows the leaderboard and each track’s places." /> : null}
      {!scored ? (
        <div className="flex flex-col items-center gap-1 rounded-dc-lg bg-dc-sunken px-6 py-10 text-center">
          <span className="dc-small-medium text-dc-ink">Nothing to announce yet</span>
          <span className="dc-small text-dc-text">Winners appear here as judges score on the day. Nothing goes out until you show them.</span>
        </div>
      ) : (
        <>
          {expected && c.figures.scored_pairs < expected ? (
            <Note tone="warn" title={`Judges are still scoring — ${n(c.figures.scored_pairs)} of ${n(expected)} scores in`} body="Places by score can still change." action={<DcButton href={`${activities}?view=judging`}>Open judging</DcButton>} />
          ) : null}
          <div className="grid items-start gap-5 lg:grid-cols-2">
            {groups.map((g) => (
              <TrackCard key={g.track.id} eventId={eventId} name={g.track.name} prize={g.track.prize} entries={g.entries} />
            ))}
          </div>
          {ties.map((g) => (
            <Note key={g.track.id} title={`A tie in ${g.track.name}`} body={`${g.tie![0].name} and ${g.tie![1].name} both scored ${g.tie![0].score?.toFixed(1)}. Set their places yourself.`} />
          ))}
        </>
      )}
      <DcPanel className="overflow-hidden">
        <DcPanelHeader eyebrow="Prizes" meta={`${n(c.tracks.length)} ${plural(c.tracks.length, "track")}`} action="Edit" href={activities} />
        <table className="w-full table-fixed border-collapse">
          <thead className="bg-dc-sunken max-md:hidden">
            <tr className="dc-eyebrow text-left text-dc-muted">
              <th className="py-3 pr-3 pl-5 font-normal">Prize</th>
              <th className="w-[220px] py-3 pr-3 font-normal">How it’s picked</th>
              <th className="w-[200px] py-3 pr-5 text-right font-normal">Reward</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-dc-line border-t border-dc-line">
            {c.tracks.map((t) => (
              <tr key={t.id} className="max-md:flex max-md:flex-col max-md:gap-0.5 max-md:px-5 max-md:py-3">
                <td className="py-3 pr-3 pl-5 max-md:p-0">
                  <span className="dc-small-medium block text-dc-ink">{t.name}</span>
                  <span className="dc-caption block text-dc-muted">{[t.sponsor ? `with ${t.sponsor}` : null, `${n(t.teams)} ${plural(t.teams, "team")}`].filter(Boolean).join(" · ")}</span>
                </td>
                <td className="dc-small py-3 pr-3 text-dc-text max-md:p-0">{c.figures.judges ? "Judges’ scores" : "You place them"}</td>
                <td className="dc-mono py-3 pr-5 text-right text-[13px] text-dc-ink max-md:p-0 max-md:text-left">{t.prize || "—"}</td>
              </tr>
            ))}
            {!c.tracks.length ? (
              <tr>
                <td colSpan={3} className="dc-small px-5 py-5 text-dc-muted">
                  No tracks yet — add them in Activities › Hackathon.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </DcPanel>
    </>
  );
}

function TrackCard({ eventId, name, prize, entries }: { eventId: number; name: string; prize: string | null; entries: Entry[] }) {
  const place = useSetTeamPlacing(eventId);
  return (
    <DcPanel className="overflow-hidden">
      <DcPanelHeader eyebrow={name} meta={prize ?? undefined} />
      <ul className="flex flex-col gap-3 px-5 py-4">
        {entries.map((e) => (
          <li key={e.id} className="flex items-center gap-3">
            <span className={cn("dc-small-medium grid h-7 w-11 shrink-0 place-items-center rounded-full border", e.position === 1 ? "border-dc-good-line bg-dc-good-bg text-dc-good-ink" : e.position ? "border-dc-line bg-dc-sunken text-dc-ink" : "border-dashed border-dc-line text-dc-muted")}>{e.position ? PLACE_LABEL[e.position] : "—"}</span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="dc-small-medium truncate text-dc-ink">{e.name}</span>
              {e.project ? <span className="dc-caption truncate text-dc-muted">{e.project}</span> : null}
            </span>
            <span className="dc-mono w-12 shrink-0 text-right text-[13px] text-dc-ink">{e.score != null ? e.score.toFixed(1) : "—"}</span>
            <DcSelect label={`Place for ${e.name}`} value={String(e.position ?? 0) as (typeof PLACE_OPTIONS)[number]["value"]} options={PLACE_OPTIONS} onChange={(v) => place.mutate({ teamId: e.id, position: v === "0" ? null : Number(v), name: e.name })} className="w-[76px]" />
          </li>
        ))}
        {!entries.length ? <li className="dc-small text-dc-muted">No team scored in this track.</li> : null}
      </ul>
    </DcPanel>
  );
}

function Guests({ eventId }: { eventId: number }) {
  const results = useResults(eventId);
  const place = useSetGuestPlacing(eventId);
  const winners = [...(results.data?.winners ?? [])].sort((a, b) => a.position - b.position);
  return (
    <>
      <CloseoutTitle title="Results" subtitle={winners.length ? `${n(winners.length)} ${plural(winners.length, "guest")} placed` : "Nobody placed yet"} actions={<DcButton href={`${V2}/events/${eventId}/guests`}>Open Guests</DcButton>} />
      <DcPanel className="overflow-hidden">
        <DcPanelHeader eyebrow="Winners" />
        {winners.length ? (
          <ul className="divide-y divide-dc-line">
            {winners.map((w) => (
              <li key={w.registration_id} className="flex items-center gap-3 px-5 py-3">
                <DcTag tone={w.position === 1 ? "good" : "neutral"} dot={false}>
                  {PLACE_LABEL[w.position] ?? `#${w.position}`}
                </DcTag>
                <span className="dc-small-medium min-w-0 flex-1 truncate text-dc-ink">{w.full_name}</span>
                <DcButton size="sm" tone="ghost" disabled={place.isPending} onClick={() => place.mutate({ registrationId: w.registration_id, position: null, name: w.full_name })}>
                  Remove
                </DcButton>
              </li>
            ))}
          </ul>
        ) : (
          <p className="dc-small px-5 py-5 text-dc-muted">Place a guest 1st, 2nd or 3rd from their panel in Guests.</p>
        )}
      </DcPanel>
    </>
  );
}

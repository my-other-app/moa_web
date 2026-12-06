"use client";

/**
 * Promotion › Guest posters (Figma F28.1, F28.2).
 *
 * Guests make an "I'm attending" picture with their photo and share it with
 * their own link. The page is the current posters API: the switch and the
 * three moments (before / during / after), the poster as guests get it
 * (drawn by the designer's own builder with a sample guest), the numbers,
 * and who brought the most people.
 *
 * The words for each moment, the formats offered and the per-role designs
 * stay on the current page for now, linked from here.
 *
 * Not in the product (PARITY G63–G66): a switch for the photo (it's always
 * offered), views per network (the product counts link clicks), a reward for
 * the top sharers, and the "Next time" tips (F28.2).
 */

import * as React from "react";
import { CopyIcon } from "lucide-react";
import type { PosterFormat } from "@moa/layout";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, toast } from "@moa/ui";

import { useAccess } from "@/features/access";
import { PosterThumb } from "@/features/designer";
import type { EventSummary } from "@/features/console";
import type { EventDetail } from "@/features/events";
import { MOMENT_INFO, MOMENTS, usePosterSettings, usePosterStats, useSavePosterSettings, type MomentKey, type PosterSettings, type PosterStats } from "@/features/posters";

import { DcEventHeader, stageOf, useDcEvent, type StageKey } from "../event/event-frame";
import { V2 } from "../shell/nav";
import { useDcPage } from "../shell/dc-shell";
import { DcSwitch } from "../ui/form";
import { DcButton, DcKpiCard, DcPanel, DcTag } from "../ui/primitives";
import { DcErrorState, DcSkeletonPage } from "../ui/states";
import { useIsClient } from "../ui/use-client";

const n = (v: number) => v.toLocaleString("en-IN");
const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);
const ROLE: Record<string, string> = { speaker: "Speaker", volunteer: "Volunteer", organiser: "Organiser" };

export function DcEventPromotionPosters({ eventId }: { eventId: number }) {
  const { detail, summary } = useDcEvent(eventId);
  const client = useIsClient();
  const [now] = React.useState(() => Date.now());
  const d = detail.data;
  useDcPage({
    crumbs: [{ label: "Events", href: `${V2}/events` }, { label: d?.name ?? "Event", href: `${V2}/events/${eventId}` }, { label: "Guest posters" }],
    eventId,
  });
  if (detail.isError) return <DcErrorState onRetry={() => detail.refetch()} />;
  if (!d || !client) return <DcSkeletonPage />;
  const stage = stageOf(d, summary.data);
  return (
    <div className="flex flex-col gap-5">
      <DcEventHeader detail={d} summary={summary.data} stage={stage} now={now} />
      <Body detail={d} summary={summary.data} stage={stage} />
    </div>
  );
}

/** The moment guests are in now, or the first one that's on. */
function momentNow(s: PosterSettings, stage: StageKey): MomentKey {
  const want: MomentKey = stage === "live" ? "during" : stage === "closed" ? "after" : "before";
  if (s.moments[want].enabled) return want;
  return MOMENTS.find((k) => s.moments[k].enabled) ?? "before";
}

function Body({ detail: d, summary, stage }: { detail: EventDetail; summary?: EventSummary; stage: StageKey }) {
  const settings = usePosterSettings(d.id);
  const s = settings.data;
  const stats = usePosterStats(d.id, !!s);
  const st = stats.data ?? null;
  const { can } = useAccess();
  const canEdit = Boolean(can.edit_events);
  const moment = s ? momentNow(s, stage) : "before";
  const after = st?.by_moment.after ?? 0;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="dc-title-l text-dc-ink">Guest posters</h2>
          <p className="dc-small text-dc-text">
            {s?.enabled && stage === "closed" && s.moments.after.enabled
              ? `Posters now say “${s.moments.after.phrase || MOMENT_INFO.after.phrase}” — guests who came can share again`
              : s?.enabled && stage === "live" && s.moments.during.enabled
                ? `Guests checked in make a “${s.moments.during.phrase || MOMENT_INFO.during.phrase}” poster today`
                : `Guests make an “${s?.moments.before.phrase || MOMENT_INFO.before.phrase}” poster with their photo and share it`}
          </p>
        </div>
        <DcButton tone="accent" href={`/events/${d.id}/design?kind=poster`}>
          Edit the design
        </DcButton>
      </div>

      {settings.isPending ? (
        <div className="grid gap-4 md:grid-cols-3" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[104px] animate-pulse rounded-dc-lg bg-dc-sunken" />
          ))}
        </div>
      ) : settings.isError ? (
        <DcErrorState onRetry={() => settings.refetch()} />
      ) : !s ? (
        <DcPanel className="px-6 py-12 text-center">
          <p className="dc-body-medium text-dc-ink">Guest posters aren&apos;t on this server yet</p>
          <p className="dc-small mt-1 text-dc-text">They come with the next update of MyOtherApp.</p>
        </DcPanel>
      ) : (
        <>
          {stage === "closed" && after > 0 ? (
            <div className="flex flex-col gap-0.5 rounded-dc-lg bg-dc-good-bg px-4 py-3.5">
              <p className="dc-small-medium text-dc-ink">
                {n(after)} {after === 1 ? "guest" : "guests"} shared a “{s.moments.after.phrase || MOMENT_INFO.after.phrase}” poster
              </p>
              <p className="dc-caption text-dc-text">Each one carries their own link, so anyone it brings is counted below.</p>
            </div>
          ) : null}
          {st && (s.enabled || st.posters_made > 0) ? <Figures st={st} summary={summary} stage={stage} /> : null}
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
            <Preview eventId={d.id} s={s} moment={moment} stage={stage} />
            <div className="flex min-w-0 flex-col gap-4">
              <HowItWorks eventId={d.id} s={s} canEdit={canEdit} />
              {st ? <TopSharers st={st} /> : null}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ─── Figures ─────────────────────────────────────────────────────────────

function Figures({ st, summary, stage }: { st: PosterStats; summary?: EventSummary; stage: StageKey }) {
  const brought = st.registrations + st.requests;
  const all = summary?.registered ?? 0;
  const made =
    stage === "closed" && (st.by_moment.after ?? 0) > 0
      ? (["before", "during", "after"] as const)
          .filter((k) => (st.by_moment[k] ?? 0) > 0)
          .map((k) => `${n(st.by_moment[k] ?? 0)} ${k === "during" ? "on the day" : k}`)
          .join(" · ")
      : st.guests_eligible
        ? `by ${pct(st.posters_made, st.guests_eligible)}% of guests · ${n(st.with_photo)} with a photo`
        : "Nobody can make one yet";
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <DcKpiCard compact label="Posters made" value={n(st.posters_made)} caption={made} />
      <DcKpiCard compact label="Link clicks" value={n(st.link_clicks)} caption={`${n(st.link_uniques)} people opened a guest's link`} />
      <DcKpiCard
        compact
        label="Sign-ups from posters"
        value={n(brought)}
        caption={all ? `${pct(brought, all)}% of all sign-ups` : st.requests ? `${n(st.registrations)} registered · ${n(st.requests)} asked` : "through guests' own links"}
      />
    </div>
  );
}

// ─── What guests see ─────────────────────────────────────────────────────

function Preview({ eventId, s, moment, stage }: { eventId: number; s: PosterSettings; moment: MomentKey; stage: StageKey }) {
  const format: PosterFormat = s.formats.includes("portrait") ? "portrait" : (s.formats[0] ?? "square");
  const phrase = s.moments[moment].phrase.trim() || MOMENT_INFO[moment].phrase;
  const values = React.useMemo(() => ({ moment_phrase: phrase }), [phrase]);
  const title = stage === "closed" ? "After the event" : stage === "live" ? "Today" : "What guests see";
  return (
    <DcPanel>
      <header className="flex min-h-[50px] items-center justify-between gap-3 border-b border-dc-line px-5 py-4">
        <h3 className="dc-eyebrow text-dc-muted">{title}</h3>
        {!s.enabled ? (
          <DcTag tone="neutral" size="sm">
            Off
          </DcTag>
        ) : null}
      </header>
      <div className="flex flex-col items-center gap-3 p-5 sm:p-8">
        <PosterThumb eventId={eventId} format={format} width={300} values={values} className="block max-w-full overflow-hidden rounded-dc-lg" />
        <p className="dc-caption text-center text-dc-muted">
          {MOMENT_INFO[moment].when} A sample guest; the photo stays private and is deleted 30 days after the event.
        </p>
      </div>
    </DcPanel>
  );
}

// ─── How it works ────────────────────────────────────────────────────────

function HowItWorks({ eventId, s, canEdit }: { eventId: number; s: PosterSettings; canEdit: boolean }) {
  const save = useSavePosterSettings(eventId);
  const [confirmOff, setConfirmOff] = React.useState(false);
  const set = async (patch: Parameters<typeof save.mutateAsync>[0], done: string) => {
    try {
      await save.mutateAsync(patch);
      toast.success(done);
      setConfirmOff(false);
    } catch (err) {
      toast.error(err instanceof Error && err.message ? err.message : "Couldn't save — try again");
    }
  };
  const copyToken = async () => {
    try {
      await navigator.clipboard.writeText(s.poster_url_token);
      toast.success("Copied", { description: `Paste ${s.poster_url_token} into the ticket email.` });
    } catch {
      toast.error("Couldn't copy — select it and copy it instead");
    }
  };
  return (
    <DcPanel>
      <header className="flex min-h-[50px] items-center justify-between gap-3 border-b border-dc-line px-5 py-4">
        <h3 className="dc-eyebrow text-dc-muted">How it works</h3>
        <a href={`/events/${eventId}/posters`} className="dc-caption text-dc-link hover:underline">
          Words &amp; formats
        </a>
      </header>
      <ul className="flex flex-col divide-y divide-dc-line">
        <Row
          title="Guests can make a poster"
          body={s.enabled ? "On their ticket page and from the link in their ticket email" : "Off — guests see nothing about posters"}
          control={canEdit ? <DcSwitch on={s.enabled} label="Guest posters" disabled={save.isPending} onChange={(v) => (v ? void set({ enabled: true }, "Guest posters are on") : setConfirmOff(true))} /> : <OnOff on={s.enabled} />}
        />
        {MOMENTS.map((k) => {
          const m = s.moments[k];
          return (
            <Row
              key={k}
              title={`${MOMENT_INFO[k].title}: “${m.phrase.trim() || MOMENT_INFO[k].phrase}”`}
              body={MOMENT_INFO[k].when}
              muted={!s.enabled}
              control={
                canEdit ? (
                  <DcSwitch
                    on={m.enabled}
                    label={MOMENT_INFO[k].title}
                    disabled={save.isPending || !s.enabled}
                    onChange={(v) => void set({ moments: { [k]: { enabled: v } } }, `${MOMENT_INFO[k].title}: ${v ? "on" : "off"}`)}
                  />
                ) : (
                  <OnOff on={m.enabled} />
                )
              }
            />
          );
        })}
        <Row title="Count who brought whom" body="Every poster has its guest's own link, so sign-ups are credited" control={<DcTag tone="good" size="sm">Always</DcTag>} />
        {s.enabled && canEdit ? (
          <Row
            title="Put the poster link in the ticket email"
            body={
              <>
                <code className="dc-mono text-[12px]">{s.poster_url_token}</code> is each guest&apos;s own link to make theirs
              </>
            }
            control={
              <DcButton size="sm" icon={CopyIcon} onClick={() => void copyToken()}>
                Copy
              </DcButton>
            }
          />
        ) : null}
      </ul>
      <Dialog open={confirmOff} onOpenChange={(o) => !o && !save.isPending && setConfirmOff(false)}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>Switch guest posters off?</DialogTitle>
            <DialogDescription>
              Every guest&apos;s poster page says posters aren&apos;t available, at once; a shared poster&apos;s link still opens the event page. Photos are kept until 30 days after
              the event, so switching on again brings everyone&apos;s back.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DcButton tone="ghost" disabled={save.isPending} onClick={() => setConfirmOff(false)}>
              Keep them on
            </DcButton>
            <DcButton tone="dark" disabled={save.isPending} onClick={() => void set({ enabled: false }, "Guest posters are off")}>
              Switch off
            </DcButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DcPanel>
  );
}

function OnOff({ on }: { on: boolean }) {
  return (
    <DcTag tone={on ? "good" : "neutral"} size="sm">
      {on ? "On" : "Off"}
    </DcTag>
  );
}

function Row({ title, body, control, muted }: { title: string; body: React.ReactNode; control: React.ReactNode; muted?: boolean }) {
  return (
    <li className="flex items-center gap-4 px-5 py-3.5">
      <span className={`flex min-w-0 flex-1 flex-col gap-0.5 ${muted ? "opacity-60" : ""}`}>
        <span className="dc-small-medium text-dc-ink">{title}</span>
        <span className="dc-caption text-dc-text">{body}</span>
      </span>
      <span className="shrink-0">{control}</span>
    </li>
  );
}

// ─── Top sharers ─────────────────────────────────────────────────────────

function TopSharers({ st }: { st: PosterStats }) {
  return (
    <DcPanel>
      <header className="flex min-h-[50px] items-center justify-between gap-3 border-b border-dc-line px-5 py-4">
        <h3 className="dc-eyebrow text-dc-muted">Top sharers</h3>
        {st.top.length ? <span className="dc-caption text-dc-muted">by sign-ups</span> : null}
      </header>
      {st.top.length ? (
        <ul className="flex flex-col divide-y divide-dc-line">
          {st.top.map((t, i) => {
            const brought = t.registrations + t.requests;
            return (
              <li key={`${t.name}-${i}`} className="flex items-center gap-4 px-5 py-3.5">
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="dc-small-medium truncate text-dc-ink">
                    {t.name}
                    {t.role && ROLE[t.role] ? <span className="text-dc-muted"> · {ROLE[t.role]}</span> : null}
                  </span>
                  <span className="dc-caption text-dc-text">
                    {n(brought)} {brought === 1 ? "sign-up" : "sign-ups"} · {n(t.clicks)} {t.clicks === 1 ? "click" : "clicks"}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="dc-small px-5 py-6 text-dc-text">Nobody has been brought in through a guest&apos;s poster yet.</p>
      )}
    </DcPanel>
  );
}

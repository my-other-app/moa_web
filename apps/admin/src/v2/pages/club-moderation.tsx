"use client";

/**
 * A club's standing (owner decisions O6, O12; backend batch 3 item 22):
 *   - Warned: a note the club sees on its dashboard; the club still works.
 *   - Blocked: its page, posts and events leave every public list and
 *     search, and it can't make new events; tickets and guests already
 *     sold keep working. Reversible ("Clear"), audited.
 *   - Pushes paused for a set time: posts to followers, live-room and event
 *     updates stay unsent until then; the posts themselves stand.
 * Used on C1 (the club page) and N5 (flagged content about a club).
 *
 * Waits on deploy: GET/PUT /admin/clubs/{id}/moderation, pushes/pause,
 * pushes/resume (batch 3). On an older server the read gives null and the
 * panel says these controls aren't on this server yet.
 */

import * as React from "react";
import { DcPanel, DcPanelHeader, DcSelect, DcTag } from "@moa/dc";

import { CLUB_STATE_LABEL, PAUSE_CHOICES, pausedUntil, useClubModeration, useClubModerationActions, type ClubModeration, type ClubState } from "../data/console";
import { AdminConfirm } from "../ui/confirm";
import { dayLabel } from "../ui/list-screen";
import { LimitedButton } from "../ui/role-limit";
import { SectionError, SectionLoading } from "../ui/section";

/** "until 9 Dec, 14:00" in India time. */
export function untilLabel(d: Date): string {
  return d.toLocaleString("en-GB", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false });
}

export function ClubStateTags({ m }: { m: ClubModeration | null | undefined }) {
  if (!m) return null;
  const paused = pausedUntil(m);
  return (
    <>
      {m.state === "warned" ? <DcTag tone="warn">Warned {m.at ? dayLabel(m.at).replace(/ \d{4}$/, "") : ""}</DcTag> : null}
      {m.state === "blocked" ? <DcTag tone="bad">Blocked</DcTag> : null}
      {paused ? <DcTag tone="warn">Pushes paused</DcTag> : null}
    </>
  );
}

type Act = "warned" | "blocked" | "ok" | "pause" | "resume";

export function ClubModerationPanel({ clubId, clubName }: { clubId: number; clubName: string }) {
  const m = useClubModeration(clubId);
  const act = useClubModerationActions(clubId);
  const [open, setOpen] = React.useState<Act | null>(null);
  const [hours, setHours] = React.useState<string>("72");
  const data = m.data;
  const paused = pausedUntil(data);

  return (
    <DcPanel>
      <DcPanelHeader eyebrow="Standing" meta={data ? CLUB_STATE_LABEL[data.state] : undefined} />
      {m.isError ? (
        <SectionError what="The club’s standing" error={m.error} onRetry={() => void m.refetch()} retrying={m.isFetching} />
      ) : m.isPending ? (
        <SectionLoading rows={2} />
      ) : data === null ? (
        <p className="dc-small px-5 py-4 text-dc-muted">Warn, block and pause pushes aren’t on this server yet (backend batch 3).</p>
      ) : data ? (
        <div className="flex flex-col gap-3 px-5 py-4">
          {data.state !== "ok" && data.note ? (
            <p className="dc-small text-dc-text">
              <span className="text-dc-muted">Note the club sees: </span>“{data.note}”
            </p>
          ) : (
            <p className="dc-small text-dc-text">No warning. The club works as normal.</p>
          )}
          {paused ? <p className="dc-small text-dc-text">Pushes paused {untilLabel(paused)}{data.pushes_note ? ` — “${data.pushes_note}”` : ""}.</p> : null}
          <div className="flex flex-wrap gap-2">
            {data.state !== "warned" ? (
              <LimitedButton cap="moderate" onClick={() => setOpen("warned")}>
                Warn…
              </LimitedButton>
            ) : null}
            {data.state !== "blocked" ? (
              <LimitedButton cap="moderate" danger onClick={() => setOpen("blocked")}>
                Block…
              </LimitedButton>
            ) : null}
            {data.state !== "ok" ? (
              <LimitedButton cap="moderate" tone="ghost" onClick={() => setOpen("ok")}>
                Clear
              </LimitedButton>
            ) : null}
            {paused ? (
              <LimitedButton cap="moderate" tone="ghost" onClick={() => setOpen("resume")}>
                Let pushes go
              </LimitedButton>
            ) : (
              <LimitedButton cap="moderate" tone="ghost" onClick={() => setOpen("pause")}>
                Pause pushes…
              </LimitedButton>
            )}
          </div>
        </div>
      ) : null}
      <AdminConfirm
        open={open === "warned" || open === "blocked"}
        onOpenChange={(v) => (v ? undefined : setOpen(null))}
        spec={
          open === "blocked"
            ? {
                title: `Block ${clubName}?`,
                body: "Its page, posts and events leave the app, the website and search, and it can’t make new events. Tickets already sold and its guests keep working. You can clear this later.",
                confirmLabel: "Block",
                danger: true,
                reason: { label: "Note (the club sees this)", placeholder: "Why, and what they need to do", min: 3 },
              }
            : {
                title: `Warn ${clubName}?`,
                body: "The club sees your note on its dashboard. Nothing else changes.",
                confirmLabel: "Warn",
                reason: { label: "Note (the club sees this)", placeholder: "What they need to change", min: 3 },
              }
        }
        onConfirm={({ reason }) => act.setState.mutateAsync({ state: open as ClubState, note: reason })}
      />
      <AdminConfirm
        open={open === "ok"}
        onOpenChange={(v) => (v ? undefined : setOpen(null))}
        spec={{ title: `Clear ${clubName}’s ${data?.state === "blocked" ? "block" : "warning"}?`, body: data?.state === "blocked" ? "Its page, posts and events show again and it can make events." : "The note leaves its dashboard.", confirmLabel: "Clear" }}
        onConfirm={() => act.setState.mutateAsync({ state: "ok" })}
      />
      <AdminConfirm
        open={open === "pause"}
        onOpenChange={(v) => (v ? undefined : setOpen(null))}
        spec={{
          title: `Pause ${clubName}’s pushes?`,
          body: "Posts to followers, live-room and event-update pushes aren’t sent until then. The posts themselves stay up.",
          confirmLabel: "Pause",
          content: <DcSelect label="For" value={hours} options={PAUSE_CHOICES} onChange={(v) => setHours(String(v))} />,
          reason: { label: "Note (for the activity log)", placeholder: "Why", min: 3 },
        }}
        onConfirm={({ reason }) => act.pause.mutateAsync({ hours: Number(hours), note: reason })}
      />
      <AdminConfirm
        open={open === "resume"}
        onOpenChange={(v) => (v ? undefined : setOpen(null))}
        spec={{ title: `Let ${clubName}’s pushes go again?`, body: "New posts and updates push to followers as usual. Ones held while paused aren’t sent.", confirmLabel: "Let pushes go" }}
        onConfirm={() => act.resume.mutateAsync()}
      />
    </DcPanel>
  );
}

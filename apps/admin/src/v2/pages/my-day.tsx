"use client";

/**
 * N2 My day (703:6935) and X3 nothing due (711:12624) on GET
 * /admin/teamwork/my-day: Overdue, Due today (Done, Open), My open cases,
 * Availability (Taking new cases / Go away), This week (GET /admin/my-week,
 * batch 3: waits on deploy), Add a follow-up.
 *
 * My day is one person's own short lists (the server caps them), so there
 * is nothing to page.
 */

import * as React from "react";
import { CalendarPlusIcon } from "lucide-react";
import { DcButton, DcEmptyState, DcPanel, DcPanelHeader, DcTag } from "@moa/dc";

import { FollowUpDialog, followUpAbout, useCompleteFollowUp, useTeamRights, useTeams, type FollowUp } from "@/features/teamwork";
import { useMyDay, useSetAway } from "@/features/teamwork/queries";
import { AdminPageHeader } from "../ui/page-header";
import { SectionError, SectionLoading, SectionRow } from "../ui/section";
import { replyTime, useMyWeek } from "./my-week";

/** "3 days late", "40 min left", "Today" (exported for tests). */
export function dueTag(dueAt: string | null | undefined, now = new Date()): { label: string; tone: "bad" | "warn" | "neutral" } {
  if (!dueAt) return { label: "Today", tone: "neutral" };
  const ms = new Date(dueAt).getTime() - now.getTime();
  if (Number.isNaN(ms)) return { label: "Today", tone: "neutral" };
  if (ms < 0) {
    const days = Math.floor(-ms / 86_400_000);
    return { label: days >= 1 ? `${days} day${days === 1 ? "" : "s"} late` : "Late", tone: "bad" };
  }
  const mins = Math.round(ms / 60_000);
  if (mins <= 120) return { label: `${mins} min left`, tone: "warn" };
  return { label: "Today", tone: "neutral" };
}

/** "Monday 7 December · 4 things due today, 1 overdue" / "· nothing due". */
export function daySummary(due: number, overdue: number, now = new Date()): string {
  const day = now.toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "long" });
  if (due + overdue === 0) return `${day} · nothing due`;
  const parts = [`${due} thing${due === 1 ? "" : "s"} due today`];
  if (overdue) parts.push(`${overdue} overdue`);
  return `${day} · ${parts.join(", ")}`;
}

function FollowUpRow({ f }: { f: FollowUp }) {
  const done = useCompleteFollowUp();
  const about = followUpAbout(f);
  const tag = dueTag(f.due_at);
  const href = about.case ? `/v2/support/${about.case.id}` : about.lead ? `/teamwork/leads/${about.lead.id}` : null;
  const meta = about.case ? `Support · case #${about.case.number ?? about.case.id}` : about.lead ? `Lead · ${about.lead.name}` : "Follow-up";
  return (
    <SectionRow title={f.title || "Follow-up"} meta={meta}>
      <DcTag tone={tag.tone}>{tag.label}</DcTag>
      <DcButton size="sm" tone="ghost" disabled={done.isPending} onClick={() => done.mutate(f.id)}>
        Done
      </DcButton>
      {href ? (
        <DcButton size="sm" href={href}>
          Open
        </DcButton>
      ) : null}
    </SectionRow>
  );
}

function Availability() {
  const rights = useTeamRights();
  const teams = useTeams();
  const setAway = useSetAway();
  const me = teams.data?.flatMap((t) => t.members).find((m) => m.user_id === rights.meId);
  if (!me) return null;
  return (
    <DcPanel>
      <DcPanelHeader eyebrow="Availability" />
      <SectionRow title="Taking new cases" meta={me.away ? "New cases skip you until you’re back" : "New cases can be assigned to you"}>
        <DcTag tone={me.away ? "neutral" : "good"}>{me.away ? "Off" : "On"}</DcTag>
      </SectionRow>
      <SectionRow title={me.away ? "You’re away" : "Mark myself away"} meta={me.away ? "Come back to take cases again" : "Cases go to the team until you’re back"}>
        <DcButton size="sm" tone="ghost" disabled={setAway.isPending} onClick={() => setAway.mutate({ away: !me.away, until: null })}>
          {me.away ? "I’m back" : "Go away"}
        </DcButton>
      </SectionRow>
    </DcPanel>
  );
}

function ThisWeek() {
  const q = useMyWeek();
  const w = q.data?.this_week;
  const row = (label: string, value: string) => (
    <div className="flex items-center justify-between gap-3 border-t border-dc-line px-5 py-2.5">
      <span className="dc-body text-dc-text">{label}</span>
      <span className="dc-body-medium text-dc-ink">{value}</span>
    </div>
  );
  return (
    <DcPanel>
      <DcPanelHeader eyebrow="This week" />
      {q.isError ? (
        <SectionError what="Your week" error={q.error} onRetry={() => void q.refetch()} retrying={q.isFetching} />
      ) : q.isPending ? (
        <SectionLoading rows={4} />
      ) : !w ? (
        <p className="dc-small border-t border-dc-line px-5 py-3 text-dc-muted">Your week’s figures aren’t on this server yet.</p>
      ) : (
        <>
          {row("Cases solved", String(w.cases_solved))}
          {row("First reply, median", replyTime(w.first_reply_median_h))}
          {row("Follow-ups done", `${w.follow_ups.done} of ${w.follow_ups.of}`)}
          {row("Leads moved forward", String(w.leads_moved))}
        </>
      )}
    </DcPanel>
  );
}

export function MyDay() {
  const day = useMyDay();
  const [adding, setAdding] = React.useState(false);
  const d = day.data;
  const due = d?.follow_ups_due ?? [];
  const late = d?.follow_ups_overdue ?? [];
  const cases = d?.cases_mine_open ?? [];
  const unassigned = d?.counts?.unassigned;

  return (
    <div className="flex flex-col gap-6 p-6">
      <AdminPageHeader title="My day" subtitle={d ? daySummary(due.length, late.length) : undefined} actions={<DcButton size="sm" onClick={() => setAdding(true)}>Add a follow-up</DcButton>} />
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          {day.isError ? (
            <DcPanel>
              <SectionError what="My day" error={day.error} onRetry={() => void day.refetch()} retrying={day.isFetching} />
            </DcPanel>
          ) : !d ? (
            <DcPanel>
              <SectionLoading rows={5} />
            </DcPanel>
          ) : due.length + late.length + cases.length === 0 ? (
            <>
              <DcEmptyState icon={CalendarPlusIcon} title="Nothing due today" body="Follow-ups you set on leads and cases show up here on the day. Take a case from the unassigned queue, or enjoy the quiet." />
              <div>
                <DcButton size="sm" href="/v2/support?view=unassigned">
                  Unassigned cases{unassigned != null ? ` · ${unassigned}` : ""}
                </DcButton>
              </div>
            </>
          ) : (
            <>
              {late.length ? (
                <DcPanel>
                  <DcPanelHeader eyebrow="Overdue" />
                  {late.map((f) => <FollowUpRow key={f.id} f={f} />)}
                </DcPanel>
              ) : null}
              <DcPanel>
                <DcPanelHeader eyebrow="Due today" />
                {due.length ? due.map((f) => <FollowUpRow key={f.id} f={f} />) : <p className="dc-small border-t border-dc-line px-5 py-3 text-dc-muted">Nothing else due today.</p>}
              </DcPanel>
              <DcPanel>
                <DcPanelHeader eyebrow="My open cases" action="All my cases" href="/v2/support?view=mine" />
                {cases.length ? (
                  cases.map((c) => (
                    <SectionRow key={c.id} title={`#${c.number ?? c.id} · ${c.subject || "No subject"}`} meta={c.status.replace(/_/g, " ")}>
                      {c.overdue ? <DcTag tone="bad">Reply overdue</DcTag> : null}
                      <DcButton size="sm" href={`/v2/support/${c.id}`}>
                        Open
                      </DcButton>
                    </SectionRow>
                  ))
                ) : (
                  <p className="dc-small border-t border-dc-line px-5 py-3 text-dc-muted">No open cases of yours.</p>
                )}
              </DcPanel>
            </>
          )}
        </div>
        <div className="flex w-full flex-col gap-4 lg:w-[360px] lg:shrink-0">
          <Availability />
          <ThisWeek />
        </div>
      </div>
      <FollowUpDialog open={adding} onOpenChange={setAdding} />
    </div>
  );
}

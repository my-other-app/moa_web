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
import Link from "next/link";
import { CalendarPlusIcon } from "lucide-react";
import { DcButton, DcEmptyState, DcPanel, DcPanelHeader, DcTag } from "@moa/dc";

import { FollowUpDialog, followUpAbout, useCompleteFollowUp, useTeamRights, useTeams, type FollowUp } from "@/features/teamwork";
import type { CaseLite } from "@/features/teamwork/schemas";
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
    // Calendar days in India (due Fri, today Mon: "3 days late").
    const ymd = (d: Date) => Date.parse(d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }));
    const days = Math.round((ymd(now) - ymd(new Date(dueAt))) / 86_400_000);
    return { label: days >= 1 ? `${days} day${days === 1 ? "" : "s"} late` : "Late", tone: "bad" };
  }
  const mins = Math.round(ms / 60_000);
  if (mins <= 120) return { label: `${mins} min left`, tone: "warn" };
  return { label: "Today", tone: "neutral" };
}

/** "Monday 7 December · 4 things due today, 1 overdue" (the overdue count among them) / "· nothing due". */
export function daySummary(due: number, overdue: number, now = new Date()): string {
  const day = now.toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "long" });
  const all = due + overdue;
  if (all === 0) return `${day} · nothing due`;
  const parts = [`${all} thing${all === 1 ? "" : "s"} due today`];
  if (overdue) parts.push(`${overdue} overdue`);
  return `${day} · ${parts.join(", ")}`;
}

const dayName = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short" }).replace(",", "");

/** A follow-up's line: its kind and what it's about; an overdue one says when it was due (exported for tests). */
export function followUpMeta(f: FollowUp, overdue: boolean): string {
  const about = followUpAbout(f);
  const kind = about.case ? "Support" : f.club ? "Club application" : about.lead ? "Lead" : "Follow-up";
  const rest = overdue && f.due_at ? `was due ${dayName(f.due_at)}` : f.context || (about.case ? about.case.subject : about.lead ? about.lead.name : f.club ? f.club.name : "");
  return rest ? `${kind} · ${rest}` : kind;
}

/** Figma's one button per row: a case or a club opens; a lead's follow-up is done here. */
function FollowUpRow({ f, overdue }: { f: FollowUp; overdue?: boolean }) {
  const done = useCompleteFollowUp();
  const about = followUpAbout(f);
  const tag = dueTag(f.due_at);
  const href = about.case ? `/v2/support/${about.case.id}` : f.club ? `/v2/clubs/${f.club.id}` : null;
  return (
    <SectionRow title={f.title || "Follow-up"} meta={followUpMeta(f, Boolean(overdue))}>
      <DcTag tone={tag.tone}>{tag.label}</DcTag>
      {href ? (
        <DcButton size="sm" href={href}>
          Open
        </DcButton>
      ) : (
        <DcButton size="sm" disabled={done.isPending} onClick={() => done.mutate(f.id)}>
          Done
        </DcButton>
      )}
    </SectionRow>
  );
}

const CHANNEL: Record<string, string> = { email: "Email", app: "App", whatsapp: "WhatsApp", club_dashboard: "Club dashboard", web: "Website", phone: "Phone" };

/** An open case's tag: reply due soon, waiting on them, or when it's due (exported for tests). */
export function caseTag(c: CaseLite, now = new Date()): { label: string; tone: "bad" | "warn" | "neutral" } | null {
  if (c.reply_due_at) {
    const mins = Math.round((new Date(c.reply_due_at).getTime() - now.getTime()) / 60_000);
    if (!Number.isNaN(mins)) {
      if (mins < 0) return { label: "Reply overdue", tone: "bad" };
      return { label: mins < 120 ? `Reply due ${mins} min` : `Reply due ${Math.round(mins / 60)} h`, tone: "warn" };
    }
  }
  if (c.overdue) return { label: "Reply overdue", tone: "bad" };
  if (c.status === "waiting_on_customer" || c.status === "waiting") return { label: "Waiting on them", tone: "neutral" };
  if (c.due_at) {
    const day = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    const due = new Date(c.due_at);
    if (day(due) === day(now)) return { label: "Due today", tone: "neutral" };
    if (day(due) === day(new Date(now.getTime() + 86_400_000))) return { label: "Due tomorrow", tone: "neutral" };
    return { label: `Due ${dayName(c.due_at)}`, tone: "neutral" };
  }
  return null;
}

function CaseRow({ c }: { c: CaseLite }) {
  const tag = caseTag(c);
  const meta = [c.requester_name, c.channel ? (CHANNEL[c.channel] ?? c.channel) : null].filter(Boolean).join(" · ") || c.status.replace(/_/g, " ");
  return (
    <Link href={`/v2/support/${c.id}`} className="block hover:bg-dc-subtle focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-dc-link">
      <SectionRow title={`#${c.number ?? c.id} · ${c.subject || "No subject"}`} meta={meta}>
        {tag ? <DcTag tone={tag.tone}>{tag.label}</DcTag> : null}
      </SectionRow>
    </Link>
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
      <DcPanelHeader eyebrow="Availability" className="py-3.5" />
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
      <DcPanelHeader eyebrow="This week" className="py-3.5" />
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
    <div className="flex flex-col gap-6">
      <AdminPageHeader title="My day" subtitle={d ? daySummary(due.length, late.length) : undefined} actions={<DcButton onClick={() => setAdding(true)}>Add a follow-up</DcButton>} />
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
                  <DcPanelHeader eyebrow="Overdue" meta={String(late.length)} className="py-3.5" />
                  {late.map((f) => (
                    <FollowUpRow key={f.id} f={f} overdue />
                  ))}
                </DcPanel>
              ) : null}
              <DcPanel>
                <DcPanelHeader eyebrow="Due today" meta={String(due.length)} className="py-3.5" />
                {due.length ? due.map((f) => <FollowUpRow key={f.id} f={f} />) : <p className="dc-small border-t border-dc-line px-5 py-3 text-dc-muted">Nothing else due today.</p>}
              </DcPanel>
              <DcPanel>
                <DcPanelHeader eyebrow="My open cases" meta={String(cases.length)} action="All my cases" href="/v2/support?view=mine" className="py-3.5" />
                {cases.length ? (
                  cases.map((c) => <CaseRow key={c.id} c={c} />)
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

"use client";

/**
 * TS1 Team settings (726:23296), opened from Team reports' header button
 * (O3 as drawn: no nav item of its own, Team reports stays lit, G31). Figma's
 * page: a 240px section menu (Teams / Topics and rules / Saved replies /
 * Help answers / Lost reasons / Desk settings, in the URL as `?section=`);
 * the section, then the Desk settings summary (Hours, First reply goal,
 * New cases go to, Closed cases kept) under every section but Desk settings
 * itself, where the full form edits them. Saved replies is Figma's panel:
 * "N replies · New reply", rows title over the quoted words, "Used N× this
 * month", Edit (its dialog has Delete…). The other sections are today's
 * tested parts in a panel. Only an owner changes anything; anyone on a team
 * reads.
 *
 * Waits on deploy (batch 6 D33): saved-reply usage (none on an older
 * server). Proposed (optional): desk settings `assign` ("fewest_open" |
 * "round_robin") for "New cases go to"; until then it reads "Each topic’s
 * rule" (today's routing is per topic).
 */

import * as React from "react";
import { useListParams } from "@moa/app-kit";
import { cn, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@moa/ui";
import { DcButton, DcPanel } from "@moa/dc";

import { DeskSection, DeskTopicsSection, HelpAnswersSection, LostReasonsSection, SavedReplyForm, TeamsSection, useDeskSettings, useTeamRights } from "@/features/teamwork";
import { useDeleteSavedReply, useSavedReplies } from "@/features/teamwork/queries";
import { DAY_LABEL, DEFAULT_WORKING_HOURS, WEEK_DAYS, dayNames, workingHoursSchema, type DeskSettings, type SavedReply } from "@/features/teamwork/schemas";
import { useAdminCrumbs } from "../shell/admin-shell";
import { AdminConfirm } from "../ui/confirm";
import { Facts, PanelHead } from "../ui/detail";
import { AdminPageHeader } from "../ui/page-header";
import { SectionError, SectionLoading } from "../ui/section";

export const TEAM_SECTIONS = [
  { key: "teams", label: "Teams" },
  { key: "topics", label: "Topics and rules" },
  { key: "replies", label: "Saved replies" },
  { key: "answers", label: "Help answers" },
  { key: "lost", label: "Lost reasons" },
  { key: "desk", label: "Desk settings" },
] as const;
type SectionKey = (typeof TEAM_SECTIONS)[number]["key"];

export function sectionOf(v: string | undefined): SectionKey {
  return TEAM_SECTIONS.some((s) => s.key === v) ? (v as SectionKey) : "teams";
}

const clock = (t: string | undefined) => (t ? t.replace(/^0(\d)/, "$1") : "");

/** "Mon–Sat · 9:00–19:00" (a run of days as a range, else the days listed). */
export function hoursWords(raw: unknown): string {
  const parsed = workingHoursSchema.safeParse(raw);
  const h = parsed.success && parsed.data.start ? parsed.data : DEFAULT_WORKING_HOURS;
  const idx = dayNames(h)
    .map((d) => WEEK_DAYS.indexOf(d as (typeof WEEK_DAYS)[number]))
    .filter((i) => i >= 0)
    .sort((a, b) => a - b);
  const name = (i: number | undefined) => (i == null ? "" : DAY_LABEL[WEEK_DAYS[i] ?? "mon"]);
  const run = idx.length > 2 && idx.every((d, i) => i === 0 || d === (idx[i - 1] ?? -9) + 1);
  const days = idx.length === 7 ? "Every day" : run ? `${name(idx[0])}–${name(idx[idx.length - 1])}` : idx.map(name).join(", ");
  return `${days} · ${clock(h.start)}–${clock(h.end)}`;
}

/** "1 year", "2 years", "90 days". */
export function keptWords(days: number): string {
  if (days > 0 && days % 365 === 0) return `${days / 365} ${days === 365 ? "year" : "years"}`;
  return `${days} ${days === 1 ? "day" : "days"}`;
}

const ASSIGN_WORD: Record<string, string> = { fewest_open: "Whoever has the fewest open", round_robin: "Round the Support team in turn" };

/** "Used 46× this month" (D33); null on an older server. */
export function usedWords(r: Pick<SavedReply, "used_this_month">): string | null {
  if (r.used_this_month == null) return null;
  return r.used_this_month === 0 ? "Not used this month" : `Used ${r.used_this_month.toLocaleString("en-IN")}× this month`;
}

function DeskSummary() {
  const desk = useDeskSettings();
  if (desk.isError) {
    return (
      <DcPanel>
        <PanelHead eyebrow="Desk settings" />
        <SectionError what="Desk settings" error={desk.error} onRetry={() => void desk.refetch()} retrying={desk.isFetching} />
      </DcPanel>
    );
  }
  const d: DeskSettings | undefined = desk.data;
  if (!d) {
    return (
      <DcPanel>
        <PanelHead eyebrow="Desk settings" />
        <SectionLoading rows={4} />
      </DcPanel>
    );
  }
  const assign = d.assign ? (ASSIGN_WORD[d.assign] ?? d.assign) : "Each topic’s rule";
  return (
    <Facts
      eyebrow="Desk settings"
      rows={[
        ["Hours", hoursWords(d.working_hours)],
        ["First reply goal", `${d.first_reply_target_hours} ${d.first_reply_target_hours === 1 ? "hour" : "hours"}, in hours`],
        ["New cases go to", assign],
        ["Closed cases kept", keptWords(d.retention_days)],
      ]}
    />
  );
}

function SavedReplies({ owner }: { owner: boolean }) {
  const replies = useSavedReplies();
  const remove = useDeleteSavedReply();
  const [editing, setEditing] = React.useState<SavedReply | "new" | null>(null);
  const [removing, setRemoving] = React.useState<SavedReply | null>(null);
  const rows = replies.data ?? [];
  return (
    <DcPanel>
      <PanelHead eyebrow="Saved replies" meta={replies.data ? `${rows.length} ${rows.length === 1 ? "reply" : "replies"}` : undefined} action={owner ? "New reply" : undefined} onAction={() => setEditing("new")} />
      {replies.isError ? (
        <SectionError what="Saved replies" error={replies.error} onRetry={() => void replies.refetch()} retrying={replies.isFetching} />
      ) : !replies.data ? (
        <SectionLoading rows={3} />
      ) : rows.length === 0 ? (
        <div className="border-t border-dc-line px-5 py-5">
          <p className="dc-small text-dc-muted">No saved replies yet: the answers the team sends often go here.</p>
        </div>
      ) : (
        rows.map((r) => {
          const used = usedWords(r);
          const words = r.body.replace(/\s+/g, " ").trim();
          return (
            <div key={r.id} className="flex min-h-[61px] items-center gap-3 border-t border-dc-line px-5 py-3">
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="dc-small-medium truncate text-dc-ink">{r.title}</p>
                {words ? <p className="dc-caption truncate text-dc-muted">“{words}”</p> : null}
              </div>
              {used ? <span className="dc-caption shrink-0 text-dc-muted">{used}</span> : null}
              {owner ? (
                <DcButton size="sm" tone="ghost" onClick={() => setEditing(r)} aria-label={`Edit ${r.title}`}>
                  Edit
                </DcButton>
              ) : null}
            </div>
          );
        })
      )}
      {owner ? (
        <Dialog open={editing !== null} onOpenChange={(o) => (o ? null : setEditing(null))}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>{editing === "new" ? "New saved reply" : "Edit saved reply"}</DialogTitle>
              <DialogDescription className="sr-only">The reply&apos;s title, topic and words</DialogDescription>
            </DialogHeader>
            {editing !== null ? <SavedReplyForm reply={editing === "new" ? null : editing} onDone={() => setEditing(null)} /> : null}
            {editing && editing !== "new" ? (
              <button
                type="button"
                className="dc-small-medium self-start text-dc-bad-ink hover:underline"
                onClick={() => {
                  setRemoving(editing);
                  setEditing(null);
                }}
              >
                Delete this reply…
              </button>
            ) : null}
          </DialogContent>
        </Dialog>
      ) : null}
      <AdminConfirm
        open={removing !== null}
        onOpenChange={(o) => (o ? null : setRemoving(null))}
        spec={{ title: `Delete “${removing?.title ?? "this reply"}”?`, body: "It goes for everyone on the team. Cases that used it keep their history.", confirmLabel: "Delete", danger: true }}
        onConfirm={() => (removing ? remove.mutateAsync(removing.id) : Promise.resolve())}
      />
    </DcPanel>
  );
}

export function TeamSettings() {
  const params = useListParams({ pageSize: 25 });
  const section = sectionOf(params.param("section"));
  const owner = useTeamRights().owner;
  useAdminCrumbs([{ label: "Sales" }, { label: "Team settings" }]);
  const legacy = (children: React.ReactNode) => <DcPanel className="w-full min-w-0 p-5">{children}</DcPanel>;
  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader title="Team settings" subtitle={owner ? "How support and sales work · only owners can change these" : "How support and sales work · only owners can change these; you can mark yourself away from the account menu"} />
      <div className="flex flex-col items-start gap-4 lg:flex-row">
        <nav aria-label="Team settings" className="flex w-full flex-row flex-wrap gap-0.5 lg:w-[240px] lg:shrink-0 lg:flex-col">
          {TEAM_SECTIONS.map((s) => (
            <button
              key={s.key}
              type="button"
              aria-current={s.key === section ? "page" : undefined}
              onClick={() => params.setParam("section", s.key === "teams" ? undefined : s.key)}
              className={cn("dc-small rounded-dc-img px-3 py-2.5 text-left text-dc-text hover:bg-dc-sunken hover:text-dc-ink", s.key === section && "dc-small-medium bg-dc-accent-soft text-dc-ink hover:bg-dc-accent-soft")}
            >
              {s.label}
            </button>
          ))}
        </nav>
        <div className="flex w-full min-w-0 flex-1 flex-col gap-4">
          {section === "teams" ? legacy(<TeamsSection owner={owner} />) : null}
          {section === "topics" ? legacy(<DeskTopicsSection owner={owner} />) : null}
          {section === "replies" ? <SavedReplies owner={owner} /> : null}
          {section === "answers" ? legacy(<HelpAnswersSection owner={owner} />) : null}
          {section === "lost" ? legacy(<LostReasonsSection owner={owner} />) : null}
          {section === "desk" ? legacy(<DeskSection owner={owner} />) : <DeskSummary />}
        </div>
      </div>
    </div>
  );
}

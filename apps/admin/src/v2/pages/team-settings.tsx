"use client";

/**
 * TS1 Team settings (726:23296), under Sales (O3): side sections Teams /
 * Topics and rules / Saved replies / Help answers / Lost reasons / Desk
 * settings; the section lives in the URL (`?section=`). Each section is
 * today's tested part (owner edits; every delete confirms since W2) inside
 * the new frame; only an owner changes them, anyone on a team can read.
 *
 * Waits on deploy (batch 6 D33): saved-reply usage ("Used 4 times this
 * month · 31 in all"; an older server sends none and the line stays away). G31: the frame
 * lights "Team reports" in the sidebar; here Team settings has its own item.
 */

import * as React from "react";
import { useListParams } from "@moa/app-kit";
import { cn } from "@moa/ui";
import { DcPanel } from "@moa/dc";

import { DeskSection, DeskTopicsSection, HelpAnswersSection, LostReasonsSection, SavedRepliesSection, TeamsSection, useTeamRights } from "@/features/teamwork";
import { useAdminCrumbs } from "../shell/admin-shell";
import { AdminPageHeader } from "../ui/page-header";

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

export function TeamSettings() {
  const params = useListParams({ pageSize: 25 });
  const section = sectionOf(params.param("section"));
  const owner = useTeamRights().owner;
  useAdminCrumbs([{ label: "Sales" }, { label: "Team settings" }]);
  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader title="Team settings" subtitle={owner ? "Who is on which team, how cases are routed, and what the team sends" : "Only an admin owner changes these. You can mark yourself away from the account menu."} />
      <div className="flex flex-col items-start gap-4 lg:flex-row">
        <nav aria-label="Team settings" className="flex w-full flex-row flex-wrap gap-1 lg:w-[220px] lg:shrink-0 lg:flex-col">
          {TEAM_SECTIONS.map((s) => (
            <button
              key={s.key}
              type="button"
              aria-current={s.key === section ? "page" : undefined}
              onClick={() => params.setParam("section", s.key === "teams" ? undefined : s.key)}
              className={cn("dc-small-medium rounded-dc-img px-3 py-2 text-left text-dc-text hover:bg-dc-sunken hover:text-dc-ink", s.key === section && "bg-dc-sunken text-dc-ink")}
            >
              {s.label}
            </button>
          ))}
        </nav>
        <DcPanel className="w-full min-w-0 flex-1 p-5">
          {section === "teams" ? <TeamsSection owner={owner} /> : null}
          {section === "topics" ? <DeskTopicsSection owner={owner} /> : null}
          {section === "replies" ? <SavedRepliesSection owner={owner} /> : null}
          {section === "answers" ? <HelpAnswersSection owner={owner} /> : null}
          {section === "lost" ? <LostReasonsSection owner={owner} /> : null}
          {section === "desk" ? <DeskSection owner={owner} /> : null}
        </DcPanel>
      </div>
    </div>
  );
}

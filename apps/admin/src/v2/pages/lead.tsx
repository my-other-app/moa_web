"use client";

/**
 * LD1 Lead page (726:22702) on GET /admin/leads/{id}: stage chips, owner
 * (reassign or Take), Edit, Merge…; lost / won banners; timeline with Log a
 * call; next follow-up with Done; contacts with Add; files; linked records.
 * The parts are today's tested lead-page parts (each already confirms its
 * deletes) inside the new frame; their pixel restyle is in the pixel pass.
 *
 * Batch 6 D35 (waits on deploy): "Already an organisation — Open" from
 * the lead's `linked.organisations` (same name, or the same email domain:
 * `via`); an older server sends no such key and the banner stays away.
 * Sales only (Support and Viewer don't see Sales).
 */

import * as React from "react";
import Link from "next/link";
import { DcButton, DcSelect, DcTag } from "@moa/dc";

import { EditLeadDialog, LeadContacts, LeadFiles, LeadFollowUps, LeadLinked, LeadStageBar, LeadTimeline, MergeLeadDialog, stageLabel, useLead, useStageMover, useUpdateLead } from "@/features/leads";
import { leadTypeLabel, memberLabel, membersOf, useLostReasons, useTeamRights, useTeams } from "@/features/teamwork";
import { useAdminCrumbs } from "../shell/admin-shell";
import { DetailBanner, DetailGate, DetailHeader, TwoColumns } from "../ui/detail";
import { dayLabel, rupees } from "../ui/list-screen";
import { LEAD_VIA_WORD, splitLeadOrgs } from "../data/batch6";

export function Lead({ leadId }: { leadId: number }) {
  const lead = useLead(leadId);
  const rights = useTeamRights();
  const teams = useTeams();
  const reasons = useLostReasons();
  const update = useUpdateLead();
  const mover = useStageMover();
  const [editing, setEditing] = React.useState(false);
  const [merging, setMerging] = React.useState(false);
  useAdminCrumbs([{ label: "Sales" }, { label: "Leads", href: "/v2/leads" }, { label: lead.data?.name ?? "Lead" }]);

  return (
    <DetailGate query={lead} what="Lead" back={{ href: "/v2/leads", label: "Leads" }}>
      {(l) => {
        const editable = l.can_edit ?? rights.workLead(l.owner?.id);
        const sales = membersOf(teams.data, "sales");
        const ownerOptions = [
          { value: "", label: "No owner" },
          ...sales.map((m) => ({ value: String(m.user_id), label: memberLabel(m) })),
          ...(l.owner && !sales.some((m) => m.user_id === l.owner?.id) ? [{ value: String(l.owner.id), label: l.owner.name ?? "Owner" }] : []),
        ];
        const { orgs, rest: linked } = splitLeadOrgs(l.linked);
        const lostReason = reasons.data?.find((r) => r.key === l.lost_reason || r.label === l.lost_reason)?.label ?? l.lost_reason;
        return (
          <div className="flex flex-col gap-5">
            <DetailHeader
              back={{ href: "/v2/leads", label: "Leads" }}
              title={l.name}
              tags={
                <>
                  <DcTag tone={l.stage === "won" ? "good" : l.stage === "lost" ? "bad" : "info"}>{stageLabel(l.stage)}</DcTag>
                  {l.tags.map((t) => (
                    <DcTag key={t} tone="neutral" dot={false}>
                      {t}
                    </DcTag>
                  ))}
                </>
              }
              subtitle={[leadTypeLabel(l.type), l.city, l.value_inr ? `${rupees(l.value_inr)} a year` : null, l.expected_close ? `closing ${dayLabel(l.expected_close)}` : null].filter(Boolean).join(" · ")}
              actions={
                <>
                  {rights.reassignLeads ? (
                    <DcSelect label="Owner" value={l.owner?.id ? String(l.owner.id) : ""} options={ownerOptions} onChange={(v) => update.mutate({ id: l.id, patch: { owner_id: v ? Number(v) : null } })} />
                  ) : (
                    <span className="dc-small text-dc-text">Owner: {l.owner?.name ?? "nobody"}</span>
                  )}
                  {!rights.reassignLeads && l.can_take && rights.meId !== null ? (
                    <DcButton size="sm" disabled={update.isPending} onClick={() => update.mutate({ id: l.id, patch: { owner_id: rights.meId } })}>
                      Take this lead
                    </DcButton>
                  ) : null}
                  {editable ? (
                    <DcButton size="sm" onClick={() => setEditing(true)}>
                      Edit
                    </DcButton>
                  ) : null}
                  {rights.owner ? (
                    <DcButton size="sm" tone="ghost" onClick={() => setMerging(true)}>
                      Merge…
                    </DcButton>
                  ) : null}
                </>
              }
            />
            <LeadStageBar lead={l} canMove={editable} onMove={(to) => mover.request({ id: l.id, name: l.name, stage: l.stage, ownerId: l.owner?.id }, to)} />
            {l.stage === "lost" ? (
              <DetailBanner tone="bad" title="Lost">
                {lostReason ?? "No reason given"}
                {l.lost_note ? ` — ${l.lost_note}` : ""}
                {l.retry_on ? ` · try again on ${dayLabel(l.retry_on)}` : ""}
              </DetailBanner>
            ) : null}
            {l.stage === "won" && l.renewal_on ? <DetailBanner tone="accent" title="Won">Renewal on {dayLabel(l.renewal_on)}</DetailBanner> : null}
            {orgs?.length ? (
              <DetailBanner tone="accent" title="Already an organisation">
                <span className="flex flex-col gap-1">
                  {orgs.map((o) => (
                    <span key={o.id}>
                      {o.name}
                      {o.via ? ` · ${LEAD_VIA_WORD[o.via] ?? o.via}` : ""}
                      {o.is_blocked ? " · blocked" : ""}
                      {" — "}
                      <Link href={`/v2/organisations/${o.id}`} className="text-dc-link hover:underline">
                        Open
                      </Link>
                    </span>
                  ))}
                </span>
              </DetailBanner>
            ) : null}
            {l.case_id ? (
              <p className="dc-small text-dc-muted">
                Came from{" "}
                <Link href={`/v2/support/${l.case_id}`} className="text-dc-link hover:underline">
                  a support case
                </Link>
                .
              </p>
            ) : null}
            <TwoColumns
              main={<LeadTimeline lead={l} editable={editable} />}
              side={
                <>
                  <LeadFollowUps lead={l} editable={editable} />
                  <LeadContacts lead={l} editable={editable} />
                  <LeadFiles lead={l} editable={editable} />
                  <LeadLinked linked={linked} />
                  {l.website && /^https?:\/\//i.test(l.website) ? (
                    <a href={l.website} target="_blank" rel="noreferrer" className="dc-small-medium text-dc-link hover:underline">
                      {l.website.replace(/^https?:\/\//i, "")}
                    </a>
                  ) : null}
                </>
              }
            />
            {mover.element}
            {editable && editing ? <EditLeadDialog lead={l} open onOpenChange={setEditing} /> : null}
            {rights.owner ? <MergeLeadDialog lead={l} open={merging} onOpenChange={setMerging} /> : null}
          </div>
        );
      }}
    </DetailGate>
  );
}

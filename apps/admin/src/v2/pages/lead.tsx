"use client";

/**
 * LD1 Lead page (726:22702) on GET /admin/leads/{id}, Figma's page:
 * header "{Type} lead · ₹N a year · owned by X" with Merge… (ghost, owners)
 * and Log a call (a dialog: what happened, with whom, when, what was said);
 * L1's five stage chips (the lead's column lit; a chip moves it through
 * today's mover); left Next follow-up (Done; Add), Timeline (newest first),
 * Files (Download; Add); right Details (Stage, Value, Owner (a plain-looking
 * select for whoever may reassign), City, Type, Source, Website; Edit),
 * Contacts (count, Add; a row opens its edit dialog, Remove on hover) and
 * On the platform ("Already an organisation" from batch 6 D35, the rest of
 * `linked`). Lost / won banners and "Came from a support case" under the
 * chips. Take this lead in the header for a Sales member on an unowned lead.
 *
 * Proposed (optional): `linked.organisations[].clubs_count` /
 * `followers_count` (the "6 clubs · 4,812 followers" line); activity kind
 * `created` ("Lead created").
 */

import * as React from "react";
import Link from "next/link";
import { DcAvatar, DcButton, DcChip, DcPanel, DcTag } from "@moa/dc";
import { cn } from "@moa/ui";

import {
  ACTIVITY_KINDS,
  ACTIVITY_LABEL,
  ContactDialog,
  EditLeadDialog,
  MergeLeadDialog,
  fileHref,
  sourceLabel,
  stageLabel,
  useDeleteContact,
  useLead,
  useLogActivity,
  useStageMover,
  useUpdateLead,
  useUploadLeadFile,
  type LeadDetail,
} from "@/features/leads";
import { FollowUpDialog, NextFollowUpDialog, leadTypeLabel, localToIso, memberLabel, membersOf, useCompleteFollowUp, useLostReasons, useTeamRights, useTeams } from "@/features/teamwork";
import { useAdminCrumbs } from "../shell/admin-shell";
import { AdminConfirm } from "../ui/confirm";
import { DetailBanner, DetailGate, DetailHeader, Facts, PanelHead, TwoColumns } from "../ui/detail";
import { adminInput } from "../ui/field";
import { AdminFormDialog } from "../ui/form-dialog";
import { dayLabel, rupees, shortDayLabel } from "../ui/list-screen";
import { initialsOf } from "../ui/table";
import { LEAD_VIA_WORD, splitLeadOrgs } from "../data/batch6";
import { BOARD_COLUMNS } from "./leads";

type Contact = LeadDetail["contacts"][number];

const TZ = "Asia/Kolkata";

/** "Tue 8 Dec · 11:00": a follow-up's day and time, India time. */
export function whenWords(iso: string | null | undefined): string {
  if (!iso) return "No date";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "No date";
  const day = d.toLocaleDateString("en-GB", { timeZone: TZ, weekday: "short", day: "numeric", month: "short" }).replace(",", "");
  const time = d.toLocaleTimeString("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false });
  return `${day} · ${time}`;
}

/** A timeline entry's first line: "Call · Rahul P.", "Email sent · Rahul P.", "Lead created · Kavya P.". */
const KIND_WORD: Record<string, string> = { email: "Email sent", created: "Lead created", file: "File added", stage_change: "Stage moved", system: "Update" };
export function activityTitle(kind: string, author: string | null | undefined): string {
  return [KIND_WORD[kind] ?? ACTIVITY_LABEL[kind] ?? kind.charAt(0).toUpperCase() + kind.slice(1).replace(/_/g, " "), author].filter(Boolean).join(" · ");
}

/** Its second line: what was said (in quotes for a call or meeting) and the day. */
export function activityLine(kind: string, body: string | null | undefined, at: string | null | undefined, now = new Date()): string {
  const said = body?.trim() ? (kind === "call" || kind === "meeting" ? `“${body.trim()}”` : body.trim()) : null;
  return [said, at ? shortDayLabel(at, now) : null].filter(Boolean).join(" · ");
}

const kb = (n: number | null) => (n == null ? null : n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

/** One 61px row: name over a caption (Figma's Name Cell), something on the right. */
function Row({ title, line, children, className }: { title: React.ReactNode; line?: React.ReactNode; children?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex min-h-[61px] items-center gap-3 border-t border-dc-line px-5 py-3", className)}>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="dc-small-medium truncate text-dc-ink">{title}</p>
        {line ? <p className="dc-caption truncate text-dc-muted">{line}</p> : null}
      </div>
      {children}
    </div>
  );
}

function NextFollowUp({ lead, editable }: { lead: LeadDetail; editable: boolean }) {
  const rights = useTeamRights();
  const teams = useTeams();
  const done = useCompleteFollowUp();
  const [adding, setAdding] = React.useState(false);
  const [next, setNext] = React.useState(false);
  const open = lead.follow_ups.filter((f) => !f.done).sort((a, b) => (a.due_at ?? "").localeCompare(b.due_at ?? ""));
  const owners = rights.owner ? membersOf(teams.data, "sales") : undefined;
  const closed = lead.stage === "won" || lead.stage === "lost";
  return (
    <DcPanel>
      <PanelHead eyebrow="Next follow-up" action={editable ? "Add" : undefined} onAction={() => setAdding(true)} />
      {open.length === 0 ? <Row title={closed ? "Nothing planned" : "No next step yet"} line={closed ? undefined : "Every open lead keeps a next step on a date."} /> : null}
      {open.map((f) => (
        <Row key={f.id} title={f.title || f.kind} line={<span className={f.overdue ? "text-dc-bad-ink" : undefined}>{[whenWords(f.due_at), f.overdue ? "overdue" : null, f.owner?.name].filter(Boolean).join(" · ")}</span>}>
          {editable ? (
            <DcButton size="sm" disabled={done.isPending} aria-label={`Mark “${f.title}” done`} onClick={() => done.mutate(f.id, { onSuccess: (r) => (r.needsNext ? setNext(true) : undefined) })}>
              Done
            </DcButton>
          ) : null}
        </Row>
      ))}
      {editable ? (
        <>
          <FollowUpDialog open={adding} onOpenChange={setAdding} leadId={lead.id} owners={owners} defaultOwnerId={lead.owner?.id} />
          <NextFollowUpDialog open={next} onOpenChange={setNext} leadId={lead.id} owners={owners} defaultOwnerId={lead.owner?.id} />
        </>
      ) : null}
    </DcPanel>
  );
}

function Timeline({ lead }: { lead: LeadDetail }) {
  const rows = [...lead.timeline].sort((a, b) => (b.occurred_at ?? "").localeCompare(a.occurred_at ?? ""));
  return (
    <DcPanel>
      <PanelHead eyebrow="Timeline" meta="Newest first" />
      {rows.length === 0 ? <Row title="Nothing logged yet" line="Log a call, a meeting or an email from the top of the page." /> : null}
      {rows.map((a) => {
        const withName = a.contact?.name ?? lead.contacts.find((c) => c.id === a.contact_id)?.name;
        return <Row key={a.id} title={activityTitle(a.kind, a.author_name)} line={[activityLine(a.kind, a.body, a.occurred_at), withName ? `with ${withName}` : null].filter(Boolean).join(" · ")} />;
      })}
    </DcPanel>
  );
}

function Files({ lead, editable }: { lead: LeadDetail; editable: boolean }) {
  const upload = useUploadLeadFile(lead.id);
  const input = React.useRef<HTMLInputElement>(null);
  return (
    <DcPanel>
      <PanelHead eyebrow="Files" action={editable ? (upload.isPending ? "Adding…" : "Add") : undefined} onAction={() => input.current?.click()} />
      {editable ? (
        <input
          ref={input}
          type="file"
          className="sr-only"
          aria-label="Add a file"
          tabIndex={-1}
          onChange={(e) => {
            const file = e.currentTarget.files?.[0];
            e.currentTarget.value = "";
            if (file) upload.mutate(file);
          }}
        />
      ) : null}
      {lead.files.length === 0 ? <Row title="No files yet" line="A proposal, an MoU: add it here." /> : null}
      {lead.files.map((f) => {
        const href = fileHref(f.url);
        return (
          <Row key={f.id} title={f.name} line={[f.by, f.created_at ? shortDayLabel(f.created_at) : null, kb(f.size)].filter(Boolean).join(" · ")}>
            {href ? (
              <DcButton size="sm" tone="ghost" href={href}>
                Download
              </DcButton>
            ) : null}
          </Row>
        );
      })}
    </DcPanel>
  );
}

function Contacts({ lead, editable }: { lead: LeadDetail; editable: boolean }) {
  const remove = useDeleteContact(lead.id);
  const [editing, setEditing] = React.useState<Contact | "new" | null>(null);
  const [removing, setRemoving] = React.useState<Contact | null>(null);
  return (
    <DcPanel>
      <PanelHead eyebrow="Contacts" meta={lead.contacts.length || undefined} action={editable ? "Add" : undefined} onAction={() => setEditing("new")} />
      {lead.contacts.length === 0 ? <Row title="No contacts yet" line="Who we talk to there." /> : null}
      {lead.contacts.map((c) => {
        const line = [c.role, c.email ?? c.phone ?? c.whatsapp].filter(Boolean).join(" · ");
        const body = (
          <>
            <DcAvatar text={initialsOf(c.name)} />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="dc-small-medium truncate text-dc-ink">{c.name}</span>
              {line ? <span className="dc-caption truncate text-dc-muted">{line}</span> : null}
            </span>
          </>
        );
        return (
          <div key={c.id} className="group flex min-h-[61px] items-center gap-3 border-t border-dc-line px-5 py-3">
            {editable ? (
              <button type="button" onClick={() => setEditing(c)} aria-label={`Edit ${c.name}`} className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
                {body}
              </button>
            ) : (
              <span className="flex min-w-0 flex-1 items-center gap-2.5">{body}</span>
            )}
            {editable ? (
              <button type="button" onClick={() => setRemoving(c)} className="dc-small-medium hidden shrink-0 text-dc-bad-ink group-focus-within:block group-hover:block">
                Remove…
              </button>
            ) : null}
          </div>
        );
      })}
      <AdminConfirm
        open={removing !== null}
        onOpenChange={(o) => (o ? null : setRemoving(null))}
        spec={{ title: `Remove ${removing?.name ?? "this contact"}?`, body: "Their details go from this lead. Past calls and emails logged with them stay.", confirmLabel: "Remove", danger: true }}
        onConfirm={() => (removing ? remove.mutateAsync(removing.id) : Promise.resolve())}
      />
      {editable && editing !== null ? <ContactDialog key={editing === "new" ? "new" : editing.id} leadId={lead.id} contact={editing === "new" ? null : editing} open onOpenChange={(o) => (o ? null : setEditing(null))} /> : null}
    </DcPanel>
  );
}

function OnThePlatform({ lead }: { lead: LeadDetail }) {
  const { orgs, rest } = splitLeadOrgs(lead.linked);
  const others = Object.entries(rest ?? {}).flatMap(([, value]) =>
    ((Array.isArray(value) ? value : value && typeof value === "object" ? [value] : []) as Record<string, unknown>[]).flatMap((r) => {
      const name = [r.name, r.title, r.label, r.event_name, r.club_name, r.plan_name].find((v) => typeof v === "string") as string | undefined;
      const path = [r.path, r.admin_path].find((v) => typeof v === "string" && v.startsWith("/") && !v.startsWith("//")) as string | undefined;
      const sub = [r.kind, r.status, r.subtitle].filter((v) => typeof v === "string" && v).join(" · ");
      return name ? [{ name, sub, path }] : [];
    }),
  );
  if (!orgs?.length && others.length === 0) return null;
  const count = (v: unknown, one: string, many: string) => (typeof v === "number" ? `${v.toLocaleString("en-IN")} ${v === 1 ? one : many}` : null);
  return (
    <DcPanel>
      <PanelHead eyebrow="On the platform" />
      {(orgs ?? []).map((o) => {
        const line = [o.name !== lead.name ? o.name : null, count(o.clubs_count, "club", "clubs"), count(o.followers_count, "follower", "followers"), o.via && o.name !== lead.name ? (LEAD_VIA_WORD[o.via] ?? o.via) : null, o.is_blocked ? "blocked" : null].filter(Boolean).join(" · ");
        return (
          <Row key={`org-${o.id}`} title="Already an organisation" line={line || o.name}>
            <DcButton size="sm" tone="ghost" href={`/v2/organisations/${o.id}`}>
              Open
            </DcButton>
          </Row>
        );
      })}
      {others.map((x, i) => (
        <Row key={`${x.name}-${i}`} title={x.name} line={x.sub || undefined}>
          {x.path ? (
            <DcButton size="sm" tone="ghost" href={x.path}>
              Open
            </DcButton>
          ) : null}
        </Row>
      ))}
    </DcPanel>
  );
}

function LogDialog({ lead, open, onOpenChange }: { lead: LeadDetail; open: boolean; onOpenChange: (o: boolean) => void }) {
  const log = useLogActivity(lead.id);
  const [kind, setKind] = React.useState<string>("call");
  const [contact, setContact] = React.useState("");
  const [when, setWhen] = React.useState("");
  const [body, setBody] = React.useState("");
  const [wasOpen, setWasOpen] = React.useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setKind("call");
      setContact("");
      setWhen("");
      setBody("");
    }
  }
  const select = cn(adminInput, "py-2.5");
  return (
    <AdminFormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Log a call"
      body={`What happened with ${lead.name}: it goes on the timeline.`}
      confirmLabel="Log it"
      valid={body.trim().length > 0}
      onConfirm={() => log.mutateAsync({ kind, body: body.trim(), ...(when ? { occurred_at: localToIso(when) } : {}), ...(contact ? { contact_id: Number(contact) } : {}) }).then(() => undefined)}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className="dc-small-medium text-dc-ink">What happened</span>
          <select className={select} value={kind} onChange={(e) => setKind(e.target.value)}>
            {ACTIVITY_KINDS.map((k) => (
              <option key={k} value={k}>
                {ACTIVITY_LABEL[k]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="dc-small-medium text-dc-ink">When</span>
          <input type="datetime-local" className={select} value={when} onChange={(e) => setWhen(e.target.value)} />
        </label>
      </div>
      {lead.contacts.length > 0 ? (
        <label className="flex flex-col gap-1.5">
          <span className="dc-small-medium text-dc-ink">With</span>
          <select className={select} value={contact} onChange={(e) => setContact(e.target.value)}>
            <option value="">Nobody in particular</option>
            {lead.contacts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <label className="flex flex-col gap-1.5">
        <span className="dc-small-medium text-dc-ink">What was said</span>
        <textarea className={adminInput} rows={4} maxLength={5000} placeholder="What was said, what was agreed…" value={body} onChange={(e) => setBody(e.target.value)} />
      </label>
    </AdminFormDialog>
  );
}

export function Lead({ leadId }: { leadId: number }) {
  const lead = useLead(leadId);
  const rights = useTeamRights();
  const teams = useTeams();
  const reasons = useLostReasons();
  const update = useUpdateLead();
  const mover = useStageMover();
  const [editing, setEditing] = React.useState(false);
  const [merging, setMerging] = React.useState(false);
  const [logging, setLogging] = React.useState(false);
  useAdminCrumbs([{ label: "Leads", href: "/v2/leads" }, { label: lead.data?.name ?? "Lead" }]);

  return (
    <DetailGate query={lead} what="Lead" back={{ href: "/v2/leads", label: "Leads" }}>
      {(l) => {
        const editable = l.can_edit ?? rights.workLead(l.owner?.id);
        const sales = membersOf(teams.data, "sales");
        const ownerOptions = [
          { value: "", label: "No owner" },
          ...sales.map((m) => ({ value: String(m.user_id), label: memberLabel(m) })),
          ...(l.owner && !sales.some((m) => m.user_id === l.owner?.id) ? [{ value: String(l.owner.id), label: l.owner.name || "Owner" }] : []),
        ];
        const lostReason = reasons.data?.find((r) => r.key === l.lost_reason || r.label === l.lost_reason)?.label ?? l.lost_reason;
        const column = BOARD_COLUMNS.find((c) => (c.stages as readonly string[]).includes(l.stage));
        const value = l.value_inr ? `${rupees(l.value_inr)}${l.value_period && l.value_period !== "year" ? "" : " a year"}` : null;
        const stageWord = column && column.label !== stageLabel(l.stage) ? `${column.label} · ${stageLabel(l.stage)}` : stageLabel(l.stage);
        return (
          <div className="flex flex-col gap-6">
            <DetailHeader
              center
              title={l.name}
              tags={l.tags.map((t) => (
                <DcTag key={t} tone="neutral" dot={false}>
                  {t}
                </DcTag>
              ))}
              subtitle={[`${leadTypeLabel(l.type)} lead`, value, l.owner?.name ? `owned by ${l.owner.name}` : "no owner yet", l.expected_close ? `closing ${dayLabel(l.expected_close)}` : null].filter(Boolean).join(" · ")}
              actions={
                <>
                  {!rights.reassignLeads && l.can_take && rights.meId !== null ? (
                    <DcButton tone="ghost" disabled={update.isPending} onClick={() => update.mutate({ id: l.id, patch: { owner_id: rights.meId } })}>
                      Take this lead
                    </DcButton>
                  ) : null}
                  {rights.owner ? (
                    <DcButton tone="ghost" onClick={() => setMerging(true)}>
                      Merge…
                    </DcButton>
                  ) : null}
                  {editable ? <DcButton onClick={() => setLogging(true)}>Log a call</DcButton> : null}
                </>
              }
            />
            <div className="flex flex-wrap gap-2" role="group" aria-label="Stage">
              {BOARD_COLUMNS.map((c) => (
                <DcChip key={c.id} on={c.id === column?.id} label={c.label} onClick={editable && c.id !== column?.id ? () => mover.request({ id: l.id, name: l.name, stage: l.stage, ownerId: l.owner?.id }, c.stages[0]) : undefined} />
              ))}
            </div>
            {l.stage === "lost" ? (
              <DetailBanner tone="bad" title="Lost">
                {lostReason ?? "No reason given"}
                {l.lost_note ? ` — ${l.lost_note}` : ""}
                {l.retry_on ? ` · try again on ${dayLabel(l.retry_on)}` : ""}
              </DetailBanner>
            ) : null}
            {l.stage === "won" && l.renewal_on ? (
              <DetailBanner tone="accent" title="Won">
                Renewal on {dayLabel(l.renewal_on)}
              </DetailBanner>
            ) : null}
            {l.case_id ? (
              <p className="dc-small -mt-2 text-dc-muted">
                Came from{" "}
                <Link href={`/v2/support/${l.case_id}`} className="text-dc-link hover:underline">
                  a support case
                </Link>
                .
              </p>
            ) : null}
            <TwoColumns
              sideWidth={380}
              main={
                <>
                  <NextFollowUp lead={l} editable={editable} />
                  <Timeline lead={l} />
                  <Files lead={l} editable={editable} />
                </>
              }
              side={
                <>
                  <Facts
                    action={editable ? "Edit" : undefined}
                    onAction={() => setEditing(true)}
                    rows={[
                      ["Stage", stageWord],
                      ["Value", value ?? "—"],
                      [
                        "Owner",
                        rights.reassignLeads ? (
                          <select
                            aria-label="Owner"
                            value={l.owner?.id ? String(l.owner.id) : ""}
                            disabled={update.isPending}
                            onChange={(e) => update.mutate({ id: l.id, patch: { owner_id: e.target.value ? Number(e.target.value) : null } })}
                            className="dc-body-medium max-w-full cursor-pointer appearance-none bg-transparent text-right text-dc-ink [text-align-last:right] hover:underline focus-visible:outline-2 focus-visible:outline-dc-link"
                          >
                            {ownerOptions.map((o) => (
                              <option key={o.value} value={o.value}>
                                {o.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          (l.owner?.name ?? "Nobody")
                        ),
                      ],
                      ["City", l.city],
                      ["Type", leadTypeLabel(l.type)],
                      ["Source", l.source ? sourceLabel(l.source) : null],
                      [
                        "Website",
                        l.website && /^https?:\/\//i.test(l.website) ? (
                          <a href={l.website} target="_blank" rel="noreferrer" className="text-dc-link hover:underline">
                            {l.website.replace(/^https?:\/\//i, "")}
                          </a>
                        ) : null,
                      ],
                    ]}
                  />
                  <Contacts lead={l} editable={editable} />
                  <OnThePlatform lead={l} />
                </>
              }
            />
            {mover.element}
            {editable ? <LogDialog lead={l} open={logging} onOpenChange={setLogging} /> : null}
            {editable && editing ? <EditLeadDialog lead={l} open onOpenChange={setEditing} /> : null}
            {rights.owner ? <MergeLeadDialog lead={l} open={merging} onOpenChange={setMerging} /> : null}
          </div>
        );
      }}
    </DetailGate>
  );
}

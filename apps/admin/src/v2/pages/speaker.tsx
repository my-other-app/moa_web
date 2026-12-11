"use client";

/**
 * SPD1 Speaker page (724:22986) on GET /admin/speakers/{id}, as Figma
 * draws it: KPIs Talks (N this term) / Clubs (the clubs that keep them) /
 * People reached / Rating; Talks table (Talk / Club / Date); History in
 * words; About; Contact, per club ("Via club only" when a club kept none);
 * More: Hide / Show again, Invite… (unclaimed), Unmerge (this one, or the
 * newest profile merged into it), Remove on request (typed). Make a lead
 * and Edit profile in the header; the photo and Move to Trash (batch 3,
 * G28; Owner) sit in the Edit profile dialog's footer (assumed: Figma
 * draws neither). Proposed (optional): `pronoun`, `talks_this_term`.
 *
 * Waits on deploy (batch 6 D29): "People reached" (checked in at their
 * talks' events, also per talk) and "Rating" (those events' average; no
 * per-talk rating exists); an older server sends neither and those tiles
 * are left out. Waits on deploy: Move to Trash.
 */

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@moa/app-kit";
import { DcButton, DcKpiCard, DcPanel, DcTag } from "@moa/dc";

import {
  EditSpeakerDialog,
  LINK_LABEL,
  STATUS_LABEL,
  SpeakerPhotoButton,
  historyLabel,
  makeLeadHref,
  safeLink,
  useHideSpeaker,
  useInviteSpeaker,
  useRemoveOnRequest,
  useSpeaker,
  useTeamworkProbe,
  useUnhideSpeaker,
  useUnmergeSpeaker,
  type SpeakerDetail,
} from "@/features/speakers";
import { useAdminCrumbs } from "../shell/admin-shell";
import { AdminConfirm } from "../ui/confirm";
import { DetailBanner, DetailGate, DetailHeader, Facts, KpiRow, PanelHead, RecordRow, TwoColumns } from "../ui/detail";
import { AdminTextField } from "../ui/field";
import { dayLabel, num, sep } from "../ui/list-screen";
import { LimitedButton, useCanV2 } from "../ui/role-limit";
import { ListEmpty, ListHead, ListPanel, ListRow, PersonCell } from "../ui/table";

/** Distinct clubs across the talks (exported for tests). */
export function clubsOfTalks(talks: readonly { club?: { id: number } | null }[]): number {
  return new Set(talks.map((t) => t.club?.id).filter((x): x is number => x != null)).size;
}

const validEmail = (v: string) => /^[^@\s]+@[^@\s]+\.[A-Za-z]{2,}$/.test(v.trim());

/** "6 Dec" within the last 30 days, else "2 Mar 2026" (Figma's history). */
export function historyDay(iso: string | null | undefined, now = new Date()): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const recent = now.getTime() - d.getTime() < 30 * 86_400_000 && now.getTime() >= d.getTime();
  return recent ? sep(d.toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" })) : dayLabel(iso);
}

const nameIn = (x: unknown): string | null => (x && typeof x === "object" && typeof (x as { name?: unknown }).name === "string" ? (x as { name: string }).name : null);

/** One history row as Figma words it: "Merged with “Diya M.” by Kavya P.", "Claimed her profile", "First added from a talk at Kayal Labs". */
export function historyLine(h: SpeakerDetail["history"][number], s: Pick<SpeakerDetail, "pronoun" | "claimed_by" | "contacts" | "talks" | "created_by_club" | "merged_from">, now = new Date()): { title: string; line: string } {
  const when = historyDay(h.created_at, now);
  const by = h.actor_name ? ` by ${h.actor_name}` : "";
  if (h.action === "merged_from") {
    const other = nameIn(h.before) ?? nameIn(h.after) ?? s.merged_from[0]?.name ?? "another profile";
    const undoable = h.created_at ? now.getTime() - new Date(h.created_at).getTime() < 30 * 86_400_000 : false;
    return { title: `Merged with “${other}”${by}`, line: undoable ? `${when} · can be undone for 30 days` : when };
  }
  if (h.action === "claimed") return { title: `Claimed ${s.pronoun ?? "their"} profile`, line: [when, s.claimed_by?.email].filter(Boolean).join(" · ") };
  if (h.action === "created") {
    const clubs = [...s.contacts.map((c) => c.club), ...s.talks.flatMap((t) => (t.club ? [t.club] : [])), ...(s.created_by_club ? [s.created_by_club] : [])];
    const club = h.club_id != null ? clubs.find((c) => c.id === h.club_id) : s.created_by_club;
    return { title: club ? `First added from a talk at ${club.name}` : historyLabel(h.action), line: when };
  }
  return { title: historyLabel(h.action), line: [when, h.actor_name ?? (h.actor_kind === "system" ? "the system" : null)].filter(Boolean).join(" · ") };
}

/** Figma's talks table: Talk (its title over the event) / Club / Date, 320 / 170 / 110, gap 12. */
const TALK_GRID = "grid-cols-[minmax(0,1fr)_170px_110px] gap-3";

function Talks({ s }: { s: SpeakerDetail }) {
  const router = useRouter();
  return (
    <ListPanel eyebrow={`Talks · ${num(s.talks_count)}`} meta="Newest first">
      {s.talks.length === 0 ? (
        <ListEmpty>No talks linked.</ListEmpty>
      ) : (
        <>
          <ListHead grid={TALK_GRID}>
            <span>Talk</span>
            <span>Club</span>
            <span>Date</span>
          </ListHead>
          {s.talks.map((t) => (
            <ListRow key={t.event_id} grid={TALK_GRID} className="py-3" onOpen={() => router.push(`/v2/events/${t.event_id}`)} label={`Open ${t.event_name}`}>
              <PersonCell avatar="none" name={t.talk_title || t.event_name} sub={[t.talk_title ? t.event_name : null, t.status && t.status !== "published" ? t.status : null].filter(Boolean).join(" · ") || null} />
              <span className="truncate text-dc-text">{t.club?.name ?? "—"}</span>
              <span className="text-dc-text">{dayLabel(t.date)}</span>
            </ListRow>
          ))}
        </>
      )}
    </ListPanel>
  );
}

/** A "More" row (Figma 57 tall): what it does, the button at the right. */
function MoreRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex h-[57px] items-center gap-3 border-t border-dc-line px-5">
      <p className="dc-small min-w-0 flex-1 text-dc-ink">{label}</p>
      {children}
    </div>
  );
}

export function Speaker({ speakerId }: { speakerId: number }) {
  const router = useRouter();
  const qc = useQueryClient();
  const speaker = useSpeaker(speakerId);
  const canChange = useCanV2("manage_content");
  const canTrash = useCanV2("destroy");
  const teamwork = useTeamworkProbe();
  const hide = useHideSpeaker();
  const unhide = useUnhideSpeaker();
  const removeOnRequest = useRemoveOnRequest();
  const unmerge = useUnmergeSpeaker();
  const invite = useInviteSpeaker();
  const trash = useMutation({
    mutationFn: (id: number) => api.post<unknown>(`/api/v1/admin/trash/speakers/${id}`, {}),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["speakers"] }),
  });
  const [open, setOpen] = React.useState<"hide" | "remove" | "unmerge" | "trash" | "invite" | null>(null);
  const [editing, setEditing] = React.useState(false);
  const [email, setEmail] = React.useState("");
  useAdminCrumbs([{ label: "Speakers", href: "/v2/speakers" }, { label: speaker.data?.name ?? "Speaker" }]);

  return (
    <DetailGate query={speaker} what="Speaker" back={{ href: "/v2/speakers", label: "Speakers" }}>
      {(s) => {
        const merged = s.status === "merged";
        // Unmerge: this profile itself when it was merged away, else the newest profile merged into it.
        const unmergeTarget = merged ? { id: s.id, name: s.name } : (s.merged_from[s.merged_from.length - 1] ?? null);
        const links = Object.entries(s.links).flatMap(([k, v]) => (safeLink(v) ? [{ kind: k, url: safeLink(v)! }] : []));
        const page = safeLink(s.page_url);
        const pron = s.pronoun ?? "their";
        const clubs = s.contacts.length > 0 ? s.contacts.map((c) => c.club.name) : [...new Set(s.talks.flatMap((t) => (t.club ? [t.club.name] : [])))];
        return (
          <div className="flex flex-col gap-6">
            <DetailHeader
              center
              title={s.name}
              tags={
                s.status !== "active" || s.removed_at ? (
                  <>
                    <DcTag tone={s.status === "hidden" ? "warn" : "neutral"}>{STATUS_LABEL[s.status] ?? s.status}</DcTag>
                    {s.removed_at ? <DcTag tone="bad">Removed on request</DcTag> : null}
                  </>
                ) : null
              }
              subtitle={[s.headline, s.city, s.claimed ? `claimed ${pron} profile${s.claimed_at ? ` on ${dayLabel(s.claimed_at)}` : ""}` : null].filter(Boolean).join(" · ")}
              actions={
                <>
                  {teamwork && !merged ? (
                    <DcButton tone="ghost" href={makeLeadHref(s.headline)}>
                      Make a lead
                    </DcButton>
                  ) : null}
                  {canChange && !merged ? <DcButton onClick={() => setEditing(true)}>Edit profile</DcButton> : null}
                </>
              }
            />
            {merged && s.merged_into ? (
              <DetailBanner tone="info" title={`Merged into ${s.merged_into.name}`} actions={<DcButton size="sm" href={`/v2/speakers/${s.merged_into.id}`}>Open</DcButton>}>
                Unmerge brings this profile and its talks back on their own.
              </DetailBanner>
            ) : null}
            <KpiRow stretch>
              <DcKpiCard label="Talks" value={num(s.talks_count)} caption={s.talks_this_term != null ? `${num(s.talks_this_term)} this term` : "linked to events"} />
              <DcKpiCard label="Clubs" value={num(clubs.length)} caption={clubs.join(", ") || "none yet"} />
              {s.people_reached != null ? <DcKpiCard label="People reached" value={num(s.people_reached)} caption={`checked in to ${pron} talks`} /> : null}
              {s.people_reached != null ? <DcKpiCard label="Rating" value={s.rating != null ? s.rating.toFixed(1) : "—"} caption={s.ratings_count ? `from ${num(s.ratings_count)} ratings` : "no ratings yet"} /> : null}
            </KpiRow>
            <TwoColumns
              sideWidth={380}
              main={
                <>
                  <Talks s={s} />
                  <DcPanel>
                    <PanelHead eyebrow="History" />
                    {s.history.length === 0 ? (
                      <ListEmpty>Nothing yet.</ListEmpty>
                    ) : (
                      s.history.map((h) => {
                        const l = historyLine(h, s);
                        return <RecordRow key={h.id} title={l.title} line={l.line} />;
                      })
                    )}
                  </DcPanel>
                </>
              }
              side={
                <>
                  <DcPanel>
                    <PanelHead eyebrow="About" />
                    <div className="flex flex-col gap-3 px-5 py-3">
                      {s.bio ? <p className="dc-small whitespace-pre-wrap text-dc-ink">{s.bio}</p> : <p className="dc-small text-dc-muted">No bio yet.</p>}
                      {links.length || page ? (
                        <div className="flex flex-wrap gap-3">
                          {links.map((l) => (
                            <a key={l.kind} href={l.url} target="_blank" rel="noreferrer" className="dc-small-medium text-dc-link hover:underline">
                              {LINK_LABEL[l.kind] ?? l.kind}
                            </a>
                          ))}
                          {page ? (
                            <a href={page} target="_blank" rel="noreferrer" className="dc-small-medium text-dc-link hover:underline">
                              Their speaker page
                            </a>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </DcPanel>
                  {s.contacts.length > 0 ? (
                    <Facts
                      eyebrow="Contact, per club"
                      rows={s.contacts.map((c) => [
                        <Link key={c.club.id} href={`/v2/clubs/${c.club.id}`} className="hover:underline" title={c.consent_at ? `Agreed ${dayLabel(c.consent_at)}${c.consent_by ? `, ticked by ${c.consent_by}` : ""}` : undefined}>
                          {c.club.name}
                        </Link>,
                        c.email || c.phone || "Via club only",
                      ])}
                    />
                  ) : null}
                  {canChange ? (
                    <DcPanel>
                      <PanelHead eyebrow="More" />
                      {s.status === "active" && !merged ? (
                        <MoreRow label="Hide from the app">
                          <LimitedButton cap="manage_content" tone="ghost" onClick={() => setOpen("hide")}>
                            Hide
                          </LimitedButton>
                        </MoreRow>
                      ) : null}
                      {s.status === "hidden" ? (
                        <MoreRow label="Hidden from the app">
                          <LimitedButton cap="manage_content" tone="ghost" disabled={unhide.isPending} onClick={() => unhide.mutate(s.id)}>
                            Show again
                          </LimitedButton>
                        </MoreRow>
                      ) : null}
                      {!merged && !s.claimed && s.status === "active" ? (
                        <MoreRow label="Ask them to claim it">
                          <LimitedButton cap="manage_content" tone="ghost" onClick={() => setOpen("invite")}>
                            Invite…
                          </LimitedButton>
                        </MoreRow>
                      ) : null}
                      {unmergeTarget ? (
                        <MoreRow label="Undo the merge">
                          <LimitedButton cap="manage_content" tone="ghost" onClick={() => setOpen("unmerge")}>
                            Unmerge
                          </LimitedButton>
                        </MoreRow>
                      ) : null}
                      {!merged && !s.removed_at ? (
                        <MoreRow label="Remove on request">
                          <LimitedButton cap="manage_content" danger onClick={() => setOpen("remove")}>
                            Remove…
                          </LimitedButton>
                        </MoreRow>
                      ) : null}
                    </DcPanel>
                  ) : null}
                </>
              }
            />
            {editing ? (
              <EditSpeakerDialog
                speaker={s}
                onOpenChange={setEditing}
                footerStart={
                  <>
                    <SpeakerPhotoButton speaker={s} />
                    {canTrash ? (
                      <DcButton size="sm" tone="ghost" className="text-dc-bad-ink" onClick={() => { setEditing(false); setOpen("trash"); }}>
                        Move to Trash…
                      </DcButton>
                    ) : null}
                  </>
                }
              />
            ) : null}
            <AdminConfirm
              open={open != null}
              onOpenChange={(v) => (v ? undefined : setOpen(null))}
              spec={
                open === "invite"
                  ? {
                      title: `Invite ${s.name} to claim the profile`,
                      body: "They get a link to sign in and keep their own profile up to date. A newer invite replaces an older one.",
                      confirmLabel: "Send the invite",
                      content: <AdminTextField label="Their email" type="email" value={email} onChange={setEmail} />,
                      valid: validEmail(email),
                    }
                  : open === "hide"
                    ? { title: `Hide ${s.name}?`, body: "No longer suggested to clubs and no public page; past event pages keep the name.", confirmLabel: "Hide" }
                    : open === "unmerge"
                      ? { title: `Unmerge ${unmergeTarget?.name ?? s.name}?`, body: `${unmergeTarget?.name ?? "This profile"} and its talks stand on their own again.`, confirmLabel: "Unmerge" }
                      : open === "trash"
                        ? { title: `Move ${s.name} to Trash?`, body: "Hidden everywhere and out of the list and merge queue. Restore it from Trash.", confirmLabel: "Move to Trash", danger: true }
                        : {
                            title: `Remove ${s.name} on their request?`,
                            body: "The profile is hidden at once and every club’s email, phone and notes for them are deleted. Past event pages keep the name each club printed.",
                            confirmLabel: "Remove",
                            danger: true,
                            typed: { label: "Type REMOVE to confirm", value: "REMOVE" },
                          }
              }
              onConfirm={async () => {
                if (open === "invite") await invite.mutateAsync({ id: s.id, email: email.trim() });
                else if (open === "hide") await hide.mutateAsync(s.id);
                else if (open === "unmerge" && unmergeTarget) await unmerge.mutateAsync(unmergeTarget.id);
                else if (open === "remove") await removeOnRequest.mutateAsync(s.id);
                else if (open === "trash") {
                  await trash.mutateAsync(s.id);
                  router.push("/v2/speakers");
                }
              }}
            />
          </div>
        );
      }}
    </DetailGate>
  );
}

"use client";

/**
 * SPD1 Speaker page (724:22986) on GET /admin/speakers/{id}: KPIs talks,
 * clubs, following; talks; history; about; contact per club; Hide / Show,
 * Unmerge, Remove on request, Make a lead (prefilled New lead), Edit
 * profile and photo, Invite to claim (today's dialogs), Move to Trash
 * (backend batch 3, G28; Owner).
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
import { DcButton, DcKpiCard, DcPanel, DcPanelHeader, DcTag } from "@moa/dc";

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
import { ActionsPanel, DetailBanner, DetailGate, DetailHeader, KpiRow, TwoColumns } from "../ui/detail";
import { AdminTextField } from "../ui/field";
import { dayLabel, num } from "../ui/list-screen";
import { LimitedButton, useCanV2 } from "../ui/role-limit";
import { ListEmpty } from "../ui/table";

/** Distinct clubs across the talks (exported for tests). */
export function clubsOfTalks(talks: readonly { club?: { id: number } | null }[]): number {
  return new Set(talks.map((t) => t.club?.id).filter((x): x is number => x != null)).size;
}

const validEmail = (v: string) => /^[^@\s]+@[^@\s]+\.[A-Za-z]{2,}$/.test(v.trim());

function Talks({ s }: { s: SpeakerDetail }) {
  return (
    <DcPanel>
      <DcPanelHeader eyebrow={`Talks · ${num(s.talks_count)}`} />
      {s.talks.length === 0 ? (
        <ListEmpty>No talks linked.</ListEmpty>
      ) : (
        <ul className="flex flex-col">
          {s.talks.map((t) => (
            <li key={t.event_id} className="flex flex-col gap-0.5 border-t border-dc-line px-5 py-2.5 first:border-t-0">
              <Link href={`/v2/events/${t.event_id}`} className="dc-small-medium text-dc-ink hover:underline">
                {t.event_name}
              </Link>
              <span className="dc-caption text-dc-muted">
                {[t.club?.name, t.date ? dayLabel(t.date) : null, t.talk_title ? `“${t.talk_title}”` : null, t.status && t.status !== "published" ? t.status : null, t.people_reached != null ? `${num(t.people_reached)} checked in` : null].filter(Boolean).join(" · ")}
              </span>
            </li>
          ))}
        </ul>
      )}
    </DcPanel>
  );
}

export function Speaker({ speakerId }: { speakerId: number }) {
  const router = useRouter();
  const qc = useQueryClient();
  const speaker = useSpeaker(speakerId);
  const canChange = useCanV2("manage_content");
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
  useAdminCrumbs([{ label: "Catalogue" }, { label: "Speakers", href: "/v2/speakers" }, { label: speaker.data?.name ?? "Speaker" }]);

  return (
    <DetailGate query={speaker} what="Speaker" back={{ href: "/v2/speakers", label: "Speakers" }}>
      {(s) => {
        const merged = s.status === "merged";
        const links = Object.entries(s.links).flatMap(([k, v]) => (safeLink(v) ? [{ kind: k, url: safeLink(v)! }] : []));
        const page = safeLink(s.page_url);
        return (
          <div className="flex flex-col gap-5">
            <DetailHeader
              back={{ href: "/v2/speakers", label: "Speakers" }}
              title={s.name}
              tags={
                <>
                  <DcTag tone={s.status === "active" ? "good" : s.status === "hidden" ? "warn" : "neutral"}>{STATUS_LABEL[s.status] ?? s.status}</DcTag>
                  {s.claimed ? <DcTag tone="info">Claimed{s.claimed_at ? ` ${dayLabel(s.claimed_at)}` : ""}</DcTag> : null}
                  {s.removed_at ? <DcTag tone="bad">Removed on request</DcTag> : null}
                </>
              }
              subtitle={[s.headline, s.city, s.topics.map((t) => t.name).join(", ")].filter(Boolean).join(" · ")}
              actions={
                <>
                  {teamwork && !merged ? (
                    <DcButton size="sm" href={makeLeadHref(s.headline)}>
                      Make a lead
                    </DcButton>
                  ) : null}
                  {canChange && !merged ? (
                    <DcButton size="sm" tone="dark" onClick={() => setEditing(true)}>
                      Edit profile
                    </DcButton>
                  ) : null}
                </>
              }
            />
            {merged && s.merged_into ? (
              <DetailBanner tone="info" title={`Merged into ${s.merged_into.name}`} actions={<DcButton size="sm" href={`/v2/speakers/${s.merged_into.id}`}>Open</DcButton>}>
                Unmerge brings this profile and its talks back on their own.
              </DetailBanner>
            ) : null}
            {s.merged_from.length > 0 ? (
              <DetailBanner tone="info" title="Merged in">
                {s.merged_from.map((m, i) => (
                  <React.Fragment key={m.id}>
                    {i > 0 ? ", " : ""}
                    <Link href={`/v2/speakers/${m.id}`} className="underline">
                      {m.name}
                    </Link>
                  </React.Fragment>
                ))}{" "}
                {s.merged_from.length === 1 ? "was" : "were"} merged into this profile; open one to take it back out.
              </DetailBanner>
            ) : null}
            <KpiRow>
              <DcKpiCard label="Talks" value={num(s.talks_count)} />
              <DcKpiCard label="Clubs" value={num(clubsOfTalks(s.talks))} caption="they spoke at" />
              <DcKpiCard label="Following" value={num(s.followers_count)} />
              {s.people_reached != null ? <DcKpiCard label="People reached" value={num(s.people_reached)} caption="checked in at their talks" /> : null}
              {s.people_reached != null ? <DcKpiCard label="Rating" value={s.rating != null ? s.rating.toFixed(1) : "—"} caption={s.ratings_count ? `events’ average · ${num(s.ratings_count)} ratings` : "no ratings yet"} /> : null}
            </KpiRow>
            <TwoColumns
              main={
                <>
                  <DcPanel>
                    <DcPanelHeader eyebrow="About" />
                    <div className="flex flex-col gap-3 px-5 py-4">
                      {s.bio ? <p className="dc-body whitespace-pre-wrap text-dc-ink">{s.bio}</p> : <p className="dc-small text-dc-muted">No bio yet.</p>}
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
                  <Talks s={s} />
                  <DcPanel>
                    <DcPanelHeader eyebrow="History" />
                    {s.history.length === 0 ? (
                      <ListEmpty>Nothing yet.</ListEmpty>
                    ) : (
                      <ol className="flex flex-col">
                        {s.history.map((h) => (
                          <li key={h.id} className="dc-small border-t border-dc-line px-5 py-2 first:border-t-0">
                            <span className="dc-small-medium text-dc-ink">{historyLabel(h.action)}</span>
                            <span className="text-dc-muted"> · {h.actor_name ?? h.actor_kind ?? "the system"} · {dayLabel(h.created_at)}</span>
                          </li>
                        ))}
                      </ol>
                    )}
                  </DcPanel>
                </>
              }
              side={
                <>
                  <DcPanel>
                    <DcPanelHeader eyebrow="Contact, per club" />
                    <p className="dc-caption px-5 pt-3 text-dc-muted">Each club’s own: never shown to other clubs, and not for sales outreach.</p>
                    {s.contacts.length === 0 ? (
                      <p className="dc-small px-5 py-3 text-dc-muted">No club has kept a contact.</p>
                    ) : (
                      <ul className="flex flex-col py-2">
                        {s.contacts.map((c) => (
                          <li key={c.club.id} className="dc-small px-5 py-1.5">
                            <Link href={`/v2/clubs/${c.club.id}`} className="dc-small-medium text-dc-ink hover:underline">
                              {c.club.name}
                            </Link>
                            <p className="break-words text-dc-text">{[c.email, c.phone].filter(Boolean).join(" · ") || "—"}</p>
                            {c.consent_at ? <p className="dc-caption text-dc-muted">Agreed {dayLabel(c.consent_at)}{c.consent_by ? `, ticked by ${c.consent_by}` : ""}</p> : null}
                          </li>
                        ))}
                      </ul>
                    )}
                  </DcPanel>
                  <DcPanel>
                    <DcPanelHeader eyebrow="Where it came from" />
                    <p className="dc-small px-5 py-3 text-dc-text">
                      {s.created_by_club ? (
                        <>
                          Added by{" "}
                          <Link href={`/v2/clubs/${s.created_by_club.id}`} className="text-dc-link hover:underline">
                            {s.created_by_club.name}
                          </Link>
                        </>
                      ) : (
                        "Made from existing event speakers"
                      )}
                      {s.claimed_by ? ` · claimed by ${s.claimed_by.name ?? s.claimed_by.email ?? "the speaker"}` : ""}
                    </p>
                  </DcPanel>
                  {canChange ? (
                    <ActionsPanel eyebrow="Actions">
                      {!merged ? <SpeakerPhotoButton speaker={s} /> : null}
                      {!merged && !s.claimed && s.status === "active" ? (
                        <LimitedButton cap="manage_content" onClick={() => setOpen("invite")}>
                          Invite to claim…
                        </LimitedButton>
                      ) : null}
                      {s.status === "active" ? (
                        <LimitedButton cap="manage_content" onClick={() => setOpen("hide")}>
                          Hide
                        </LimitedButton>
                      ) : null}
                      {s.status === "hidden" ? (
                        <LimitedButton cap="manage_content" disabled={unhide.isPending} onClick={() => unhide.mutate(s.id)}>
                          Show again
                        </LimitedButton>
                      ) : null}
                      {merged ? (
                        <LimitedButton cap="manage_content" onClick={() => setOpen("unmerge")}>
                          Unmerge
                        </LimitedButton>
                      ) : null}
                      {!merged && !s.removed_at ? (
                        <LimitedButton cap="manage_content" danger onClick={() => setOpen("remove")}>
                          Remove on request…
                        </LimitedButton>
                      ) : null}
                      <LimitedButton cap="destroy" danger onClick={() => setOpen("trash")}>
                        Move to Trash…
                      </LimitedButton>
                    </ActionsPanel>
                  ) : null}
                </>
              }
            />
            {editing ? <EditSpeakerDialog speaker={s} onOpenChange={setEditing} /> : null}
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
                      ? { title: `Unmerge ${s.name}?`, body: "This profile and its talks stand on their own again.", confirmLabel: "Unmerge" }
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
                else if (open === "unmerge") await unmerge.mutateAsync(s.id);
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

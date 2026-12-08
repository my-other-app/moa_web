"use client";

/**
 * B1 Badge — award by hand (706:9472) on /badges/admin/{id}/stats:
 * KPIs total / last 7 days / last 30 days and the 4th tile **Trials ending
 * this week** (O8: the count of club trials ending in the next 7 days,
 * linking to that list on Plans & subscribers; backend batch 3
 * `GET /admin/subscriptions/trials-ending`); recently given (the stats'
 * own bounded list) with Take back… (confirm); Give by hand: search a
 * person on the server (or pick a club for a club badge), "already has it"
 * from their own badges, then Give.
 *
 * Batch 4 D (waits on deploy): Give asks why (`reason`, ≤300, shown with the
 * award and kept in the audit); recent awards show it. An older server
 * ignores the reason. Waits on deploy: the trials tile (batch 3; "—" with a note
 * before), Move to Trash (batch 3, G28). The full recipients list stays off this page (it grows with
 * users); the 10 most recent come with the stats.
 */

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { qk } from "@moa/api";
import { api } from "@moa/app-kit";
import { DcButton, DcKpiCard, DcPanel, DcPanelHeader, DcSearchField, DcTag } from "@moa/dc";
import { useDebouncedValue } from "@moa/ui/hooks";

import { BadgeFormDialog, useAwardBadge, useBadgeStats, useDeleteBadge, useRevokeBadge } from "@/features/badges";
import { ClubPicker } from "@/components/club-picker";
import { fetchUserBadges, fetchUsers } from "@/features/users";
import { useTrialsEnding } from "../data/console";
import { useAdminCrumbs } from "../shell/admin-shell";
import { AdminConfirm } from "../ui/confirm";
import { ActionsPanel, DetailGate, DetailHeader, KpiRow, TwoColumns } from "../ui/detail";
import { dayLabel, num } from "../ui/list-screen";
import { LimitedButton, useCanV2 } from "../ui/role-limit";
import { SectionLoading } from "../ui/section";
import { ListEmpty, PersonCell } from "../ui/table";

interface Picked {
  id: number;
  name: string;
  sub?: string | null;
}

/** The 4th tile (O8): count of club trials ending in 7 days; null on an older server. */
function TrialsTile() {
  const trials = useTrialsEnding(7, null, 1);
  const count = trials.data?.count;
  return (
    <DcKpiCard
      label="Trials ending this week"
      value={trials.isError ? "—" : trials.data === null ? "—" : count == null ? "…" : num(count)}
      caption={trials.data === null ? "not on this server yet" : trials.isError ? "couldn’t load" : "club trials, next 7 days"}
      href={trials.data ? "/v2/plans?tab=trials" : undefined}
    />
  );
}

function PersonSearch({ onPick }: { onPick: (p: Picked) => void }) {
  const [text, setText] = React.useState("");
  const q = useDebouncedValue(text.trim(), 300);
  const found = useQuery({
    queryKey: ["admin-v2", "people", "pick", q],
    queryFn: () => fetchUsers({ search: q, offset: 0, limit: 6 }),
    enabled: q.length >= 2,
    staleTime: 30_000,
  });
  return (
    <div className="flex flex-col gap-2">
      <DcSearchField value={text} onChange={setText} placeholder="Name, email or username…" label="Find a person" />
      {q.length >= 2 ? (
        found.isError ? (
          <p className="dc-small text-dc-bad-ink">Search didn’t load. Try again.</p>
        ) : !found.data ? (
          <SectionLoading rows={2} />
        ) : found.data.items.length === 0 ? (
          <p className="dc-small text-dc-muted">Nobody matches.</p>
        ) : (
          <ul className="flex flex-col rounded-dc-img border border-dc-line">
            {found.data.items.map((u) => (
              <li key={u.id}>
                <button type="button" onClick={() => onPick({ id: u.id, name: u.full_name || u.username, sub: u.email })} className="flex w-full border-t border-dc-line px-3 py-2 text-left first:border-t-0 hover:bg-dc-subtle">
                  <PersonCell name={u.full_name || u.username} sub={u.email} />
                </button>
              </li>
            ))}
          </ul>
        )
      ) : null}
    </div>
  );
}

function GiveByHand({ badgeId, badgeName, isClub }: { badgeId: number; badgeName: string; isClub: boolean }) {
  const award = useAwardBadge(badgeId);
  const [picked, setPicked] = React.useState<Picked | null>(null);
  const [confirming, setConfirming] = React.useState(false);
  // "Already has it": the picked person's own badges (bounded), not the whole recipients list.
  const has = useQuery({
    queryKey: ["admin-v2", "people", "badges", picked?.id],
    queryFn: async () => (await fetchUserBadges(picked!.id)).badges.some((b) => b.id === badgeId),
    enabled: !isClub && picked != null,
    staleTime: 30_000,
  });
  return (
    <DcPanel>
      <DcPanelHeader eyebrow="Give by hand" />
      <div className="flex flex-col gap-3 px-5 py-4">
        {isClub ? (
          <ClubPicker label="Club" verifiedOnly value={picked ? { id: picked.id, name: picked.name } : null} onChange={(c) => setPicked(c ? { id: c.id, name: c.name } : null)} />
        ) : picked ? null : (
          <PersonSearch onPick={setPicked} />
        )}
        {picked ? (
          <div className="flex items-center gap-2 rounded-dc-img border border-dc-line px-3 py-2">
            <div className="min-w-0 flex-1">
              <PersonCell name={picked.name} sub={picked.sub} />
            </div>
            {has.data ? <DcTag tone="neutral">Already has it</DcTag> : null}
            {!isClub ? (
              <DcButton size="sm" tone="ghost" onClick={() => setPicked(null)}>
                Change
              </DcButton>
            ) : null}
          </div>
        ) : null}
        <div>
          <LimitedButton cap="manage_content" tone="accent" disabled={!picked || has.data === true || (!isClub && has.isPending)} onClick={() => setConfirming(true)}>
            Give {badgeName}
          </LimitedButton>
        </div>
      </div>
      <AdminConfirm
        open={confirming}
        onOpenChange={setConfirming}
        spec={{
          title: `Give ${badgeName} to ${picked?.name ?? ""}?`,
          body: isClub ? "It shows on the club’s page." : "It shows on their profile and they’re told.",
          confirmLabel: "Give",
          reason: { label: "Why (shown with the badge)", placeholder: "Ran the DevFest door all day", min: 3 },
        }}
        onConfirm={async ({ reason }) => {
          await award.mutateAsync({ entityId: picked!.id, reason });
          setPicked(null);
        }}
      />
    </DcPanel>
  );
}

export function BadgePage({ badgeId }: { badgeId: number }) {
  const router = useRouter();
  const stats = useBadgeStats(badgeId);
  const revoke = useRevokeBadge(badgeId);
  const remove = useDeleteBadge();
  const canEdit = useCanV2("manage_content");
  const qc = useQueryClient();
  const [editing, setEditing] = React.useState(false);
  const [taking, setTaking] = React.useState<{ id: number; name: string } | null>(null);
  const [deleting, setDeleting] = React.useState(false);
  const [trashing, setTrashing] = React.useState(false);
  useAdminCrumbs([{ label: "Catalogue" }, { label: "Badges", href: "/v2/badges" }, { label: stats.data?.badge.name ?? "Badge" }]);

  return (
    <DetailGate query={stats} what="Badge" back={{ href: "/v2/badges", label: "Badges" }}>
      {(s) => {
        const b = s.badge;
        const isClub = b.badge_type === "club";
        return (
          <div className="flex flex-col gap-5 p-6">
            <DetailHeader
              back={{ href: "/v2/badges", label: "Badges" }}
              title={
                <>
                  <span aria-hidden="true" className="mr-2">
                    {b.emoji || "🏅"}
                  </span>
                  {b.name}
                </>
              }
              tags={
                <>
                  <DcTag tone="neutral" dot={false}>
                    {isClub ? "For clubs" : "For people"}
                  </DcTag>
                  <DcTag tone="info" dot={false}>
                    {b.trigger_metric ? "Automatic" : "By hand"}
                  </DcTag>
                </>
              }
              subtitle={b.description || undefined}
              actions={
                canEdit ? (
                  <DcButton size="sm" onClick={() => setEditing(true)}>
                    Edit
                  </DcButton>
                ) : null
              }
            />
            <KpiRow>
              <DcKpiCard label="Given in total" value={num(s.total_awarded)} />
              <DcKpiCard label="Last 7 days" value={num(s.awards_last_7_days)} />
              <DcKpiCard label="Last 30 days" value={num(s.awards_last_30_days)} />
              <TrialsTile />
            </KpiRow>
            <TwoColumns
              main={
                <DcPanel>
                  <DcPanelHeader eyebrow="Recently given" meta={s.total_awarded > s.recent_awards.length ? `newest ${num(s.recent_awards.length)} of ${num(s.total_awarded)}` : undefined} />
                  {s.recent_awards.length === 0 ? (
                    <ListEmpty>Nobody has it yet.</ListEmpty>
                  ) : (
                    <ul className="flex flex-col">
                      {s.recent_awards.map((r) => (
                        <li key={r.id} className="flex items-center gap-3 border-t border-dc-line px-5 py-2.5 first:border-t-0">
                          <Link href={isClub ? `/v2/clubs/${r.entity_id}` : `/v2/people/${r.entity_id}`} className="min-w-0 flex-1 hover:underline">
                            <PersonCell name={r.entity_name || `#${r.entity_id}`} sub={[r.entity_email, r.reason].filter(Boolean).join(" · ")} />
                          </Link>
                          <span className="dc-caption text-dc-muted">{dayLabel(r.awarded_at)}</span>
                          <LimitedButton cap="manage_content" tone="ghost" onClick={() => setTaking({ id: r.entity_id, name: r.entity_name || `#${r.entity_id}` })}>
                            Take back…
                          </LimitedButton>
                        </li>
                      ))}
                    </ul>
                  )}
                </DcPanel>
              }
              side={
                <>
                  <GiveByHand badgeId={b.id} badgeName={b.name} isClub={isClub} />
                  <ActionsPanel eyebrow="Owner actions">
                    <LimitedButton cap="destroy" onClick={() => setTrashing(true)}>
                      Move to Trash…
                    </LimitedButton>
                    <LimitedButton cap="destroy" danger onClick={() => setDeleting(true)}>
                      Delete now…
                    </LimitedButton>
                  </ActionsPanel>
                </>
              }
            />
            {canEdit ? <BadgeFormDialog badge={b} open={editing} onOpenChange={setEditing} /> : null}
            <AdminConfirm
              open={taking != null}
              onOpenChange={(v) => (v ? undefined : setTaking(null))}
              spec={{ title: `Take ${b.name} back from ${taking?.name ?? ""}?`, body: "It leaves their profile. An automatic badge can come back when they meet the rule again.", confirmLabel: "Take back", danger: true }}
              onConfirm={() => revoke.mutateAsync(taking!.id)}
            />
            <AdminConfirm
              open={trashing}
              onOpenChange={setTrashing}
              spec={{ title: `Move ${b.name} to Trash?`, body: "It stops being given and shown. Everyone keeps their award, and it all comes back if you restore it from Trash.", confirmLabel: "Move to Trash" }}
              onConfirm={async () => {
                await api.post<unknown>(`/api/v1/admin/trash/badges/${b.id}`, {});
                await qc.invalidateQueries({ queryKey: qk.badges.all });
                router.push("/v2/badges");
              }}
            />
            <AdminConfirm
              open={deleting}
              onOpenChange={setDeleting}
              spec={{ title: `Delete ${b.name}?`, body: `It comes off everyone who has it (${num(s.total_awarded)}). This can’t be undone.`, confirmLabel: "Delete", danger: true, typed: { label: "Type DELETE to confirm", value: "DELETE" } }}
              onConfirm={async () => {
                await remove.mutateAsync(b.id);
                router.push("/v2/badges");
              }}
            />
          </div>
        );
      }}
    </DetailGate>
  );
}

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
import { DcAvatar, DcButton, DcKpiCard, DcPanel, DcPanelHeader } from "@moa/dc";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, cn } from "@moa/ui";
import { useDebouncedValue } from "@moa/ui/hooks";

import { BadgeFormDialog, useAwardBadge, useBadgeRecipients, useBadgeStats, useDeleteBadge, useRevokeBadge } from "@/features/badges";
import { ClubPicker } from "@/components/club-picker";
import { fetchUserBadges, fetchUsers } from "@/features/users";
import { useTrialsEnding } from "../data/console";
import { useAdminCrumbs } from "../shell/admin-shell";
import { AdminConfirm } from "../ui/confirm";
import { DetailGate, KpiRow } from "../ui/detail";
import { AdminPageHeader } from "../ui/page-header";
import { AdminTextField, adminInput } from "../ui/field";
import { monthLabel, num } from "../ui/list-screen";
import { LimitedButton, useCanV2 } from "../ui/role-limit";
import { SectionLoading } from "../ui/section";
import { ListEmpty, PersonCell, initialsOf } from "../ui/table";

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

/** "6 Dec" for a recent award (this year), else "6 Dec 2025". */
function shortDay(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const year = (x: Date) => x.toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", year: "numeric" });
  return d.toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", ...(year(d) === year(new Date()) ? {} : { year: "numeric" }) });
}

type GivenRow = { id: number; entity_id: number; entity_name?: string | null; entity_email?: string | null; awarded_at?: string | null; reason?: string | null; awarded_by?: unknown; event_name?: string | null };

/** "Automatic · 6 Dec" or "By hand · Kiran V. · 2 Dec"; a row without `awarded_by` at all (the recipients list) gives the day only (exported for tests). */
export function givenLine(r: { awarded_at?: string | null; awarded_by?: unknown }): string {
  if (!("awarded_by" in r)) return shortDay(r.awarded_at);
  const by = r.awarded_by && typeof r.awarded_by === "object" ? ((r.awarded_by as { name?: unknown }).name as string | undefined) : undefined;
  const how = r.awarded_by == null ? "Automatic" : by ? `By hand · ${by}` : "By hand";
  return [how, shortDay(r.awarded_at)].filter(Boolean).join(" · ");
}

/**
 * Figma's Person field (706:9472): type two letters, pick from the list under
 * it (↑ ↓ Enter, the first is lit), each with their email and how many events
 * they came to, or "already has it" (their own badges, looked up for the few
 * shown). Picking fills the field with the name; typing again searches again.
 */
function PersonField({ badgeId, picked, onPick }: { badgeId: number; picked: Picked | null; onPick: (p: Picked | null) => void }) {
  const [text, setText] = React.useState("");
  const [active, setActive] = React.useState(0);
  const id = React.useId();
  const q = useDebouncedValue(text.trim(), 300);
  const open = !picked && q.length >= 2;
  const found = useQuery({
    queryKey: ["admin-v2", "people", "pick", q],
    queryFn: () => fetchUsers({ search: q, offset: 0, limit: 5 }),
    enabled: open,
    staleTime: 30_000,
  });
  const rows = found.data?.items ?? [];
  const has = useQuery({
    queryKey: ["admin-v2", "badge", badgeId, "holders-among", rows.map((u) => u.id)],
    queryFn: async () => {
      const pairs = await Promise.all(rows.map(async (u) => [u.id, (await fetchUserBadges(u.id)).badges.some((b) => b.id === badgeId)] as const));
      return new Map(pairs);
    },
    enabled: open && rows.length > 0,
    staleTime: 30_000,
  });
  const pick = (i: number) => {
    const u = rows[i];
    if (!u || has.data?.get(u.id)) return;
    onPick({ id: u.id, name: u.full_name || u.username, sub: u.email });
    setText(u.full_name || u.username);
  };
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={id} className="dc-small-medium text-dc-ink">
          Person
        </label>
        <input
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-activedescendant={open && rows[active] ? `${id}-o${active}` : undefined}
          autoComplete="off"
          value={text}
          placeholder="Name, email or username"
          onChange={(e) => {
            setText(e.target.value);
            setActive(0);
            if (picked) onPick(null);
          }}
          onKeyDown={(e) => {
            if (!open || rows.length === 0) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((i) => Math.min(rows.length - 1, i + 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((i) => Math.max(0, i - 1));
            } else if (e.key === "Enter") {
              e.preventDefault();
              pick(active);
            }
          }}
          className={adminInput}
        />
      </div>
      {open ? (
        found.isError ? (
          <p className="dc-small text-dc-bad-ink">Search didn’t load. Try again.</p>
        ) : !found.data ? (
          <SectionLoading rows={2} />
        ) : rows.length === 0 ? (
          <p className="dc-small text-dc-muted">Nobody matches.</p>
        ) : (
          <ul id={`${id}-list`} role="listbox" aria-label="People" className="overflow-hidden rounded-dc-img border border-dc-line bg-dc-bg shadow-[0_8px_24px_rgb(17_24_39/0.08)]">
            {rows.map((u, i) => {
              const holds = has.data?.get(u.id) === true;
              return (
                <li
                  key={u.id}
                  id={`${id}-o${i}`}
                  role="option"
                  aria-selected={i === active}
                  aria-disabled={holds || undefined}
                  onMouseEnter={() => setActive(i)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    pick(i);
                  }}
                  className={cn("flex h-[52px] items-center gap-2.5 px-3", i === active && "bg-dc-accent-soft", holds ? "cursor-not-allowed" : "cursor-pointer")}
                >
                  <DcAvatar text={initialsOf(u.full_name || u.username)} size={32} />
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="dc-small-medium truncate text-dc-ink">{u.full_name || u.username}</span>
                    <span className="dc-caption truncate text-dc-muted">
                      {[u.email, holds ? "already has it" : u.events_attended != null ? `${num(u.events_attended)} ${u.events_attended === 1 ? "event" : "events"}` : null].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        )
      ) : null}
    </div>
  );
}

function GiveByHand({ badgeId, isClub }: { badgeId: number; isClub: boolean }) {
  const award = useAwardBadge(badgeId);
  const [picked, setPicked] = React.useState<Picked | null>(null);
  const [why, setWhy] = React.useState("");
  const [round, setRound] = React.useState(0);
  const [tried, setTried] = React.useState(false);
  const ready = picked != null && why.trim().length >= 3;
  return (
    <DcPanel>
      <DcPanelHeader eyebrow="Give by hand" />
      <form
        className="flex flex-col gap-2 px-5 py-4"
        onSubmit={(e) => {
          e.preventDefault();
          setTried(true);
          if (!ready || award.isPending) return;
          award.mutate(
            { entityId: picked.id, reason: why.trim() },
            {
              onSuccess: () => {
                setPicked(null);
                setWhy("");
                setRound((n) => n + 1);
                setTried(false);
              },
            }
          );
        }}
      >
        {isClub ? (
          <ClubPicker label="Club" verifiedOnly value={picked ? { id: picked.id, name: picked.name } : null} onChange={(c) => setPicked(c ? { id: c.id, name: c.name } : null)} />
        ) : (
          <PersonField key={round} badgeId={badgeId} picked={picked} onPick={setPicked} />
        )}
        {tried && !picked ? <p className="dc-caption text-dc-bad-ink">Pick {isClub ? "a club" : "a person"} from the list first.</p> : null}
        <AdminTextField label="Why" value={why} onChange={setWhy} maxLength={300} placeholder="Ran the DevFest door all day" error={tried && why.trim().length < 3 ? "Say why in a few words" : null} hint={isClub ? "Shown with the badge on the club’s page" : "They see this in the app with the badge"} />
        <div className="flex justify-end">
          <LimitedButton cap="manage_content" tone="accent" type="submit" disabled={award.isPending}>
            {award.isPending ? "Giving…" : "Give badge"}
          </LimitedButton>
        </div>
      </form>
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
  const [all, setAll] = React.useState(false);
  const everyone = useBadgeRecipients(badgeId, all);
  useAdminCrumbs([{ label: "Badges", href: "/v2/badges" }, { label: stats.data?.badge.name ?? "Badge" }]);

  return (
    <DetailGate query={stats} what="Badge" back={{ href: "/v2/badges", label: "Badges" }}>
      {(s) => {
        const b = s.badge;
        const isClub = b.badge_type === "club";
        // See all: every holder from the recipients list (no how/why there, so only the day shows).
        const shown: GivenRow[] = all && everyone.data ? everyone.data.recipients : s.recent_awards;
        return (
          <div className="flex flex-col gap-6">
            <AdminPageHeader
              title={b.name}
              subtitle={b.description || undefined}
              actions={
                <>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <LimitedButton cap="destroy" tone="ghost">
                        Delete…
                      </LimitedButton>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="dc rounded-dc-xl border border-dc-line bg-dc-bg p-1 text-dc-ink">
                      <DropdownMenuItem onSelect={() => setTrashing(true)}>Move to Trash… (can come back)</DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => setDeleting(true)} className="text-dc-bad-ink">
                        Delete now…
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  {canEdit ? (
                    <DcButton size="md" tone="secondary" onClick={() => setEditing(true)}>
                      Edit
                    </DcButton>
                  ) : null}
                </>
              }
            />
            <KpiRow stretch>
              <DcKpiCard label="Total given" value={num(s.total_awarded)} caption={b.created_at ? `Since ${monthLabel(b.created_at)}` : undefined} />
              <DcKpiCard label="Last 7 days" value={num(s.awards_last_7_days)} />
              <DcKpiCard label="Last 30 days" value={num(s.awards_last_30_days)} />
              <TrialsTile />
            </KpiRow>
            <div className="flex flex-col items-start gap-4 lg:flex-row">
              <DcPanel className="w-full min-w-0 flex-1">
                <DcPanelHeader
                  eyebrow="Recently given"
                  meta={num(s.total_awarded)}
                  action={s.total_awarded > s.recent_awards.length ? (all ? "Show fewer" : "See all") : undefined}
                  onAction={() => setAll((x) => !x)}
                />
                {shown.length === 0 ? (
                  <ListEmpty>Nobody has it yet.</ListEmpty>
                ) : (
                  <ul className={cn("flex flex-col", all && "max-h-[640px] overflow-y-auto")}>
                    {shown.map((r) => (
                      <li key={r.id} className="flex items-center gap-3 border-t border-dc-line px-5 py-3 first:border-t-0">
                        <Link href={isClub ? `/v2/clubs/${r.entity_id}` : `/v2/people/${r.entity_id}`} className="min-w-0 flex-1 hover:underline">
                          <PersonCell avatar={32} spaced name={r.entity_name || `#${r.entity_id}`} sub={r.event_name || r.entity_email || r.reason} />
                        </Link>
                        <span className="dc-caption shrink-0 text-dc-muted">{givenLine(r)}</span>
                        <LimitedButton cap="manage_content" tone="ghost" onClick={() => setTaking({ id: r.entity_id, name: r.entity_name || `#${r.entity_id}` })}>
                          Take back
                        </LimitedButton>
                      </li>
                    ))}
                  </ul>
                )}
              </DcPanel>
              <div className="w-full lg:w-[400px] lg:shrink-0">
                <GiveByHand badgeId={b.id} isClub={isClub} />
              </div>
            </div>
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

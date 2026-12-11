"use client";

/**
 * SP1 Speakers — duplicates (706:9947) on GET /admin/speakers/duplicates:
 * one pair at a time ("Same person? · 1 of 3"), the reason as a tag, both
 * profiles side by side, Different people (dismiss) / Skip / Keep right /
 * Keep left (merge, confirmed; undone from the profile for 30 days).
 *
 * Figma's header: "1,284 speakers · 3 possible duplicates", Export, and the
 * chips All speakers / Duplicates / Hidden / Not claimed with counts (the
 * other three open Speakers in that view). Proposed (optional):
 * `claimed_email` per side ("Yes · diya.m@example.com").
 *
 * Waits on backend: the queue comes whole (no paging); fine while it is a
 * review queue of a few pairs, not a list that grows with users.
 */

import * as React from "react";
import { DcAvatar, DcButton, DcChip, DcPanel, DcTag } from "@moa/dc";

import { speakersExportUrl, useDuplicates } from "@/features/speakers";
import { reasonLabel, type DuplicateSide } from "@/features/speakers/schemas";
import { useDismissDuplicate, useMergeSpeakers } from "@/features/speakers/queries";
import { AdminConfirm } from "../ui/confirm";
import { dayLabel, num } from "../ui/list-screen";
import { AdminPageHeader } from "../ui/page-header";
import { LimitedButton, useCanV2 } from "../ui/role-limit";
import { useAdminCrumbs } from "../shell/admin-shell";
import { useSpeakerCount } from "./speakers";
import { SectionError, SectionLoading } from "../ui/section";
import { initialsOf } from "../ui/table";

/** The side a merge keeps when the button is pressed: the claimed one is named. */
export function keepLabel(side: "left" | "right", s: Pick<DuplicateSide, "claimed">): string {
  return `Keep ${side}${s.claimed ? " (claimed)" : ""}`;
}

function Fact({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="dc-body text-dc-text">{label}</dt>
      <dd className="dc-body-medium min-w-0 truncate text-right text-dc-ink">{value}</dd>
    </div>
  );
}

function Side({ s }: { s: DuplicateSide }) {
  const last = s.talks.map((t) => t.date).filter(Boolean).sort().at(-1);
  const link = Object.values(s.links ?? {}).find((v) => typeof v === "string" && v) as string | undefined;
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2.5 rounded-dc-lg bg-dc-sunken px-[18px] py-4">
      <div className="flex items-center gap-2.5">
        <DcAvatar text={initialsOf(s.name)} />
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="dc-small-medium truncate text-dc-ink">{s.name}</span>
          <span className="dc-caption truncate text-dc-muted">{[s.headline, s.city].filter(Boolean).join(" · ") || "—"}</span>
        </div>
      </div>
      <dl className="flex flex-col gap-2.5">
        <Fact label="Talks" value={num(s.talks_count)} />
        <Fact label="Clubs" value={s.clubs.map((c) => c.name).join(", ") || "—"} />
        <Fact label="Links" value={link ? link.replace(/^https?:\/\/(www\.)?/, "") : "—"} />
        <Fact label="Claimed" value={s.claimed ? (s.claimed_email ? `Yes · ${s.claimed_email}` : "Yes") : "No"} />
        <Fact label="Last talk" value={dayLabel(last)} />
      </dl>
    </div>
  );
}

export function SpeakerDuplicates() {
  const q = useDuplicates("open");
  const merge = useMergeSpeakers();
  const dismiss = useDismissDuplicate();
  const [at, setAt] = React.useState(0);
  const [keep, setKeep] = React.useState<{ keep: DuplicateSide; drop: DuplicateSide } | null>(null);
  const pairs = q.data ?? [];
  const i = pairs.length ? at % pairs.length : 0;
  const p = pairs[i];
  const canExport = useCanV2("export_data");
  const active = useSpeakerCount("active");
  const hidden = useSpeakerCount("hidden");
  const merged = useSpeakerCount("merged");
  const unclaimed = useSpeakerCount("unclaimed");
  const all = active != null && hidden != null && merged != null ? active + hidden + merged : null;
  useAdminCrumbs([{ label: "Speakers", href: "/v2/speakers" }, { label: "Duplicates" }]);

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="Speakers"
        subtitle={[all != null ? `${num(all)} speakers` : null, q.data ? `${num(pairs.length)} possible duplicate${pairs.length === 1 ? "" : "s"}` : null].filter(Boolean).join(" · ") || "Possible duplicates"}
        actions={canExport ? <DcButton href={speakersExportUrl({ status: "active", sort: "talks" })}>Export</DcButton> : null}
      />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Speakers views">
        <DcChip on={false} label="All speakers" count={all != null ? num(all) : undefined} href="/v2/speakers" />
        <DcChip on label="Duplicates" count={q.data ? num(pairs.length) : undefined} />
        <DcChip on={false} label="Hidden" count={hidden != null ? num(hidden) : undefined} href="/v2/speakers?view=hidden" />
        <DcChip on={false} label="Not claimed" count={unclaimed != null ? num(unclaimed) : undefined} href="/v2/speakers?view=unclaimed" />
      </div>
      {q.isError ? (
        <DcPanel>
          <SectionError what="Duplicates" error={q.error} onRetry={() => void q.refetch()} retrying={q.isFetching} />
        </DcPanel>
      ) : q.isPending ? (
        <DcPanel>
          <SectionLoading rows={4} />
        </DcPanel>
      ) : !p ? (
        <DcPanel className="px-6 py-10 text-center">
          <p className="dc-title-m text-dc-ink">No possible duplicates</p>
          <p className="dc-small text-dc-muted">When two profiles look like one person, they show up here.</p>
        </DcPanel>
      ) : (
        <DcPanel className="flex flex-col gap-4 px-6 py-5">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="dc-title-m flex-1 text-dc-ink">
              Same person? · {i + 1} of {pairs.length}
            </h2>
            <DcTag tone="info">{reasonLabel(p.reason)}</DcTag>
          </div>
          <div className="flex flex-col gap-4 md:flex-row">
            <Side s={p.a} />
            <Side s={p.b} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <LimitedButton cap="manage_content" tone="ghost" disabled={dismiss.isPending} onClick={() => dismiss.mutate(p.id)}>
              Different people
            </LimitedButton>
            <DcButton size="sm" tone="ghost" disabled={pairs.length < 2} onClick={() => setAt(i + 1)}>
              Skip
            </DcButton>
            <span className="flex-1" />
            <span className="dc-caption text-dc-muted">Talks move to the one you keep · can be undone for 30 days</span>
            <LimitedButton cap="manage_content" onClick={() => setKeep({ keep: p.b, drop: p.a })}>
              {keepLabel("right", p.b)}
            </LimitedButton>
            <LimitedButton cap="manage_content" tone="accent" onClick={() => setKeep({ keep: p.a, drop: p.b })}>
              {keepLabel("left", p.a)}
            </LimitedButton>
          </div>
        </DcPanel>
      )}
      <AdminConfirm
        open={keep != null}
        onOpenChange={(v) => (v ? undefined : setKeep(null))}
        spec={{
          title: `Merge into ${keep?.keep.name ?? ""}?`,
          body: `${keep?.drop.name ?? ""}’s talks move to ${keep?.keep.name ?? ""}; each event keeps the copy its club published. Unmerge on the profile takes it back for 30 days.`,
          confirmLabel: "Merge",
        }}
        onConfirm={() => merge.mutateAsync({ keepId: keep!.keep.id, mergeId: keep!.drop.id })}
      />
    </div>
  );
}

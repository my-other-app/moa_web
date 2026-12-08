"use client";

/**
 * SPL1 Speakers (724:22551) on GET /admin/speakers (q, topic, city, club,
 * status, claimed, sort; paged on the server): views Active / Not claimed /
 * Hidden / Merged with counts; topic, club, sort; Export (the server's
 * workbook); Merge queue with its open count. Hide / Show per row with a
 * confirm. A row opens today's speaker page until SPD1.
 *
 * Audit defect fixed: a failed list says "Couldn't load", never "No
 * speakers match"; an API without speakers says so instead of an empty list.
 */

import * as React from "react";
import { useRouter } from "next/navigation";
import { useListParams } from "@moa/app-kit";
import { DcButton, DcSearchField, DcSelect, DcTag, type TagTone } from "@moa/dc";

import { ClubPicker } from "@/components/club-picker";
import { useTopicTree } from "@/features/interests";
import { speakersExportUrl, useSpeakers, type SpeakerQuery } from "@/features/speakers";
import { useDuplicates, useHideSpeaker, useUnhideSpeaker } from "@/features/speakers/queries";
import { SORTS, STATUS_LABEL, type SpeakerRow } from "@/features/speakers/schemas";
import { AdminConfirm } from "../ui/confirm";
import { ListScreen, ViewChips, countEyebrow, dayLabel, num, useRowAction } from "../ui/list-screen";
import { LimitedButton, useCanV2 } from "../ui/role-limit";
import { ListEmpty, ListRow, PersonCell } from "../ui/table";

export const SPEAKER_VIEWS = [
  { id: "active", label: "Active" },
  { id: "unclaimed", label: "Not claimed" },
  { id: "hidden", label: "Hidden" },
  { id: "merged", label: "Merged" },
] as const;
export type SpeakerView = (typeof SPEAKER_VIEWS)[number]["id"];

export function speakerViewOf(v: string | undefined): SpeakerView {
  return SPEAKER_VIEWS.some((x) => x.id === v) ? (v as SpeakerView) : "active";
}

/** The URL keeps a picked club as "12:Name" so the picker can show its name after a reload. */
export function pickedClub(v: string | undefined): { id: number; name: string } | null {
  if (!v) return null;
  const at = v.indexOf(":");
  const id = Number(at < 0 ? v : v.slice(0, at));
  if (!Number.isFinite(id) || id <= 0) return null;
  return { id, name: at < 0 ? `Club ${id}` : v.slice(at + 1) };
}

export function speakerQuery(view: SpeakerView, f: { q?: string; topic?: string; club?: string; sort?: string }, page: number, pageSize: number): SpeakerQuery {
  return {
    q: f.q?.trim() || undefined,
    topic: f.topic || undefined,
    clubId: pickedClub(f.club)?.id,
    status: view === "unclaimed" ? "active" : view,
    claimed: view === "unclaimed" ? false : undefined,
    sort: f.sort || "last_talk",
    page,
    pageSize,
  };
}

const TONE: Record<string, TagTone> = { active: "good", hidden: "warn", merged: "neutral" };
const GRID = "grid-cols-[minmax(0,2.2fr)_minmax(0,1.6fr)_minmax(0,1.4fr)_minmax(0,0.6fr)_minmax(0,0.9fr)_minmax(0,0.8fr)_minmax(0,0.8fr)]";
const PAGE = 25;

function useCount(view: SpeakerView): number | null {
  const q = useSpeakers(speakerQuery(view, {}, 1, 1));
  return q.data?.total ?? null;
}

export function Speakers() {
  const router = useRouter();
  const params = useListParams({ pageSize: PAGE });
  const view = speakerViewOf(params.param("view"));
  const f = { q: params.search, topic: params.param("topic"), club: params.param("club"), sort: params.param("sort") };
  const query = speakerQuery(view, f, params.page, params.pageSize);
  const list = useSpeakers(query);
  const topics = useTopicTree();
  const dupes = useDuplicates("open");
  const hide = useHideSpeaker();
  const unhide = useUnhideSpeaker();
  const act = useRowAction<SpeakerRow, "hide" | "show">();
  const canExport = useCanV2("export_data");
  const counts: Record<SpeakerView, number | null> = { active: useCount("active"), unclaimed: useCount("unclaimed"), hidden: useCount("hidden"), merged: useCount("merged") };
  const open = dupes.data?.length ?? null;
  const topicOptions = [{ value: "", label: "Any topic" }, ...(topics.data ?? []).map((t) => ({ value: t.slug ?? String(t.id), label: t.name }))];
  const { page: _p, pageSize: _s, ...exportFilters } = query;
  void _p;
  void _s;

  // A server without the directory answers null: say so, not "no speakers".
  if (list.data === null) {
    return (
      <div className="flex flex-col gap-5 p-6">
        <ListEmpty>Speakers isn’t on this server yet.</ListEmpty>
      </div>
    );
  }

  return (
    <ListScreen<SpeakerRow>
      title="Speakers"
      subtitle="Everyone who has spoken at a MyOtherApp event, one profile each"
      actions={
        <>
          {canExport ? (
            <DcButton size="sm" tone="ghost" href={speakersExportUrl(exportFilters)}>
              Export
            </DcButton>
          ) : null}
          <DcButton size="sm" href="/v2/speakers/duplicates">
            Merge queue{open ? ` · ${num(open)}` : ""}
          </DcButton>
        </>
      }
      views={<ViewChips views={SPEAKER_VIEWS.map((v) => ({ ...v, count: counts[v.id] }))} value={view} onPick={(v) => params.setParam("view", v === "active" ? undefined : v)} />}
      filters={
        <>
          <DcSearchField value={params.searchInput} onChange={params.setSearchInput} placeholder="Name, headline or city…" label="Search speakers" className="min-w-60 flex-1" />
          <DcSelect label="Topic" value={f.topic ?? ""} options={topicOptions} onChange={(v) => params.setParam("topic", v || undefined)} />
          <ClubPicker
            className="w-[220px]"
            label="Club"
            value={pickedClub(f.club)}
            onChange={(c) => params.setParam("club", c ? `${c.id}:${c.name}` : undefined)}
          />
          <DcSelect label="Sort" value={query.sort ?? "last_talk"} options={SORTS} onChange={(v) => params.setParam("sort", v === "last_talk" ? undefined : v)} />
        </>
      }
      eyebrow={countEyebrow(list.data?.total, "speaker", "speakers")}
      meta={SORTS.find((s) => s.value === query.sort)?.label}
      grid={GRID}
      head={["Speaker", "Topics", "Clubs", "Talks", "Last talk", "Status", ""]}
      query={{ ...list, data: list.data ?? undefined }}
      what="Speakers"
      empty={params.search || f.topic || f.club ? "No speakers match these filters." : view === "active" ? "No speakers yet. They appear when a club adds one to an event." : `No ${STATUS_LABEL[view]?.toLowerCase() ?? "such"} speakers.`}
      offset={params.offset}
      page={params.page}
      pageSize={params.pageSize}
      onPage={params.setPage}
      renderRow={(s) => (
        <ListRow key={s.id} grid={GRID} onOpen={() => router.push(`/v2/speakers/${s.id}`)} label={`Open ${s.name}`}>
          <PersonCell name={s.name} sub={[s.headline, s.city].filter(Boolean).join(" · ")} />
          <span className="truncate">{s.topics.map((t) => t.name).join(", ") || "—"}</span>
          <span className="truncate">{s.clubs.map((c) => c.name).join(", ") || "—"}</span>
          <span className="dc-mono">{num(s.talks_count)}</span>
          <span>{dayLabel(s.last_talk_at)}</span>
          <span className="flex flex-wrap gap-1">
            <DcTag tone={TONE[s.status] ?? "neutral"}>{STATUS_LABEL[s.status] ?? s.status}</DcTag>
            {s.claimed ? <DcTag tone="info">Claimed</DcTag> : null}
          </span>
          <span className="flex justify-end" onClick={(e) => e.stopPropagation()}>
            {s.status === "active" ? (
              <LimitedButton cap="manage_content" tone="ghost" onClick={() => act.open(s, "hide")}>
                Hide…
              </LimitedButton>
            ) : s.status === "hidden" ? (
              <LimitedButton cap="manage_content" tone="ghost" onClick={() => act.open(s, "show")}>
                Show
              </LimitedButton>
            ) : null}
          </span>
        </ListRow>
      )}
    >
      <AdminConfirm
        open={act.row != null}
        onOpenChange={(v) => (v ? undefined : act.close())}
        spec={
          act.action === "show"
            ? { title: `Show ${act.row?.name ?? ""} again?`, body: "Clubs get the profile as a suggestion again.", confirmLabel: "Show" }
            : { title: `Hide ${act.row?.name ?? ""}?`, body: "Clubs stop getting the profile as a suggestion. Event pages that list them keep it.", confirmLabel: "Hide", danger: true }
        }
        onConfirm={() => (act.action === "show" ? unhide.mutateAsync(act.row!.id) : hide.mutateAsync(act.row!.id))}
      />
    </ListScreen>
  );
}

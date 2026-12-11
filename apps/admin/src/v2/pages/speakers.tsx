"use client";

/**
 * SPL1 Speakers (724:22551) on GET /admin/speakers (q, topic, city, club,
 * status, claimed; most talks first; paged on the server): views Active /
 * Not claimed / Hidden / Merged with counts; topic, club and city selects;
 * Export (the server's workbook); Merge queue with its open count. Figma's
 * table: Speaker / Topics / Clubs ("Kayal Labs +1") / Talks / Last talk /
 * Claimed (Yes / No). Hide / Show live on the speaker page (SPD1): Figma
 * draws no row actions here (assumed). The city list is the proposed
 * `cities` on the list, else the cities on the page (assumed).
 *
 * Audit defect fixed: a failed list says "Couldn't load", never "No
 * speakers match"; an API without speakers says so instead of an empty list.
 */

import * as React from "react";
import { useRouter } from "next/navigation";
import { useListParams } from "@moa/app-kit";
import { DcButton, DcSearchField, DcSelect, DcTag } from "@moa/dc";

import { useTopicTree } from "@/features/interests";
import { speakersExportUrl, useSpeakers, type SpeakerQuery } from "@/features/speakers";
import { useDuplicates } from "@/features/speakers/queries";
import { STATUS_LABEL, type SpeakerRow } from "@/features/speakers/schemas";
import { ClubSelect } from "../ui/club-select";
import { ListScreen, ViewChips, countEyebrow, dayLabel, num } from "../ui/list-screen";
import { useCanV2 } from "../ui/role-limit";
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

export function speakerQuery(view: SpeakerView, f: { q?: string; topic?: string; club?: string; city?: string; sort?: string }, page: number, pageSize: number): SpeakerQuery {
  return {
    q: f.q?.trim() || undefined,
    topic: f.topic || undefined,
    city: f.city || undefined,
    clubId: pickedClub(f.club)?.id,
    status: view === "unclaimed" ? "active" : view,
    claimed: view === "unclaimed" ? false : undefined,
    sort: f.sort || "talks",
    page,
    pageSize,
  };
}

// Figma: Speaker 360 / Topics 150 / Clubs 170 / Talks 70 / Last talk 110 / Claimed 100, 12 apart.
const GRID = "grid-cols-[minmax(0,360fr)_minmax(0,150fr)_minmax(0,170fr)_minmax(0,70fr)_minmax(0,110fr)_minmax(0,100fr)] gap-3";
const PAGE = 25;

/** "Kayal Labs +1": the first name and how many more (exported for tests). */
export function firstAndMore(names: string[]): string {
  if (names.length === 0) return "—";
  return names.length === 1 ? names[0]! : `${names[0]} +${names.length - 1}`;
}

/** "Any city" options: the server's list when it sends one, else the page's cities, plus the picked one (exported for tests). */
export function cityOptions(server: string[] | null | undefined, rows: { city?: string | null }[], picked: string | undefined): string[] {
  const out = server?.length ? [...server] : [...new Set(rows.map((r) => r.city?.trim()).filter((c): c is string => Boolean(c)))].sort((a, b) => a.localeCompare(b));
  if (picked && !out.includes(picked)) out.unshift(picked);
  return out;
}

export function useSpeakerCount(view: SpeakerView): number | null {
  const q = useSpeakers(speakerQuery(view, {}, 1, 1));
  return q.data?.total ?? null;
}

export function Speakers() {
  const router = useRouter();
  const params = useListParams({ pageSize: PAGE });
  const view = speakerViewOf(params.param("view"));
  const f = { q: params.search, topic: params.param("topic"), club: params.param("club"), city: params.param("city") };
  const query = speakerQuery(view, f, params.page, params.pageSize);
  const list = useSpeakers(query);
  const topics = useTopicTree();
  const dupes = useDuplicates("open");
  const canExport = useCanV2("export_data");
  const counts: Record<SpeakerView, number | null> = { active: useSpeakerCount("active"), unclaimed: useSpeakerCount("unclaimed"), hidden: useSpeakerCount("hidden"), merged: useSpeakerCount("merged") };
  const open = dupes.data?.length ?? null;
  const cities = cityOptions(list.data?.cities, list.data?.items ?? [], f.city);
  // "1,284 speakers": everyone with a profile (merged ones included, as Figma adds them up).
  const all = counts.active != null && counts.hidden != null && counts.merged != null ? counts.active + counts.hidden + counts.merged : null;
  const topicOptions = [{ value: "", label: "Any topic" }, ...(topics.data ?? []).map((t) => ({ value: t.slug ?? String(t.id), label: t.name }))];
  const { page: _p, pageSize: _s, ...exportFilters } = query;
  void _p;
  void _s;

  // A server without the directory answers null: say so, not "no speakers".
  if (list.data === null) {
    return (
      <div className="flex flex-col gap-5">
        <ListEmpty>Speakers isn’t on this server yet.</ListEmpty>
      </div>
    );
  }

  return (
    <ListScreen<SpeakerRow>
      title="Speakers"
      subtitle={all != null ? `${num(all)} speakers · built from every talk listed on club events` : "Built from every talk listed on club events"}
      actions={
        <>
          {canExport ? (
            <DcButton size="md" tone="ghost" href={speakersExportUrl(exportFilters)}>
              Export
            </DcButton>
          ) : null}
          <DcButton size="md" href="/v2/speakers/duplicates">
            Merge queue{open ? ` · ${num(open)}` : ""}
          </DcButton>
        </>
      }
      views={<ViewChips views={SPEAKER_VIEWS.map((v) => ({ ...v, count: counts[v.id] }))} value={view} onPick={(v) => params.setParam("view", v === "active" ? undefined : v)} />}
      filters={
        <>
          <DcSearchField value={params.searchInput} onChange={params.setSearchInput} placeholder="Name or headline…" label="Search speakers" className="min-w-60 flex-1" />
          <DcSelect label="Topic" value={f.topic ?? ""} options={topicOptions} onChange={(v) => params.setParam("topic", v || undefined)} className="w-[180px]" />
          <ClubSelect label="Club" value={pickedClub(f.club)} onChange={(c) => params.setParam("club", c ? `${c.id}:${c.name}` : undefined)} />
          <DcSelect label="City" value={f.city ?? ""} options={[{ value: "", label: "Any city" }, ...cities.map((c) => ({ value: c, label: c }))]} onChange={(v) => params.setParam("city", v || undefined)} className="w-[180px]" />
        </>
      }
      eyebrow={countEyebrow(list.data?.total, "speaker", "speakers")}
      meta="Most talks first"
      grid={GRID}
      head={["Speaker", "Topics", "Clubs", <span key="t" className="block text-right">Talks</span>, "Last talk", "Claimed"]}
      query={{ ...list, data: list.data ?? undefined }}
      what="Speakers"
      empty={params.search || f.topic || f.club || f.city ? "No speakers match these filters." : view === "active" ? "No speakers yet. They appear when a club adds one to an event." : `No ${STATUS_LABEL[view]?.toLowerCase() ?? "such"} speakers.`}
      offset={params.offset}
      page={params.page}
      pageSize={params.pageSize}
      onPage={params.setPage}
      renderRow={(s) => (
        <ListRow key={s.id} grid={GRID} onOpen={() => router.push(`/v2/speakers/${s.id}`)} label={`Open ${s.name}`} className="py-3">
          <PersonCell name={s.name} sub={[s.headline, s.city].filter(Boolean).join(" · ")} avatar={32} spaced />
          <span className="truncate text-dc-text">{firstAndMore(s.topics.map((t) => t.name))}</span>
          <span className="truncate text-dc-text">{firstAndMore(s.clubs.map((c) => c.name))}</span>
          <span className="text-right">{num(s.talks_count)}</span>
          <span className="text-dc-text">{dayLabel(s.last_talk_at)}</span>
          <span>{s.claimed ? <DcTag tone="good" dot={false}>Yes</DcTag> : <DcTag tone="neutral" dot={false}>No</DcTag>}</span>
        </ListRow>
      )}
    />
  );
}

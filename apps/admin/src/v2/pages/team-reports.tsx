"use client";

/**
 * TR1 Team reports (715:18518) on GET /admin/teamwork/reports: This month /
 * Last month / Last 3 months (segmented); KPIs First reply, median (goal from
 * the desk settings, % in time) / Solved (of N cases) / Leads won (₹) / Open
 * pipeline (N leads); Support by person (solved · first reply) and by topic,
 * Sales pipeline by L1's open columns (New, Talking, Proposal) and lost by
 * reason, each as Figma's bar rows; Export to Excel; Team settings (its only
 * way in, O3 / G31). All figures are server aggregates for the period.
 *
 * Proposed (optional): support `resolved` (total solved), leads
 * `won_value_inr`; before them Solved adds up by_person and Leads won reads
 * value_by_stage.won.
 */

import * as React from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { useListParams, withFormat } from "@moa/app-kit";
import { DcButton, DcDataBar, DcKpiCard, DcPanel, DcSegmented } from "@moa/dc";

import { fetchReports, reportsExportUrl, type ReportRange } from "@/features/teamwork/api";
import { hoursLabel, words, type TeamworkReports } from "@/features/teamwork/schemas";
import { useDeskSettings, useLostReasons, usePublicTopics, useTeamRights } from "@/features/teamwork";
import { num, rupees } from "../ui/list-screen";
import { KpiRow } from "../ui/detail";
import { AdminPageHeader } from "../ui/page-header";
import { Section, SectionError } from "../ui/section";
import { BOARD_COLUMNS } from "./leads";
import { ListEmpty } from "../ui/table";

type Period = "this" | "last" | "three";
const PERIODS = [
  { value: "this", label: "This month" },
  { value: "last", label: "Last month" },
  { value: "three", label: "Last 3 months" },
] as const;

const iso = (d: Date) => d.toISOString().slice(0, 10);

/** The period's first and last day (exported for tests). */
export function periodRange(p: Period, now = new Date()): ReportRange {
  const y = now.getFullYear();
  const m = now.getMonth();
  if (p === "last") return { from: iso(new Date(Date.UTC(y, m - 1, 1))), to: iso(new Date(Date.UTC(y, m, 0))) };
  if (p === "three") return { from: iso(new Date(Date.UTC(y, m - 2, 1))), to: iso(now) };
  return { from: iso(new Date(Date.UTC(y, m, 1))), to: iso(now) };
}

const NAME_KEYS = ["name", "label", "person", "topic", "reason", "key"];
export function rowName(r: Record<string, unknown>): string {
  for (const k of NAME_KEYS) if (typeof r[k] === "string" && r[k]) return r[k] as string;
  return "—";
}

/** "12 cases · 3.2 h first reply": a breakdown row's numbers in words. */
export function rowFigures(r: Record<string, unknown>): string {
  return Object.entries(r)
    .filter(([k, v]) => typeof v === "number" && !["id", "user_id"].includes(k))
    .map(([k, v]) => (k.endsWith("_h") ? `${hoursLabel(v as number)} ${words(k.replace(/_median_h$|_h$/, "")).toLowerCase()}` : `${num(v as number)} ${words(k).toLowerCase()}`))
    .join(" · ");
}

const MONTH = (iso: string, year = true) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { month: "long", ...(year ? { year: "numeric" } : {}), timeZone: "UTC" });

/** "November 2026"; three months: "October – December 2026" (the subtitle's period). */
export function periodWords(r: ReportRange): string {
  const [a, b] = [MONTH(r.from), MONTH(r.to)];
  return a === b ? a : r.from.slice(0, 4) === r.to.slice(0, 4) ? `${MONTH(r.from, false)} – ${b}` : `${a} – ${b}`;
}

/** "2 h 10 min", "45 min", "2 h", "3 d 4 h": a median in Figma's words. */
export function durationWords(h: number | null | undefined): string {
  if (h == null || Number.isNaN(h)) return "—";
  const min = Math.round(h * 60);
  if (min < 60) return `${min} min`;
  if (h >= 48) return hoursLabel(h);
  const [H, M] = [Math.floor(min / 60), min % 60];
  return M ? `${H} h ${String(M).padStart(2, "0")} min` : `${H} h`;
}

/** A bar's share of the biggest, in 5% steps as Figma draws them (and never empty for a non-zero row). */
export function barShare(v: number, max: number): number {
  if (max <= 0 || v <= 0) return 0;
  return Math.max(0.05, Math.round((v / max) * 20) / 20);
}

const n = (v: unknown) => (typeof v === "number" ? v : Number(v) || 0);

function BarRow({ name, share, value }: { name: string; share: number; value: string }) {
  return (
    <div className="flex items-center gap-3 border-t border-dc-line px-5 py-2.5 first:border-t-0">
      <span className="dc-small w-[150px] shrink-0 truncate text-dc-ink">{name}</span>
      <DcDataBar share={share} className="min-w-0 flex-1" />
      <span className="dc-small w-[90px] shrink-0 text-right whitespace-nowrap text-dc-ink">{value}</span>
    </div>
  );
}

function CountRow({ name, value }: { name: string; value: string }) {
  return (
    <div className="flex items-center gap-3 border-t border-dc-line px-5 py-2.5 first:border-t-0">
      <span className="dc-small min-w-0 flex-1 truncate text-dc-ink">{name}</span>
      <span className="dc-small shrink-0 text-dc-ink">{value}</span>
    </div>
  );
}

const OPEN_COLUMNS = BOARD_COLUMNS.filter((c) => c.id !== "won" && c.id !== "lost");

export function TeamReports() {
  const params = useListParams({ pageSize: 25 });
  const rights = useTeamRights();
  const p = params.param("period");
  const period: Period = p === "last" || p === "three" ? p : "this";
  const range = periodRange(period);
  const q = useQuery({ queryKey: ["admin-v2", "team-reports", range], queryFn: () => fetchReports(range), placeholderData: keepPreviousData, staleTime: 60_000 });
  const desk = useDeskSettings();
  const topics = usePublicTopics();
  const lost = useLostReasons();
  const d = q.data;
  const topicName = (k: string) => topics.data?.find((t) => t.key === k)?.label ?? words(k);
  const reasonName = (k: string) => lost.data?.find((r) => r.key === k || r.label === k)?.label ?? words(k);
  const sum = (o: Record<string, number> | undefined, stages: readonly string[]) => stages.reduce((a, st) => a + (o?.[st] ?? 0), 0);
  const openStages = OPEN_COLUMNS.flatMap((c) => c.stages as readonly string[]);
  const pipeline = d ? sum(d.leads.value_by_stage, openStages) : null;
  const openLeads = d ? Object.values(d.leads.pipeline).reduce((a, byStage) => a + sum(byStage, openStages), 0) : null;
  const target = d?.support.first_reply_on_target;
  const inTime = target && target.of > 0 ? Math.round((target.on_target / target.of) * 100) : null;
  const goal = desk.data?.first_reply_target_hours;
  const people = d ? [...d.support.by_person].sort((a, b) => n(b.resolved) - n(a.resolved)) : [];
  const solved = d ? (d.support.resolved ?? people.reduce((a, r) => a + n(r.resolved), 0)) : null;
  const wonValue = d ? (d.leads.won_value_inr ?? d.leads.value_by_stage.won ?? null) : null;
  const reasons = d ? (Array.isArray(d.leads.won_lost.by_reason) ? d.leads.won_lost.by_reason.map((r) => ({ key: rowName(r), count: n(r.count) })) : Object.entries(d.leads.won_lost.by_reason).map(([key, count]) => ({ key, count }))).sort((a, b) => b.count - a.count) : [];

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="Team reports"
        subtitle={`How support and sales did · ${periodWords(range)}`}
        actions={
          <>
            {rights.readBodies ? (
              <DcButton tone="ghost" href={withFormat(reportsExportUrl(range), "xlsx")}>
                Export to Excel
              </DcButton>
            ) : null}
            {rights.manageDesk ? <DcButton href="/v2/team-settings">Team settings</DcButton> : null}
          </>
        }
      />
      <div>
        <DcSegmented label="Period" options={PERIODS} value={period} onChange={(x) => params.setParam("period", x === "this" ? undefined : x)} />
      </div>
      {q.isError ? (
        <DcPanel>
          <SectionError what="Team reports" error={q.error} onRetry={() => void q.refetch()} retrying={q.isFetching} />
        </DcPanel>
      ) : null}
      <KpiRow>
        <DcKpiCard label="First reply, median" value={durationWords(d?.support.first_reply_median_h)} caption={[goal != null ? `Goal ${durationWords(goal)}` : null, inTime != null ? `${inTime}% in time` : null].filter(Boolean).join(" · ") || undefined} />
        <DcKpiCard label="Solved" value={solved == null ? "—" : num(solved)} caption={d?.support.cases != null ? `of ${num(d.support.cases)} cases` : undefined} />
        <DcKpiCard label="Leads won" value={d ? num(d.leads.won_lost.won) : "—"} caption={wonValue != null ? rupees(wonValue) : undefined} />
        <DcKpiCard label="Open pipeline" value={pipeline == null ? "—" : rupees(pipeline)} caption={openLeads != null ? `${num(openLeads)} ${openLeads === 1 ? "lead" : "leads"}` : undefined} />
      </KpiRow>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          <Section eyebrow="Support · by person" meta="Solved · first reply" query={q} what="Support by person">
            {() => {
              const max = Math.max(0, ...people.map((r) => n(r.resolved)));
              return people.length === 0 ? <ListEmpty>No cases in this period.</ListEmpty> : <div>{people.map((r, i) => <BarRow key={`${rowName(r)}-${i}`} name={rowName(r)} share={barShare(n(r.resolved), max)} value={`${num(n(r.resolved))} · ${durationWords(r.first_reply_median_h as number | null | undefined)}`} />)}</div>;
            }}
          </Section>
          <Section eyebrow="Support · by topic" meta="Cases" query={q} what="Support by topic">
            {(x) => {
              const rows = [...x.support.by_topic].sort((a, b) => n(b.cases) - n(a.cases));
              const max = Math.max(0, ...rows.map((r) => n(r.cases)));
              return rows.length === 0 ? <ListEmpty>No cases in this period.</ListEmpty> : <div>{rows.map((r, i) => <BarRow key={`${rowName(r)}-${i}`} name={topicName(rowName(r))} share={barShare(n(r.cases), max)} value={num(n(r.cases))} />)}</div>;
            }}
          </Section>
        </div>
        <div className="flex flex-col gap-4">
          <Section eyebrow="Sales · pipeline by stage" meta="Value" query={q} what="Pipeline by stage">
            {(x) => {
              const rows = OPEN_COLUMNS.map((c) => ({ name: c.label, value: sum(x.leads.value_by_stage, c.stages) }));
              const max = Math.max(0, ...rows.map((r) => r.value));
              return <div>{rows.map((r) => <BarRow key={r.name} name={r.name} share={barShare(r.value, max)} value={rupees(r.value)} />)}</div>;
            }}
          </Section>
          <Section eyebrow="Sales · lost by reason" meta={(x: TeamworkReports) => `${num(x.leads.won_lost.lost)} lost`} query={q} what="Lost by reason">
            {() => (reasons.length === 0 ? <ListEmpty>No leads lost in this period.</ListEmpty> : <div>{reasons.map((r) => <CountRow key={r.key} name={reasonName(r.key)} value={num(r.count)} />)}</div>)}
          </Section>
        </div>
      </div>
    </div>
  );
}

"use client";

/**
 * TR1 Team reports (715:18518) on GET /admin/teamwork/reports: This month /
 * Last month / 3 months; first reply, solved, leads won, pipeline; by
 * person, by topic, by stage, lost reasons; Export to Excel; Team settings.
 * All figures are server aggregates for the period (no lists to page).
 */

import * as React from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { useListParams, withFormat } from "@moa/app-kit";
import { DcButton, DcKpiCard, DcPanel } from "@moa/dc";

import { fetchReports, reportsExportUrl, type ReportRange } from "@/features/teamwork/api";
import { hoursLabel, words } from "@/features/teamwork/schemas";
import { useTeamRights } from "@/features/teamwork";
import { ViewChips, num, rupees } from "../ui/list-screen";
import { AdminPageHeader } from "../ui/page-header";
import { Section, SectionError, SectionRow } from "../ui/section";
import { ListEmpty } from "../ui/table";

type Period = "this" | "last" | "three";
const PERIODS = [
  { id: "this", label: "This month" },
  { id: "last", label: "Last month" },
  { id: "three", label: "3 months" },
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

function Breakdown({ rows, empty }: { rows: Record<string, unknown>[]; empty: string }) {
  if (rows.length === 0) return <ListEmpty>{empty}</ListEmpty>;
  return rows.map((r, i) => <SectionRow key={`${rowName(r)}-${i}`} title={rowName(r)} meta={rowFigures(r)} />);
}

export function TeamReports() {
  const params = useListParams({ pageSize: 25 });
  const rights = useTeamRights();
  const p = params.param("period");
  const period: Period = p === "last" || p === "three" ? p : "this";
  const range = periodRange(period);
  const q = useQuery({ queryKey: ["admin-v2", "team-reports", range], queryFn: () => fetchReports(range), placeholderData: keepPreviousData, staleTime: 60_000 });
  const d = q.data;
  const pipeline = d ? Object.values(d.leads.value_by_stage).reduce((a, b) => a + b, 0) : null;
  const reasons = d ? (Array.isArray(d.leads.won_lost.by_reason) ? d.leads.won_lost.by_reason : Object.entries(d.leads.won_lost.by_reason).map(([reason, count]) => ({ reason, count }))) : [];

  return (
    <div className="flex flex-col gap-5 p-6">
      <AdminPageHeader
        title="Team reports"
        subtitle="How Support and Sales are doing"
        actions={
          <>
            {rights.readBodies ? <DcButton size="sm" href={withFormat(reportsExportUrl(range), "xlsx")}>Export to Excel</DcButton> : null}
            {rights.manageDesk ? <DcButton size="sm" href="/teamwork/settings">Team settings</DcButton> : null}
          </>
        }
      />
      <ViewChips views={PERIODS} value={period} onPick={(x) => params.setParam("period", x === "this" ? undefined : x)} />
      {q.isError ? (
        <DcPanel>
          <SectionError what="Team reports" error={q.error} onRetry={() => void q.refetch()} retrying={q.isFetching} />
        </DcPanel>
      ) : null}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <DcKpiCard label="First reply" value={d?.support.first_reply_median_h != null ? hoursLabel(d.support.first_reply_median_h) : "—"} caption="median" />
        <DcKpiCard label="Solved, they said" value={d ? num(d.support.survey.yes) : "—"} caption={d?.support.cases != null ? `${num(d.support.cases)} cases · ${num(d.support.open_now ?? 0)} open now` : undefined} />
        <DcKpiCard label="Leads won" value={d ? num(d.leads.won_lost.won) : "—"} caption={d ? `${num(d.leads.won_lost.lost)} lost` : undefined} />
        <DcKpiCard label="Pipeline" value={pipeline == null ? "—" : rupees(pipeline)} caption="value across stages" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Section eyebrow="By person" query={q} what="By person">{(x) => <Breakdown rows={x.support.by_person} empty="No cases in this period." />}</Section>
        <Section eyebrow="By topic" query={q} what="By topic">{(x) => <Breakdown rows={x.support.by_topic} empty="No cases in this period." />}</Section>
        <Section eyebrow="By stage" meta="Value" query={q} what="By stage">
          {(x) =>
            Object.keys(x.leads.value_by_stage).length === 0 ? (
              <ListEmpty>No open leads.</ListEmpty>
            ) : (
              Object.entries(x.leads.value_by_stage).map(([stage, value]) => (
                <SectionRow key={stage} title={words(stage)}>
                  <span className="dc-mono text-dc-ink">{rupees(value)}</span>
                </SectionRow>
              ))
            )
          }
        </Section>
        <Section eyebrow="Lost reasons" query={q} what="Lost reasons">{() => <Breakdown rows={reasons as Record<string, unknown>[]} empty="No leads lost in this period." />}</Section>
      </div>
    </div>
  );
}

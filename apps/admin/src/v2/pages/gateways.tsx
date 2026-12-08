"use client";

/**
 * GW1 Club gateways (724:21754), the "Club gateways" view of Payments:
 * GET /admin/payment-gateways (status, search; paged). Turn off… with a
 * confirm (payments for the club go back to MyOtherApp's account), Turn on.
 */

import * as React from "react";
import { useListParams } from "@moa/app-kit";
import { DcSearchField, DcSelect, DcTag, type TagTone } from "@moa/dc";

import { canDisable, canEnable, statusLabel, useDisableGateway, useEnableGateway, useGateways, type GatewayRow } from "@/features/payment-gateways";
import { AdminConfirm } from "../ui/confirm";
import { ListScreen, countEyebrow, dayLabel, useRowAction } from "../ui/list-screen";
import { LimitedButton } from "../ui/role-limit";
import { ListRow, PersonCell } from "../ui/table";

const GRID = "grid-cols-[minmax(0,2fr)_minmax(0,1.6fr)_minmax(0,0.9fr)_minmax(0,1.2fr)_minmax(0,1fr)]";
const TONE: Record<string, TagTone> = { active: "good", failed: "bad", disconnected: "neutral", disabled: "warn", replaced: "neutral" };
const STATUS_OPTIONS = [
  { value: "", label: "Any status" },
  { value: "active", label: "Active" },
  { value: "failed", label: "Failed" },
  { value: "disabled", label: "Disabled" },
  { value: "disconnected", label: "Disconnected" },
  { value: "replaced", label: "Replaced" },
];

export function Gateways({ views, header }: { views: React.ReactNode; header: { title: string; subtitle?: React.ReactNode; actions?: React.ReactNode } }) {
  const params = useListParams({ pageSize: 25 });
  const status = params.param("status");
  const page = useGateways({ status: status || undefined, search: params.search || undefined, offset: params.offset, limit: params.pageSize });
  const off = useDisableGateway();
  const on = useEnableGateway();
  const act = useRowAction<GatewayRow, "off" | "on">();

  return (
    <ListScreen<GatewayRow>
      title={header.title}
      subtitle={header.subtitle}
      actions={header.actions}
      views={views}
      filters={
        <>
          <DcSearchField value={params.searchInput} onChange={params.setSearchInput} placeholder="Club name or handle…" label="Search gateways" className="min-w-60 flex-1" />
          <DcSelect label="Status" value={status ?? ""} options={STATUS_OPTIONS} onChange={(v) => params.setParam("status", v || undefined)} />
        </>
      }
      eyebrow={countEyebrow(page.data?.total, "club gateway", "club gateways")}
      meta="Newest first"
      grid={GRID}
      head={["Club", "Key", "Status", "Last webhook", ""]}
      query={page}
      what="Club gateways"
      empty={params.search || status ? "No gateway matches these filters." : "No club has connected its own Razorpay yet."}
      offset={params.offset}
      page={params.page}
      pageSize={params.pageSize}
      onPage={params.setPage}
      renderRow={(g) => (
        <ListRow key={g.club.id} grid={GRID}>
          <PersonCell name={g.club.name} sub={g.last_error ?? (g.mode ? `${g.mode} mode` : g.club.slug)} />
          <span className="dc-mono truncate">{g.key_id ?? "—"}</span>
          <span>
            <DcTag tone={TONE[g.status] ?? "neutral"}>{statusLabel(g.status)}</DcTag>
          </span>
          <span>{dayLabel(g.last_webhook_at)}</span>
          <span className="flex justify-end">
            {canDisable(g) ? (
              <LimitedButton cap="manage_money" tone="ghost" danger onClick={() => act.open(g, "off")}>
                Turn off…
              </LimitedButton>
            ) : canEnable(g) ? (
              <LimitedButton cap="manage_money" tone="ghost" onClick={() => act.open(g, "on")}>
                Turn on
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
          act.action === "on"
            ? { title: `Turn ${act.row?.club.name ?? ""}'s gateway back on?`, body: "New payments go to the club’s own Razorpay again.", confirmLabel: "Turn on" }
            : { title: `Turn off ${act.row?.club.name ?? ""}'s gateway?`, body: "New payments go to MyOtherApp’s account until it’s turned on. Payments already taken stay where they are.", confirmLabel: "Turn off", danger: true }
        }
        onConfirm={() => (act.action === "on" ? on.mutateAsync(act.row!.club.id) : off.mutateAsync(act.row!.club.id))}
      />
    </ListScreen>
  );
}

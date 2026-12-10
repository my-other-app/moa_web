"use client";

/**
 * GW1 Club gateways (724:21754), the "Club gateways" view of Payments:
 * GET /admin/payment-gateways (status, search; paged). Turn off… with a
 * confirm (payments for the club go back to MyOtherApp's account), Turn on.
 *
 * 11 Dec, to Figma: its own title and crumbs (Payments / Club gateways),
 * Figma's three chips, statuses Working / Failing / Off, masked keys, "Today
 * 09:51" webhook times, the note under the list. Proposed (batch 19):
 * sort=problems, failing_count + failing_since, disabled_by.
 */

import * as React from "react";
import { useListParams } from "@moa/app-kit";
import { DcSearchField, DcSelect, DcTag, type TagTone } from "@moa/dc";

import { canDisable, canEnable, statusLabel, useDisableGateway, useEnableGateway, useGateways, type GatewayRow } from "@/features/payment-gateways";
import { useAdminCrumbs } from "../shell/admin-shell";
import { AdminConfirm } from "../ui/confirm";
import { ListScreen, countEyebrow, dayLabel, shortDayLabel, useRowAction } from "../ui/list-screen";
import { LimitedButton } from "../ui/role-limit";
import { ListRow, PersonCell } from "../ui/table";

/** GW1: Club 462 / Status 110 / Key 140 / Last webhook 150 / action 110 at gap 12. */
const GRID = "gap-3 grid-cols-[minmax(0,462fr)_minmax(0,110fr)_minmax(0,140fr)_minmax(0,150fr)_minmax(0,110fr)]";
const STATUS: Record<string, { label: string; tone: TagTone }> = {
  active: { label: "Working", tone: "good" },
  failed: { label: "Failing", tone: "bad" },
  disabled: { label: "Off", tone: "neutral" },
  disconnected: { label: "Disconnected", tone: "neutral" },
  replaced: { label: "Replaced", tone: "neutral" },
};
const STATUS_OPTIONS = [
  { value: "", label: "Any status" },
  { value: "failed", label: "Failing" },
  { value: "active", label: "Working" },
  { value: "disabled", label: "Off" },
  { value: "disconnected", label: "Disconnected" },
  { value: "replaced", label: "Replaced" },
];

const istDate = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const istTime = (d: Date) => d.toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" });

/** "Today 09:51" / "Yesterday 18:20" / "5 Dec" (exported for tests). */
export function webhookWhen(iso: string | null | undefined, now = new Date()): string {
  if (!iso) return "Never";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  if (istDate(d) === istDate(now)) return `Today ${istTime(d)}`;
  if (istDate(d) === istDate(new Date(now.getTime() - 86_400_000))) return `Yesterday ${istTime(d)}`;
  return shortDayLabel(iso, now);
}

/** "rzp_live_…4Qx" (exported for tests). */
export function maskKey(key: string | null | undefined): string {
  if (!key) return "—";
  const m = /^(rzp_(?:live|test)_)(.+)$/.exec(key);
  return m ? `${m[1]}…${m[2]!.slice(-3)}` : `…${key.slice(-3)}`;
}

/** The line under the club (exported for tests). */
export function gatewayLine(g: GatewayRow, now = new Date()): string | null {
  if (g.status === "failed") {
    if (g.failing_count) {
      const since = g.failing_since ? webhookWhen(g.failing_since, now).replace(/ \d\d:\d\d$/, "").toLowerCase() : null;
      return `Webhook failing ${g.failing_count}×${since ? ` since ${/^\d/.test(since) ? shortDayLabel(g.failing_since, now) : since}` : ""}`;
    }
    return g.last_error ?? "Razorpay refused the keys";
  }
  if (g.status === "disabled") return [g.disabled_by ? `Turned off by ${g.disabled_by.name}` : "Turned off", g.ended_at ? shortDayLabel(g.ended_at, now) : null].filter(Boolean).join(" · ");
  if (g.status === "active") return g.verified_at ? `Verified ${dayLabel(g.verified_at)}` : null;
  return g.ended_at ? `${statusLabel(g.status)} ${shortDayLabel(g.ended_at, now)}` : null;
}

export function Gateways({ views }: { views: React.ReactNode }) {
  useAdminCrumbs([{ label: "Payments", href: "/v2/payments" }, { label: "Club gateways" }]);
  const params = useListParams({ pageSize: 25 });
  const status = params.param("status");
  const page = useGateways({ status: status || undefined, sort: "problems", search: params.search || undefined, offset: params.offset, limit: params.pageSize });
  const off = useDisableGateway();
  const on = useEnableGateway();
  const act = useRowAction<GatewayRow, "off" | "on">();

  return (
    <ListScreen<GatewayRow>
      title="Club gateways"
      subtitle="Clubs that take payments on their own Razorpay account instead of ours"
      views={views}
      filters={
        <>
          <DcSearchField value={params.searchInput} onChange={params.setSearchInput} placeholder="Club name or slug…" label="Search gateways" className="min-w-60 flex-1" />
          <DcSelect label="Status" value={status ?? ""} options={STATUS_OPTIONS} onChange={(v) => params.setParam("status", v || undefined)} />
        </>
      }
      eyebrow={countEyebrow(page.data?.total, "club with its own Razorpay", "clubs with their own Razorpay")}
      meta="Problems first"
      grid={GRID}
      head={["Club", "Status", "Key", "Last webhook", ""]}
      query={page}
      what="Club gateways"
      empty={params.search || status ? "No gateway matches these filters." : "No club has connected its own Razorpay yet."}
      offset={params.offset}
      page={params.page}
      pageSize={params.pageSize}
      onPage={params.setPage}
      renderRow={(g) => {
        const st = STATUS[g.status] ?? { label: statusLabel(g.status), tone: "neutral" as TagTone };
        return (
          <ListRow key={g.club.id} grid={GRID} className="py-3">
            <PersonCell avatar="none" name={g.club.name} sub={gatewayLine(g)} />
            <span>
              <DcTag tone={st.tone} dot>
                {st.label}
              </DcTag>
            </span>
            <span className="truncate text-dc-text" title={g.key_id ?? undefined}>
              {maskKey(g.key_id)}
            </span>
            <span className="text-dc-text">{webhookWhen(g.last_webhook_at)}</span>
            <span>
              {canDisable(g) ? (
                <LimitedButton cap="manage_money" tone="ghost" onClick={() => act.open(g, "off")}>
                  Turn off…
                </LimitedButton>
              ) : canEnable(g) ? (
                <LimitedButton cap="manage_money" tone="ghost" onClick={() => act.open(g, "on")}>
                  Turn on
                </LimitedButton>
              ) : null}
            </span>
          </ListRow>
        );
      }}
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
      <p className="dc-small rounded-dc-lg bg-dc-sunken px-5 py-3 text-dc-ink">Turning a gateway off moves new ticket payments to our Razorpay. Money already in the club’s account stays there.</p>
    </ListScreen>
  );
}

"use client";

/**
 * NT2 Notifications — all (718:19026): Unread / All, a kind filter, Today /
 * Yesterday / day groups (India time), one action per row (Respond, View
 * job, Review, Open), Mark all read, and **Choose what I get** (mute kinds
 * in my own bell) — "only changes your own bell".
 *
 * Backend batch 3 G4/D6 (waits on deploy): GET /admin/my-alerts (keyset
 * pages of 30, "Load more"), my own read state, GET/PUT prefs. On an older
 * server the page reads the shared /admin/alerts (offset pages; read state
 * shared by every admin, as today) and Choose what I get is not drawn.
 */

import * as React from "react";
import { useRouter } from "next/navigation";
import { useListParams } from "@moa/app-kit";
import { DcButton, DcPanel, DcPanelHeader, DcSelect, DcSwitch } from "@moa/dc";

import { NOTIFICATION_KINDS, kindLabel } from "@/features/notifications/schemas";
import { dayGroup, useAlertActions, useAlertPrefs, useAllAlerts, useSetMuted, type BellAlert } from "../data/alerts";
import { AlertRow } from "../shell/bell-panel";
import { useAdminCrumbs } from "../shell/admin-shell";
import { ViewChips } from "../ui/list-screen";
import { AdminPageHeader } from "../ui/page-header";
import { SectionError, SectionLoading } from "../ui/section";
import { ListEmpty } from "../ui/table";

/** Alerts in day groups, newest first, the groups in the order met (exported for tests). */
export function groupByDay(items: readonly BellAlert[], now = new Date()): { day: string; items: BellAlert[] }[] {
  const out: { day: string; items: BellAlert[] }[] = [];
  for (const n of items) {
    const day = dayGroup(n.created_at, now);
    const last = out[out.length - 1];
    if (last && last.day === day) last.items.push(n);
    else out.push({ day, items: [n] });
  }
  return out;
}

function ChooseWhatIGet({ onClose }: { onClose: () => void }) {
  const prefs = useAlertPrefs(true);
  const set = useSetMuted();
  const muted = new Set(prefs.data?.muted_kinds ?? []);
  return (
    <DcPanel>
      <DcPanelHeader eyebrow="Choose what I get" meta="Only changes your own bell" action="Done" onAction={onClose} />
      {prefs.isError ? (
        <SectionError what="Your choices" error={prefs.error} onRetry={() => void prefs.refetch()} retrying={prefs.isFetching} />
      ) : !prefs.data ? (
        <SectionLoading rows={4} />
      ) : (
        <ul className="grid gap-x-6 px-5 py-3 sm:grid-cols-2">
          {prefs.data.kinds.map((k) => (
            <li key={k.kind} className="flex items-center gap-3 border-t border-dc-line py-2.5 first:border-t-0 sm:[&:nth-child(2)]:border-t-0">
              <div className="min-w-0 flex-1">
                <p className="dc-small-medium text-dc-ink">{kindLabel(k.kind)}</p>
                {k.description ? <p className="dc-caption text-dc-muted">{k.description}</p> : null}
              </div>
              <DcSwitch
                label={`Get ${kindLabel(k.kind)}`}
                on={!muted.has(k.kind)}
                disabled={set.isPending}
                onChange={(on) => {
                  const next = new Set(muted);
                  if (on) next.delete(k.kind);
                  else next.add(k.kind);
                  set.mutate([...next]);
                }}
              />
            </li>
          ))}
        </ul>
      )}
    </DcPanel>
  );
}

export function Notifications() {
  const router = useRouter();
  const params = useListParams({ pageSize: 30 });
  const unread = params.param("show") !== "all";
  const rawKind = params.param("kind");
  const kind = rawKind && rawKind.length <= 40 ? rawKind : undefined;
  const list = useAllAlerts(unread, kind);
  const first = list.data?.pages[0];
  const actions = useAlertActions(first?.mode);
  const prefs = useAlertPrefs(first?.mode === "mine");
  const [choosing, setChoosing] = React.useState(false);
  const [now] = React.useState(() => new Date());
  useAdminCrumbs([{ label: "Notifications" }]);
  const items = list.data?.pages.flatMap((p) => p.items) ?? [];
  const kinds = [...new Set([...NOTIFICATION_KINDS, "owner_asked", ...(prefs.data?.kinds.map((k) => k.kind) ?? [])])];

  return (
    <div className="flex flex-col gap-5 p-4 sm:p-6">
      <AdminPageHeader
        title="Notifications"
        subtitle={first ? `${first.unread.toLocaleString("en-IN")} unread${first.mode === "shared" ? " · read state is shared by every admin on this server" : " · only changes your own bell"}` : "What the platform told the team"}
        actions={
          <>
            {first?.mode === "mine" && prefs.data ? (
              <DcButton size="sm" onClick={() => setChoosing((v) => !v)}>
                Choose what I get
              </DcButton>
            ) : null}
            <DcButton size="sm" tone="accent" disabled={!first?.unread || actions.readAll.isPending} onClick={() => actions.readAll.mutate(kind)}>
              Mark all read
            </DcButton>
          </>
        }
      />
      {choosing ? <ChooseWhatIGet onClose={() => setChoosing(false)} /> : null}
      <div className="flex flex-wrap items-end gap-3">
        <ViewChips views={[{ id: "unread", label: "Unread", count: first?.unread ?? null }, { id: "all", label: "All" }]} value={unread ? "unread" : "all"} onPick={(v) => params.setParam("show", v === "all" ? "all" : undefined)} />
        <DcSelect label="Kind" value={kind ?? ""} options={[{ value: "", label: "Every kind" }, ...kinds.map((k) => ({ value: k, label: kindLabel(k) }))]} onChange={(v) => params.setParam("kind", v || undefined)} />
      </div>
      {list.isError && !list.data ? (
        <DcPanel>
          <SectionError what="Notifications" error={list.error} onRetry={() => void list.refetch()} retrying={list.isFetching} />
        </DcPanel>
      ) : !list.data ? (
        <SectionLoading rows={6} />
      ) : items.length === 0 ? (
        <DcPanel>
          <ListEmpty>{unread ? "You’re all caught up." : "Nothing here yet."}</ListEmpty>
        </DcPanel>
      ) : (
        <>
          {groupByDay(items, now).map((g) => (
            <DcPanel key={g.day}>
              <DcPanelHeader eyebrow={g.day} meta={`${g.items.length}`} />
              <ul>
                {g.items.map((n) => (
                  <AlertRow
                    key={n.id}
                    n={n}
                    onOpen={(h) => {
                      if (!n.read) actions.read.mutate(n.id);
                      if (h) router.push(h);
                    }}
                    onRead={() => actions.read.mutate(n.id)}
                  />
                ))}
              </ul>
            </DcPanel>
          ))}
          {list.hasNextPage ? (
            <DcButton size="sm" className="self-center" disabled={list.isFetchingNextPage} onClick={() => void list.fetchNextPage()}>
              {list.isFetchingNextPage ? "Loading…" : "Load more"}
            </DcButton>
          ) : null}
        </>
      )}
    </div>
  );
}

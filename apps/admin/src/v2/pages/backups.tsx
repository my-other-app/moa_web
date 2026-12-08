"use client";

/**
 * S7 Backups (711:11425) on /admin/backups: where snapshots are kept,
 * Take a snapshot now (confirmed), the list with Download / Delete… (typed
 * confirm). export_data only: one file holds every user's details.
 *
 * Waits on backend: the nightly-backup banner (status, size, last run) and
 * pinned snapshots (D24). The list is the snapshot folder, a handful of
 * files, so it comes whole.
 */

import * as React from "react";
import { DcButton, DcPanel, DcPanelHeader, DcTag } from "@moa/dc";

import { useBackups, useCreateBackup, useDeleteBackup, type Backup } from "@/features/backups";
import { backupDownloadUrl } from "@/features/backups/api";
import { AdminConfirm } from "../ui/confirm";
import { dayLabel, num } from "../ui/list-screen";
import { AdminPageHeader } from "../ui/page-header";
import { LimitedButton, useCanV2 } from "../ui/role-limit";
import { SectionError, SectionLoading } from "../ui/section";
import { ListEmpty, ListHead, ListRow } from "../ui/table";

const GRID = "grid-cols-[minmax(0,2.4fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.4fr)]";

/** "48.2 MB". */
export function sizeLabel(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let v = bytes / 1024;
  let u = 0;
  while (v >= 1024 && u < units.length - 1) {
    v /= 1024;
    u += 1;
  }
  return `${v.toFixed(v >= 100 ? 0 : 1)} ${units[u]}`;
}

export function Backups() {
  const allowed = useCanV2("export_data");
  const list = useBackups();
  const take = useCreateBackup();
  const remove = useDeleteBackup();
  const [taking, setTaking] = React.useState(false);
  const [deleting, setDeleting] = React.useState<Backup | null>(null);
  const items = list.data?.items ?? [];

  return (
    <div className="flex flex-col gap-5 p-6">
      <AdminPageHeader
        title="Backups"
        subtitle="Database snapshots. Each one holds every account, payment and password hash: download only to restore."
        actions={
          <LimitedButton cap="export_data" tone="dark" disabled={take.isPending} onClick={() => setTaking(true)}>
            {take.isPending ? "Taking a snapshot…" : "Take a snapshot now"}
          </LimitedButton>
        }
      />
      {list.data ? (
        <div className="flex flex-wrap items-center gap-2 rounded-dc-xl border border-dc-line bg-dc-subtle px-5 py-3">
          <DcTag tone={list.data.is_offsite ? "good" : "warn"}>{list.data.is_offsite ? "Kept off this server" : "Kept on this server only"}</DcTag>
          <span className="dc-small text-dc-text">{list.data.directory}</span>
        </div>
      ) : null}
      <DcPanel>
        <DcPanelHeader eyebrow="Snapshots" meta={list.data ? `${num(items.length)} kept` : undefined} />
        <ListHead grid={GRID}>
          <span>File</span>
          <span>Size</span>
          <span>Taken</span>
          <span />
        </ListHead>
        {list.isError ? (
          <SectionError what="Backups" error={list.error} onRetry={() => void list.refetch()} retrying={list.isFetching} />
        ) : list.isPending ? (
          <SectionLoading rows={3} />
        ) : items.length === 0 ? (
          <ListEmpty>No snapshots yet.</ListEmpty>
        ) : (
          items.map((b) => (
            <ListRow key={b.name} grid={GRID}>
              <span className="dc-mono truncate">{b.name}</span>
              <span className="dc-mono">{sizeLabel(b.size_bytes)}</span>
              <span>{dayLabel(b.created_at)}</span>
              <span className="flex justify-end gap-2">
                {allowed ? (
                  <DcButton size="sm" tone="ghost" href={backupDownloadUrl(b.name)}>
                    Download
                  </DcButton>
                ) : null}
                <LimitedButton cap="export_data" tone="ghost" danger onClick={() => setDeleting(b)}>
                  Delete…
                </LimitedButton>
              </span>
            </ListRow>
          ))
        )}
      </DcPanel>
      <AdminConfirm
        open={taking}
        onOpenChange={setTaking}
        spec={{ title: "Take a snapshot now?", body: "The whole database is copied. It can take a few minutes on a busy server.", confirmLabel: "Take snapshot" }}
        onConfirm={() => take.mutateAsync()}
      />
      <AdminConfirm
        open={deleting != null}
        onOpenChange={(v) => (v ? undefined : setDeleting(null))}
        spec={{
          title: "Delete this snapshot?",
          body: `${deleting?.name ?? ""} is removed for good. Other snapshots stay.`,
          confirmLabel: "Delete",
          danger: true,
          typed: { label: "Type DELETE to confirm", value: "DELETE" },
        }}
        onConfirm={() => remove.mutateAsync(deleting!.name)}
      />
    </div>
  );
}

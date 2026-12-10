"use client";

/**
 * S7 Backups (711:11425) on /admin/backups: Take a snapshot now (asks what
 * it is for: `label`, proposed), the nightly banner (D24 `nightly`: "Last
 * one finished 02:14 today (4.2 GB)…", warn / bad when late or failed), the
 * Snapshots table: label (or the file name) over "who · when", size, expires
 * (created + `keep_days`, proposed; "Kept (pinned)" for a pinned one),
 * Download and Delete… (typed). Pin / Unpin (D24) has no button in Figma:
 * the Expires cell is the switch (a plain-looking button: "31 Dec" pins it,
 * "Kept (pinned)" unpins). export_data only: one file holds every user's
 * details. The account menu drawn open on this frame is the shell's.
 */

import * as React from "react";
import { DcButton, DcPanel } from "@moa/dc";
import { ApiError } from "@moa/api";

import { useBackups, useCreateBackup, useDeleteBackup, useSetBackupPin, type Backup } from "@/features/backups";
import { backupDownloadUrl } from "@/features/backups/api";
import { AdminConfirm } from "../ui/confirm";
import { DetailBanner, PanelHead } from "../ui/detail";
import { AdminTextField } from "../ui/field";
import { AdminPageHeader } from "../ui/page-header";
import { LimitedButton, useCanV2 } from "../ui/role-limit";
import { SectionError, SectionLoading } from "../ui/section";
import { ListEmpty, ListHead, ListRow, PersonCell } from "../ui/table";

// Figma: Snapshot 584 / Size 120 / Expires 100 / actions 180, 12 apart.
const GRID = "grid-cols-[minmax(0,584fr)_minmax(0,120fr)_minmax(0,100fr)_180px] gap-3";
const IST = "Asia/Kolkata";

/** "48.2 MB" (exported for tests). */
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

const dayMonth = (d: Date) => d.toLocaleDateString("en-GB", { timeZone: IST, day: "numeric", month: "short" }).replace("Sept", "Sep");
const hm = (d: Date) => d.toLocaleTimeString("en-GB", { timeZone: IST, hour: "2-digit", minute: "2-digit", hour12: false });

/** "Nikhil Varma · 1 Dec 18:20" (exported for tests). */
export function takenLine(b: Pick<Backup, "created_at" | "created_by">): string {
  const d = new Date(b.created_at);
  const at = Number.isNaN(d.getTime()) ? null : `${dayMonth(d)} ${hm(d)}`;
  return [b.created_by?.name, at].filter(Boolean).join(" · ");
}

/** "31 Dec", "Kept (pinned)", or null when the server says nothing (exported for tests). */
export function expiresLabel(b: Pick<Backup, "created_at" | "pinned" | "expires_at">, keepDays: number | null | undefined): string | null {
  if (b.pinned) return "Kept (pinned)";
  const at = b.expires_at ? new Date(b.expires_at) : keepDays ? new Date(new Date(b.created_at).getTime() + keepDays * 86_400_000) : null;
  return at && !Number.isNaN(at.getTime()) ? dayMonth(at) : null;
}

/** The banner's line: "Last one finished 02:14 today (4.2 GB). …" (exported for tests). */
export function nightlyBanner(n: NonNullable<ReturnType<typeof useBackups>["data"]>["nightly"], now: Date): { tone: "link" | "pending" | "bad"; title: string; line: string } | null {
  if (!n) return null;
  const tail = "Snapshots here are extra copies for audits or before big changes.";
  const when = (iso: string | null | undefined) => {
    const d = iso ? new Date(iso) : null;
    if (!d || Number.isNaN(d.getTime())) return null;
    const today = d.toLocaleDateString("en-CA", { timeZone: IST }) === now.toLocaleDateString("en-CA", { timeZone: IST });
    return `${hm(d)} ${today ? "today" : dayMonth(d)}`;
  };
  const bytes = n.size_bytes ?? n.last_ok_size_bytes;
  if (n.state === "ok") return { tone: "link", title: "Nightly backups are automatic", line: `Last one finished ${when(n.last_ok_at ?? n.last_run_at) ?? "on time"}${bytes != null ? ` (${sizeLabel(bytes)})` : ""}. ${tail}` };
  if (n.state === "failed") return { tone: "bad", title: "Last night’s backup failed", line: `${n.error || "The last run failed"}.${when(n.last_ok_at) ? ` The last good one finished ${when(n.last_ok_at)}.` : ""}` };
  if (n.state === "late") return { tone: "pending", title: "Last night’s backup is late", line: when(n.last_ok_at) ? `No good run since ${when(n.last_ok_at)}.` : "No good run in the last 26 hours." };
  return { tone: "pending", title: "No nightly backup recorded yet", line: "The backup script writes one after its first run." };
}

export function Backups() {
  const allowed = useCanV2("export_data");
  const list = useBackups();
  const take = useCreateBackup();
  const remove = useDeleteBackup();
  const pin = useSetBackupPin();
  const [now] = React.useState(() => new Date());
  const [taking, setTaking] = React.useState(false);
  const [label, setLabel] = React.useState("");
  const [deleting, setDeleting] = React.useState<Backup | null>(null);
  const items = list.data?.items ?? [];
  const keep = list.data?.keep_days;
  const banner = list.data ? nightlyBanner(list.data.nightly, now) : null;

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="Backups"
        subtitle="Snapshots of the database you can download · automatic backups run every night at 02:00"
        actions={
          <LimitedButton cap="export_data" size="md" disabled={take.isPending} onClick={() => setTaking(true)}>
            {take.isPending ? "Taking a snapshot…" : "Take a snapshot now"}
          </LimitedButton>
        }
      />
      {banner ? (
        <DetailBanner tone={banner.tone} title={banner.title}>
          {banner.line}
        </DetailBanner>
      ) : null}
      <DcPanel>
        <PanelHead eyebrow="Snapshots" meta={keep ? `Kept ${keep} days` : list.data ? (list.data.is_offsite ? "Kept off this server" : "Kept on this server only") : undefined} />
        <ListHead grid={GRID} className="gap-3 border-t-0">
          <span>Snapshot</span>
          <span className="text-right">Size</span>
          <span>Expires</span>
          <span />
        </ListHead>
        {list.isError ? (
          <SectionError what="Backups" error={list.error} onRetry={() => void list.refetch()} retrying={list.isFetching} />
        ) : list.isPending ? (
          <SectionLoading rows={3} />
        ) : items.length === 0 ? (
          <ListEmpty>No snapshots yet. The nightly backup runs on its own.</ListEmpty>
        ) : (
          items.map((b) => {
            const expires = expiresLabel(b, keep);
            return (
              <ListRow key={b.name} grid={GRID} className="py-3">
                <PersonCell name={b.label || b.name} sub={takenLine(b) || null} avatar="none" />
                <span className="text-right">{sizeLabel(b.size_bytes)}</span>
                {b.pinned != null && allowed ? (
                  <button
                    type="button"
                    disabled={pin.isPending}
                    onClick={() => pin.mutate({ name: b.name, pinned: !b.pinned })}
                    title={b.pinned ? "Unpin: the nightly clean-up may remove it" : "Pin: keep it until you unpin it"}
                    aria-label={b.pinned ? `Kept (pinned). Unpin ${b.label || b.name}` : `Expires ${expires ?? "—"}. Pin ${b.label || b.name} to keep it`}
                    className="justify-self-start rounded-dc-xs text-left text-dc-text hover:underline focus-visible:outline-2 focus-visible:outline-dc-link"
                  >
                    {expires ?? "—"}
                  </button>
                ) : (
                  <span className="text-dc-text">{expires ?? "—"}</span>
                )}
                <span className="flex items-center gap-1.5">
                  {allowed ? (
                    <DcButton size="sm" href={backupDownloadUrl(b.name)}>
                      Download
                    </DcButton>
                  ) : null}
                  <LimitedButton cap="export_data" tone="ghost" onClick={() => setDeleting(b)}>
                    Delete…
                  </LimitedButton>
                </span>
              </ListRow>
            );
          })
        )}
      </DcPanel>
      <AdminConfirm
        open={taking}
        onOpenChange={(v) => {
          setTaking(v);
          if (!v) setLabel("");
        }}
        spec={{
          title: "Take a snapshot now?",
          body: "The whole database is copied. It can take a few minutes on a busy server.",
          confirmLabel: "Take snapshot",
          content: <AdminTextField label="What it’s for (optional)" value={label} onChange={setLabel} placeholder="Before plan price change" />,
          valid: label.length <= 80,
        }}
        onConfirm={() => take.mutateAsync(label.trim() || undefined)}
      />
      <AdminConfirm
        open={deleting != null}
        onOpenChange={(v) => (v ? undefined : setDeleting(null))}
        spec={{
          title: "Delete this snapshot?",
          body: deleting?.pinned ? `${deleting.label || deleting.name} is pinned. Unpin it first, then delete it.` : `${deleting?.label || deleting?.name || ""} is removed for good. Other snapshots stay.`,
          confirmLabel: "Delete",
          danger: true,
          typed: { label: "Type DELETE to confirm", value: "DELETE" },
        }}
        onConfirm={async () => {
          try {
            await remove.mutateAsync(deleting!.name);
          } catch (e) {
            if (e instanceof ApiError && e.status === 409) throw new Error("This snapshot is pinned, so it can’t be deleted. Unpin it first.");
            throw e;
          }
        }}
      />
    </div>
  );
}

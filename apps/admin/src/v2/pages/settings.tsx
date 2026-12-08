"use client";

/**
 * S4 Settings — Platform (709:11085) on GET /admin/settings: side sections
 * Platform / Sign-in & security / Email & WhatsApp / Money / Features /
 * Secrets & keys (the section in the URL); switches for on/off keys,
 * "Change" for limits (int, with the server's min/max) and words; "Back to
 * default" for a changed key; Recent changes. Owners edit; others read.
 *
 * Backend batch 3 keys (waits on deploy): New clubs need approval, Paid
 * events, Waitlists, Pushes to everyone per day.
 * O18 keys (batch 4 item 3, waits on deploy): `free_event_size` (0–100000,
 * 0 = off) and `refund_window_days` (1–365, default 30) are listed as "not
 * on this server yet" until the server sends them, then edit like any
 * limit. Batch 4 H's `admin_ticket_refunds` (default off: clubs refund their
 * own tickets) is an ordinary switch the server sends in its group.
 */

import * as React from "react";
import { useListParams } from "@moa/app-kit";
import { cn } from "@moa/ui";
import { DcButton, DcPanel, DcPanelHeader, DcSelect, DcSwitch, DcTag } from "@moa/dc";

import { shownValue, useResetSetting, useSettings, useUpdateSetting, type PlatformSetting } from "@/features/settings";
import { useAdminCrumbs } from "../shell/admin-shell";
import { AdminConfirm } from "../ui/confirm";
import { AdminTextField } from "../ui/field";
import { dayLabel } from "../ui/list-screen";
import { AdminPageHeader } from "../ui/page-header";
import { SectionError, SectionLoading } from "../ui/section";
import { ListEmpty } from "../ui/table";

/** Side sections; `groups` are the server's group names each one holds. */
export const SETTING_SECTIONS = [
  { key: "platform", label: "Platform", groups: ["Platform"] },
  { key: "security", label: "Sign-in & security", groups: ["Security"] },
  { key: "delivery", label: "Email & WhatsApp", groups: ["Delivery"] },
  { key: "money", label: "Money", groups: ["Money"] },
  { key: "features", label: "Features", groups: ["Features"] },
  { key: "secrets", label: "Secrets & keys", groups: [] },
] as const;
type SectionKey = (typeof SETTING_SECTIONS)[number]["key"];

/** O18 (batch 4 item 3): listed until an older server sends them. */
export const PENDING_KEYS = [
  { key: "free_event_size", label: "Free event size", help: "The most places a free-plan club may open per event (0 = no cap).", section: "platform" },
  { key: "refund_window_days", label: "Refund window", help: "How many days after an event a club may still refund.", section: "money" },
] as const;

/** Which section a server group falls in; unknown groups go to Platform (exported for tests). */
export function sectionOfGroup(group: string): SectionKey {
  return SETTING_SECTIONS.find((s) => (s.groups as readonly string[]).includes(group))?.key ?? "platform";
}

/** A typed limit, checked against the server's bounds; null when it can't be saved (exported for tests). */
export function parseLimit(text: string, min: number | null | undefined, max: number | null | undefined): number | null {
  if (!/^-?\d+$/.test(text.trim())) return null;
  const n = Number(text);
  if (min != null && n < min) return null;
  if (max != null && n > max) return null;
  return n;
}

function ChangeDialog({ setting, onClose, onSaved }: { setting: PlatformSetting; onClose: () => void; onSaved: () => void }) {
  const update = useUpdateSetting();
  const [text, setText] = React.useState(String(setting.value ?? ""));
  const isInt = setting.kind === "int";
  const n = isInt ? parseLimit(text, setting.min, setting.max) : null;
  const bounds = isInt && (setting.min != null || setting.max != null) ? `${setting.min ?? "…"} to ${setting.max ?? "…"}` : null;
  return (
    <AdminConfirm
      open
      onOpenChange={(v) => (v ? undefined : onClose())}
      spec={{
        title: `Change ${setting.label.toLowerCase()}`,
        body: setting.help || undefined,
        confirmLabel: "Save",
        content: <AdminTextField label={bounds ? `${setting.label} (${bounds})` : setting.label} value={text} onChange={setText} inputMode={isInt ? "numeric" : "text"} error={isInt && text && n == null ? `A whole number${bounds ? `, ${bounds}` : ""}` : null} />,
        valid: isInt ? n != null : text.length <= 300,
      }}
      onConfirm={() => update.mutateAsync({ key: setting.key, value: isInt ? n : text }).then(onSaved)}
    />
  );
}

function SettingRow({ setting, editable }: { setting: PlatformSetting; editable: boolean }) {
  const update = useUpdateSetting();
  const reset = useResetSetting();
  const [changing, setChanging] = React.useState(false);
  // MO1 "Row saved": the row flashes accent-soft once after a save (remounted by its key).
  const [savedAt, setSavedAt] = React.useState(0);
  const saved = { onSuccess: () => setSavedAt(Date.now()) };
  const busy = update.isPending || reset.isPending;
  const can = editable && !setting.env;
  return (
    <li key={savedAt} className={cn("flex flex-col gap-2 border-t border-dc-line px-5 py-3 first:border-t-0 sm:flex-row sm:items-center", savedAt > 0 && "dc-admin-saved")}>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="dc-small-medium text-dc-ink">
          {setting.label} {setting.overridden ? <DcTag tone="info" dot={false} className="ml-1 h-5">Changed</DcTag> : null}
        </p>
        {setting.help ? <p className="dc-caption text-dc-muted">{setting.help}</p> : null}
        {setting.updated_at ? <p className="dc-caption text-dc-muted">Last changed {dayLabel(setting.updated_at)}{setting.updated_by?.name ? ` by ${setting.updated_by.name}` : ""}</p> : null}
        {setting.env ? <p className="dc-caption text-dc-muted">Set on the server ({setting.env_name}); changes need a restart.</p> : null}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {setting.kind === "bool" ? (
          <DcSwitch label={setting.label} on={setting.value === true} disabled={!can || busy} onChange={(v) => update.mutate({ key: setting.key, value: v }, saved)} />
        ) : setting.kind === "choice" ? (
          <DcSelect label={setting.label} value={String(setting.value ?? "")} options={setting.choices.map((c) => ({ value: c, label: c }))} onChange={(v) => (can ? update.mutate({ key: setting.key, value: v }, saved) : undefined)} />
        ) : (
          <>
            <span className="dc-small dc-mono text-dc-ink">{shownValue(setting.value)}</span>
            {can ? (
              <DcButton size="sm" onClick={() => setChanging(true)}>
                Change
              </DcButton>
            ) : null}
          </>
        )}
        {can && setting.overridden ? (
          <DcButton size="sm" tone="ghost" disabled={busy} onClick={() => reset.mutate(setting.key, saved)}>
            Back to default
          </DcButton>
        ) : null}
      </div>
      {changing ? <ChangeDialog setting={setting} onClose={() => setChanging(false)} onSaved={() => setSavedAt(Date.now())} /> : null}
    </li>
  );
}

export function Settings() {
  const params = useListParams({ pageSize: 25 });
  const raw = params.param("section");
  const section: SectionKey = SETTING_SECTIONS.some((s) => s.key === raw) ? (raw as SectionKey) : "platform";
  const settings = useSettings();
  useAdminCrumbs([{ label: "System" }, { label: "Settings" }]);
  const data = settings.data;
  const rows = (data?.settings ?? []).filter((s) => sectionOfGroup(s.group) === section);
  const have = new Set((data?.settings ?? []).map((s) => s.key));
  const pending = PENDING_KEYS.filter((p) => p.section === section && !have.has(p.key));

  return (
    <div className="flex flex-col gap-5 p-6">
      <AdminPageHeader title="Settings" subtitle={data && !data.can_edit ? "Only an owner changes these." : "Switches and limits for the whole platform. Changes apply within a few seconds and are logged."} />
      <div className="flex flex-col items-start gap-4 lg:flex-row">
        <nav aria-label="Settings" className="flex w-full flex-row flex-wrap gap-1 lg:w-[220px] lg:shrink-0 lg:flex-col">
          {SETTING_SECTIONS.map((s) => (
            <button key={s.key} type="button" aria-current={s.key === section ? "page" : undefined} onClick={() => params.setParam("section", s.key === "platform" ? undefined : s.key)} className={cn("dc-small-medium rounded-dc-img px-3 py-2 text-left text-dc-text hover:bg-dc-sunken hover:text-dc-ink", s.key === section && "bg-dc-sunken text-dc-ink")}>
              {s.label}
            </button>
          ))}
        </nav>
        <div className="flex w-full min-w-0 flex-1 flex-col gap-4">
          <DcPanel>
            <DcPanelHeader eyebrow={SETTING_SECTIONS.find((s) => s.key === section)!.label} />
            {settings.isError ? (
              <SectionError what="Settings" error={settings.error} onRetry={() => void settings.refetch()} retrying={settings.isFetching} />
            ) : !data ? (
              <SectionLoading rows={4} />
            ) : section === "secrets" ? (
              data.secrets.length === 0 ? (
                <ListEmpty>No secrets reported.</ListEmpty>
              ) : (
                <ul>
                  {data.secrets.map((x) => (
                    <li key={x.name} className="flex items-center gap-3 border-t border-dc-line px-5 py-2.5 first:border-t-0">
                      <span className="dc-small-medium dc-mono min-w-0 flex-1 truncate text-dc-ink">{x.name}</span>
                      <span className="dc-caption text-dc-muted">{x.group}</span>
                      {!x.set ? <DcTag tone="neutral">Not set</DcTag> : x.healthy ? <DcTag tone="good">Works</DcTag> : <DcTag tone="bad">{x.problem || "Problem"}</DcTag>}
                    </li>
                  ))}
                </ul>
              )
            ) : rows.length === 0 && pending.length === 0 ? (
              <ListEmpty>Nothing to set here.</ListEmpty>
            ) : (
              <ul>
                {rows.map((s) => (
                  <SettingRow key={s.key} setting={s} editable={data.can_edit} />
                ))}
                {pending.map((p) => (
                  <li key={p.key} className="flex items-center gap-3 border-t border-dc-line px-5 py-3 first:border-t-0">
                    <div className="min-w-0 flex-1">
                      <p className="dc-small-medium text-dc-ink">{p.label}</p>
                      <p className="dc-caption text-dc-muted">{p.help}</p>
                    </div>
                    <DcTag tone="neutral">Not on this server yet</DcTag>
                  </li>
                ))}
              </ul>
            )}
          </DcPanel>
          <DcPanel>
            <DcPanelHeader eyebrow="Recent changes" />
            {!data ? (
              settings.isError ? null : <SectionLoading rows={2} />
            ) : data.history.length === 0 ? (
              <ListEmpty>No changes yet.</ListEmpty>
            ) : (
              <ul>
                {data.history.slice(0, 10).map((h, i) => (
                  <li key={i} className="dc-small border-t border-dc-line px-5 py-2 first:border-t-0">
                    <span className="text-dc-ink">{h.key}</span>
                    <span className="text-dc-muted">
                      {" "}
                      {shownValue(h.from)} → {shownValue(h.to)} · {h.actor ?? "someone"} · {dayLabel(h.at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </DcPanel>
        </div>
      </div>
    </div>
  );
}

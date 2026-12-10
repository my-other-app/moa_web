"use client";

/**
 * S4 Settings — Platform (709:11085) on GET /admin/settings: side sections
 * Platform / Sign-in & security / Email & WhatsApp / Money / Support desk /
 * Secrets & keys / What’s coming (the section in the URL). A section draws
 * its switches in one panel under its name and its limits (numbers, words)
 * in a "Limits" panel, each with Change; Recent changes (last 30 days) under
 * them. Owners edit; others read.
 *
 * Figma's words win for the keys it draws (FIGMA_COPY); other keys show the
 * server's label and help. Keys sit where Figma puts them (KEY_SECTION:
 * pushes a day and the refund window in Platform), the rest by their server
 * group. The maintenance banner is a line of text on the server: the switch
 * is on while there is a line; turning it on asks for the line.
 * O18: `refund_window_days` = days after an event a club may still refund,
 * so its value reads "Up to N days after the event" (Figma's sample: "Up to
 * 24 h before start", masked). Keys an older server doesn't send are listed
 * as "not on this server yet".
 */

import * as React from "react";
import { useListParams } from "@moa/app-kit";
import { cn } from "@moa/ui";
import { DcButton, DcPanel, DcSelect, DcSwitch, DcTag } from "@moa/dc";

import { shownValue, useResetSetting, useSettings, useUpdateSetting, type PlatformSetting, type SettingChange } from "@/features/settings";
import { useAdminCrumbs } from "../shell/admin-shell";
import { AdminConfirm } from "../ui/confirm";
import { PanelHead, RecordRow } from "../ui/detail";
import { AdminTextField } from "../ui/field";
import { shortDayLabel } from "../ui/list-screen";
import { AdminPageHeader } from "../ui/page-header";
import { SectionError, SectionLoading } from "../ui/section";
import { SideMenu } from "../ui/side-menu";
import { ListEmpty } from "../ui/table";

/** Side sections (Figma's order); `groups` are the server's group names each one holds. */
export const SETTING_SECTIONS = [
  { key: "platform", label: "Platform", groups: ["Platform"] },
  { key: "security", label: "Sign-in & security", groups: ["Security"] },
  { key: "delivery", label: "Email & WhatsApp", groups: ["Delivery"] },
  { key: "money", label: "Money", groups: ["Money"] },
  { key: "desk", label: "Support desk", groups: ["Support", "Desk"] },
  { key: "secrets", label: "Secrets & keys", groups: [] },
  { key: "coming", label: "What’s coming", groups: ["Features"] },
] as const;
type SectionKey = (typeof SETTING_SECTIONS)[number]["key"];

/** Where Figma draws a key, over its server group. */
const KEY_SECTION: Record<string, SectionKey> = {
  push_per_day: "platform",
  refund_window_days: "platform",
  admin_ticket_refunds: "money",
  payout_runs: "money",
  payout_hold_days: "money",
};

/** Figma's words for the keys it draws, and its order. */
const FIGMA_COPY: Record<string, { label: string; help?: string; unit?: (n: number) => string }> = {
  clubs_need_approval: { label: "New clubs need approval", help: "Off means clubs can publish straight away" },
  maintenance_banner: { label: "Show the maintenance banner", help: "Shown to every club and admin" },
  paid_events: { label: "Allow paid events", help: "Clubs on Starter and above" },
  waitlists: { label: "Guests can join waitlists", help: "When an event is full" },
  push_per_day: { label: "Pushes to everyone a day" },
  free_event_size: { label: "Free event size", unit: (n) => (n === 0 ? "No limit" : `${n.toLocaleString("en-IN")} guests`) },
  refund_window_days: { label: "Ticket refund window", unit: (n) => `Up to ${n} day${n === 1 ? "" : "s"} after the event` },
};
const ORDER = Object.keys(FIGMA_COPY);

/** O18 (batch 4 item 3): listed until an older server sends them. */
export const PENDING_KEYS = [
  { key: "free_event_size", label: "Free event size", help: "The most places a free-plan club may open per event (0 = no limit).", section: "platform" },
  { key: "refund_window_days", label: "Ticket refund window", help: "How many days after an event a club may still refund.", section: "platform" },
] as const;

/** Which section a server group falls in; unknown groups go to Platform (exported for tests). */
export function sectionOfGroup(group: string): SectionKey {
  return SETTING_SECTIONS.find((s) => (s.groups as readonly string[]).includes(group))?.key ?? "platform";
}

/** A setting's section: Figma's place for it, else its group's (exported for tests). */
export function sectionOf(s: Pick<PlatformSetting, "key" | "group">): SectionKey {
  return KEY_SECTION[s.key] ?? sectionOfGroup(s.group);
}

/** The maintenance banner is text on the server; Figma draws a switch. */
const isSwitch = (s: PlatformSetting) => s.kind === "bool" || s.key === "maintenance_banner";
const labelOf = (s: Pick<PlatformSetting, "key" | "label">) => FIGMA_COPY[s.key]?.label ?? s.label;

/** A limit's value as Figma writes it ("300 guests", "2") (exported for tests). */
export function limitValue(s: Pick<PlatformSetting, "key" | "value">): string {
  const unit = FIGMA_COPY[s.key]?.unit;
  return unit && typeof s.value === "number" ? unit(s.value) : typeof s.value === "number" ? s.value.toLocaleString("en-IN") : shownValue(s.value);
}

/** One Recent changes line: "“Allow paid events” turned on", "Free event size 200 → 300" (exported for tests). */
export function changeTitle(h: SettingChange, byKey: Map<string, PlatformSetting>): string {
  const key = h.key ?? "";
  const s = byKey.get(key);
  const label = s ? labelOf(s) : FIGMA_COPY[key]?.label ?? key;
  if (typeof h.to === "boolean") return `“${label}” turned ${h.to ? "on" : "off"}`;
  if (key === "maintenance_banner") return h.to ? `“${label}” turned on` : `“${label}” turned off`;
  const v = (x: unknown) => (typeof x === "number" ? x.toLocaleString("en-IN") : shownValue(x));
  return `${label} ${v(h.from)} → ${v(h.to)}`;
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
  const [text, setText] = React.useState(setting.key === "maintenance_banner" ? "" : String(setting.value ?? ""));
  const isInt = setting.kind === "int";
  const n = isInt ? parseLimit(text, setting.min, setting.max) : null;
  const bounds = isInt && (setting.min != null || setting.max != null) ? `${setting.min ?? "…"} to ${setting.max ?? "…"}` : null;
  const banner = setting.key === "maintenance_banner";
  return (
    <AdminConfirm
      open
      onOpenChange={(v) => (v ? undefined : onClose())}
      spec={{
        title: banner ? "Show the maintenance banner" : `Change ${labelOf(setting).toLowerCase()}`,
        body: banner ? "Write the line every club and admin sees across the top." : setting.help || undefined,
        confirmLabel: banner ? "Show it" : "Save",
        content: <AdminTextField label={banner ? "The line" : bounds ? `${labelOf(setting)} (${bounds})` : labelOf(setting)} value={text} onChange={setText} inputMode={isInt ? "numeric" : "text"} error={isInt && text && n == null ? `A whole number${bounds ? `, ${bounds}` : ""}` : null} />,
        valid: isInt ? n != null : banner ? text.trim().length > 0 && text.length <= 300 : text.length <= 300,
      }}
      onConfirm={() => update.mutateAsync({ key: setting.key, value: isInt ? n : text.trim() }).then(onSaved)}
    />
  );
}

/** The saved-row flash (MO1) and the server's own lines under a row. */
function useSaved() {
  const [savedAt, setSavedAt] = React.useState(0);
  return { savedAt, flash: () => setSavedAt(Date.now()), cls: savedAt > 0 ? "dc-admin-saved" : undefined };
}

function ServerLines({ setting }: { setting: PlatformSetting }) {
  return setting.env ? <p className="dc-caption text-dc-muted">Set on the server ({setting.env_name}); changes need a restart.</p> : null;
}

/** Figma "row" with a Switch: name + help, the switch at the right (61 tall). */
function SwitchRow({ setting, editable }: { setting: PlatformSetting; editable: boolean }) {
  const update = useUpdateSetting();
  const reset = useResetSetting();
  const saved = useSaved();
  const [asking, setAsking] = React.useState(false);
  const can = editable && !setting.env;
  const busy = update.isPending || reset.isPending;
  const banner = setting.key === "maintenance_banner";
  const on = banner ? typeof setting.value === "string" && setting.value.trim() !== "" : setting.value === true;
  const help = FIGMA_COPY[setting.key]?.help ?? setting.help;
  const flip = (v: boolean) => {
    if (banner && v) return setAsking(true);
    update.mutate({ key: setting.key, value: banner ? "" : v }, { onSuccess: saved.flash });
  };
  return (
    <div key={saved.savedAt} className={cn("flex min-h-[61px] items-center gap-3 border-t border-dc-line px-5 py-3", saved.cls)}>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="dc-small-medium text-dc-ink">{labelOf(setting)}</p>
        {help ? <p className="dc-caption text-dc-muted">{banner && on ? `“${setting.value as string}”` : help}</p> : null}
        <ServerLines setting={setting} />
      </div>
      {setting.kind === "choice" ? (
        <DcSelect label={labelOf(setting)} value={String(setting.value ?? "")} options={setting.choices.map((c) => ({ value: c, label: c }))} onChange={(v) => (can ? update.mutate({ key: setting.key, value: v }, { onSuccess: saved.flash }) : undefined)} />
      ) : (
        <DcSwitch label={labelOf(setting)} on={on} disabled={!can || busy} onChange={flip} />
      )}
      {can && setting.overridden && !FIGMA_COPY[setting.key] ? (
        <DcButton size="sm" tone="ghost" disabled={busy} onClick={() => reset.mutate(setting.key, { onSuccess: saved.flash })}>
          Back to default
        </DcButton>
      ) : null}
      {asking ? <ChangeDialog setting={setting} onClose={() => setAsking(false)} onSaved={saved.flash} /> : null}
    </div>
  );
}

/** Figma "Metric Row" + Change (57 tall): the name in --dc-text, the value in ink, Change. */
function LimitRow({ setting, editable }: { setting: PlatformSetting; editable: boolean }) {
  const reset = useResetSetting();
  const saved = useSaved();
  const [changing, setChanging] = React.useState(false);
  const can = editable && !setting.env;
  return (
    <div key={saved.savedAt} className={cn("flex min-h-[57px] items-center gap-3 border-t border-dc-line px-5 py-3", saved.cls)}>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-3">
          <span className="dc-body min-w-0 flex-1 text-dc-text">{labelOf(setting)}</span>
          <span className="dc-body-medium shrink-0 text-dc-ink">{limitValue(setting)}</span>
        </div>
        <ServerLines setting={setting} />
      </div>
      {can ? (
        <DcButton size="sm" tone="ghost" onClick={() => setChanging(true)}>
          Change
        </DcButton>
      ) : null}
      {can && setting.overridden && !FIGMA_COPY[setting.key] ? (
        <DcButton size="sm" tone="ghost" disabled={reset.isPending} onClick={() => reset.mutate(setting.key, { onSuccess: saved.flash })}>
          Back to default
        </DcButton>
      ) : null}
      {changing ? <ChangeDialog setting={setting} onClose={() => setChanging(false)} onSaved={saved.flash} /> : null}
    </div>
  );
}

function PendingRow({ label, help }: { label: string; help: string }) {
  return (
    <RecordRow title={label} line={help}>
      <DcTag tone="neutral">Not on this server yet</DcTag>
    </RecordRow>
  );
}

const byFigma = (a: PlatformSetting, b: PlatformSetting) => {
  const i = ORDER.indexOf(a.key), j = ORDER.indexOf(b.key);
  return (i < 0 ? 99 : i) - (j < 0 ? 99 : j);
};

const DAY_MS = 86_400_000;

export function Settings() {
  const params = useListParams({ pageSize: 25 });
  const raw = params.param("section");
  const section: SectionKey = SETTING_SECTIONS.some((s) => s.key === raw) ? (raw as SectionKey) : "platform";
  const settings = useSettings();
  useAdminCrumbs([{ label: "System" }, { label: "Settings" }]);
  const [now] = React.useState(() => Date.now());
  const data = settings.data;
  const all = data?.settings ?? [];
  const mine = all.filter((s) => sectionOf(s) === section).sort(byFigma);
  const switches = mine.filter(isSwitch);
  const limits = mine.filter((s) => !isSwitch(s));
  const have = new Set(all.map((s) => s.key));
  const pending = PENDING_KEYS.filter((p) => p.section === section && !have.has(p.key));
  const byKey = new Map(all.map((s) => [s.key, s]));
  const recent = (data?.history ?? []).filter((h) => !h.at || now - new Date(h.at).getTime() <= 30 * DAY_MS);
  const label = SETTING_SECTIONS.find((s) => s.key === section)!.label;
  const loading = !data ? (settings.isError ? <SectionError what="Settings" error={settings.error} onRetry={() => void settings.refetch()} retrying={settings.isFetching} /> : <SectionLoading rows={4} />) : null;

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader title="Settings" subtitle="Platform-wide switches · owners change, everyone else can read · every change is logged" />
      <div className="flex flex-col items-start gap-4 lg:flex-row">
        <SideMenu label="Settings" items={SETTING_SECTIONS} value={section} onPick={(k) => params.setParam("section", k === "platform" ? undefined : k)} />
        <div className="flex w-full min-w-0 flex-1 flex-col gap-4">
          {section === "secrets" ? (
            <DcPanel>
              <PanelHead eyebrow={label} />
              {loading ??
                (data!.secrets.length === 0 ? (
                  <ListEmpty>No secrets reported.</ListEmpty>
                ) : (
                  data!.secrets.map((x) => (
                    <RecordRow key={x.name} title={<span className="dc-mono">{x.name}</span>} line={x.group}>
                      {!x.set ? <DcTag tone="neutral">Not set</DcTag> : x.healthy ? <DcTag tone="good">Works</DcTag> : <DcTag tone="bad">{x.problem || "Problem"}</DcTag>}
                    </RecordRow>
                  ))
                ))}
            </DcPanel>
          ) : section === "desk" && data && switches.length + limits.length === 0 ? (
            <DcPanel>
              <PanelHead eyebrow={label} />
              <RecordRow title="Teams, rules, saved replies and help answers" line="They live with the team’s other tools, under Sales" href="/v2/team-settings">
                <DcButton size="sm" href="/v2/team-settings">
                  Open team settings
                </DcButton>
              </RecordRow>
            </DcPanel>
          ) : (
            <>
              {loading || switches.length > 0 || limits.length + pending.length === 0 ? (
                <DcPanel>
                  <PanelHead eyebrow={label} />
                  {loading ?? (switches.length === 0 ? <ListEmpty>Nothing to switch here.</ListEmpty> : switches.map((s) => <SwitchRow key={s.key} setting={s} editable={data!.can_edit} />))}
                </DcPanel>
              ) : null}
              {data && limits.length + pending.length > 0 ? (
                <DcPanel>
                  <PanelHead eyebrow="Limits" />
                  {limits.map((s) => (
                    <LimitRow key={s.key} setting={s} editable={data.can_edit} />
                  ))}
                  {pending.map((p) => (
                    <PendingRow key={p.key} label={p.label} help={p.help} />
                  ))}
                </DcPanel>
              ) : null}
            </>
          )}
          <DcPanel>
            <PanelHead eyebrow="Recent changes" meta="Last 30 days" />
            {!data ? (
              settings.isError ? null : <SectionLoading rows={2} />
            ) : recent.length === 0 ? (
              <ListEmpty>No changes in the last 30 days.</ListEmpty>
            ) : (
              recent.slice(0, 10).map((h, i) => <RecordRow key={i} title={changeTitle(h, byKey)} line={[h.actor ?? "Someone", shortDayLabel(h.at), h.note ? `“${h.note}”` : null].filter(Boolean).join(" · ")} />)
            )}
          </DcPanel>
        </div>
      </div>
    </div>
  );
}

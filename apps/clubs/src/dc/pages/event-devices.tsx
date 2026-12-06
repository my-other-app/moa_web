"use client";

/**
 * Event day › Devices (Figma F18.1, F18.2, F18.4).
 *
 * The paired devices of the day (self check-in kiosks and print stations)
 * beside the door phones (volunteers on gate links):
 * - before (F18.1): what's ready for the day, pair a device, a new link or
 *   unpair for each;
 * - live (F18.2): online now, kiosk check-ins, cards printed, every device
 *   with problems first;
 * - after (F18.4): before you pack up: unpair what's still paired, what the
 *   print stations printed.
 *
 * On the kiosk-devices API, the door team and the event summary. Not in the
 * product (PARITY G93–G94): programme screens paired with a code (F18.1,
 * F18.3), a phone's battery and its check-ins waiting to sync (F18.2).
 */

import * as React from "react";
import { CopyIcon, MoreHorizontalIcon, PlusIcon } from "lucide-react";
import type { EventSummary } from "@moa/app-kit";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  cn,
  toast,
} from "@moa/ui";

import { useAccess } from "@/features/access";
import { isEntrance, useTeam, type Team } from "@/features/doors";
import { useKiosks, usePairKiosk, useRotateKiosk, useUnpairKiosk, type KioskDevice, type PairedKiosk } from "@/features/kiosk";
import type { EventDetail } from "@/features/events";

import { DcEventHeader, stageOf, useDcEvent, type StageKey } from "../event/event-frame";
import { V2 } from "../shell/nav";
import { useDcPage } from "../shell/dc-shell";
import { DcSegmented } from "../ui/controls";
import { dcInput } from "../ui/form";
import { DcButton, DcKpiCard, DcPanel, DcPanelHeader, DcSelect, DcTag, type TagTone } from "../ui/primitives";
import { DcErrorState, DcSkeletonPage } from "../ui/states";
import { useIsClient } from "../ui/use-client";

const n = (v: number) => v.toLocaleString("en-IN");
const OVERLAY = "dc border-dc-line bg-dc-bg text-dc-ink";
const ROLE: Record<KioskDevice["role"], { kind: string; does: string }> = {
  kiosk: { kind: "Kiosk", does: "Self check-in" },
  printer: { kind: "Print station", does: "ID cards" },
};

function clock(tz: string) {
  const f = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: tz });
  return (v: string | number) => f.format(new Date(v));
}

/** Where a device stands, worst first. */
function statusOf(d: KioskDevice, now: number, time: (v: string) => string, before = false): { tone: TagTone; word: string; rank: number } {
  if (d.revoked_at || !d.active) return { tone: "neutral", word: "Unpaired", rank: 4 };
  if (new Date(d.expires_at).getTime() < now) return { tone: "bad", word: "Link expired", rank: 0 };
  if (d.online) return { tone: "good", word: before ? "Connected" : "Online", rank: 3 };
  // Before the day a device that has opened its link has been tried; that's what matters then.
  if (before && d.last_seen_at) return { tone: "good", word: `Tested ${time(d.last_seen_at)}`, rank: 3 };
  if (d.last_seen_at) return { tone: "warn", word: `Offline · seen ${time(d.last_seen_at)}`, rank: 1 };
  return { tone: "warn", word: "Not connected", rank: 2 };
}

export function DcEventDevices({ eventId }: { eventId: number }) {
  const { detail, summary } = useDcEvent(eventId);
  const client = useIsClient();
  const [now] = React.useState(() => Date.now());
  const d = detail.data;
  useDcPage({
    crumbs: [{ label: "Events", href: `${V2}/events` }, { label: d?.name ?? "Event", href: `${V2}/events/${eventId}` }, { label: "Devices" }],
    eventId,
  });
  if (detail.isError) return <DcErrorState onRetry={() => detail.refetch()} />;
  if (!d || !client) return <DcSkeletonPage />;
  const stage = stageOf(d, summary.data);
  return (
    <div className="flex flex-col gap-5">
      <DcEventHeader detail={d} summary={summary.data} stage={stage} now={now} />
      <Body detail={d} summary={summary.data} stage={stage} now={now} />
    </div>
  );
}

function Body({ detail: d, summary: s, stage, now }: { detail: EventDetail; summary: EventSummary | undefined; stage: StageKey; now: number }) {
  const devices = useKiosks(d.id);
  const team = useTeam(d.id);
  const { can } = useAccess();
  const edit = Boolean(can.edit_events);
  const [pairing, setPairing] = React.useState(false);
  const [paired, setPaired] = React.useState<PairedKiosk | null>(null);
  if (devices.isError) return <DcErrorState onRetry={() => devices.refetch()} />;
  if (!devices.data || !team.data) return <div className="h-64 animate-pulse rounded-dc-xl bg-dc-sunken" />;
  const tz = s?.timezone ?? "Asia/Kolkata";
  const time = clock(tz);
  const all = devices.data;
  const active = all.filter((x) => x.active && !x.revoked_at);
  const after = stage === "closed" || stage === "cancelled";
  const onPaired = (p: PairedKiosk) => (setPairing(false), setPaired(p));
  return (
    <div className="flex flex-col gap-5">
      {after ? (
        <PackUp eventId={d.id} active={active} s={s} edit={edit} />
      ) : stage === "live" ? (
        <Live eventId={d.id} devices={active} team={team.data} s={s} now={now} time={time} edit={edit} onPair={() => setPairing(true)} onPaired={setPaired} />
      ) : (
        <Ready eventId={d.id} devices={active} team={team.data} now={now} time={time} edit={edit} onPair={() => setPairing(true)} onPaired={setPaired} />
      )}
      {pairing ? <PairDevice eventId={d.id} team={team.data} onClose={() => setPairing(false)} onPaired={onPaired} /> : null}
      {paired ? <PairedLink paired={paired} time={time} onClose={() => setPaired(null)} /> : null}
    </div>
  );
}

function Title({ title, subtitle, action }: { title: string; subtitle: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-1">
        <h2 className="dc-title-l text-dc-ink">{title}</h2>
        <p className="dc-small text-dc-text">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}

/** The volunteers' phones: not paired devices, but the door's first device. */
function doorPhones(team: Team) {
  const links = team.doors.filter((x) => x.active && x.link && !x.link.expired).length;
  const scanners = team.volunteers.filter((v) => v.is_approved && v.can_check_in).length;
  const entrances = team.doors.filter((x) => x.active && isEntrance(x)).length;
  return { links, scanners, entrances };
}

/* ── Before (F18.1) ───────────────────────────────────────────────────── */

type RowProps = { eventId: number; devices: KioskDevice[]; team: Team; now: number; time: (v: string) => string; edit: boolean; onPair: () => void; onPaired: (p: PairedKiosk) => void };

function Ready({ eventId, devices, team, now, time, edit, onPair, onPaired }: RowProps) {
  const phones = doorPhones(team);
  const ready = devices.filter((x) => statusOf(x, now, time, true).rank >= 3).length + (phones.links ? 1 : 0);
  const total = devices.length + 1;
  return (
    <>
      <Title
        title="Devices"
        subtitle="Door phones, self check-in kiosks and print stations for the day"
        action={
          edit ? (
            <DcButton tone="accent" icon={PlusIcon} onClick={onPair}>
              Pair a device
            </DcButton>
          ) : undefined
        }
      />
      <DcPanel className="overflow-hidden">
        <DcPanelHeader eyebrow="Ready for the day" meta={`${n(ready)} of ${n(total)} ready`} />
        <div className="dc-eyebrow hidden grid-cols-[minmax(0,1.6fr)_120px_minmax(0,1fr)_170px_32px] gap-x-3 border-b border-dc-line bg-dc-sunken px-5 py-2.5 text-dc-muted md:grid">
          <span>Device</span>
          <span>Kind</span>
          <span>Shows / does</span>
          <span />
          <span />
        </div>
        <ul className="divide-y divide-dc-line">
          <li className={ROW}>
            <Name title="Door phones" sub={`Volunteers open their door’s gate link · ${n(phones.scanners)} can scan`} />
            <span className={KIND}>Phones</span>
            <span className={DOES}>Check-in, hand-outs</span>
            <span className={TAG}>
              <DcTag tone={phones.links ? "info" : "warn"}>{phones.links ? `${n(phones.links)} gate ${phones.links === 1 ? "link" : "links"} ready` : "No gate links"}</DcTag>
            </span>
            <span />
          </li>
          {devices.map((x) => (
            <DeviceRow key={x.id} eventId={eventId} device={x} now={now} time={time} edit={edit} onPaired={onPaired} before sub={x.role === "printer" ? "Laptop + card printer" : "Tablet"} />
          ))}
        </ul>
        {!devices.length ? <p className="dc-small border-t border-dc-line px-5 py-4 text-dc-muted">No kiosks or print stations yet. Pair a tablet for self check-in, or a laptop with a card printer.</p> : null}
      </DcPanel>
      <div className="rounded-dc-lg border border-dc-info-line bg-dc-link-soft px-4 py-3">
        <p className="dc-body-medium text-dc-ink">Pair a device in a minute</p>
        <p className="dc-small text-dc-text">Pair it here, then open the link on the tablet or laptop. It stays signed in for the shift and never needs a password.</p>
      </div>
    </>
  );
}

const ROW = "grid grid-cols-[minmax(0,1fr)_32px] items-center gap-x-3 gap-y-1.5 px-5 py-3.5 md:grid-cols-[minmax(0,1.6fr)_120px_minmax(0,1fr)_170px_32px]";
const KIND = "dc-small text-dc-text max-md:hidden";
const DOES = "dc-small text-dc-text max-md:col-start-1 max-md:row-start-2";
const TAG = "max-md:col-start-1 max-md:row-start-3 md:justify-self-end";

function Name({ title, sub }: { title: string; sub: string }) {
  return (
    <span className="flex min-w-0 flex-col">
      <span className="dc-body-medium truncate text-dc-ink">{title}</span>
      <span className="dc-small truncate text-dc-muted">{sub}</span>
    </span>
  );
}

function DeviceRow({ eventId, device: x, now, time, edit, sub, onPaired, before }: { eventId: number; device: KioskDevice; now: number; time: (v: string) => string; edit: boolean; sub: string; onPaired: (p: PairedKiosk) => void; before?: boolean }) {
  const st = statusOf(x, now, time, before);
  const rotate = useRotateKiosk(eventId);
  const unpair = useUnpairKiosk(eventId);
  return (
    <li className={cn(ROW, st.rank <= 1 && "bg-dc-warn-bg/50")}>
      <Name title={x.name} sub={sub} />
      <span className={KIND}>{ROLE[x.role].kind}</span>
      <span className={DOES}>
        {ROLE[x.role].does}
        {x.door_label ? ` · ${x.door_label}` : ""}
      </span>
      <span className={TAG}>
        <DcTag tone={st.tone}>{st.word}</DcTag>
      </span>
      {edit ? (
        <Menu
          label={x.name}
          items={[
            { label: "New pairing link", onSelect: () => rotate.mutate({ deviceId: x.id }, { onSuccess: onPaired }) },
            { label: "Unpair", onSelect: () => unpair.mutate(x.id) },
          ]}
        />
      ) : (
        <span />
      )}
    </li>
  );
}

/* ── Live (F18.2) ─────────────────────────────────────────────────────── */

function Live({ eventId, devices, team, s, now, time, edit, onPair, onPaired }: RowProps & { s: EventSummary | undefined }) {
  const online = devices.filter((x) => x.online).length;
  const offline = devices.filter((x) => statusOf(x, now, time).rank <= 2).length;
  const phones = doorPhones(team);
  const scanning = team.volunteers.filter((v) => v.check_ins > 0).length;
  const kiosk = s?.analytics.via.filter((v) => v.via === "kiosk").reduce((t, v) => t + v.admits, 0) ?? 0;
  const printed = s?.analytics.cards.printed ?? 0;
  const sorted = [...devices].sort((a, b) => statusOf(a, now, time).rank - statusOf(b, now, time).rank);
  return (
    <>
      <Title
        title="Devices"
        subtitle={`${n(devices.length)} paired ${devices.length === 1 ? "device" : "devices"}${offline ? ` · ${n(offline)} offline` : " · all online"} · ${n(scanning)} door ${scanning === 1 ? "phone" : "phones"} scanning`}
        action={edit ? <DcButton icon={PlusIcon} onClick={onPair}>Pair a device</DcButton> : undefined}
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <DcKpiCard compact label="Online" value={`${n(online)} of ${n(devices.length)}`} caption="Checked every 30 s" />
        <DcKpiCard compact label="Kiosk check-ins" value={n(kiosk)} caption={`${n(phones.links)} door ${phones.links === 1 ? "link" : "links"} in use too`} />
        <DcKpiCard compact label="Cards printed" value={n(printed)} caption={s?.analytics.cards.failed ? `${n(s.analytics.cards.failed)} didn’t print` : "none failed"} href={`${V2}/events/${eventId}/day/cards`} />
      </div>
      <DcPanel className="overflow-hidden">
        <DcPanelHeader eyebrow="All devices" meta="problems first" />
        {sorted.length ? (
          <ul className="divide-y divide-dc-line">
            {sorted.map((x) => (
              <DeviceRow key={x.id} eventId={eventId} device={x} now={now} time={time} edit={edit} onPaired={onPaired} sub={x.last_seen_at ? `${ROLE[x.role].kind} · last seen ${time(x.last_seen_at)}` : ROLE[x.role].kind} />
            ))}
          </ul>
        ) : (
          <p className="dc-small px-5 py-6 text-dc-muted">No kiosks or print stations are paired. Door phones scan from their gate links.</p>
        )}
      </DcPanel>
      <div className="rounded-dc-lg border border-dc-info-line bg-dc-link-soft px-4 py-3">
        <p className="dc-body-medium text-dc-ink">Offline door phones keep scanning</p>
        <p className="dc-small text-dc-text">A phone that loses Wi-Fi checks people in from its own copy of the list and sends them when it’s back.</p>
      </div>
    </>
  );
}

/* ── After (F18.4) ────────────────────────────────────────────────────── */

function PackUp({ eventId, active, s, edit }: { eventId: number; active: KioskDevice[]; s: EventSummary | undefined; edit: boolean }) {
  const unpair = useUnpairKiosk(eventId);
  const [busy, setBusy] = React.useState(false);
  const printers = active.filter((x) => x.role === "printer");
  const printed = s?.analytics.cards.printed ?? 0;
  const unpairAll = async () => {
    setBusy(true);
    try {
      for (const x of active) await unpair.mutateAsync(x.id);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <Title title="Devices" subtitle={active.length ? `${n(active.length)} ${active.length === 1 ? "device is" : "devices are"} still paired` : "Every device is unpaired"} />
      <DcPanel className="overflow-hidden">
        <DcPanelHeader eyebrow="Before you pack up" />
        <ul className="divide-y divide-dc-line">
          <li className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
            <Name title="Unpair the devices" sub="So kiosks and print stations stop showing this event" />
            {active.length ? (
              edit ? (
                <DcButton size="sm" disabled={busy} onClick={() => void unpairAll()}>
                  {busy ? "Unpairing…" : `Unpair ${n(active.length)}`}
                </DcButton>
              ) : (
                <DcTag tone="neutral" dot={false}>
                  To do
                </DcTag>
              )
            ) : (
              <DcTag tone="good">Done</DcTag>
            )}
          </li>
          <li className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
            <Name title="Print stations" sub={printed ? `${n(printed)} cards printed${printers.length ? ` · ${n(printers.length)} still paired` : ""}` : "Nothing was printed"} />
            <DcTag tone={printers.length ? "neutral" : "good"} dot={!printers.length}>
              {printers.length ? "To do" : "Done"}
            </DcTag>
          </li>
        </ul>
      </DcPanel>
    </>
  );
}

/* ── Pairing ──────────────────────────────────────────────────────────── */

function PairDevice({ eventId, team, onClose, onPaired }: { eventId: number; team: Team; onClose: () => void; onPaired: (p: PairedKiosk) => void }) {
  const pair = usePairKiosk(eventId);
  const [name, setName] = React.useState("");
  const [role, setRole] = React.useState<"kiosk" | "printer">("kiosk");
  const [door, setDoor] = React.useState<string>("");
  const doors = [{ value: "", label: "Any door" }, ...team.doors.filter((x) => x.active && isEntrance(x)).map((x) => ({ value: x.id, label: x.name }))];
  return (
    <Dialog open onOpenChange={(o) => !o && !pair.isPending && onClose()}>
      <DialogContent className={cn(OVERLAY, "sm:max-w-[460px]")}>
        <DialogHeader>
          <DialogTitle>Pair a device</DialogTitle>
          <DialogDescription>{role === "kiosk" ? "A tablet guests check themselves in on." : "A laptop beside a card printer: it prints ID cards as people come in."}</DialogDescription>
        </DialogHeader>
        <DcSegmented
          label="What it is"
          options={[
            { value: "kiosk", label: "Self check-in kiosk" },
            { value: "printer", label: "Print station" },
          ]}
          value={role}
          onChange={setRole}
        />
        <label className="flex flex-col gap-1.5">
          <span className="dc-small-medium text-dc-ink">Name</span>
          <input className={dcInput} value={name} maxLength={60} placeholder={role === "kiosk" ? "Foyer kiosk" : "Registration desk 1"} onChange={(e) => setName(e.target.value)} autoFocus />
        </label>
        <div className="flex items-center justify-between gap-3">
          <span className="dc-small-medium text-dc-ink">{role === "kiosk" ? "Stands at" : "Prints for"}</span>
          <DcSelect label="Door" value={door} options={doors} onChange={(v) => setDoor(String(v))} />
        </div>
        {pair.isError ? <p className="dc-small text-dc-bad-ink">{pair.error instanceof Error ? pair.error.message : "It wasn’t paired."}</p> : null}
        <DialogFooter>
          <DcButton tone="ghost" onClick={onClose} disabled={pair.isPending}>
            Cancel
          </DcButton>
          <DcButton tone="accent" disabled={!name.trim() || pair.isPending} onClick={() => pair.mutate({ name: name.trim(), role, door_id: door || null }, { onSuccess: onPaired })}>
            {pair.isPending ? "Pairing…" : "Pair"}
          </DcButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PairedLink({ paired, time, onClose }: { paired: PairedKiosk; time: (v: string) => string; onClose: () => void }) {
  const copy = () => void navigator.clipboard?.writeText(paired.url).then(() => toast.success("Link copied"));
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className={cn(OVERLAY, "sm:max-w-[480px]")}>
        <DialogHeader>
          <DialogTitle>Open this on “{paired.device.name}”</DialogTitle>
          <DialogDescription>Shown once. It works until {time(paired.device.expires_at)}; make a new one from the device’s ··· menu.</DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-2">
          <input readOnly value={paired.url} className={cn(dcInput, "dc-mono min-w-0 flex-1")} onFocus={(e) => e.currentTarget.select()} />
          <DcButton icon={CopyIcon} onClick={copy}>
            Copy
          </DcButton>
        </div>
        <DialogFooter>
          <DcButton tone="accent" onClick={onClose}>
            Done
          </DcButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Menu({ label, items }: { label: string; items: { label: string; onSelect: () => void }[] }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-label={`More for ${label}`} className="grid size-8 place-items-center justify-self-end rounded-dc-img text-dc-text hover:bg-dc-sunken hover:text-dc-ink max-md:col-start-2 max-md:row-start-1">
          <MoreHorizontalIcon className="size-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[180px]">
        {items.map((it) => (
          <DropdownMenuItem key={it.label} onSelect={it.onSelect}>
            {it.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

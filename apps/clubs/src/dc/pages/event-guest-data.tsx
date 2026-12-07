"use client";

/**
 * Closeout › Guest data (Figma F9.7).
 *
 * What happens to guests' details once the event is over, from the event's
 * retention settings: keep the contacts for the club (copied out as the list
 * is cleared), when the list is cleared (or kept until cleared by hand), clear
 * it now (type the slug), and the guest list as CSV.
 *
 * Not in the product (PARITY G119–G121): keeping only the guests who ticked
 * "Keep me posted" (every guest's contact is kept), a time limit on kept
 * contacts ("For 12 months"), and emails being removed (they belong to the
 * guests' accounts and stay; phones, answers and logs go).
 */

import * as React from "react";
import { DownloadIcon } from "lucide-react";
import { cn, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, toast } from "@moa/ui";

import { useAccess } from "@/features/access";
import { PREVIEW_LABEL, useCloseoutSettings, useRetention, useRunRetention, useUpdateCloseoutSettings, type CloseoutSettings, type RetentionStatus } from "@/features/closeout";
import { useEventStance } from "@/features/cohosts/queries";
import { exportUrl } from "@/features/registrations";
import { toastError } from "@/features/plan/errors";

import { dayLabel } from "../event/event-frame";
import { DcChoiceCard, DcField, DcSwitch, dcInput } from "../ui/form";
import { DcButton, DcPanel, DcPanelHeader } from "../ui/primitives";
import { DcErrorState, DcSkeletonPage } from "../ui/states";
import { CloseoutFrame, CloseoutTitle, DANGER, Note, OVERLAY, n, plural } from "./closeout-frame";

export function DcEventGuestData({ eventId }: { eventId: number }) {
  return (
    <CloseoutFrame eventId={eventId} crumb="Guest data">
      {({ detail, summary }) => <Body eventId={detail.id} slug={detail.slug ?? ""} registered={summary?.registered ?? null} />}
    </CloseoutFrame>
  );
}

/** "30 days", "6 hours": the delay after the end, as the settings hold it in hours. */
export function delayLabel(hours: number) {
  return hours % 24 === 0 ? `${n(hours / 24)} ${plural(hours / 24, "day")}` : `${n(hours)} ${plural(hours, "hour")}`;
}

function Body({ eventId, slug, registered }: { eventId: number; slug: string; registered: number | null }) {
  const settings = useCloseoutSettings(eventId);
  const retention = useRetention(eventId);
  const update = useUpdateCloseoutSettings(eventId);
  const { can } = useAccess();
  // A co-hosted event: clearing the guests' data is the host's call.
  const hostOnly = useEventStance(eventId).reason("retention");
  const [dialog, setDialog] = React.useState<"date" | "clear" | null>(null);
  const s = settings.data;
  const r = retention.data;
  if (settings.isError || retention.isError) return <DcErrorState onRetry={() => (settings.refetch(), retention.refetch())} />;
  if (!s || !r) return <DcSkeletonPage />;
  const cleared = r.state === "deleted";
  const keep = s.keep_contacts;
  const guests = registered ?? r.preview.registrations ?? null;
  const keepCount = cleared ? r.contacts_kept : guests;
  const toggleKeep = (v: boolean) => update.mutate({ keep_contacts: v }, { onSuccess: () => toast.success(v ? "Contacts will be kept for the club" : "Contacts won’t be kept") });
  const removed = Object.entries(r.preview).filter(([k, v]) => k !== "registrations" && k !== "contacts_archived" && v > 0);

  return (
    <>
      <CloseoutTitle
        title="Guest data"
        subtitle={r.ended ? "What happens to guests’ details now the event is over" : "What happens to guests’ details once the event is over"}
        actions={
          can.exports ? (
            <DcButton icon={DownloadIcon} href={exportUrl(eventId, {})}>
              Download CSV
            </DcButton>
          ) : null
        }
      />
      {r.state === "failed" ? <Note tone="warn" title="The last clear-up didn’t finish" body={`${r.last_error ?? "Something went wrong."} Nothing was removed.`} /> : null}
      {r.refusal === "NOT_ENDED" && !cleared ? <Note tone="plain" title="Waiting for the event to end" body={`The clear-up looked and found the event still on. It tries again after ${dayLabel(r.ends_at)}.`} /> : null}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-4">
          <DcPanel className="overflow-hidden">
            <DcPanelHeader eyebrow="Keep contacts for the club" meta={cleared ? `${n(r.contacts_kept)} kept` : keep ? "On" : "Off until you choose"} />
            <div className="flex flex-col gap-3.5 p-5">
              <div className="flex items-start justify-between gap-4">
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="dc-small-medium text-dc-ink">
                    {cleared ? `${n(r.contacts_kept)} ${plural(r.contacts_kept, "contact")} kept` : guests != null ? `Keep all ${n(guests)} ${plural(guests, "guest")}` : "Keep every guest"}
                  </span>
                  <span className="dc-caption text-dc-text">
                    {cleared
                      ? "Copied out for the club when this event’s guest list was cleared."
                      : "Copied out for the club just before this event’s guest list is cleared. Guests who came and guests who didn’t are both kept."}
                  </span>
                </span>
                {!cleared ? <DcSwitch on={keep} onChange={toggleKeep} disabled={update.isPending || Boolean(hostOnly)} label="Keep contacts for the club" className="mt-1.5" /> : null}
              </div>
              <p className="dc-caption text-dc-text">Kept: name, email, phone, role and whether they came.</p>
            </div>
          </DcPanel>

          <DcPanel className="overflow-hidden">
            <DcPanelHeader
              eyebrow="Clear this event’s guest list"
              meta={cleared ? `Cleared ${r.completed_at ? dayLabel(r.completed_at) : ""}`.trim() : s.retention_mode === "delete" ? `On ${dayLabel(r.run_at)}` : "Not scheduled"}
            />
            <div className="flex flex-col gap-3.5 p-5">
              {cleared ? (
                <p className="dc-small text-dc-text">
                  Removed:{" "}
                  {Object.entries(r.deleted ?? {})
                    .filter(([k, v]) => k !== "contacts_archived" && v > 0)
                    .map(([k, v]) => `${n(v)} ${PREVIEW_LABEL[k] ?? k}`)
                    .join(" · ") || "nothing was left to remove"}
                  . Names, emails and check-ins stay, so tickets, certificates and the report still add up.
                </p>
              ) : (
                <>
                  <p className="dc-small text-dc-text">
                    {s.retention_mode === "delete" ? `${delayLabel(s.retention_hours)} after the event` : "When you choose"}, phone numbers, sign-up answers, delivery logs and walk-up records are removed from this event. Names, emails and
                    check-ins stay, so tickets, certificates and the report still add up.
                  </p>
                  {hostOnly ? <p className="dc-caption text-dc-muted">{hostOnly}</p> : null}
                  <div className="flex flex-wrap items-center gap-2">
                    <DcButton size="sm" onClick={() => setDialog("date")} disabled={Boolean(hostOnly)}>
                      Change date
                    </DcButton>
                    <DcButton size="sm" tone="ghost" onClick={() => setDialog("clear")} disabled={Boolean(hostOnly)}>
                      Clear now
                    </DcButton>
                  </div>
                </>
              )}
            </div>
          </DcPanel>
        </div>

        <div className="flex flex-col gap-4">
          <div className="rounded-dc-lg bg-dc-link-soft px-4 py-3.5">
            <p className="dc-small-medium text-dc-ink">Where kept contacts go</p>
            <p className="dc-caption mt-0.5 text-dc-text">Club › People › Contacts, with the event they came from. Only teammates who can see guests’ contacts can see them.</p>
          </div>
          {cleared ? (
            r.contacts_kept && can.contacts ? (
              <DcButton href="/contacts" className="w-full justify-center">
                Open contacts
              </DcButton>
            ) : null
          ) : keep ? (
            <p className="dc-caption text-dc-muted">
              {keepCount != null ? `${n(keepCount)} ${plural(keepCount, "contact")}` : "Contacts"} will be kept{s.retention_mode === "delete" ? ` on ${dayLabel(r.run_at)}` : " when you clear the list"}.
            </p>
          ) : (
            <DcButton tone="accent" className="w-full justify-center" onClick={() => toggleKeep(true)} disabled={update.isPending || Boolean(hostOnly)}>
              {keepCount != null ? `Keep ${n(keepCount)} ${plural(keepCount, "contact")}` : "Keep contacts"}
            </DcButton>
          )}
        </div>
      </div>

      {dialog === "date" ? <DateDialog eventId={eventId} s={s} onClose={() => setDialog(null)} /> : null}
      {dialog === "clear" ? <ClearDialog eventId={eventId} slug={slug} r={r} removed={removed} keep={keep} onClose={() => setDialog(null)} /> : null}
    </>
  );
}

function DateDialog({ eventId, s, onClose }: { eventId: number; s: CloseoutSettings; onClose: () => void }) {
  const update = useUpdateCloseoutSettings(eventId);
  const [mode, setMode] = React.useState(s.retention_mode);
  const days = s.retention_hours % 24 === 0;
  const [unit, setUnit] = React.useState<"days" | "hours">(days ? "days" : "hours");
  const [value, setValue] = React.useState(String(days ? s.retention_hours / 24 : s.retention_hours));
  const [to, setTo] = React.useState(s.report_recipients.join(", "));
  const hours = Number(value) * (unit === "days" ? 24 : 1);
  const bad = mode === "delete" && (!Number.isInteger(hours) || hours < 1 || hours > 24 * 365);
  const save = () =>
    update.mutate(
      { retention_mode: mode, ...(mode === "delete" ? { retention_hours: hours } : {}), report_recipients: to.split(",").map((x) => x.trim()).filter(Boolean) },
      { onSuccess: () => (toast.success(mode === "delete" ? `The list is cleared ${delayLabel(hours)} after the event` : "The list stays until you clear it"), onClose()) }
    );
  return (
    <Dialog open onOpenChange={(o) => !o && !update.isPending && onClose()}>
      <DialogContent className={cn(OVERLAY, "sm:max-w-[480px]")}>
        <DialogHeader>
          <DialogTitle>When to clear the guest list</DialogTitle>
          <DialogDescription>The event report is made first, and emailed to anyone you list below.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2" role="radiogroup" aria-label="When to clear">
          <DcChoiceCard on={mode === "delete"} onClick={() => setMode("delete")} title="By itself after the event" body="On the day you set below." />
          <DcChoiceCard on={mode === "keep"} onClick={() => setMode("keep")} title="Only when I clear it" body="Nothing is removed until you press Clear now." />
        </div>
        {mode === "delete" ? (
          <DcField label="After the event ends" htmlFor="gd-after" error={bad ? "Pick between 1 hour and 365 days." : undefined}>
            <div className="flex gap-2">
              <input id="gd-after" value={value} inputMode="numeric" onChange={(e) => setValue(e.target.value.replace(/\D/g, ""))} aria-invalid={bad} className={cn(dcInput, "dc-mono w-24")} />
              <select value={unit} onChange={(e) => setUnit(e.target.value as "days" | "hours")} className={cn(dcInput, "w-auto")} aria-label="Unit">
                <option value="days">days</option>
                <option value="hours">hours</option>
              </select>
            </div>
          </DcField>
        ) : null}
        <DcField label="Email the report to" htmlFor="gd-to" hint="Optional. Separate addresses with commas.">
          <input id="gd-to" value={to} onChange={(e) => setTo(e.target.value)} placeholder="chair@example.com" className={dcInput} />
        </DcField>
        <DialogFooter>
          <DcButton tone="ghost" onClick={onClose} disabled={update.isPending}>
            Cancel
          </DcButton>
          <DcButton tone="accent" onClick={save} disabled={bad || update.isPending}>
            {update.isPending ? "Saving…" : "Save"}
          </DcButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ClearDialog({ eventId, slug, r, removed, keep, onClose }: { eventId: number; slug: string; r: RetentionStatus; removed: [string, number][]; keep: boolean; onClose: () => void }) {
  const run = useRunRetention(eventId);
  const [typed, setTyped] = React.useState("");
  const go = () =>
    run.mutate(typed.trim(), {
      onSuccess: (out) => {
        if (out.state === "deleted") toast.success("Guest list cleared", { description: "The report is kept; names, emails and check-ins stay." });
        else toast.warning(out.error ?? out.refusal ?? "The clear-up didn’t finish");
        onClose();
      },
      onError: toastError,
    });
  return (
    <Dialog open onOpenChange={(o) => !o && !run.isPending && onClose()}>
      <DialogContent className={cn(OVERLAY, "sm:max-w-[460px]")}>
        <DialogHeader>
          <DialogTitle>Clear this event’s guest list now?</DialogTitle>
          <DialogDescription>
            The report is made first{r.recipients.length ? ` and emailed to ${r.recipients.join(", ")}` : ""}. {keep ? "Contacts are copied out for the club. " : "Contacts are not kept. "}This can’t be undone.
          </DialogDescription>
        </DialogHeader>
        <ul className="flex flex-col gap-1 rounded-dc-img bg-dc-sunken px-3 py-2.5">
          {(removed.length ? removed : [["nothing", 0] as [string, number]]).map(([k, v]) => (
            <li key={k} className="dc-caption flex justify-between gap-3 text-dc-text">
              <span>{k === "nothing" ? "Nothing left to remove" : PREVIEW_LABEL[k] ?? k}</span>
              {k === "nothing" ? null : <span className="dc-mono text-dc-ink">{n(v)}</span>}
            </li>
          ))}
        </ul>
        <DcField label="Type the event’s address to confirm" htmlFor="gd-slug">
          <input id="gd-slug" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={slug} autoComplete="off" className={cn(dcInput, "dc-mono")} />
        </DcField>
        <DialogFooter>
          <DcButton tone="ghost" onClick={onClose} disabled={run.isPending}>
            Cancel
          </DcButton>
          <button type="button" onClick={go} disabled={typed.trim() !== slug || !slug || run.isPending} className={cn("dc-small-medium rounded-dc-img border px-4 py-2 disabled:opacity-50", DANGER)}>
            {run.isPending ? "Clearing…" : "Clear the guest list"}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

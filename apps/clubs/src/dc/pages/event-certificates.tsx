"use client";

/**
 * Closeout › Certificates (Figma F9.1, F9.3, F9.4).
 *
 * Before the end (F9.1): the design, who earns one, how it reaches them;
 * issuing unlocks once the event has ended. Ended, nothing issued (F9.3):
 * pick who earns one, see earned / have one / to issue, pick the channel,
 * issue and send (behind a confirm — it reaches every guest). Issued (F9.4):
 * what didn't arrive and a resend, all PDFs as a ZIP, and every certificate
 * with its number, how it went, its result, and open / send again / revoke.
 *
 * Runs on the current certificate APIs (features/certificates + deliveries).
 * Not in the product (PARITY): a "didn't arrive" filter on the list (G114);
 * who earns one is chosen when issuing, not saved ahead (D19).
 */

import * as React from "react";
import { MoreHorizontalIcon } from "lucide-react";
import { cn, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@moa/ui";

import { useCloseoutSettings } from "@/features/closeout";
import { CERTIFICATE_AUDIENCES, useCertificateSummary, type CertificateAudience, type CertificateRow } from "@/features/certificates";
import { useCertificateSettings, useCertificates, useIssueCertificates, useIssuePreview, useRevokeCertificate, useSamplePreview, useSaveCertificateSettings } from "@/features/certificates/queries";
import type { SamplePreview } from "@/features/certificates/schemas";
import { certificatePdfUrl } from "@/features/certificates/api";
import { bundleUrl, isProblem, useDefaultChannel, useDeliveryChannels, useSaveDeliveryChannels, useSendOneDocument, verdictOf, type ChannelMode } from "@/features/deliveries";
import { useSendDocuments } from "@/features/deliveries/queries";

import { dayLabel, fmt } from "../event/event-frame";
import { V2 } from "../shell/nav";
import { DcChip, DcPager, DcSearchField, DcChoiceCard, DcButton, DcPanel, DcPanelHeader, DcTag, DcSkeletonPage, DcSwitch } from "@moa/dc";
import { CloseoutFrame, CloseoutTitle, DANGER, Note, OVERLAY, n, plural } from "./closeout-frame";

const ROLES = [
  { value: "attendee", label: "Attendees" },
  { value: "speaker", label: "Speakers" },
  { value: "staff", label: "Staff" },
] as const;
const CHANNELS: { value: ChannelMode; label: string }[] = [
  { value: "email", label: "Email" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "both", label: "Both" },
];
const PAGE = 25;

export function DcEventCertificates({ eventId }: { eventId: number }) {
  return <CloseoutFrame eventId={eventId} crumb="Certificates">{({ detail, now }) => <Body eventId={detail.id} now={now} />}</CloseoutFrame>;
}

function Body({ eventId, now }: { eventId: number; now: number }) {
  const settings = useCloseoutSettings(eventId);
  const sum = useCertificateSummary(eventId);
  const s = sum.data;
  const st = settings.data;
  if (!s || !st) return <DcSkeletonPage />;
  const ended = now >= new Date(st.ends_at).getTime() || st.status === "closed" || st.status === "archived";
  if (!ended) return <Before eventId={eventId} design={s.design_version} />;
  if (!s.issued && !s.revoked) return <Issue eventId={eventId} design={s.design_version} />;
  return <Issued eventId={eventId} />;
}

/* ── Design ───────────────────────────────────────────────────────────── */

function DesignPanel({ eventId, version, sample }: { eventId: number; version: number; sample?: SamplePreview | null }) {
  const href = `${V2}/events/${eventId}/setup/designs`;
  // F9.3 (batch 12): the chosen design drawn for a sample guest, with when that picture was made.
  const made = sample ? fmt(sample.made_at, "Asia/Kolkata", { day: "numeric", month: "short" }) : "";
  return (
    <DcPanel className="overflow-hidden">
      <DcPanelHeader eyebrow="Design" meta={version ? `v${version}${made ? ` · made ${made}` : ""}` : "Not made yet"} action={version ? "Edit design" : undefined} href={version ? href : undefined} />
      <div className={cn("p-5", version ? "bg-dc-sunken" : "bg-dc-bg")}>
        {version && sample ? (
          // eslint-disable-next-line @next/next/no-img-element -- a signed, short-lived bucket link
          <img src={sample.image_url} alt={`Your certificate for a sample guest, ${sample.sample_name}${sample.serial ? `, ${sample.serial}` : ""}`} className="mx-auto block h-auto w-full max-w-[440px] rounded-dc-lg" />
        ) : version ? (
          <div className="mx-auto flex max-w-[440px] flex-col items-center gap-2 rounded-dc-lg border border-dc-ink bg-dc-bg px-6 py-6 text-center">
            <span className="dc-eyebrow text-dc-muted">Certificate of participation</span>
            <span className="dc-title-l text-dc-ink">Guest’s name</span>
            <span className="dc-caption text-dc-text">Each one carries the guest’s name, the event and a QR that proves it’s genuine.</span>
            <span className="dc-mono text-[11px] text-dc-muted">Your design v{version} · open any issued one to see it</span>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2.5 rounded-dc-lg border border-dashed border-dc-line bg-dc-bg px-6 pt-7 pb-6 text-center">
            <span className="dc-title-m text-dc-ink">No certificate design yet</span>
            <span className="dc-small max-w-[424px] text-dc-text">Start from the club’s template or upload your own. Names, the event and a QR that proves it’s genuine fill in by themselves.</span>
            <DcButton tone="accent" href={href}>
              Design the certificate
            </DcButton>
          </div>
        )}
      </div>
    </DcPanel>
  );
}

/* ── Who earns one / how it reaches them ──────────────────────────────── */

function Audience({ value, onChange, roles, onRoles }: { value: CertificateAudience; onChange?: (v: CertificateAudience) => void; roles: string[]; onRoles?: (r: string[]) => void }) {
  return (
    <div className="flex flex-col gap-3.5">
      {CERTIFICATE_AUDIENCES.map((a) => (
        <DcChoiceCard key={a.value} on={value === a.value} title={a.label} body={a.note} onClick={() => onChange?.(a.value)} className={value === a.value ? "py-3" : undefined} />
      ))}
      {value === "roles" && onRoles ? (
        <div className="flex flex-wrap gap-2">
          {ROLES.map((r) => {
            const on = roles.includes(r.value);
            return (
              <button key={r.value} type="button" aria-pressed={on} onClick={() => onRoles(on ? roles.filter((x) => x !== r.value) : [...roles, r.value])} className={cn("dc-small-medium h-8 rounded-full border px-3", on ? "border-dc-accent-line bg-dc-accent text-dc-on-accent" : "border-dc-line bg-dc-bg text-dc-ink hover:border-dc-line-hover")}>
                {r.label}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

/** O17: only the chosen rule; pressing it (or "Change") opens the three. */
function ChosenRule({ value, roles, onChange }: { value: CertificateAudience; roles: string[]; onChange: () => void }) {
  const a = CERTIFICATE_AUDIENCES.find((x) => x.value === value) ?? CERTIFICATE_AUDIENCES[0]!;
  const picked = value === "roles" && roles.length ? ROLES.filter((r) => roles.includes(r.value)).map((r) => r.label).join(", ") : null;
  // F9.3: Figma's chosen card is 64 tall (12 inside its 2px line).
  return <DcChoiceCard on title={a.label} body={picked ?? a.note} onClick={onChange} className="py-3" />;
}

function useChannel(eventId: number) {
  const chans = useDeliveryChannels(eventId);
  const save = useSaveDeliveryChannels(eventId);
  const def = useDefaultChannel(eventId, "certificate");
  const options = CHANNELS.filter((c) => def.available || c.value === "email");
  const set = (v: ChannelMode) => {
    const c = chans.data;
    if (c) save.mutate({ ticket: c.ticket, reminder: c.reminder, certificate: v });
  };
  return { mode: def.mode, options, set, note: def.available ? "People who didn’t opt in to WhatsApp still get the email." : (def.note ?? "WhatsApp isn’t set up for the club, so certificates go by email.") };
}

function Before({ eventId, design }: { eventId: number; design: number }) {
  const ch = useChannel(eventId);
  return (
    <>
      <CloseoutTitle title="Certificates" subtitle="Set them up now — you issue them after the event ends" />
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_420px]">
        <DesignPanel eventId={eventId} version={design} />
        <div className="flex flex-col gap-4">
          <DcPanel className="overflow-hidden">
            <DcPanelHeader eyebrow="Who earns one" />
            <div className="p-5">
              <Audience value="checked_in" roles={[]} />
            </div>
          </DcPanel>
          <DcPanel className="overflow-hidden">
            <DcPanelHeader eyebrow="How it reaches them" />
            <div className="flex flex-col gap-3.5 p-5">
              <div className="flex flex-wrap gap-2" role="group" aria-label="Send by">
                {ch.options.map((o) => (
                  <DcChip key={o.value} on={ch.mode === o.value} label={o.label} onClick={() => ch.mode !== o.value && ch.set(o.value)} />
                ))}
              </div>
              <p className="dc-caption text-dc-muted">{ch.note}</p>
            </div>
          </DcPanel>
          <AfterFeedback eventId={eventId} />
        </div>
      </div>
      <Note roomy title="Issuing unlocks after the event ends" body={design ? "Everyone who earns one gets it, numbered, with a QR to check it." : "You’ll need a design, and at least one person who earns one."} />
    </>
  );
}

/**
 * Certificate after feedback (BATCH9 item 3, BATCH10 item 2; waits on
 * deploy, hidden on a server without it). On: a guest's certificate stays
 * locked until they send the feedback; the lock lifts for everyone when the
 * survey closes (`unlocked_at`).
 */
function AfterFeedback({ eventId }: { eventId: number }) {
  const q = useCertificateSettings(eventId);
  const save = useSaveCertificateSettings(eventId);
  const s = q.data;
  if (!s) return null;
  return (
    <DcPanel className="overflow-hidden">
      <DcPanelHeader eyebrow="After feedback" meta={s.after_feedback && !s.unlocked_at && s.waiting_feedback ? `${n(s.waiting_feedback)} waiting` : undefined} />
      <div className="flex flex-col gap-2 px-5 py-4">
        <div className="flex items-center justify-between gap-3">
          <span className="dc-small-medium text-dc-ink">Unlock after the guest’s feedback</span>
          <DcSwitch on={s.after_feedback} disabled={save.isPending} onChange={(v) => save.mutate(v)} label="Certificate after feedback" />
        </div>
        <p className="dc-caption text-dc-muted">
          {s.unlocked_at
            ? `Unlocked for everyone on ${dayLabel(s.unlocked_at)}: the survey closed.`
            : s.after_feedback
              ? "Each guest’s certificate unlocks once they send the feedback. If they don’t, it unlocks for everyone when the survey closes."
              : "Turn on to unlock each certificate only after the guest sends the feedback."}
        </p>
      </div>
    </DcPanel>
  );
}

/* ── Issue (F9.3) ─────────────────────────────────────────────────────── */

function Issue({ eventId, design }: { eventId: number; design: number }) {
  const [audience, setAudience] = React.useState<CertificateAudience>("checked_in");
  const [roles, setRoles] = React.useState<string[]>([]);
  const [picking, setPicking] = React.useState(false);
  const preview = useIssuePreview(eventId, { audience, roles });
  const p = preview.data;
  const ch = useChannel(eventId);
  const sample = useSamplePreview(eventId, design > 0).data ?? null;
  const takes = sample?.estimate?.text ? ` ${sample.estimate.text.replace(/\.?$/, ".")}` : "";
  return (
    <>
      <CloseoutTitle title="Certificates" subtitle={p ? `${n(p.eligible)} ${plural(p.eligible, "person", "people")} earned one · nothing issued yet` : "Nothing issued yet"} />
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_440px]">
        <DesignPanel eventId={eventId} version={design} sample={sample} />
        <DcPanel className="overflow-hidden">
          {/* O17 (owner, 8 Dec): the chosen rule as Figma draws it, plus a "Change" link that opens the three rules. */}
          <DcPanelHeader eyebrow="Issue" action={picking ? "Done" : "Change"} onAction={() => setPicking(!picking)} />
          <div className="flex flex-col gap-3.5 p-5">
            {picking ? (
              <Audience value={audience} onChange={(v) => (setAudience(v), v !== "roles" && setPicking(false))} roles={roles} onRoles={setRoles} />
            ) : (
              <ChosenRule value={audience} roles={roles} onChange={() => setPicking(true)} />
            )}
            <dl className="flex flex-wrap gap-6">
              {[
                ["Earned", p?.eligible],
                ["Have one", p?.already_issued],
                ["To issue", p?.to_issue],
              ].map(([k, v], i) => (
                <div key={k as string} className="flex flex-col">
                  <dt className="dc-eyebrow text-dc-muted">{k}</dt>
                  <dd className={cn("dc-title-s", i === 2 ? "text-dc-good-ink" : "text-dc-ink")}>{v == null ? "—" : n(v as number)}</dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Send by">
              <span className="dc-small text-dc-text">Send by</span>
              {ch.options.map((o) => (
                <DcChip key={o.value} on={ch.mode === o.value} label={o.label} onClick={() => ch.mode !== o.value && ch.set(o.value)} />
              ))}
            </div>
            <IssueButton eventId={eventId} body={{ audience, roles }} count={p?.to_issue ?? 0} channel={ch.mode} disabled={!design} />
            <p className="dc-caption text-dc-muted">{design ? `Each one goes out as it’s made.${takes}` : "Make the design first."}</p>
          </div>
        </DcPanel>
      </div>
      <AfterFeedback eventId={eventId} />
    </>
  );
}

function IssueButton({ eventId, body, count, channel, disabled, label }: { eventId: number; body: { audience: CertificateAudience; roles: string[] }; count: number; channel: ChannelMode; disabled?: boolean; label?: string }) {
  const issue = useIssueCertificates(eventId);
  const send = useSendDocuments(eventId, "certificate");
  const [open, setOpen] = React.useState(false);
  const busy = issue.isPending || send.isPending;
  const what = `${n(count)} ${plural(count, "certificate")}`;
  return (
    <>
      <DcButton tone="accent" className={label ? undefined : "w-full justify-center"} disabled={disabled || !count || busy} onClick={() => setOpen(true)}>
        {label ?? `Issue ${what}`}
      </DcButton>
      {open ? (
        <Dialog open onOpenChange={(o) => !o && !busy && setOpen(false)}>
          <DialogContent className={cn(OVERLAY, "sm:max-w-[440px]")}>
            <DialogHeader>
              <DialogTitle>Issue and send {what}?</DialogTitle>
              <DialogDescription>Each guest gets theirs by {channel === "both" ? "email and WhatsApp" : channel === "whatsapp" ? "WhatsApp (email if they can’t get it there)" : "email"}. Nobody is ever issued two.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DcButton tone="ghost" onClick={() => setOpen(false)} disabled={busy}>
                Not yet
              </DcButton>
              <DcButton tone="accent" disabled={busy} onClick={() => issue.mutate(body, { onSuccess: () => send.mutate({ only: "unsent", channels: channel }, { onSettled: () => setOpen(false) }), onError: () => setOpen(false) })}>
                {busy ? "Issuing…" : "Issue and send"}
              </DcButton>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
    </>
  );
}

/* ── Issued (F9.4) ────────────────────────────────────────────────────── */

function Issued({ eventId }: { eventId: number }) {
  const s = useCertificateSummary(eventId).data!;
  const ch = useChannel(eventId);
  const preview = useIssuePreview(eventId, { audience: "checked_in", roles: [] });
  const send = useSendDocuments(eventId, "certificate");
  const [ask, setAsk] = React.useState<null | "failed" | "unsent">(null);
  const [status, setStatus] = React.useState<"" | "revoked" | "failed">("");
  const [search, setSearch] = React.useState("");
  const [page, setPage] = React.useState(1);
  const list = useCertificates({ eventId, status: status || undefined, search: search.trim() || undefined, page, pageSize: PAGE });
  const failed = s.channels.reduce((t, c) => t + c.failed, 0);
  const bounced = s.channels.find((c) => c.channel === "email")?.failed ?? 0;
  const noWhatsapp = s.channels.find((c) => c.channel === "whatsapp")?.failed ?? 0;
  const issuedOn = list.data?.items.find((r) => r.issued_at)?.issued_at;
  const unsent = s.channels.find((c) => c.channel === "email")?.unsent ?? 0;
  const more = (preview.data?.to_issue ?? 0) + (preview.data?.outdated ?? 0);
  const rows = list.data?.items ?? [];
  const total = list.data?.total ?? 0;
  return (
    <>
      <CloseoutTitle
        title="Certificates"
        subtitle={`${n(s.issued + s.revoked)} issued${issuedOn ? ` on ${fmt(issuedOn, "Asia/Kolkata", { day: "numeric", month: "short" })}` : ""} · ${n(Math.max(0, s.issued - failed))} arrived · design v${s.design_version}`}
        actions={
          <DcButton href={bundleUrl(eventId, "certificate")} tone="secondary">
            All PDFs (ZIP)
          </DcButton>
        }
      />
      {failed ? (
        <Note
          tone="warn"
          roomy
          title={`${n(failed)} didn’t arrive`}
          body={`${didntArrive(bounced, noWhatsapp)} Fix the address in the guest’s panel, then resend.`}
          action={
            <DcButton tone="accent" size="sm" onClick={() => setAsk("failed")}>
              Resend {n(failed)}
            </DcButton>
          }
        />
      ) : null}
      {unsent ? (
        <Note
          title={`${n(unsent)} not sent yet`}
          action={
            <DcButton tone="accent" onClick={() => setAsk("unsent")}>
              Send {n(unsent)}
            </DcButton>
          }
        />
      ) : null}
      {more ? (
        <Note
          tone="plain"
          title={preview.data?.outdated ? `${n(preview.data.outdated)} on an older design` : `${n(more)} more earned one`}
          body={preview.data?.outdated ? "Issuing again brings them onto the current design; numbers stay the same." : "People who checked in after the first issue."}
          action={<IssueButton eventId={eventId} body={{ audience: "checked_in", roles: [] }} count={more} channel={ch.mode} label={`Issue ${n(more)}`} />}
        />
      ) : null}
      <DcPanel className="overflow-hidden">
        <DcPanelHeader eyebrow="Issued" meta={n(s.issued + s.revoked)} />
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
          <div className="flex flex-wrap gap-2">
            <DcChip on={status === ""} label="All" count={n(s.issued + s.revoked)} onClick={() => (setStatus(""), setPage(1))} />
            <DcChip on={status === "failed"} label="Didn’t arrive" count={n(failed)} onClick={() => (setStatus("failed"), setPage(1))} />
            <DcChip on={status === "revoked"} label="Revoked" count={n(s.revoked)} onClick={() => (setStatus("revoked"), setPage(1))} />
          </div>
          <DcSearchField value={search} onChange={(v) => (setSearch(v), setPage(1))} placeholder="Name, email or number" label="Search certificates" className="w-full sm:w-[280px]" />
        </div>
        <table className="w-full table-fixed border-collapse">
          <thead className="border-y border-dc-line bg-dc-sunken max-md:hidden">
            <tr className="dc-caption text-left text-dc-muted uppercase">
              <th className="py-2 pr-3 pl-5 font-normal">Name</th>
              <th className="w-[122px] py-2 pr-3 font-normal">Number</th>
              <th className="w-[162px] py-2 pr-3 font-normal max-lg:hidden">Sent by</th>
              <th className="w-[162px] py-2 pr-3 font-normal">Status</th>
              <th className="w-[60px] py-2 pr-5" aria-label="Actions" />
            </tr>
          </thead>
          <tbody className="divide-y divide-dc-line">
            {rows.map((r) => (
              <Row key={r.registration_id} eventId={eventId} r={r} />
            ))}
            {!rows.length ? (
              <tr>
                <td colSpan={5} className="dc-small px-5 py-6 text-dc-muted">
                  {list.isPending ? "Loading…" : list.isError && status === "failed" ? "This server can’t list them yet — the Delivery log lists each one." : search ? "Nobody matches that." : "None here."}
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
        {total > PAGE ? (
          <div className="border-t border-dc-line px-5 py-3">
            <DcPager page={page} pages={Math.ceil(total / PAGE)} total={total} noun={["certificate", "certificates"]} onPage={setPage} />
          </div>
        ) : null}
        <p className="dc-caption border-t border-dc-line px-5 py-3 text-dc-muted">Each certificate has a QR that says whether it’s genuine — just the name, the event and the date. Revoking one turns that answer to no.</p>
      </DcPanel>
      {ask ? (
        <Dialog open onOpenChange={(o) => !o && !send.isPending && setAsk(null)}>
          <DialogContent className={cn(OVERLAY, "sm:max-w-[440px]")}>
            <DialogHeader>
              <DialogTitle>{ask === "failed" ? `Resend ${n(failed)} ${plural(failed, "certificate")}?` : `Send ${n(unsent)} ${plural(unsent, "certificate")}?`}</DialogTitle>
              <DialogDescription>{ask === "failed" ? "Only the ones that didn’t arrive go again. Fix their addresses first or they’ll bounce again." : "They go to the guests who haven’t been sent theirs."}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DcButton tone="ghost" onClick={() => setAsk(null)} disabled={send.isPending}>
                Not yet
              </DcButton>
              <DcButton tone="accent" disabled={send.isPending} onClick={() => send.mutate({ only: ask, channels: ch.mode }, { onSettled: () => setAsk(null) })}>
                {send.isPending ? "Sending…" : "Send"}
              </DcButton>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
      <AfterFeedback eventId={eventId} />
    </>
  );
}

const CHANNEL_NAME: Record<string, string> = { email: "Email", whatsapp: "WhatsApp" };

/** F9.4's banner line: "6 emails bounced and 3 numbers aren’t on WhatsApp." */
export function didntArrive(bounced: number, noWhatsapp: number) {
  const parts = [bounced ? `${n(bounced)} ${plural(bounced, "email")} bounced` : "", noWhatsapp ? `${n(noWhatsapp)} ${noWhatsapp === 1 ? "number isn’t" : "numbers aren’t"} on WhatsApp` : ""].filter(Boolean);
  return parts.length ? `${parts.join(" and ")}.` : "Some didn’t arrive.";
}

function rowState(r: CertificateRow): { label: string; tone: "good" | "warn" | "info" | "neutral" | "bad" } {
  if (r.status === "revoked") return { label: "Revoked", tone: "neutral" };
  const bad = r.deliveries.find(isProblem);
  if (bad && bad.channel === "whatsapp" && /cannot receive|not on whatsapp/i.test(bad.reason ?? bad.error ?? "")) return { label: "Not on WhatsApp", tone: "warn" };
  if (bad) return { label: `${CHANNEL_NAME[bad.channel] ?? bad.channel} ${verdictOf(bad).label.toLowerCase()}`, tone: "warn" };
  if (r.deliveries.some((d) => d.outcome === "delivered" || d.outcome === "read")) return { label: "Arrived", tone: "good" };
  if (r.deliveries.length) return { label: verdictOf(r.deliveries[0]!).label, tone: "info" };
  return { label: "Not sent", tone: "neutral" };
}

function Row({ eventId, r }: { eventId: number; r: CertificateRow }) {
  const st = rowState(r);
  // F9.4: the channels it went out on (a send refused before it left, e.g. not on WhatsApp, isn't one).
  const by = [...new Set(r.deliveries.filter((d) => d.status !== "failed" && d.status !== "skipped").map((d) => CHANNEL_NAME[d.channel] ?? d.channel))].join(" · ") || "—";
  return (
    <tr className="max-md:grid max-md:grid-cols-[1fr_auto] max-md:gap-x-3 max-md:gap-y-1 max-md:px-5 max-md:py-3">
      <td className="min-w-0 py-3 pr-3 pl-5 max-md:p-0">
        <span className="flex flex-col gap-0.5">
          <span className="dc-small-medium block truncate text-dc-ink">{r.name}</span>
          <span className={cn("dc-caption block truncate text-dc-muted", !r.ticket_type && "capitalize")}>{r.ticket_type || r.role}</span>
        </span>
      </td>
      <td className="dc-mono py-3 pr-3 text-[12px] text-dc-text max-md:col-start-1 max-md:p-0">{r.number}</td>
      <td className="dc-small py-3 pr-3 text-dc-text max-lg:hidden">{by}</td>
      <td className="py-3 pr-3 max-md:col-start-1 max-md:p-0">
        <DcTag tone={st.tone} dot={st.tone !== "neutral"}>
          {st.label}
        </DcTag>
      </td>
      <td className="py-3 pr-5 text-right max-md:col-start-2 max-md:row-span-3 max-md:row-start-1 max-md:self-center max-md:p-0">
        <RowActions eventId={eventId} r={r} />
      </td>
    </tr>
  );
}

function RowActions({ eventId, r }: { eventId: number; r: CertificateRow }) {
  const sendOne = useSendOneDocument(eventId, "certificate");
  const revoke = useRevokeCertificate(eventId);
  const [confirm, setConfirm] = React.useState(false);
  const revoked = r.status === "revoked";
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" aria-label={`More for ${r.name}`} className="ml-auto grid size-9 place-items-center rounded-dc-img text-dc-ink hover:bg-dc-sunken">
            <MoreHorizontalIcon className="size-[18px]" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-[200px]">
          {!revoked ? <DropdownMenuItem onSelect={() => window.open(certificatePdfUrl(r.ticket_id), "_blank", "noopener")}>Open the PDF</DropdownMenuItem> : null}
          {!revoked ? <DropdownMenuItem onSelect={() => sendOne.mutate(r.registration_id)}>Send it again</DropdownMenuItem> : null}
          {revoked ? (
            <DropdownMenuItem onSelect={() => revoke.mutate({ registrationId: r.registration_id, revoke: false })}>Reinstate</DropdownMenuItem>
          ) : (
            <DropdownMenuItem onSelect={() => setConfirm(true)} className="text-destructive">
              Revoke…
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {confirm ? (
        <Dialog open onOpenChange={(o) => !o && !revoke.isPending && setConfirm(false)}>
          <DialogContent className={cn(OVERLAY, "sm:max-w-[420px]")}>
            <DialogHeader>
              <DialogTitle>Revoke {r.name}’s certificate?</DialogTitle>
              <DialogDescription>{r.number}’s QR will say it isn’t valid, and the download is refused. You can reinstate it later.</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DcButton tone="ghost" onClick={() => setConfirm(false)} disabled={revoke.isPending}>
                Keep it
              </DcButton>
              <DcButton tone="dark" className={DANGER} disabled={revoke.isPending} onClick={() => revoke.mutate({ registrationId: r.registration_id, revoke: true }, { onSettled: () => setConfirm(false) })}>
                Revoke
              </DcButton>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
    </>
  );
}


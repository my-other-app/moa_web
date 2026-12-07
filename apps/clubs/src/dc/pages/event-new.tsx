"use client";

/**
 * Create an event (Figma F22.1–F22.3): a full-screen, four-step flow.
 *
 * 1 Start: copy a past event (the duplicate endpoint: setup comes along,
 *   guests never do) or start blank. 2 Basics: name, kind, day and hours,
 *   in person or online, venue or joining link. 3 Tickets: free or paid,
 *   places, several ticket types (skipped for a copy: its tickets come along).
 *   4 Review, then Create draft; the draft opens on its Overview.
 *
 * Not in the product (PARITY G122–G126): event templates, a draft saved as
 * you go, a co-host picked before the event exists (Setup › Team does it),
 * choosing the event's link (the server makes it), "Both" in person and
 * online.
 */

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { cn } from "@moa/ui";

import { useMyClub } from "@/features/club";
import { emptyEventForm, eventFormSchema, hoursBetween, joinLocal, spanLabel, useCreateEvent, useDuplicateEvent, useEventCategories, type EventFormValues } from "@/features/event-form";
import { useClubEvents, type ClubEvent } from "@/features/events";
import { useLimitGate } from "@/features/plan";

import { V2 } from "../shell/nav";
import { DcChoiceCard, DcField, dcInput } from "../ui/form";
import { DcButton } from "../ui/primitives";
import { useIsClient } from "../ui/use-client";

type Mode = "copy" | "blank";
type TicketRow = { name: string; price: string; capacity: string };
type Draft = {
  name: string;
  categoryId: string;
  date: string;
  start: string;
  end: string;
  online: boolean;
  venue: string;
  url: string;
  paid: boolean;
  fee: string;
  places: string;
  several: boolean;
  types: TicketRow[];
  copy: { copy_doors: boolean; copy_team: boolean; copy_agenda: boolean; copy_merch: boolean };
};
const STEPS = ["Start", "Basics", "Tickets", "Review"] as const;
const TICKET_KEYS = ["has_fee", "reg_fee", "max_participants", "several_types", "ticket_types"];
const SHOWN_KEYS = ["name", "category_id", "event_datetime", "duration", "location_name", "url"];
const pad = (v: number) => String(v).padStart(2, "0");
const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const n = (v: number) => v.toLocaleString("en-IN");

function fromSource(e: ClubEvent | undefined): Partial<Draft> {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  if (!e?.event_datetime) return { date: isoDay(d) };
  const was = new Date(e.event_datetime);
  const end = new Date(was.getTime() + (e.duration ?? 2) * 3_600_000);
  return { name: e.name, date: isoDay(d), start: `${pad(was.getHours())}:${pad(was.getMinutes())}`, end: `${pad(end.getHours())}:${pad(end.getMinutes())}` };
}

export function DcEventNew() {
  const client = useIsClient();
  return client ? <Wizard /> : <div className="dc fixed inset-0 z-50 bg-dc-sunken" />;
}

function Wizard() {
  const router = useRouter();
  const params = useSearchParams();
  const fromParam = Number(params.get("from")) || null;
  const club = useMyClub();
  const past = useClubEvents({ scope: "past", sort: "latest", offset: 0, limit: 6 });
  const categories = useEventCategories();
  const create = useCreateEvent();
  const monthly = useLimitGate("events_per_month");
  const pastRows = past.data?.items ?? [];
  const [step, setStep] = React.useState(0);
  const [mode, setMode] = React.useState<Mode | null>(null);
  const [fromId, setFromId] = React.useState<number | null>(fromParam);
  const source = pastRows.find((e) => e.id === fromId) ?? (fromParam ? undefined : pastRows[0]);
  const duplicate = useDuplicateEvent(source?.id ?? 0);
  const chosen: Mode = mode ?? (pastRows.length || fromParam ? "copy" : "blank");
  const [d, setD] = React.useState<Draft>({
    name: "", categoryId: "", date: "", start: "10:00", end: "13:00", online: false, venue: "", url: "",
    paid: false, fee: "", places: "", several: false, types: [{ name: "General", price: "0", capacity: "" }],
    copy: { copy_doors: true, copy_merch: true, copy_team: false, copy_agenda: false },
  });
  const [tried, setTried] = React.useState(false);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const copying = chosen === "copy" && Boolean(source);

  const start = joinLocal(d.date, d.start);
  const hours = hoursBetween(start, d.end);
  const values: EventFormValues = {
    ...emptyEventForm,
    name: d.name,
    category_id: (Number(d.categoryId) || undefined) as unknown as number,
    event_datetime: start,
    duration: (hours ?? 0) as unknown as number,
    is_online: d.online,
    location_name: d.online ? "" : d.venue,
    url: d.online ? d.url : "",
    has_fee: d.paid && !d.several,
    reg_fee: (d.paid && !d.several ? Number(d.fee) : undefined) as unknown as number,
    max_participants: (d.places ? Number(d.places) : undefined) as unknown as number,
    several_types: d.several,
    ticket_types: d.several ? d.types.map((t) => ({ name: t.name, price: (t.price || "0") as unknown as number, capacity: (t.capacity || undefined) as unknown as number })) : [],
  };
  const parsed = eventFormSchema.safeParse(values);
  const errs: Record<string, string> = {};
  if (!parsed.success) for (const i of parsed.error.issues) errs[String(i.path[0])] ??= i.message;
  const basicsErrors = copying
    ? { ...(d.name.trim().length < 3 ? { name: "At least 3 characters" } : {}), ...(!start ? { event_datetime: "Pick a date and time" } : {}) }
    : Object.fromEntries(Object.entries(errs).filter(([k]) => !TICKET_KEYS.includes(k)));
  const ticketErrors = Object.fromEntries(Object.entries(errs).filter(([k]) => TICKET_KEYS.includes(k)));
  const otherBasics = Object.entries(basicsErrors).filter(([k]) => !SHOWN_KEYS.includes(k));
  const e = (k: string) => (tried ? (basicsErrors as Record<string, string>)[k] ?? ticketErrors[k] : undefined);

  const go = (to: number) => {
    setTried(false);
    setStep(copying && to === 2 ? 3 : to);
  };
  const next = () => {
    if (step === 0) {
      if (chosen === "copy" && source) setD((x) => ({ ...x, ...fromSource(source), name: x.name || `${source.name}` }));
      return go(1);
    }
    if (step === 1 && Object.keys(basicsErrors).length) return setTried(true);
    if (step === 2 && Object.keys(ticketErrors).length) return setTried(true);
    go(step + 1);
  };
  const busy = create.isPending || duplicate.isPending;
  const finish = monthly.guard(() => {
    if (copying && source) {
      duplicate.mutate({ name: d.name.trim(), event_datetime: new Date(start).toISOString(), duration: hours, ...d.copy }, { onSuccess: (made) => router.push(`${V2}/events/${made.id}`) });
      return;
    }
    if (!parsed.success) return (setTried(true), setStep(Object.keys(basicsErrors).length ? 1 : 2));
    create.mutate({ values: parsed.data, status: "draft" }, { onSuccess: (made) => router.push(`${V2}/events/${made.id}`) });
  });
  const catName = categories.data?.find((c) => String(c.id) === d.categoryId)?.name;
  const done = (i: number) => i < step || (copying && i === 2 && step === 3);

  return (
    <div className="dc fixed inset-0 z-50 flex flex-col overflow-y-auto bg-dc-sunken text-dc-ink">
      <header className="sticky top-0 z-10 grid min-h-16 grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 border-b border-dc-line bg-dc-bg px-5 py-3 md:grid-cols-[1fr_auto_1fr] md:px-7">
        <div className="col-start-1 row-start-1 flex min-w-0 flex-col">
          <span className="dc-small-medium truncate text-dc-ink">New event{club.data?.name ? ` · ${club.data.name}` : ""}</span>
          <span className="dc-caption text-dc-muted">Saved when you create the draft</span>
        </div>
        <ol className="col-span-2 row-start-2 flex items-center justify-center gap-2 md:col-span-1 md:col-start-2 md:row-start-1" aria-label="Steps">
          {STEPS.map((label, i) => (
            <li key={label} className="flex items-center gap-2" aria-current={i === step ? "step" : undefined}>
              <span className={cn("dc-caption grid size-6 place-items-center rounded-full", i === step ? "bg-dc-accent text-dc-on-accent" : done(i) ? "bg-dc-good-bg text-dc-good-ink" : "bg-dc-line text-dc-muted")}>
                {done(i) ? <CheckIcon className="size-3.5" strokeWidth={2} aria-hidden="true" /> : i + 1}
              </span>
              <span className={cn("dc-small max-sm:hidden", i === step ? "text-dc-ink" : "text-dc-muted")}>{label}</span>
              {i < STEPS.length - 1 ? <span className={cn("h-px w-4 sm:w-7", done(i + 1) || i < step ? "bg-dc-good-ink" : "bg-dc-line-hover")} aria-hidden="true" /> : null}
            </li>
          ))}
        </ol>
        <div className="col-start-2 row-start-1 flex justify-end md:col-start-3">
          <Link href={`${V2}/events`} className="dc-small-medium rounded-dc-img px-3 py-1.5 text-dc-ink hover:bg-dc-subtle">
            Close
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[760px] flex-col gap-5 px-5 py-10 md:py-14">
        {step === 0 ? (
          <>
            <Heading title="How do you want to start?" body="You can change everything later. Nothing is public until you publish." />
            <div className="flex flex-col gap-4" role="radiogroup" aria-label="How to start">
              {pastRows.length ? (
                <Radio on={chosen === "copy"} onClick={() => setMode("copy")} title="Copy a past event" body="Its sign-up form, door and card rules, designs, emails and settings come along. Guests never do.">
                  {chosen === "copy" && source ? (
                    <span className="mt-1.5 flex flex-col gap-1">
                      {pastRows.length > 1 ? (
                        <select value={source.id} onChange={(ev) => setFromId(Number(ev.target.value))} onClick={(ev) => ev.stopPropagation()} className={cn(dcInput, "max-w-[420px] py-1.5")} aria-label="Which event">
                          {pastRows.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      ) : null}
                      <span className="dc-small-medium text-dc-ink">
                        {source.name}
                        {source.event_datetime ? ` · ${new Date(source.event_datetime).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}` : ""}
                        {source.checked_in ? ` · ${n(source.checked_in)} came` : ""}
                      </span>
                      {source.id === pastRows[0]?.id ? <span className="dc-caption text-dc-muted">Most recent</span> : null}
                    </span>
                  ) : null}
                </Radio>
              ) : null}
              <Radio on={chosen === "blank"} onClick={() => setMode("blank")} title="Start blank" body="Just a name and a date to begin with" />
            </div>
            <p className="dc-caption text-dc-muted">
              Have a poster already?{" "}
              <Link href="/events/new" className="text-dc-link underline-offset-2 hover:underline">
                Fill the event in from it
              </Link>{" "}
              on the current form.
            </p>
            <Footer label="Step 1 of 4" onNext={next} />
          </>
        ) : null}

        {step === 1 ? (
          <>
            <Heading title="The basics" body={copying ? `A new event from ${source?.name}. Its venue and guest list stay behind: set the venue in Setup.` : "Guests see all of this on the event page."} />
            <DcField label="Event name" htmlFor="ne-name" error={e("name")}>
              <input id="ne-name" autoFocus value={d.name} onChange={(ev) => set("name", ev.target.value)} aria-invalid={Boolean(e("name"))} className={cn(dcInput, "py-3")} placeholder="Build with AI: Gemini Hackathon" maxLength={100} />
            </DcField>
            {!copying ? (
              <DcField label="What kind of event" htmlFor="ne-kind" error={e("category_id")}>
                <select id="ne-kind" value={d.categoryId} onChange={(ev) => set("categoryId", ev.target.value)} aria-invalid={Boolean(e("category_id"))} className={cn(dcInput, "py-3")}>
                  <option value="">Choose one</option>
                  {(categories.data ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </DcField>
            ) : null}
            <div className="grid gap-3 sm:grid-cols-3">
              <DcField label="Date" htmlFor="ne-date" error={e("event_datetime")}>
                <input id="ne-date" type="date" value={d.date} onChange={(ev) => set("date", ev.target.value)} aria-invalid={Boolean(e("event_datetime"))} className={cn(dcInput, "py-3")} />
              </DcField>
              <DcField label="Starts" htmlFor="ne-start">
                <input id="ne-start" type="time" value={d.start} onChange={(ev) => set("start", ev.target.value)} className={cn(dcInput, "py-3")} />
              </DcField>
              <DcField label="Ends" htmlFor="ne-end" error={e("duration")} hint={d.start && d.end && d.end <= d.start ? "Ends the next day" : undefined}>
                <input id="ne-end" type="time" value={d.end} onChange={(ev) => set("end", ev.target.value)} className={cn(dcInput, "py-3")} />
              </DcField>
            </div>
            {copying ? (
              <fieldset className="flex flex-col gap-2">
                <legend className="dc-small-medium mb-1.5 text-dc-ink">Also copy</legend>
                {(
                  [
                    ["copy_doors", "Door and card rules"],
                    ["copy_merch", "Merch and swag"],
                    ["copy_team", "The team and volunteers"],
                    ["copy_agenda", "The agenda"],
                  ] as const
                ).map(([k, label]) => (
                  <label key={k} className="dc-small flex cursor-pointer items-center gap-2.5 text-dc-ink">
                    <input type="checkbox" checked={d.copy[k]} onChange={(ev) => set("copy", { ...d.copy, [k]: ev.target.checked })} className="size-4 accent-[var(--vf-accent-ink,#1f2937)]" />
                    {label}
                  </label>
                ))}
              </fieldset>
            ) : (
              <>
                <div className="flex flex-col gap-1.5">
                  <span className="dc-small-medium text-dc-ink">Where</span>
                  <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Where">
                    <Radio compact on={!d.online} onClick={() => set("online", false)} title="In person" />
                    <Radio compact on={d.online} onClick={() => set("online", true)} title="Online" />
                  </div>
                </div>
                {d.online ? (
                  <DcField label="Joining link" htmlFor="ne-url" error={e("url")} hint="Guests get it in their ticket">
                    <input id="ne-url" value={d.url} onChange={(ev) => set("url", ev.target.value)} aria-invalid={Boolean(e("url"))} className={cn(dcInput, "py-3")} placeholder="https://meet.google.com/…" />
                  </DcField>
                ) : (
                  <DcField label="Venue" htmlFor="ne-venue" error={e("location_name")} hint="Add the map pin in Setup so guests get directions">
                    <input id="ne-venue" value={d.venue} onChange={(ev) => set("venue", ev.target.value)} aria-invalid={Boolean(e("location_name"))} className={cn(dcInput, "py-3")} placeholder="Technopark Phase 3, Trivandrum" maxLength={200} />
                  </DcField>
                )}
                <p className="dc-caption text-dc-muted">Co-hosting with another club? Invite them from Setup › Team once the draft exists.</p>
              </>
            )}
            {tried && otherBasics.length ? <p className="dc-caption text-dc-bad-ink">{otherBasics.map(([, m]) => m).join(" · ")}</p> : null}
            <Footer label="Step 2 of 4" onBack={() => go(0)} onNext={next} />
          </>
        ) : null}

        {step === 2 ? (
          <>
            <Heading title="Tickets" body="Free or paid, and how many can come. Sale dates, limits and hidden tickets are in Setup › Tickets." />
            <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Price">
              <Radio compact on={!d.paid} onClick={() => setD((x) => ({ ...x, paid: false, types: x.types.map((t) => ({ ...t, price: "0" })) }))} title="Free" />
              <Radio compact on={d.paid} onClick={() => set("paid", true)} title="Paid" />
            </div>
            <label className="dc-small flex cursor-pointer items-center gap-2.5 text-dc-ink">
              <input type="checkbox" checked={d.several} onChange={(ev) => set("several", ev.target.checked)} className="size-4" />
              Several ticket types (general, student, speakers…)
            </label>
            {d.several ? (
              <div className="flex flex-col gap-2">
                {d.types.map((t, i) => {
                  const put = (k: keyof TicketRow, v: string) => set("types", d.types.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
                  return (
                    <div key={i} className="grid grid-cols-[1fr_96px_96px_auto] items-center gap-2 max-sm:grid-cols-[1fr_1fr_auto]">
                      <input value={t.name} onChange={(ev) => put("name", ev.target.value)} className={cn(dcInput, "max-sm:col-span-3")} placeholder="Ticket name" aria-label={`Ticket ${i + 1} name`} maxLength={80} />
                      <input value={d.paid ? t.price : "0"} disabled={!d.paid} inputMode="numeric" onChange={(ev) => put("price", ev.target.value.replace(/\D/g, ""))} className={cn(dcInput, "dc-mono")} placeholder="₹" aria-label={`Ticket ${i + 1} price`} />
                      <input value={t.capacity} inputMode="numeric" onChange={(ev) => put("capacity", ev.target.value.replace(/\D/g, ""))} className={cn(dcInput, "dc-mono")} placeholder="Places" aria-label={`Ticket ${i + 1} places`} />
                      <button type="button" onClick={() => set("types", d.types.filter((_, j) => j !== i))} disabled={d.types.length === 1} className="grid size-9 place-items-center rounded-dc-img text-dc-muted hover:bg-dc-subtle disabled:opacity-40" aria-label={`Remove ticket ${i + 1}`}>
                        <Trash2Icon className="size-4" strokeWidth={1.75} />
                      </button>
                    </div>
                  );
                })}
                {e("ticket_types") ? <p className="dc-caption text-dc-bad-ink">{e("ticket_types")}</p> : null}
                <DcButton size="sm" tone="ghost" icon={PlusIcon} className="self-start" onClick={() => set("types", [...d.types, { name: "", price: d.paid ? "" : "0", capacity: "" }])}>
                  Add a ticket type
                </DcButton>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {d.paid ? (
                  <DcField label="Price (₹)" htmlFor="ne-fee" error={e("reg_fee")}>
                    <input id="ne-fee" value={d.fee} inputMode="numeric" onChange={(ev) => set("fee", ev.target.value.replace(/\D/g, ""))} aria-invalid={Boolean(e("reg_fee"))} className={cn(dcInput, "dc-mono py-3")} placeholder="199" />
                  </DcField>
                ) : null}
                <DcField label="Places (optional)" htmlFor="ne-places" error={e("max_participants")} hint="Leave empty for no limit">
                  <input id="ne-places" value={d.places} inputMode="numeric" onChange={(ev) => set("places", ev.target.value.replace(/\D/g, ""))} className={cn(dcInput, "dc-mono py-3")} placeholder="300" />
                </DcField>
              </div>
            )}
            {d.paid ? <p className="dc-caption text-dc-muted">Paid tickets need the club’s payments set up before you publish.</p> : null}
            <Footer label="Step 3 of 4" onBack={() => go(1)} onNext={next} />
          </>
        ) : null}

        {step === 3 ? (
          <>
            <Heading title="Ready to create the draft?" body="Only your team can see a draft. Publish from Overview when it looks right." />
            <ul className="divide-y divide-dc-line overflow-hidden rounded-dc-lg border border-dc-line bg-dc-bg">
              <Row title={d.name || "Untitled"} body={spanLabel(start, hours ?? undefined) || "No date yet"} onEdit={() => go(1)} />
              {copying ? (
                <Row
                  title={`Copied from ${source?.name}`}
                  body={["Sign-up form, emails, designs and settings", d.copy.copy_doors && "door rules", d.copy.copy_merch && "merch", d.copy.copy_team && "team", d.copy.copy_agenda && "agenda"].filter(Boolean).join(", ")}
                  onEdit={() => go(0)}
                />
              ) : (
                <>
                  <Row title={d.online ? "Online" : d.venue || "No venue yet"} body={[d.online ? "Joining link in each ticket" : "In person", catName].filter(Boolean).join(" · ")} onEdit={() => go(1)} />
                  <Row
                    title={d.several ? `${d.types.length} ticket types · ${d.paid ? "paid" : "free"}` : d.paid ? `Paid · ₹${n(Number(d.fee) || 0)}` : "Free"}
                    body={
                      d.several
                        ? `${d.types.map((t) => `${t.name || "Untitled"}${t.capacity ? ` ${n(Number(t.capacity))}` : ""}`).join(" · ")}${d.types.every((t) => t.capacity) ? ` — ${n(d.types.reduce((s, t) => s + Number(t.capacity), 0))} places` : ""}`
                        : d.places
                          ? `${n(Number(d.places))} places`
                          : "No limit on places"
                    }
                    onEdit={() => go(2)}
                  />
                </>
              )}
            </ul>
            <div className="rounded-dc-lg bg-dc-link-soft px-4 py-3.5">
              <p className="dc-small-medium text-dc-ink">Next: finish set-up, then publish</p>
              <p className="dc-caption mt-0.5 text-dc-text">Overview shows a short list — poster, agenda, team — with what’s still missing.</p>
            </div>
            <Footer label="Step 4 of 4" onBack={() => go(copying ? 1 : 2)} onNext={finish} nextLabel={busy ? "Creating…" : "Create draft"} disabled={busy} />
          </>
        ) : null}
      </main>
    </div>
  );
}

function Heading({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex flex-col gap-3">
      <h1 className="dc-title-l text-dc-ink">{title}</h1>
      <p className="dc-body text-dc-text">{body}</p>
    </div>
  );
}

function Radio({ on, onClick, title, body, compact, children }: { on: boolean; onClick: () => void; title: string; body?: string; compact?: boolean; children?: React.ReactNode }) {
  return (
    <div
      role="radio"
      aria-checked={on}
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(ev) => (ev.key === " " || ev.key === "Enter") && (ev.preventDefault(), onClick())}
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-dc-lg text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dc-link",
        compact ? "px-4 py-3.5" : "px-4 py-4",
        on ? "border-2 border-dc-accent-line bg-dc-accent-soft px-[15px]" : "border border-dc-line bg-dc-bg hover:border-dc-line-hover"
      )}
    >
      <span className={cn("mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full border-[1.5px]", on ? "border-dc-accent-line bg-dc-accent" : "border-dc-muted")} aria-hidden="true">
        {on ? <span className="size-2 rounded-full bg-dc-on-accent" /> : null}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="dc-small-medium text-dc-ink">{title}</span>
        {body ? <span className="dc-caption text-dc-text">{body}</span> : null}
        {children}
      </span>
    </div>
  );
}

function Row({ title, body, onEdit }: { title: string; body: string; onEdit: () => void }) {
  return (
    <li className="flex items-center justify-between gap-4 px-5 py-3.5">
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="dc-small-medium truncate text-dc-ink">{title}</span>
        <span className="dc-caption truncate text-dc-text">{body}</span>
      </span>
      <DcButton size="sm" tone="ghost" onClick={onEdit}>
        Edit
      </DcButton>
    </li>
  );
}

function Footer({ label, onBack, onNext, nextLabel = "Continue", disabled }: { label: string; onBack?: () => void; onNext: () => void; nextLabel?: string; disabled?: boolean }) {
  return (
    <div className="mt-2 flex items-center justify-between gap-3">
      <span className="dc-caption text-dc-muted">{label}</span>
      <span className="flex items-center gap-2">
        {onBack ? (
          <DcButton tone="ghost" onClick={onBack}>
            Back
          </DcButton>
        ) : null}
        <DcButton tone="accent" onClick={onNext} disabled={disabled}>
          {nextLabel}
        </DcButton>
      </span>
    </div>
  );
}

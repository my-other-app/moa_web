"use client";

/**
 * Setup › Details (Figma F12.1). Four numbered sections — the event, when,
 * where, more on the event page — and a rail: how ready it is to publish, and
 * the card as people will see it. Every field is the current form's field,
 * saved through the same host; "More on the event page" opens the current
 * speakers, sponsors, interests and contact editors in place.
 */

import * as React from "react";
import { useRouter } from "next/navigation";
import { useFormState, useWatch } from "react-hook-form";
import { GlobeIcon, ImagePlusIcon, MapPinIcon, XIcon } from "lucide-react";
import { PosterFrame } from "@moa/app-kit";
import { cn } from "@moa/ui";
import { useObjectUrl } from "@moa/ui/hooks";

import { WriteWithAi } from "@/features/ai";
import { EventPartnersSection } from "@/features/event-partners";
import { PeopleStep, ReachStep, hoursBetween, joinLocal, readiness, splitLocal, useEventCategories, type EventFormValues } from "@/features/event-form";
import { PinPreview, VenuePicker, pinAt, pinFieldsOf, pinOf, type PinState } from "@/features/venue";
import { IMAGE_ACCEPT } from "@/lib/images";

import { DcEventFormHost, useDcEventForm } from "../event/event-form-host";
import { DcEventHeader, stageOf, useDcEvent, dayLabel, clock, type StageKey } from "../event/event-frame";
import { V2 } from "../shell/nav";
import { useDcPage } from "../shell/dc-shell";
import { DcChoiceCard, DcField, DcFormSection, DcLabelNote, dcInput } from "../ui/form";
import { DcDataBar, DcPanel, DcPanelHeader } from "../ui/primitives";
import { DcErrorState, DcSkeletonPage } from "../ui/states";
import { useIsClient } from "../ui/use-client";

export function DcEventSetupDetails({ eventId }: { eventId: number }) {
  const { detail, summary } = useDcEvent(eventId);
  const client = useIsClient();
  const [now] = React.useState(() => Date.now());
  const d = detail.data;
  useDcPage({
    crumbs: [{ label: "Events", href: `${V2}/events` }, { label: d?.name ?? "Event", href: `${V2}/events/${eventId}` }, { label: "Details" }],
    eventId,
  });
  if (detail.isError) return <DcErrorState onRetry={() => detail.refetch()} />;
  if (!d || !client) return <DcSkeletonPage />;
  const stage = stageOf(d, summary.data);
  return (
    <div className="flex flex-col gap-5">
      <DcEventHeader detail={d} summary={summary.data} stage={stage} now={now} />
      <DcEventFormHost eventId={eventId}>
        <StageNotice stage={stage} registered={summary.data?.registered ?? 0} />
        <DetailsBody />
      </DcEventFormHost>
    </div>
  );
}

/**
 * F12.4 / F12.5. The frames lock the details on the day and once it's over;
 * the product locks nothing (PARITY G54), so this says what a save does now
 * instead: on the day it reaches people at once, after it changes the record.
 */
function StageNotice({ stage, registered }: { stage: StageKey; registered: number }) {
  if (stage === "live")
    return (
      <div className="flex flex-col gap-0.5 rounded-dc-lg border border-dc-info-line bg-dc-link-soft px-4 py-3.5">
        <p className="dc-small-medium text-dc-ink">It&apos;s the day — change only what people need now</p>
        <p className="dc-caption text-dc-text">
          {registered ? `${registered.toLocaleString("en-IN")} people have tickets for these details. ` : ""}A new time or place reaches the event page and the app at once, but nobody is told — send an update from Messages.
        </p>
      </div>
    );
  if (stage === "closed")
    return (
      <div className="flex flex-col gap-0.5 rounded-dc-lg bg-dc-sunken px-4 py-3.5">
        <p className="dc-small-medium text-dc-ink">The event is over</p>
        <p className="dc-caption text-dc-text">Changes still save, and the closeout report and certificates use what&apos;s here — so keep the name, date and place as they were.</p>
      </div>
    );
  return null;
}

function DetailsBody() {
  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="flex min-w-0 flex-col gap-4">
        <EventSection />
        <WhenSection />
        <WhereSection />
        <MoreSection />
      </div>
      <aside className="flex flex-col gap-4 xl:sticky xl:top-5">
        <ReadyPanel />
        <PreviewPanel />
      </aside>
    </div>
  );
}

function useErr(name: keyof EventFormValues): string | undefined {
  const { form } = useDcEventForm();
  const { errors } = useFormState({ control: form.control, name });
  const e = errors[name] as { message?: string } | undefined;
  return e?.message;
}

/* ── 1 · The event ────────────────────────────────────────────────────── */

function PosterBox() {
  const { form, context } = useDcEventForm();
  const file = useWatch({ control: form.control, name: "posterFile" }) as File | undefined;
  const preview = useObjectUrl(file) ?? context.posterUrl;
  return (
    <div className="flex shrink-0 flex-col gap-1.5">
      <label className="relative grid h-[175px] w-[140px] cursor-pointer place-items-center overflow-hidden rounded-dc-lg border border-dashed border-dc-line bg-dc-sunken transition-colors hover:border-dc-line-hover focus-within:outline-2 focus-within:outline-dc-info">
        {preview ? (
          <PosterFrame src={preview} alt="Poster" width={140} className="absolute inset-0 w-full rounded-[inherit]" />
        ) : (
          <span className="flex flex-col items-center gap-1 px-3 text-center">
            <ImagePlusIcon className="size-5 text-dc-muted" strokeWidth={1.75} aria-hidden="true" />
            <span className="dc-small-medium text-dc-ink">Add a poster</span>
            <span className="dc-caption text-dc-muted">4:5 · 1080×1350</span>
          </span>
        )}
        <input id="f-poster" type="file" accept={IMAGE_ACCEPT} aria-label="Poster" className="sr-only" onChange={(e) => form.setValue("posterFile", e.target.files?.[0], { shouldDirty: true })} />
      </label>
      {file ? (
        <button type="button" onClick={() => form.setValue("posterFile", undefined, { shouldDirty: true })} className="dc-caption inline-flex items-center gap-1 self-start text-dc-muted hover:text-dc-ink">
          <XIcon className="size-3" aria-hidden="true" /> Undo new poster
        </button>
      ) : preview ? (
        <span className="dc-caption text-dc-muted">Click to replace</span>
      ) : null}
    </div>
  );
}

function EventSection() {
  const { form, eventId } = useDcEventForm();
  const categories = useEventCategories();
  const about = (useWatch({ control: form.control, name: "about" }) as string | undefined) ?? "";
  const categoryId = useWatch({ control: form.control, name: "category_id" });
  const nameErr = useErr("name");
  const catErr = useErr("category_id");
  const aboutErr = useErr("about");
  return (
    <DcFormSection n={1} title="The event" body="Its name, what kind it is, and the words people see first">
      <div className="flex flex-col gap-4 sm:flex-row">
        <PosterBox />
        <div className="flex min-w-0 flex-1 flex-col gap-3.5">
          <DcField label="Name" htmlFor="f-name" error={nameErr}>
            <input id="f-name" {...form.register("name")} aria-invalid={Boolean(nameErr)} className={cn(dcInput, "dc-body-medium")} placeholder="Hack Night 05: Edge AI" />
          </DcField>
          <DcField label="Kind of event" htmlFor="f-category_id" error={catErr}>
            <select
              id="f-category_id"
              value={categoryId ? String(categoryId) : ""}
              onChange={(e) => form.setValue("category_id", Number(e.target.value), { shouldDirty: true, shouldValidate: true })}
              aria-invalid={Boolean(catErr)}
              className={cn(dcInput, "cursor-pointer sm:max-w-[320px]")}
            >
              <option value="" disabled>
                {categories.isPending ? "Loading…" : "Choose one"}
              </option>
              {categories.data?.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.name}
                </option>
              ))}
            </select>
          </DcField>
        </div>
      </div>
      <DcField
        label={
          <>
            About<DcLabelNote>the first two lines show on the card</DcLabelNote>
          </>
        }
        htmlFor="f-about"
        error={aboutErr}
        aside={
          <WriteWithAi kind="event_description" eventId={eventId} value={about} onChange={(next) => form.setValue("about", next, { shouldDirty: true, shouldValidate: true })} context={() => form.getValues("name") ?? ""} maxLength={5000} />
        }
        hint={<span className={cn("tabular-nums", about.length > 4800 && "text-dc-warn-ink")}>{about.length} / 5000</span>}
      >
        <textarea id="f-about" {...form.register("about")} rows={5} aria-invalid={Boolean(aboutErr)} className={cn(dcInput, "resize-y")} placeholder="What happens, who it is for, what to bring. Short paragraphs read best on a phone." />
      </DcField>
    </DcFormSection>
  );
}

/* ── 2 · When ─────────────────────────────────────────────────────────── */

function WhenSection() {
  const { form } = useDcEventForm();
  const [start, duration, regStart, regEnd] = useWatch({ control: form.control, name: ["event_datetime", "duration", "reg_startdate", "reg_enddate"] }) as [string | undefined, number | string | undefined, string | undefined, string | undefined];
  const { date, time } = splitLocal(start ?? "");
  const [custom, setCustom] = React.useState(() => Boolean(regStart || regEnd));
  const endTime = React.useMemo(() => {
    if (!start || !duration) return "";
    const end = new Date(new Date(start).getTime() + Number(duration) * 3_600_000);
    if (Number.isNaN(end.getTime())) return "";
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${pad(end.getHours())}:${pad(end.getMinutes())}`;
  }, [start, duration]);
  const setStart = (d: string, t: string) => form.setValue("event_datetime", joinLocal(d, t), { shouldValidate: true, shouldDirty: true });
  const setEnd = (t: string) => {
    const h = hoursBetween(start ?? "", t);
    if (h !== null) form.setValue("duration", h, { shouldValidate: true, shouldDirty: true });
  };
  const dayErr = useErr("event_datetime");
  const hoursErr = useErr("duration");
  const whenErr = dayErr ?? hoursErr;
  const openErr = useErr("reg_startdate");
  const closeErr = useErr("reg_enddate");
  return (
    <DcFormSection n={2} title="When" body="The day, the hours, and when sign-up is open">
      <div className="grid gap-3 sm:grid-cols-[1.3fr_1fr_1fr]">
        <DcField label="Day" htmlFor="f-event_datetime" error={whenErr}>
          <input id="f-event_datetime" type="date" className={dcInput} value={date} onChange={(e) => setStart(e.target.value, time || "17:00")} />
        </DcField>
        <DcField label="Starts" htmlFor="f-start">
          <input id="f-start" type="time" className={dcInput} value={time} onChange={(e) => setStart(date, e.target.value)} disabled={!date} />
        </DcField>
        <DcField label="Ends" htmlFor="f-duration">
          <input id="f-duration" type="time" className={dcInput} value={endTime} onChange={(e) => setEnd(e.target.value)} disabled={!start} />
        </DcField>
      </div>
      <div className="flex flex-col gap-2.5 sm:flex-row" role="group" aria-label="Sign-up">
        <DcChoiceCard
          on={!custom}
          title="Open until it starts"
          body="People can sign up right up to the start."
          onClick={() => {
            setCustom(false);
            form.setValue("reg_startdate", "", { shouldDirty: true });
            form.setValue("reg_enddate", "", { shouldDirty: true, shouldValidate: true });
          }}
        />
        <DcChoiceCard on={custom} title="A window of my own" body="Opens later, or closes early so the list is final." onClick={() => setCustom(true)} />
      </div>
      {custom ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <DcField label={<>Opens<DcLabelNote>blank means now</DcLabelNote></>} htmlFor="f-reg_startdate" error={openErr}>
            <input id="f-reg_startdate" type="datetime-local" {...form.register("reg_startdate")} className={dcInput} />
          </DcField>
          <DcField label={<>Closes<DcLabelNote>blank means at the start</DcLabelNote></>} htmlFor="f-reg_enddate" error={closeErr}>
            <input id="f-reg_enddate" type="datetime-local" {...form.register("reg_enddate")} max={start || undefined} className={dcInput} />
          </DcField>
        </div>
      ) : null}
    </DcFormSection>
  );
}

/* ── 3 · Where ────────────────────────────────────────────────────────── */

function WhereSection() {
  const { form } = useDcEventForm();
  const [online, venue, lat, lng, geoSource, clearPoint, mapLink] = useWatch({
    control: form.control,
    name: ["is_online", "location_name", "lat", "lng", "geo_source", "clear_point", "location_link"],
  });
  const setPin = (pin: PinState) => {
    const v = pinFieldsOf(pin);
    form.setValue("lat", v.lat, { shouldDirty: true });
    form.setValue("lng", v.lng, { shouldDirty: true });
    form.setValue("geo_source", v.geo_source, { shouldDirty: true });
    form.setValue("clear_point", v.clear_point, { shouldDirty: true });
  };
  const pick = (v: boolean) => form.setValue("is_online", v, { shouldDirty: true, shouldValidate: true });
  const venueErr = useErr("location_name");
  const urlErr = useErr("url");
  const linkErr = useErr("location_link");
  return (
    <DcFormSection n={3} title="Where" body="A place, or a link">
      <div className="flex flex-col gap-2.5 sm:flex-row" role="group" aria-label="In person or online">
        <DcChoiceCard on={!online} icon={MapPinIcon} title="In person" body="The door and check-in apply." onClick={() => pick(false)} />
        <DcChoiceCard on={Boolean(online)} icon={GlobeIcon} title="Online" body="People join with a link on their ticket." onClick={() => pick(true)} />
      </div>
      {online ? (
        <DcField label="Joining link" htmlFor="f-url" error={urlErr} hint="Only people who registered see it.">
          <input id="f-url" type="url" inputMode="url" {...form.register("url")} className={dcInput} placeholder="https://meet.google.com/…" />
        </DcField>
      ) : (
        <>
          <DcField label="Venue" htmlFor="f-location_name" error={venueErr} hint="Pick it from the suggestions to pin it on the map.">
            <VenuePicker
              id="f-location_name"
              value={venue ?? ""}
              onChange={(v) => form.setValue("location_name", v, { shouldDirty: true, shouldValidate: Boolean(venueErr) })}
              onPick={(place) => setPin(pinAt(place.point))}
              placeholder="Search for the venue, or type it"
              className="dc-venue"
            />
          </DcField>
          <DcField label={<>How to find it<DcLabelNote>optional</DcLabelNote></>} hint="The map pin and its link are shown on the ticket. You can still change this on the day.">
            <PinPreview
              pin={pinOf({ lat, lng, geo_source: geoSource, clear_point: clearPoint })}
              onChange={setPin}
              mapLink={mapLink ?? ""}
              onMapLinkChange={(link) => form.setValue("location_link", link, { shouldDirty: true, shouldValidate: Boolean(linkErr) })}
              onMapLinkBlur={() => void form.trigger("location_link")}
              linkError={linkErr}
              venue={venue ?? ""}
            />
          </DcField>
        </>
      )}
    </DcFormSection>
  );
}

/* ── 4 · More on the event page ───────────────────────────────────────── */

type Opened = "speakers" | "sponsors" | "interests" | "contact" | null;

function MoreSection() {
  const { values, context, eventId } = useDcEventForm();
  const [open, setOpen] = React.useState<Opened>(null);
  const speakers = values.speakers?.length ?? 0;
  const interests = values.interest_ids?.length ?? 0;
  const who = [values.contact_name, values.contact_phone || values.contact_email].filter(Boolean).join(" · ");
  const rows: { key: Exclude<Opened, null>; title: string; value: string; hidden?: boolean }[] = [
    { key: "speakers", title: "Speakers", value: speakers ? `${speakers} ${speakers === 1 ? "speaker" : "speakers"}` : "None yet" },
    { key: "sponsors", title: "Sponsors & partners", value: "Logos on the event page", hidden: !context.partnersSupported },
    { key: "interests", title: "Interests", value: interests ? `${interests} picked` : "None picked — followers won't find it" },
    { key: "contact", title: "Who to ask", value: who || "Nobody yet" },
  ];
  return (
    <DcFormSection n={4} id="f-more" title="More on the event page" body="Each opens in place">
      <div className="flex flex-col">
        {rows
          .filter((r) => !r.hidden)
          .map((r) => {
            const on = open === r.key;
            return (
              <div key={r.key} className="flex flex-col border-t border-dc-line py-2.5 last:pb-0">
                <div className="dc-small flex items-center gap-3">
                  <span className="shrink-0 text-dc-ink">{r.title}</span>
                  <span className="min-w-0 flex-1 truncate text-right text-dc-text">{r.value}</span>
                  <button type="button" aria-expanded={on} onClick={() => setOpen(on ? null : r.key)} className="dc-small-medium shrink-0 text-dc-link hover:underline">
                    {on ? "Done" : "Edit"}
                  </button>
                </div>
                {on ? (
                  <div className="mt-3 text-left rounded-dc-lg bg-dc-subtle p-3 sm:p-4">
                    {r.key === "speakers" || r.key === "contact" ? <PeopleStep /> : r.key === "interests" ? <ReachStep /> : <EventPartnersSection eventId={eventId} />}
                  </div>
                ) : null}
              </div>
            );
          })}
      </div>
    </DcFormSection>
  );
}

/* ── Rail ─────────────────────────────────────────────────────────────── */

function ReadyItem({ label, done, action, onAction }: { label: string; done: boolean; action?: string; onAction?: () => void }) {
  return (
    <li className="flex items-center gap-2.5">
      <span aria-hidden="true" className={cn("size-3.5 shrink-0 rounded-full", done ? "bg-dc-good" : "border-[1.5px] border-dc-line-hover")} />
      <span className={cn("dc-small min-w-0 flex-1", done ? "text-dc-text" : "text-dc-ink")}>
        {label}
        <span className="sr-only">{done ? " — done" : " — to do"}</span>
      </span>
      {!done && action ? (
        <button type="button" onClick={onAction} className="dc-small-medium shrink-0 text-dc-link hover:underline">
          {action}
        </button>
      ) : null}
    </li>
  );
}

/** The design's words for the shared readiness items (the current form keeps its own). */
const LABEL: Record<string, string> = { category: "A kind", where: "A place", contact: "Someone to ask" };

const FIELD_OF: Record<string, string> = { name: "f-name", category: "f-category_id", when: "f-event_datetime", where: "f-location_name", poster: "f-poster", about: "f-about", close: "f-event_datetime", contact: "f-more", topics: "f-more" };

function ReadyPanel() {
  const { values, context, eventId } = useDcEventForm();
  const router = useRouter();
  const r = readiness({ ...values, posterUrl: context.posterUrl } as EventFormValues);
  const all = [...r.required, ...r.recommended];
  const done = all.filter((i) => i.done).length;
  const go = (key: string) => {
    if (key === "capacity") return router.push(`${V2}/events/${eventId}/setup/tickets`);
    const id = key === "where" && values.is_online ? "f-url" : FIELD_OF[key];
    const el = id ? document.getElementById(id) : null;
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
    el?.focus({ preventScroll: true });
  };
  return (
    <DcPanel>
      <DcPanelHeader eyebrow={context.status === "draft" ? "Ready to publish" : "How complete it is"} meta={`${done} of ${all.length}`} />
      <div className="flex flex-col gap-4 px-5 py-4">
        <DcDataBar share={done / all.length} tone="good" />
        <div className="flex flex-col gap-2.5">
          <p className="dc-eyebrow text-dc-muted">Needed</p>
          <ul className="flex flex-col gap-2.5">
            {r.required.map((i) => (
              <ReadyItem key={i.key} label={i.key === "where" && values.is_online ? "A link" : (LABEL[i.key] ?? i.label)} done={i.done} action={i.key === "when" || i.key === "category" ? "Set" : "Add"} onAction={() => go(i.key)} />
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-2.5">
          <p className="dc-eyebrow text-dc-muted">Makes a better page</p>
          <ul className="flex flex-col gap-2.5">
            {r.recommended.map((i) => (
              <ReadyItem key={i.key} label={i.key === "where" && values.is_online ? "A link" : (LABEL[i.key] ?? i.label)} done={i.done} action={i.key === "capacity" ? "Tickets →" : i.key === "close" ? "Set" : "Add"} onAction={() => go(i.key)} />
            ))}
          </ul>
        </div>
      </div>
    </DcPanel>
  );
}

function PreviewPanel() {
  const { values, context } = useDcEventForm();
  const file = values.posterFile as File | undefined;
  const src = useObjectUrl(file) ?? context.posterUrl;
  const iso = values.event_datetime ? new Date(values.event_datetime).toISOString() : null;
  const line = [iso ? `${dayLabel(iso)} · ${clock(iso)}` : "Date to be set", values.is_online ? "Online" : values.location_name || "Venue to be set", values.has_fee && values.reg_fee ? `₹${values.reg_fee}` : "Free"]
    .filter(Boolean)
    .join(" · ");
  return (
    <DcPanel>
      <DcPanelHeader eyebrow="As people see it" />
      <div className="p-4">
        <div className="flex flex-col overflow-hidden rounded-dc-lg border border-dc-line">
          <div className="relative grid h-[120px] place-items-center bg-dc-sunken">
            {src ? <PosterFrame src={src} alt="" width={288} className="absolute inset-0 h-full w-full" /> : <span className="dc-caption text-dc-muted">No poster yet</span>}
          </div>
          <div className="flex flex-col gap-1 px-3.5 py-3">
            <p className="dc-body-medium line-clamp-2 text-dc-ink">{values.name?.trim() || "Your event's name"}</p>
            <p className="dc-caption text-dc-muted">{line}</p>
          </div>
        </div>
      </div>
    </DcPanel>
  );
}

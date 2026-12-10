"use client";

/**
 * One event form behind every Setup page (Details, Tickets & pricing,
 * Sign-up form, Agenda…). It loads exactly as the current edit page does —
 * the event, the items it sells, its ticket types — and saves exactly as it
 * does: ticket types first, then the whole event; a live event's changed
 * questions first show what that does to the people already in, then offer
 * to ask them for the new answers. Only the look and the routes are new.
 *
 * The design autosaves ("Saved 2 min ago"); this keeps an explicit Save in a
 * bar that appears once something changed (PARITY.md, G20).
 */

import * as React from "react";
import { useForm, useWatch, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ApiError, nullIfRouteMissing } from "@moa/api";
import { posterSizes, useUnsavedWork } from "@moa/app-kit";
import { formChanged, questionToWire, type Question } from "@moa/questions";
import { Form, toast } from "@moa/ui";

import { useAccess } from "@/features/access";
import { AskAfterSaveDialog, AskPanel, FormImpactDialog, impactHasNews, impactToAsk, peopleTotal, previewFormImpact, type AskTarget, type FormImpact } from "@/features/answers";
import { useEventOffers } from "@/features/catalogue";
import { partnersSupported } from "@/features/event-partners";
import { eventDetailToFormValues, eventFormSchema, useEvent, useUpdateEvent, type EventFormParsed, type EventFormValues } from "@/features/event-form";
import { isPlanLockError } from "@/features/plan";
import { useTicketTypes } from "@/features/ticketing/queries";
import { formDefaultsFrom } from "@/features/ticketing/schemas";

import { DcButton, DcErrorState, DcSkeletonPage } from "@moa/dc";

export interface DcFormContext {
  posterUrl: string | null;
  status?: "draft" | "published" | "live" | "closed" | "archived";
  registered: number;
  partnersSupported: boolean;
}

function contextOf(raw: unknown): DcFormContext {
  const d = (raw ?? {}) as Record<string, unknown>;
  const poster = d.poster as Record<string, unknown> | null | undefined;
  const posterUrl = poster ? (posterSizes(300).map((k) => poster[k]).find((v) => typeof v === "string" && v) as string | undefined) : undefined;
  const status = typeof d.status === "string" ? (d.status as DcFormContext["status"]) : undefined;
  const registered = typeof d.registration_count === "number" ? d.registration_count : typeof d.registrations_count === "number" ? d.registrations_count : 0;
  return { posterUrl: posterUrl ?? null, status, registered, partnersSupported: partnersSupported(raw) };
}

interface HostValue {
  form: UseFormReturn<EventFormValues>;
  values: EventFormValues;
  context: DcFormContext;
  eventId: number;
  saving: boolean;
  savedAt: number | null;
  save: () => void;
}
const HostContext = React.createContext<HostValue | null>(null);

export function useDcEventForm(): HostValue {
  const v = React.useContext(HostContext);
  if (!v) throw new Error("useDcEventForm outside DcEventFormHost");
  return v;
}

export function DcEventFormHost({ eventId, children }: { eventId: number; children: React.ReactNode }) {
  const event = useEvent(eventId);
  const offers = useEventOffers(eventId);
  const tickets = useTicketTypes(eventId);

  if (event.isPending || offers.isLoading || tickets.isLoading) return <DcSkeletonPage />;
  if (event.isError || !event.data) return <DcErrorState onRetry={() => event.refetch()} />;

  let defaults: EventFormValues;
  try {
    defaults = { ...eventDetailToFormValues(event.data), store_item_ids: offers.data?.item_ids, ...formDefaultsFrom(tickets.data) };
  } catch {
    // Never half-filled: a partly read event would blank fields on save.
    return (
      <div role="alert" className="flex flex-col gap-1 rounded-dc-lg border border-dc-bad-line bg-dc-bad-bg px-4 py-3.5">
        <p className="dc-small-medium text-dc-ink">This event could not be opened for editing.</p>
        <p className="dc-caption text-dc-text">Its data did not match the expected format, so nothing was filled in rather than risk overwriting fields with blanks.</p>
      </div>
    );
  }
  return (
    <Host eventId={eventId} defaults={defaults} context={contextOf(event.data)}>
      {children}
    </Host>
  );
}

function Host({ eventId, defaults, context, children }: { eventId: number; defaults: EventFormValues; context: DcFormContext; children: React.ReactNode }) {
  const form = useForm<EventFormValues>({ resolver: zodResolver(eventFormSchema), defaultValues: defaults, mode: "onTouched" });
  const values = useWatch({ control: form.control }) as EventFormValues;
  const { isDirty } = form.formState;
  useUnsavedWork(isDirty);
  const update = useUpdateEvent(eventId);
  const { can } = useAccess();
  const [savedAt, setSavedAt] = React.useState<number | null>(null);
  const [formError, setFormError] = React.useState<string | null>(null);
  const savedQuestions = React.useRef<Question[]>((defaults.additional_details ?? []) as Question[]);
  const [impact, setImpact] = React.useState<{ impact: FormImpact; values: EventFormParsed } | null>(null);
  const [askAfter, setAskAfter] = React.useState<{ keys: string[]; people: number } | null>(null);
  const [askTarget, setAskTarget] = React.useState<AskTarget | null>(null);
  const saving = update.isPending || form.formState.isSubmitting;

  const refused = (error: unknown) => {
    if (isPlanLockError(error)) return;
    if (error instanceof ApiError && error.fieldErrors) {
      for (const [field, messages] of Object.entries(error.fieldErrors)) form.setError(field as never, { message: Array.isArray(messages) ? messages.join(", ") : String(messages) });
    }
    setFormError(error instanceof ApiError ? error.message : "Could not save the event.");
  };

  /** Saved: the form starts again from what it now holds, so nothing reads as changed. */
  const settle = () => {
    const now = form.getValues();
    const saved = { ...now, posterFile: undefined, additional_details: (now.additional_details ?? []).map(({ fresh: _fresh, ...q }) => q) };
    savedQuestions.current = saved.additional_details as Question[];
    form.reset(saved as EventFormValues);
    setSavedAt(Date.now());
  };

  async function saveEdit(parsed: EventFormParsed, found: FormImpact | null) {
    try {
      await update.mutateAsync(parsed);
    } catch (error) {
      setImpact(null);
      refused(error);
      return;
    }
    setImpact(null);
    settle();
    const toAsk = found ? impactToAsk(found) : null;
    if (toAsk && toAsk.keys.length && toAsk.people > 0 && can.edit_events) setAskAfter(toAsk);
  }

  async function onSubmit(raw: EventFormValues) {
    setFormError(null);
    const parsed = eventFormSchema.parse(raw);
    const live = context.status === "published" || context.status === "live";
    if (live && formChanged(savedQuestions.current, parsed.additional_details as Question[])) {
      let found: FormImpact | null;
      try {
        found = await nullIfRouteMissing(() => previewFormImpact(eventId, parsed.additional_details.map(questionToWire)));
      } catch (error) {
        refused(error);
        return;
      }
      const people = found ? peopleTotal(found.people) : 0;
      if (found && people > 0 && impactHasNews(found)) {
        setImpact({ impact: found, values: parsed });
        return;
      }
      return saveEdit(parsed, people > 0 ? found : null);
    }
    return saveEdit(parsed, null);
  }

  const onInvalid = (invalid: Record<string, unknown>) => {
    const first = Object.keys(invalid)[0];
    const el = first ? document.querySelector<HTMLElement>(`[name="${first}"], #f-${first}`) : null;
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
    // Some fields live on another Setup page; say so rather than leave the save silently refused.
    toast.error("Not saved", { description: el ? "Fix what's marked, then save again." : `Something on another Setup page needs fixing (${first}).` });
  };

  const save = () => void form.handleSubmit(onSubmit, onInvalid)();
  const value: HostValue = { form, values, context, eventId, saving, savedAt, save };

  return (
    <HostContext.Provider value={value}>
      <Form {...form}>
        <form onSubmit={(e) => e.preventDefault()} noValidate className="contents">
          {formError ? (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-dc-lg border border-dc-bad-line bg-dc-bad-bg px-4 py-3">
              <span className="flex min-w-0 flex-1 basis-[260px] flex-col">
                <span className="dc-small-medium text-dc-ink">Couldn’t save your changes</span>
                <span className="dc-caption text-dc-text">{formError} Your edits are still here.</span>
              </span>
              <DcButton size="sm" tone="accent" disabled={saving} onClick={save}>
                Try again
              </DcButton>
            </div>
          ) : null}
          {children}
          <SaveBar dirty={isDirty} changed={Object.keys(form.formState.dirtyFields).length} broken={Object.keys(form.formState.errors).length} saving={saving} savedAt={savedAt} onSave={save} onDiscard={() => (setFormError(null), form.reset())} />
        </form>
      </Form>
      {impact ? <FormImpactDialog impact={impact.impact} saving={update.isPending} onSave={() => void saveEdit(impact.values, impact.impact)} onCancel={() => setImpact(null)} /> : null}
      {askAfter ? (
        <AskAfterSaveDialog
          people={askAfter.people}
          onAsk={() => {
            setAskTarget({ preselect: askAfter.keys });
            setAskAfter(null);
          }}
          onLater={() => setAskAfter(null)}
        />
      ) : null}
      <AskPanel eventId={eventId} target={askTarget} onSent={() => undefined} onOpenChange={(o) => (o ? undefined : setAskTarget(null))} />
    </HostContext.Provider>
  );
}

function ago(t: number, now: number): string {
  const m = Math.round((now - t) / 60_000);
  return m < 1 ? "just now" : m === 1 ? "1 min ago" : m < 60 ? `${m} min ago` : "a while ago";
}

/** The foot of a Setup page: "Saved 2 min ago", or — once something changed — Discard and Save, kept in view. */
function SaveBar({ dirty, changed, broken, saving, savedAt, onSave, onDiscard }: { dirty: boolean; changed: number; broken: number; saving: boolean; savedAt: number | null; onSave: () => void; onDiscard: () => void }) {
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(t);
  }, []);
  if (!dirty) {
    // Figma's Setup frames end at their last panel: an untouched page says nothing. After a save, "Saved 2 min ago" confirms it.
    if (!savedAt) return null;
    return <p className="dc-caption text-dc-muted">Saved {ago(savedAt, now)} · changes show the moment they save</p>;
  }
  const count = Math.max(changed, 1);
  return (
    <div className="sticky bottom-3 z-20 flex flex-wrap items-center gap-3 rounded-dc-lg bg-dc-hero px-4 py-3 shadow-[0_8px_24px_rgba(17,24,39,0.16)]">
      <p className="dc-small min-w-0 flex-1 text-dc-on-dark">
        {count === 1 ? "1 change" : `${count} changes`} not saved{broken ? ` · ${broken === 1 ? "1 needs" : `${broken} need`} fixing` : ""}
      </p>
      <DcButton size="sm" disabled={saving} onClick={onDiscard}>
        Discard
      </DcButton>
      <DcButton size="sm" tone="accent" disabled={saving} onClick={onSave}>
        {saving ? "Saving…" : "Save"}
      </DcButton>
    </div>
  );
}

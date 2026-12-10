"use client";

/**
 * Setup › Tickets & pricing (Figma F8.1–F8.6).
 *
 * The ticket types are the event form's own (saved with it, ticket types
 * first), so this page edits them through the same form host as Details:
 * a table of types, and an edit panel beside it (F8.3). With one kind of
 * ticket the type follows the event — its price is the event's fee and its
 * places the event's places — exactly as the current form treats it.
 *
 * Around the table: total places and who gets a ticket (free, F8.1);
 * discount codes, the waiting list and sales so far (paid, F8.2); the
 * payments notice when the club has no gateway of its own (F8.6); what's
 * left on the day (F8.4) and the final numbers (F8.5).
 */

import * as React from "react";
import Link from "next/link";
import { useWatch } from "react-hook-form";
import { CopyIcon, EyeIcon, EyeOffIcon, ArrowDownIcon, ArrowUpIcon, MoreHorizontalIcon, PencilIcon, PlusIcon, Trash2Icon, LockIcon } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  cn,
  toast,
} from "@moa/ui";

import { useAccess } from "@/features/access";
import type { EventSummary } from "@/features/console";
import type { EventDetail } from "@/features/events";
import { useGateway } from "@/features/payments";
import { FREE_PLAN, useEntitlements, usePlans, type Entitlements } from "@/features/billing";
import { useMyClub } from "@/features/club/queries";
import { useEventPlan, useFeatureGate, useLimitGate } from "@/features/plan";
import {
  CODE_STATUS_LABEL,
  DEFAULT_TYPE_NAME,
  DiscountCodeDialog,
  blankType,
  codeValueText,
  hiddenTypeLink,
  priceText,
  rupees,
  useDeleteDiscountCode,
  useDiscountCodes,
  useTicketSales,
  useToggleDiscountCode,
  useWaitlist,
  useWaitlistSettings,
  type CodeStatus,
  type DiscountCode,
  type TicketTypeDraft,
} from "@/features/ticketing";

import { DcEventFormHost, useDcEventForm } from "../event/event-form-host";
import { DcEventHeader, DcNoticeBand, stageOf, useDcEvent, clock, dayLabel, type StageKey } from "../event/event-frame";
import { V2 } from "../shell/nav";
import { useDcPage } from "../shell/dc-shell";
import { DcField, DcDateTimeInput, DcSwitch, dcInput, DcButton, DcDataBar, DcKpiCard, DcPanel, DcPanelHeader, DcTag, type TagTone, DcErrorState, DcSkeletonPage, useIsClient } from "@moa/dc";

const n = (v: number) => v.toLocaleString("en-IN");
const asNum = (v: unknown): number | null => (v === "" || v === null || v === undefined || Number.isNaN(Number(v)) ? null : Number(v));
const dirty = { shouldDirty: true } as const;

/* ── Page ─────────────────────────────────────────────────────────────── */

/** `edit`: open with that type's panel (the preview uses it for F8.3). */
export function DcEventSetupTickets({ eventId, edit }: { eventId: number; edit?: number }) {
  const { detail, summary } = useDcEvent(eventId);
  const client = useIsClient();
  const [now] = React.useState(() => Date.now());
  const d = detail.data;
  useDcPage({
    crumbs: [{ label: "Events", href: `${V2}/events` }, { label: d?.name ?? "Event", href: `${V2}/events/${eventId}` }, { label: "Tickets & pricing" }],
    eventId,
  });
  if (detail.isError) return <DcErrorState onRetry={() => detail.refetch()} />;
  if (!d || !client) return <DcSkeletonPage />;
  const stage = stageOf(d, summary.data);
  return (
    <div className="flex flex-col gap-5">
      <DcEventHeader detail={d} summary={summary.data} stage={stage} now={now} quiet={stage !== "closed" && stage !== "live"} />
      <DcEventFormHost eventId={eventId}>
        <TicketsBody stage={stage} detail={d} summary={summary.data} now={now} edit={edit} />
      </DcEventFormHost>
    </div>
  );
}

/* ── The rows, as the form holds them, with what each has sold ───────── */

interface Row {
  index: number;
  id?: number;
  name: string;
  description: string;
  price: number;
  capacity: number | null;
  sold: number;
  waiting: number;
  revenue: number;
  hidden: boolean;
  start: string;
  end: string;
  link: string | null;
  held: boolean;
  /** Sold at the door (F8.4); null: the server has no per-type door sales (G23). */
  door: boolean | null;
  /** Let in, and of those registered at the door (F8.5); null until the server counts them per type. */
  came: number | null;
  walkIns: number | null;
}

function useRows(): { rows: Row[]; several: boolean; available: boolean } {
  const { form, eventId } = useDcEventForm();
  const [drafts, several, hasFee, regFee, places] = useWatch({ control: form.control, name: ["ticket_types", "several_types", "has_fee", "reg_fee", "max_participants"] }) as [TicketTypeDraft[] | undefined, boolean | undefined, boolean | undefined, unknown, unknown];
  const sales = useTicketSales(eventId);
  const byId = new Map((sales.data?.types ?? []).map((t) => [t.id, t]));
  if (drafts === undefined) return { rows: [], several: false, available: false };
  const list = several ? drafts : drafts.slice(0, 1);
  const rows = (list.length ? list : [{ name: DEFAULT_TYPE_NAME, price: 0 } as TicketTypeDraft]).map((t, index): Row => {
    const s = t.id !== undefined ? byId.get(t.id) : undefined;
    return {
      index,
      id: t.id,
      name: (t.name ?? "").trim() || (index === 0 ? DEFAULT_TYPE_NAME : `Type ${index + 1}`),
      description: t.description ?? "",
      price: several ? (asNum(t.price) ?? 0) : hasFee ? (asNum(regFee) ?? 0) : 0,
      capacity: several ? asNum(t.capacity) : asNum(places),
      sold: s?.sold ?? t.sold ?? 0,
      waiting: s?.waiting ?? 0,
      revenue: s?.revenue ?? 0,
      hidden: Boolean(t.is_hidden),
      start: t.sales_start ?? "",
      end: t.sales_end ?? "",
      link: hiddenTypeLink({ is_hidden: t.is_hidden, link: t.link }),
      held: Boolean(t.has_registrations),
      door: typeof t.sell_at_door === "boolean" ? t.sell_at_door : null,
      came: s?.checked_in ?? null,
      walkIns: s?.walk_ins ?? null,
    };
  });
  return { rows, several: Boolean(several), available: true };
}

function statusOf(r: Row, now: number): { tone: TagTone; word: string; dot: boolean } {
  if (r.end && new Date(r.end).getTime() < now) return { tone: "neutral", word: "Ended", dot: false };
  if (r.capacity !== null && r.sold >= r.capacity) return { tone: "warn", word: "Full", dot: true };
  if (r.start && new Date(r.start).getTime() > now) return { tone: "info", word: `Opens ${dayLabel(new Date(r.start).toISOString())}`, dot: false };
  if (r.hidden) return { tone: "neutral", word: "Hidden · own link", dot: false };
  return { tone: "good", word: "On sale", dot: true };
}

const dayMonth = (v: string | number) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" }).format(new Date(v));

function subOf(r: Row, now: number): string {
  const parts = [r.description];
  if (r.end) {
    const t = new Date(r.end).getTime();
    // Figma F8.2: "Ended 14 Dec", "on sale until 4 Jan" (no weekday).
    parts.push(t < now ? `Ended ${dayMonth(r.end)}` : `on sale until ${dayMonth(r.end)}`);
  }
  return parts.filter(Boolean).join(" · ");
}

/* ── Body by stage ────────────────────────────────────────────────────── */

function TicketsBody({ stage, detail, summary, now, edit }: { stage: StageKey; detail: EventDetail; summary: EventSummary | undefined; now: number; edit?: number }) {
  const { rows, several, available } = useRows();
  const { values } = useDcEventForm();
  const [editing, setEditing] = React.useState<number | null>(edit ?? null);
  if (!available) {
    return (
      <DcNoticeBand
        tone="warn"
        title="Ticket types aren't available yet"
        body="They arrive with the next update of MyOtherApp. The event sells its tickets as before: its fee and places are on Details."
      />
    );
  }
  const paid = rows.some((r) => r.price > 0);
  const taken = rows.reduce((a, r) => a + r.sold, 0);
  const capSum = rows.every((r) => r.capacity !== null) ? rows.reduce((a, r) => a + (r.capacity ?? 0), 0) : null;
  const total = several ? (asNum(values.max_participants) ?? capSum) : rows[0]?.capacity ?? null;
  const revenue = rows.reduce((a, r) => a + r.revenue, 0);
  // The waitlist panel names the type when only one has people waiting.
  const waitingTypes = rows.filter((r) => r.waiting > 0);
  const waitType = waitingTypes.length === 1 ? waitingTypes[0]!.name : null;
  const sub = [
    rows.length === 1 ? "One kind of ticket" : `${rows.length} ticket types`,
    total !== null ? `${n(taken)} of ${n(total)} places ${paid ? "sold" : "taken"}` : `${n(taken)} ${paid ? "sold" : "taken"}`,
    paid ? `${rupees(revenue)} so far` : "free",
  ].join(" · ");

  if (stage === "live") return <OnTheDay rows={rows} summary={summary} detail={detail} total={total} taken={taken} onEdit={setEditing} editing={editing} />;
  if (stage === "closed") return <FinalNumbers rows={rows} summary={summary} eventName={detail.name} />;

  return (
    <div className="flex flex-col gap-5">
      <TitleRow title="Tickets & pricing" sub={sub} action={<AddType onAdded={setEditing} accent={editing === null} />} />
      {paid ? <GatewayNotice /> : null}
      <PlanEndsNotice eventStart={summary?.starts_at ?? detail.event_datetime ?? null} />
      {editing !== null && rows[editing] ? (
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_460px]">
          <CompactTypes rows={rows} active={editing} onPick={setEditing} />
          <TypeEditor key={editing} row={rows[editing]!} several={several} onClose={() => setEditing(null)} />
        </div>
      ) : (
        <TypesTable rows={rows} several={several} paid={paid} now={now} onEdit={setEditing} />
      )}
      {editing !== null && rows[editing] ? null : paid ? (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
          <CodesPanel />
          <div className="flex flex-col gap-4">
            <WaitlistCard paid={paid} typeName={waitType} />
            <SalesCard revenue={revenue} sold={taken} />
          </div>
        </div>
      ) : (
        <>
          <div className="grid items-start gap-4 lg:grid-cols-2">
            {several ? <TotalPlaces rows={rows} /> : <WaitlistCard paid={paid} typeName={waitType} />}
            <WhoGets />
          </div>
          {/* Figma F8.1 draws no waitlist for a free event with several types; it is switched on in Setup › Features. */}
          <div className="flex flex-col gap-0.5 rounded-dc-lg border border-dc-info-line bg-dc-link-soft px-4 py-3.5">
            <p className="dc-small-medium text-dc-ink">Discount codes and payouts aren&apos;t shown</p>
            <p className="dc-caption text-dc-text">They appear as soon as a ticket has a price. Free events don&apos;t need them.</p>
          </div>
        </>
      )}
      {/* Figma F8.2/F8.6: a paid event's page ends at Discount codes, Waitlist and Sales. Places come from the types ("214 of 250" is their sum)
          and who gets a ticket is set in Features, so neither panel is drawn. An overall cap set earlier that differs from the sum stays visible here. */}
      {paid && several && capSum !== null && asNum(values.max_participants) !== null && asNum(values.max_participants) !== capSum ? (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <TotalPlaces rows={rows} />
        </div>
      ) : null}
    </div>
  );
}

function TitleRow({ title, sub, action }: { title: string; sub: string; action?: React.ReactNode }) {
  return (
    // Figma Page Header: the action is centred on the 50px title block.
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-1">
        <h2 className="dc-title-l text-dc-ink">{title}</h2>
        <p className="dc-small text-dc-text">{sub}</p>
      </div>
      {action}
    </div>
  );
}

/* ── Add a type ───────────────────────────────────────────────────────── */

/** "Add ticket type": the second one turns one kind of ticket into a list (the first keeps the event's fee and places). */
function AddType({ onAdded, accent }: { onAdded: (index: number) => void; accent: boolean }) {
  const { form, eventId } = useDcEventForm();
  const { can } = useAccess();
  const several = Boolean(useWatch({ control: form.control, name: "several_types" }));
  const drafts = (useWatch({ control: form.control, name: "ticket_types" }) as TicketTypeDraft[] | undefined) ?? [];
  const gate = useLimitGate("ticket_types_per_event", several ? drafts.length : 1, { eventId });
  if (!can.edit_events) return null;
  const add = () => {
    if (gate.locked) return gate.prompt();
    const v = form.getValues();
    if (!several) {
      const first: TicketTypeDraft = {
        ...(drafts[0] ?? blankType()),
        name: drafts[0]?.name || DEFAULT_TYPE_NAME,
        price: v.has_fee ? Number(v.reg_fee) || 0 : 0,
        capacity: asNum(v.max_participants) ?? undefined,
      };
      form.setValue("ticket_types", [first, ...drafts.slice(1), blankType()], dirty);
      form.setValue("several_types", true, dirty);
      form.setValue("max_participants", "" as never, dirty);
      form.setValue("has_fee", false, dirty);
      form.setValue("reg_fee", undefined, dirty);
      onAdded(Math.max(1, drafts.length));
      return;
    }
    form.setValue("ticket_types", [...drafts, blankType()], dirty);
    onAdded(drafts.length);
  };
  return (
    <DcButton tone={accent ? "accent" : "secondary"} icon={gate.locked ? LockIcon : PlusIcon} onClick={add}>
      Add ticket type
    </DcButton>
  );
}

/* ── The table ────────────────────────────────────────────────────────── */

const TH = "dc-caption px-3 py-2 text-left font-normal uppercase tracking-[0.02em] text-dc-muted first:pl-5 last:pr-5";
/** The ticket-types table: cells 12 apart (right padding only), 20 at the sides. */
const TT = "dc-caption py-2 pr-3 text-left font-normal uppercase tracking-[0.02em] text-dc-muted first:pl-5 last:pr-5";

function TypesTable({ rows, several, paid, now, onEdit }: { rows: Row[]; several: boolean; paid: boolean; now: number; onEdit: (i: number) => void }) {
  return (
    <DcPanel>
      <DcPanelHeader eyebrow="Ticket types" meta={paid ? "Prices include GST" : "People pick one when they register"} />
      <table className="w-full border-collapse max-md:block">
        <thead className="border-y border-dc-line bg-dc-sunken max-md:hidden">
          <tr>
            {/* Figma F8.2 columns: name 518 · price 80 · places 120 · status 150 · menu 40, 12 apart, 20 at the sides. */}
            <th className={TT}>Ticket</th>
            <th className={cn(TT, "w-[92px] text-right")}>Price</th>
            <th className={cn(TT, "w-[132px]")}>Places</th>
            <th className={cn(TT, "w-[162px]")}>Status</th>
            <th className={cn(TT, "w-[60px]")}>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-dc-line max-md:block">
          {rows.map((r) => {
            const st = statusOf(r, now);
            const share = r.capacity ? r.sold / r.capacity : 0;
            return (
              <tr key={r.index} className="max-md:grid max-md:grid-cols-[1fr_auto] max-md:gap-x-3 max-md:gap-y-2 max-md:px-4 max-md:py-3.5">
                <td className="py-3 pr-3 pl-5 max-md:p-0">
                  <button type="button" onClick={() => onEdit(r.index)} className="flex flex-col gap-0.5 text-left">
                    <span className="dc-small-medium text-dc-ink hover:underline">{r.name}</span>
                    {subOf(r, now) ? <span className="dc-caption text-dc-text">{subOf(r, now)}</span> : null}
                  </button>
                </td>
                <td className="dc-small-medium py-3 pr-3 text-right text-dc-ink max-md:row-start-1 max-md:col-start-2 max-md:p-0">{priceText(r.price)}</td>
                <td className="py-3 pr-3 max-md:col-span-2 max-md:p-0">
                  {/* Figma Labeled Bar: 200 wide, running on under the status tag. */}
                  <span className="dc-small block text-dc-ink tabular-nums">
                    {n(r.sold)}
                    {r.capacity !== null ? ` / ${n(r.capacity)}` : ""}
                  </span>
                  {r.capacity !== null ? (
                    // Figma Labeled Bar: label 18, 4 apart, an 8px bar.
                    <span className="mt-1 block md:w-[120px]">
                      <DcDataBar share={st.word === "Ended" ? 1 : share} tone={st.word === "Ended" ? "muted" : share >= 1 ? "warn" : "data"} className="md:w-[200px]" />
                    </span>
                  ) : null}
                </td>
                <td className="relative py-3 pr-3 max-md:p-0">
                  <span className="relative z-10 flex flex-wrap items-center gap-1.5">
                    <DcTag tone={st.tone} dot={st.dot} size="sm">
                      {st.word}
                    </DcTag>
                    {r.hidden && st.word !== "Hidden · own link" ? (
                      <DcTag tone="neutral" dot={false} size="sm">
                        Hidden
                      </DcTag>
                    ) : null}
                    {r.waiting > 0 ? (
                      <DcTag tone="neutral" dot={false} size="sm">
                        {n(r.waiting)} waiting
                      </DcTag>
                    ) : null}
                  </span>
                </td>
                <td className="py-3 pr-5 text-right max-md:row-start-3 max-md:col-start-2 max-md:p-0">
                  <TypeMenu row={r} count={rows.length} several={several} onEdit={() => onEdit(r.index)} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </DcPanel>
  );
}

const ITEM = "dc-body gap-2.5 rounded-dc px-2.5 py-2 text-dc-ink focus:bg-dc-sunken focus:text-dc-ink [&_svg]:text-dc-muted";

function TypeMenu({ row, count, several, onEdit }: { row: Row; count: number; several: boolean; onEdit: () => void }) {
  const { form } = useDcEventForm();
  const { can } = useAccess();
  const [confirm, setConfirm] = React.useState(false);
  if (!can.edit_events) return null;
  const drafts = () => (form.getValues("ticket_types") ?? []) as TicketTypeDraft[];
  const move = (to: number) => {
    const list = [...drafts()];
    const [it] = list.splice(row.index, 1);
    list.splice(to, 0, it!);
    form.setValue("ticket_types", list, dirty);
  };
  const copy = async () => {
    if (!row.link) return;
    try {
      await navigator.clipboard.writeText(row.link);
      toast.success(`Link for ${row.name} copied`);
    } catch {
      window.prompt("Copy this link", row.link);
    }
  };
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" aria-label={`More for ${row.name}`} className="-my-0.5 inline-grid size-9 place-items-center rounded-dc-img text-dc-muted hover:bg-dc-sunken hover:text-dc-ink data-[state=open]:bg-dc-sunken">
            {/* Figma App Icon Button: 36 square, an 18px icon at 1.5. */}
            <MoreHorizontalIcon className="size-[18px]" strokeWidth={1.5} aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="dc w-56 rounded-dc-lg border border-dc-line bg-dc-bg p-1 shadow-[0_8px_24px_rgba(17,24,39,0.08)]">
          <DropdownMenuItem className={ITEM} onClick={onEdit}>
            <PencilIcon className="size-4" strokeWidth={1.75} /> Edit
          </DropdownMenuItem>
          {row.link ? (
            <DropdownMenuItem className={ITEM} onClick={() => void copy()}>
              <CopyIcon className="size-4" strokeWidth={1.75} /> Copy its link
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem className={ITEM} onClick={() => form.setValue(`ticket_types.${row.index}.is_hidden`, !row.hidden, dirty)}>
            {row.hidden ? <EyeIcon className="size-4" strokeWidth={1.75} /> : <EyeOffIcon className="size-4" strokeWidth={1.75} />} {row.hidden ? "Show on the event page" : "Hide: sell by link only"}
          </DropdownMenuItem>
          {several && count > 1 ? (
            <>
              <DropdownMenuSeparator className="bg-dc-line" />
              <DropdownMenuItem className={ITEM} disabled={row.index === 0} onClick={() => move(row.index - 1)}>
                <ArrowUpIcon className="size-4" strokeWidth={1.75} /> Move up
              </DropdownMenuItem>
              <DropdownMenuItem className={ITEM} disabled={row.index === count - 1} onClick={() => move(row.index + 1)}>
                <ArrowDownIcon className="size-4" strokeWidth={1.75} /> Move down
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-dc-line" />
              <DropdownMenuItem className={cn(ITEM, "text-dc-live focus:text-dc-live [&_svg]:text-dc-live")} disabled={row.held} onClick={() => setConfirm(true)}>
                <Trash2Icon className="size-4" strokeWidth={1.75} /> {row.held ? "People hold it: hide instead" : "Remove"}
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent className="dc rounded-dc-modal border-dc-line bg-dc-bg">
          <AlertDialogHeader>
            <AlertDialogTitle className="dc-title-m text-dc-ink">Remove “{row.name}”?</AlertDialogTitle>
            <AlertDialogDescription className="dc-body text-dc-text">Nobody holds it yet. It goes when you save.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="dc-body-medium h-9 rounded-dc-img border-dc-line bg-dc-bg text-dc-ink">Keep it</AlertDialogCancel>
            <AlertDialogAction
              className="dc-body-medium h-9 rounded-dc-img bg-dc-live text-white hover:opacity-90"
              onClick={() =>
                form.setValue(
                  "ticket_types",
                  drafts().filter((_, i) => i !== row.index),
                  dirty
                )
              }
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/** The list beside the edit panel: names and places, the one being edited marked. */
function CompactTypes({ rows, active, onPick }: { rows: Row[]; active: number; onPick: (i: number) => void }) {
  return (
    // Figma F8.3: while one type is being edited the whole list sits back at 55% (a hover or focus brings it forward).
    <DcPanel className="opacity-55 transition-opacity hover:opacity-100 focus-within:opacity-100">
      <DcPanelHeader eyebrow="Ticket types" />
      <ul className="flex flex-col divide-y divide-dc-line">
        {rows.map((r) => (
          <li key={r.index}>
            <button type="button" onClick={() => onPick(r.index)} aria-current={r.index === active ? "true" : undefined} className={cn("flex w-full items-center gap-3 px-5 py-3 text-left transition-colors", r.index === active ? "bg-dc-accent-soft" : "hover:bg-dc-subtle")}>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="dc-small-medium text-dc-ink">{r.name}</span>
                {r.description ? <span className="dc-caption truncate text-dc-muted">{r.description}</span> : null}
              </span>
              <span className="dc-small shrink-0 text-dc-text tabular-nums">
                {n(r.sold)}
                {r.capacity !== null ? ` / ${n(r.capacity)}` : ""}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </DcPanel>
  );
}

/* ── Edit ticket type (F8.3) ──────────────────────────────────────────── */

/** Figma F8.3 draws the editor's boxes with the light line (--dc-line), not the field line. */
const EDIT_LINE = "border-dc-line";

/** `locked`: on the day (Figma F8.4 "Prices and ticket types are locked on the day"), only Places can change. */
function TypeEditor({ row, several, locked = false, onClose }: { row: Row; several: boolean; locked?: boolean; onClose: () => void }) {
  const { form, eventId, save, saving, savedAt } = useDcEventForm();
  const plan = useEventPlan(eventId);
  const priceLock = plan.featureLock("tickets");
  const i = row.index;
  // What the fields held when the panel opened: Cancel puts them back.
  const [snapshot] = React.useState(() => {
    const v = form.getValues();
    return { ticket_types: v.ticket_types, several_types: v.several_types, has_fee: v.has_fee, reg_fee: v.reg_fee, max_participants: v.max_participants };
  });
  const opened = React.useRef(savedAt);
  React.useEffect(() => {
    if (savedAt !== opened.current) onClose();
  }, [savedAt, onClose]);
  const cancel = () => {
    for (const [k, v] of Object.entries(snapshot)) form.setValue(k as never, v as never, dirty);
    onClose();
  };
  const draft = useWatch({ control: form.control, name: `ticket_types.${i}` }) as TicketTypeDraft | undefined;
  const hidden = Boolean(draft?.is_hidden);
  const link = hiddenTypeLink({ is_hidden: hidden, link: draft?.link });
  // Figma's short link ("myo.app/e/gemini-hack/t/app-track"): a backend ask, read when it comes (the full link otherwise).
  const shortLink = link ? (draft?.short_link ?? null) : null;
  const errs = (form.formState.errors.ticket_types as unknown as Record<string, Record<string, { message?: string }>> | undefined)?.[i] ?? {};

  const priceValue = several ? (draft?.price ?? "") : row.price || 0;
  const setPrice = (raw: string) => {
    if (several) return form.setValue(`ticket_types.${i}.price`, raw as never, dirty);
    const v = Number(raw) || 0;
    form.setValue("has_fee", v > 0, dirty);
    form.setValue("reg_fee", (v > 0 ? v : undefined) as never, dirty);
  };
  const placesValue = several ? (draft?.capacity ?? "") : (form.getValues("max_participants") ?? "");
  const setPlaces = (raw: string) => (several ? form.setValue(`ticket_types.${i}.capacity`, raw as never, dirty) : form.setValue("max_participants", raw as never, dirty));
  const priceDisabled = priceLock !== null && !(Number(priceValue) > 0);

  return (
    <DcPanel>
      <DcPanelHeader eyebrow="Edit ticket type" meta={row.name} />
      <div className="flex flex-col gap-4 px-5 py-5">
        <DcField label="Name" htmlFor="tt-name" error={errs.name?.message}>
          <input id="tt-name" disabled={locked} className={cn(dcInput, EDIT_LINE)} maxLength={80} {...form.register(`ticket_types.${i}.name`)} placeholder={i === 0 ? DEFAULT_TYPE_NAME : "Student, VIP, Early bird…"} />
        </DcField>
        {/* Figma F8.3 "price + places" is 88 tall (its focused Places box is 42): the row keeps that height so the fields below sit where Figma has them. */}
        <div className="grid gap-3 sm:min-h-[88px] sm:grid-cols-2">
          <DcField label="Price" htmlFor="tt-price" error={errs.price?.message} hint={priceDisabled ? "Paid tickets need a plan with tickets." : "0 = free"}>
            <span className="relative flex items-center">
              <span aria-hidden="true" className="dc-small pointer-events-none absolute left-3 text-dc-muted">
                ₹
              </span>
              <input id="tt-price" type="number" min="0" step="any" inputMode="decimal" className={cn(dcInput, EDIT_LINE, "pl-7")} value={String(priceValue)} disabled={priceDisabled || locked} onChange={(e) => setPrice(e.target.value)} />
            </span>
          </DcField>
          <DcField label="Places" htmlFor="tt-places" error={errs.capacity?.message} hint={row.sold > 0 ? `Can go up, not below ${n(row.sold)}` : "Blank: no cap"}>
            <input id="tt-places" type="number" min={row.sold || 0} step="1" inputMode="numeric" className={cn(dcInput, EDIT_LINE)} value={String(placesValue ?? "")} onChange={(e) => setPlaces(e.target.value)} placeholder="No cap" />
          </DcField>
        </div>
        <DcField label="Description · optional" htmlFor="tt-desc" error={errs.description?.message}>
          <input id="tt-desc" disabled={locked} className={cn(dcInput, EDIT_LINE)} maxLength={500} {...form.register(`ticket_types.${i}.description`)} placeholder="Who it is for, what it includes" />
        </DcField>
        {/* Figma F8.3: written dates ("Now", "Sat 19 Dec, 18:00"), no captions; the per-person limit isn't on this form (a value set earlier is kept). */}
        <div className="grid gap-3 sm:grid-cols-2">
          <DcField label="On sale from" htmlFor="tt-start" error={errs.sales_start?.message}>
            <DcDateTimeInput id="tt-start" disabled={locked} className={EDIT_LINE} value={draft?.sales_start as string | undefined} placeholder="Now" invalid={Boolean(errs.sales_start)} onChange={(v) => form.setValue(`ticket_types.${i}.sales_start`, v as never, dirty)} />
          </DcField>
          <DcField label="Until" htmlFor="tt-end" error={errs.sales_end?.message}>
            <DcDateTimeInput id="tt-end" disabled={locked} className={EDIT_LINE} value={draft?.sales_end as string | undefined} placeholder="When sign-up closes" invalid={Boolean(errs.sales_end)} onChange={(v) => form.setValue(`ticket_types.${i}.sales_end`, v as never, dirty)} />
          </DcField>
        </div>
        <div className="flex flex-col gap-2.5 rounded-dc-lg border border-dc-line px-3.5 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="dc-small-medium text-dc-ink">Hidden — sold only through its own link</span>
              <span className="dc-caption text-dc-text">It won&apos;t show on the event page.</span>
            </div>
            <DcSwitch on={hidden} label="Hidden" disabled={locked} onChange={(v) => form.setValue(`ticket_types.${i}.is_hidden`, v, dirty)} />
          </div>
          {hidden ? (
            link ? (
              <div className="flex items-center gap-2 rounded-dc-img bg-dc-sunken py-2 pr-2 pl-3">
                <span className="dc-mono min-w-0 flex-1 truncate text-dc-ink">{(shortLink ?? link).replace(/^https?:\/\//, "")}</span>
                <DcButton
                  size="sm"
                  onClick={() =>
                    void navigator.clipboard.writeText(shortLink ?? link).then(
                      () => toast.success("Link copied"),
                      () => window.prompt("Copy this link", shortLink ?? link)
                    )
                  }
                >
                  Copy
                </DcButton>
              </div>
            ) : (
              <p className="dc-caption text-dc-muted">Once saved, its link shows here.</p>
            )
          ) : null}
        </div>
        {row.held ? (
          <div className="flex flex-col gap-0.5 rounded-dc-lg bg-dc-warn-bg px-4 py-3.5">
            <p className="dc-small-medium text-dc-ink">
              {n(row.sold)} {row.sold === 1 ? "person already holds" : "people already hold"} this ticket
            </p>
            <p className="dc-caption text-dc-text">Changes apply to new registrations. It can be hidden, but not deleted.</p>
          </div>
        ) : null}
        <div className="flex items-center gap-2">
          <DcButton tone="accent" disabled={saving} onClick={save}>
            {saving ? "Saving…" : "Save changes"}
          </DcButton>
          <DcButton tone="ghost" disabled={saving} onClick={cancel}>
            Cancel
          </DcButton>
        </div>
      </div>
    </DcPanel>
  );
}

/* ── Side panels ──────────────────────────────────────────────────────── */

function TotalPlaces({ rows }: { rows: Row[] }) {
  const { form } = useDcEventForm();
  const value = useWatch({ control: form.control, name: "max_participants" });
  const total = asNum(value);
  const [open, setOpen] = React.useState(false);
  const sum = rows.every((r) => r.capacity !== null) ? rows.reduce((a, r) => a + (r.capacity ?? 0), 0) : null;
  return (
    <DcPanel>
      <DcPanelHeader eyebrow="Total places" meta="Optional" />
      {/* Figma panel body: 20 all round, 14 between. */}
      <div className="flex flex-col gap-3.5 p-5">
        {open || total !== null ? (
          <DcField label="Across every ticket type" htmlFor="f-max_participants" hint="Sign-up stops at this number, even with places left on a type. Blank: no total.">
            <input id="f-max_participants" type="number" min="0" inputMode="numeric" className={cn(dcInput, "max-w-[200px]")} value={value === undefined || value === null ? "" : String(value)} onChange={(e) => form.setValue("max_participants", e.target.value as never, dirty)} />
          </DcField>
        ) : (
          <>
            <p className="dc-small text-dc-text">No total cap — each ticket type has its own places{sum !== null ? ` (${n(sum)} in all)` : ""}.</p>
            <DcButton size="sm" className="self-start" onClick={() => setOpen(true)}>
              Set a total
            </DcButton>
          </>
        )}
      </div>
    </DcPanel>
  );
}

function WhoGets() {
  const { values, eventId } = useDcEventForm();
  const review = Boolean(values.requires_approval);
  return (
    <DcPanel>
      <DcPanelHeader eyebrow="Who gets a ticket" meta="From Features" />
      <div className="flex items-center gap-2.5 p-5">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="dc-small-medium text-dc-ink">{review ? "You review registrations first" : "Everyone who signs up"}</p>
          <p className="dc-caption text-dc-text">{review ? "People get their ticket after you confirm them in Review queue." : "People get their ticket the moment they register."}</p>
        </div>
        <DcButton size="sm" href={`${V2}/events/${eventId}/setup/features`}>
          Change
        </DcButton>
      </div>
    </DcPanel>
  );
}

const CODE_TONE: Record<CodeStatus, TagTone> = { active: "good", scheduled: "info", expired: "neutral", used_up: "neutral", inactive: "neutral" };

function CodesPanel() {
  const { eventId } = useDcEventForm();
  const { can } = useAccess();
  const codes = useDiscountCodes({ eventId });
  const gate = useFeatureGate("coupons", { eventId });
  const [editing, setEditing] = React.useState<DiscountCode | null>(null);
  const [deleting, setDeleting] = React.useState<DiscountCode | null>(null);
  const [open, setOpen] = React.useState(false);
  const [opened, setOpened] = React.useState(0);
  if (codes.data === null || !can.edit_events) return null;
  const start = (c: DiscountCode | null) => {
    setEditing(c);
    setOpened((x) => x + 1);
    setOpen(true);
  };
  const list = codes.data ?? [];
  return (
    <DcPanel>
      <header className="flex min-h-[50px] items-center gap-3 border-b border-dc-line px-5 py-2.5">
        <h2 className="dc-eyebrow min-w-0 flex-1 text-dc-muted">Discount codes</h2>
        {list.length ? <span className="dc-small text-dc-muted">{list.length === 1 ? "1 code" : `${list.length} codes`}</span> : null}
        <button type="button" onClick={gate.locked ? gate.prompt : () => start(null)} className="dc-small-medium inline-flex items-center gap-1 text-dc-link hover:underline">
          {gate.locked ? <LockIcon className="size-3.5" aria-hidden="true" /> : null}New code
        </button>
      </header>
      {codes.isPending ? (
        <p className="dc-small px-5 py-4 text-dc-muted">Loading codes…</p>
      ) : codes.isError ? (
        <p className="dc-small px-5 py-4 text-dc-muted">The codes could not load. Try again in a moment.</p>
      ) : list.length === 0 ? (
        <p className="dc-small px-5 py-5 text-dc-text">No codes yet. Make one for early birds, members or a partner: people type it when they register and the price drops for them.</p>
      ) : (
        // Figma F8.2: a 33px head, then 53px rows: code · off 80 · used 80 (right) · status 90 (right), 12 apart, 20 in.
        <div role="table" aria-label="Discount codes">
          <div role="row" className="dc-caption grid h-[34px] grid-cols-[minmax(0,1fr)_80px_80px_90px] items-center gap-3 border-y border-dc-line bg-dc-sunken px-5 uppercase text-dc-muted max-sm:hidden">
            <span role="columnheader">Code</span>
            <span role="columnheader">Off</span>
            <span role="columnheader" className="text-right">Used</span>
            <span role="columnheader" className="sr-only">Status</span>
          </div>
          <div className="divide-y divide-dc-line">
            {list.map((c) => (
              <CodeRow key={c.id} c={c} onEdit={() => start(c)} />
            ))}
          </div>
        </div>
      )}
      <DeleteCode code={deleting} onClose={() => setDeleting(null)} />
      <DiscountCodeDialog key={opened} open={open} onOpenChange={setOpen} code={editing} eventId={eventId} onDelete={editing ? () => (setOpen(false), setDeleting(editing)) : undefined} />
    </DcPanel>
  );
}

/** One code (F8.2): the code opens it to change, turn off or delete; no row menu, as Figma draws none. */
function CodeRow({ c, onEdit }: { c: DiscountCode; onEdit: () => void }) {
  return (
    <div role="row" className="grid min-h-[52px] grid-cols-[minmax(0,1fr)_80px_80px_90px] items-center gap-3 px-5 py-3 max-sm:grid-cols-[minmax(0,1fr)_auto] max-sm:gap-1 max-sm:px-4">
      <span role="cell" className="flex min-w-0 flex-wrap items-center gap-3">
        <button type="button" onClick={onEdit} className="dc-mono-medium text-dc-ink hover:underline">
          {c.code}
        </button>
        {!c.event_id ? (
          <DcTag tone="neutral" dot={false}>
            Club-wide
          </DcTag>
        ) : null}
      </span>
      <span role="cell" className="dc-small text-dc-ink max-sm:hidden">{codeValueText(c).replace(" off", "")}</span>
      <span role="cell" className="dc-small text-right text-dc-text max-sm:hidden">
        {n(c.uses)}
        {c.max_uses ? ` / ${n(c.max_uses)}` : ""}
      </span>
      <span role="cell" className="flex justify-end">
        <DcTag tone={CODE_TONE[c.status]} dot={c.status === "active"}>
          {CODE_STATUS_LABEL[c.status]}
        </DcTag>
      </span>
    </div>
  );
}

function DeleteCode({ code, onClose }: { code: DiscountCode | null; onClose: () => void }) {
  const remove = useDeleteDiscountCode();
  return (
    <AlertDialog open={code !== null} onOpenChange={(o) => !o && onClose()}>
      <AlertDialogContent className="dc rounded-dc-modal border-dc-line bg-dc-bg">
        <AlertDialogHeader>
          <AlertDialogTitle className="dc-title-m text-dc-ink">Delete {code?.code}?</AlertDialogTitle>
          <AlertDialogDescription className="dc-body text-dc-text">Nobody can use it after this. Tickets already bought with it keep their price.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="dc-body-medium h-9 rounded-dc-img border-dc-line bg-dc-bg text-dc-ink">Keep it</AlertDialogCancel>
          <AlertDialogAction className="dc-body-medium h-9 rounded-dc-img bg-dc-live text-white hover:opacity-90" onClick={() => code && remove.mutate({ id: code.id, code: code.code })}>
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function WaitlistCard({ paid, typeName }: { paid: boolean; typeName?: string | null }) {
  const { eventId } = useDcEventForm();
  const { can } = useAccess();
  const list = useWaitlist(eventId);
  const settings = useWaitlistSettings(eventId);
  const gate = useFeatureGate("waitlist", { eventId });
  if (list.data === null || list.isError) return null;
  const s = list.data?.settings;
  const counts = list.data?.counts ?? {};
  const waiting = counts.waiting ?? 0;
  const offered = counts.offered ?? 0;
  const claimed = counts.claimed ?? 0;
  const allowed = s?.allowed !== false && !gate.locked;
  // F8.2: "2 seats offered · 1 paid · 1 waiting to pay".
  const line = [
    offered + claimed ? `${n(offered + claimed)} ${offered + claimed === 1 ? "seat" : "seats"} offered` : null,
    claimed ? `${n(claimed)} ${paid ? "paid" : "took their place"}` : null,
    offered ? `${n(offered)} ${paid ? "waiting to pay" : "deciding"}` : null,
    !offered && !claimed && waiting ? `${n(waiting)} on the list` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const hasList = s?.enabled || (list.data?.total ?? 0) > 0;
  return (
    <DcPanel>
      {/* The list itself is the guest list's Waitlist chip. */}
      {/* F8.2: "Waitlist · Professional" and "14 waiting", which opens the list (the guest list's Waitlist chip). */}
      <DcPanelHeader
        eyebrow={typeName ? `Waitlist · ${typeName}` : "Waitlist"}
        meta={
          hasList ? (
            <Link href={`${V2}/events/${eventId}/guests?f=waitlist`} className="hover:text-dc-ink hover:underline">
              {waiting ? `${n(waiting)} waiting` : "The list"}
            </Link>
          ) : undefined
        }
      />
      <div className="flex flex-col gap-3.5 p-5">
        <div className="flex items-center gap-2.5">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p className="dc-small-medium text-dc-ink">Offer a seat when one frees up</p>
            <p className="dc-caption text-dc-text">
              {allowed ? `The next person gets ${s?.offer_hours ?? 24} hours to ${paid ? "pay" : "take the place"} before it moves on.` : "Your plan doesn't have the waitlist."}
            </p>
          </div>
          {can.edit_events ? (
            <DcSwitch on={Boolean(s?.enabled)} label="Waitlist" disabled={!s || settings.isPending} onChange={(v) => (allowed ? settings.mutate({ enabled: v }) : gate.prompt())} />
          ) : null}
        </div>
        {line ? <p className="dc-caption text-dc-muted">{line}</p> : null}
      </div>
    </DcPanel>
  );
}

function SalesCard({ revenue, sold }: { revenue: number; sold: number }) {
  const { eventId } = useDcEventForm();
  return (
    <DcPanel>
      <DcPanelHeader eyebrow="Sales so far" action="Money →" href={`${V2}/events/${eventId}/closeout/money`} />
      <div className="flex flex-col gap-3.5 p-5">
        <p className="dc-title-l text-dc-ink">{rupees(revenue)}</p>
        <p className="dc-caption text-dc-text">
          {n(sold)} {sold === 1 ? "ticket" : "tickets"} · before discounts and fees. The full ledger lives in Closeout › Money.
        </p>
      </div>
    </DcPanel>
  );
}

/** F8.6: the club takes money through MyOtherApp until it connects its own Razorpay. */
function GatewayNotice() {
  const gw = useGateway();
  const g = gw.data;
  if (!g || !g.available || g.connected) return null;
  return (
    <div className="flex flex-col gap-3 rounded-dc-lg border border-dc-info-line bg-dc-link-soft px-4 py-[13px] sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="dc-small-medium text-dc-ink">Payments go through MyOtherApp</p>
        <p className="dc-caption text-dc-text">
          The club hasn&apos;t connected its own Razorpay, so MyOtherApp collects ticket money and pays the club after the event, minus fees.{g.can_manage ? "" : " Only the owner can connect one."}
        </p>
      </div>
      <DcButton size="sm" href={`${V2}/settings/payments`}>
        {g.can_manage ? "Connect Razorpay" : "How payouts work"}
      </DcButton>
    </div>
  );
}

/** When the club falls back to Free: a free trial with no plan picked, a gift plan's end, or a cancelled plan's last day. Null: it doesn't. */
export function freeFrom(ent: Pick<Entitlements, "plan_key" | "trial" | "chosen_plan" | "complimentary" | "comp_ends_at" | "status" | "current_period_end"> | null | undefined): string | null {
  if (!ent || !ent.plan_key || ent.plan_key === FREE_PLAN) return null;
  if (ent.trial && !ent.chosen_plan) return ent.trial.ends_at;
  if (ent.complimentary) return ent.comp_ends_at ?? null;
  if (ent.status === "cancelled" && ent.current_period_end) return ent.current_period_end;
  return null;
}

const dayMonthOf = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

/** Figma F8.6: "The club moves to the Free plan on 30 Dec" when that comes before this event. */
function PlanEndsNotice({ eventStart }: { eventStart: string | null }) {
  const { role } = useAccess();
  const ent = useEntitlements();
  const plans = usePlans();
  const club = useMyClub();
  const from = freeFrom(ent.data);
  if (!from || !eventStart || new Date(from).getTime() >= new Date(eventStart).getTime()) return null;
  const free = plans.data?.plans.find((p) => p.key === FREE_PLAN)?.limits ?? {};
  const events = free.events_per_month;
  const regs = free.registrations_per_event ?? free.registrations_per_month;
  const allows = [typeof events === "number" ? `${n(events)} event${events === 1 ? "" : "s"}` : null, typeof regs === "number" ? `${n(regs)} registrations` : null].filter(Boolean).join(" and ");
  const owner = role === "owner";
  const email = (club.data as { email?: string | null } | undefined)?.email ?? null;
  return (
    <div className="flex flex-col gap-3 rounded-dc-lg bg-dc-warn-bg px-4 py-3.5 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="dc-small-medium text-dc-ink">The club moves to the Free plan on {dayMonthOf(from)}</p>
        <p className="dc-caption text-dc-text">
          This event is on {dayMonthOf(eventStart)}. Free allows {allows || "less"}, with fewer message credits. {owner ? "Renew before then to keep the plan." : "Ask the owner to renew before then."}
        </p>
      </div>
      {owner ? (
        <DcButton size="sm" href={`${V2}/settings/plan`}>
          Renew the plan
        </DcButton>
      ) : (
        <DcButton size="sm" href={email ? `mailto:${email}?subject=${encodeURIComponent("Renew our plan before the event")}` : `${V2}/settings/plan`}>
          Ask the owner
        </DcButton>
      )}
    </div>
  );
}

/* ── On the day (F8.4) ────────────────────────────────────────────────── */

function OnTheDay({ rows, summary, detail, total, taken, onEdit, editing }: { rows: Row[]; summary: EventSummary | undefined; detail: EventDetail; total: number | null; taken: number; onEdit: (i: number | null) => void; editing: number | null }) {
  const { form, values } = useDcEventForm();
  const [now] = React.useState(() => Date.now());
  const walkIns = summary?.analytics?.via?.find((v) => v.via === "walkup")?.admits ?? 0;
  const regEnd = values.reg_enddate || summary?.starts_at || detail.event_datetime;
  const closed = regEnd ? new Date(regEnd).getTime() < now : false;
  const several = rows.length > 1;
  // Per-type door sales (G23): known once the server sends sell_at_door.
  const doorKnown = rows.some((r) => r.door !== null);
  const doorRows = rows.filter((r) => r.door);
  const leftOf = (list: Row[]) => (list.every((r) => r.capacity !== null) ? list.reduce((a, r) => a + Math.max(0, (r.capacity ?? 0) - r.sold), 0) : null);
  const left = doorKnown ? leftOf(doorRows) : total !== null ? Math.max(0, total - taken) : null;
  const leftCaption = !doorKnown ? (left !== null ? "Places nobody holds yet" : "No total set") : doorRows.length === 0 ? "Door sales are off" : doorRows.length === rows.length ? "Every ticket type" : `${listOf(doorRows.map((r) => r.name))} only`;
  const sub = [
    closed ? `Online sign-up closed${regEnd ? ` at ${clock(new Date(regEnd).toISOString())}` : ""}` : "Online sign-up still open",
    doorKnown ? (doorRows.length ? `door sales open for ${listOf(doorRows.map((r) => r.name))}` : "no door sales") : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const setDoor = (r: Row, on: boolean) => {
    if (r.door === null) {
      toast.message("Selling at the door per ticket type isn't on yet", { description: "Walk-ins are added from door mode meanwhile." });
      return;
    }
    form.setValue(`ticket_types.${r.index}.sell_at_door`, on, dirty);
  };
  if (editing !== null && rows[editing]) {
    return (
      <div className="flex flex-col gap-5">
        <TitleRow title="Tickets & pricing" sub="On the day: places can go up; the rest is locked" />
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_460px]">
          <CompactTypes rows={rows} active={editing} onPick={onEdit} />
          <TypeEditor key={editing} row={rows[editing]!} several={several} locked onClose={() => onEdit(null)} />
        </div>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-5">
      <TitleRow title="Tickets & pricing" sub={sub} />
      <div className="grid gap-4 sm:grid-cols-3">
        {/* F8.4: the smaller stat cards (mono caps label, 24px figure). */}
        <DcKpiCard compact label="Taken" value={total !== null ? `${n(taken)} / ${n(total)}` : n(taken)} caption={walkIns ? `Includes ${n(walkIns)} walk-ins` : "Across every ticket type"} />
        <DcKpiCard compact label="Left at the door" value={left !== null ? n(left) : "No cap"} caption={leftCaption} />
        <DcKpiCard compact label="Came so far" value={n(summary?.checked_in ?? 0)} caption="Checked in at the door" />
      </div>
      <DcPanel>
        <DcPanelHeader eyebrow="At the door" meta="Walk-ins get the ticket you allow here" />
        {/* Figma F8.4 grid: ticket · places 120 · sell at the door 150 · status 120, 12 apart, 20 in. */}
        <div role="row" className="dc-caption grid h-[34px] grid-cols-[minmax(0,1fr)_120px_150px_120px] items-center gap-3 border-y border-dc-line bg-dc-sunken px-5 uppercase text-dc-muted max-md:hidden">
          <span role="columnheader">Ticket</span>
          <span role="columnheader">Places</span>
          <span role="columnheader">Sell at the door</span>
          <span role="columnheader">Status</span>
        </div>
        <ul className="flex flex-col divide-y divide-dc-line">
          {rows.map((r) => {
            const free = r.capacity !== null ? Math.max(0, r.capacity - r.sold) : null;
            return (
              <li key={r.index} className="grid grid-cols-[minmax(0,1fr)_120px_150px_120px] items-center gap-3 px-5 py-3 max-md:grid-cols-[minmax(0,1fr)_auto] max-md:px-4">
                <button type="button" onClick={() => onEdit(r.index)} className="flex min-w-0 flex-col gap-0.5 text-left max-md:col-span-2">
                  <span className="dc-small-medium text-dc-ink hover:underline">{r.name}</span>
                  {r.description ? <span className="dc-caption text-dc-muted">{r.description}</span> : null}
                </button>
                <span className="min-w-0">
                  <span className="dc-small block text-dc-ink tabular-nums">
                    {n(r.sold)}
                    {r.capacity !== null ? ` / ${n(r.capacity)}` : ""}
                  </span>
                  {/* Figma Labeled Bar: 200 wide, running on under the switch. */}
                  {r.capacity !== null ? <DcDataBar share={r.sold / r.capacity} tone={free === 0 ? "warn" : "data"} className="relative mt-1 md:w-[200px]" /> : null}
                </span>
                <span className="relative z-10 flex items-center gap-2">
                  <DcSwitch on={Boolean(r.door)} label={`Sell ${r.name} at the door`} onChange={(v) => setDoor(r, v)} />
                  <span className={cn("dc-small", r.door ? "text-dc-ink" : "text-dc-text")}>{r.door ? "On" : "Off"}</span>
                </span>
                <span>
                  {free === 0 ? (
                    <DcTag tone="warn">Full</DcTag>
                  ) : doorKnown && !r.door ? (
                    <DcTag tone="neutral" dot={false}>
                      Closed
                    </DcTag>
                  ) : (
                    <DcTag tone="good">{free === null ? "No cap" : `${n(free)} left`}</DcTag>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      </DcPanel>
      <div className="flex flex-col gap-0.5 rounded-dc-lg border border-dc-info-line bg-dc-link-soft px-4 py-3.5">
        <p className="dc-small-medium text-dc-ink">Prices and ticket types are locked on the day</p>
        <p className="dc-caption text-dc-text">You can still add places or switch door sales. Turning door sales off stops them on every door device at once.</p>
      </div>
    </div>
  );
}

/** "General", "General and App Track", "General, App Track and Business Track". */
function listOf(names: string[]): string {
  return names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/* ── Final numbers (F8.5) ─────────────────────────────────────────────── */

function FinalNumbers({ rows, summary, eventName }: { rows: Row[]; summary: EventSummary | undefined; eventName: string }) {
  const registered = summary?.registered ?? rows.reduce((a, r) => a + r.sold, 0);
  const came = summary?.checked_in ?? 0;
  const byType = rows.every((r) => r.came !== null);
  const typeWalkIns = rows.some((r) => r.walkIns !== null) ? rows.reduce((a, r) => a + (r.walkIns ?? 0), 0) : null;
  const walkIns = typeWalkIns ?? summary?.analytics?.via?.find((v) => v.via === "walkup")?.admits ?? 0;
  const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : null);
  const notes = finalNotes(rows, walkIns);
  const download = () => {
    const lines = [["Ticket", "Taken", "Came", "No-shows", "Show-up"], ...rows.map((r) => [r.name, r.sold, r.came ?? "", r.came !== null ? Math.max(0, r.sold - r.came) : "", r.came !== null && r.sold ? `${pct(r.came, r.sold)}%` : ""]), ["All tickets", registered, came, Math.max(0, registered - came), registered ? `${pct(came, registered)}%` : ""]];
    const csv = lines.map((l) => l.map((v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v))).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `${eventName.replace(/[^\w]+/g, "-").replace(/^-|-$/g, "").toLowerCase() || "event"}-tickets.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  // Figma F8.5 grid: ticket · taken 60 · came 60 · no-shows 80 · show-up 150, 12 apart, 20 in.
  const GRID = "grid grid-cols-[minmax(0,1fr)_60px_60px_80px_150px] items-center gap-3 px-5 max-sm:grid-cols-[minmax(0,1fr)_60px_60px]";
  const showUp = (a: number | null, b: number) => {
    const v = a !== null ? pct(a, b) : null;
    if (v === null) return <span className="dc-small text-dc-muted max-sm:hidden">—</span>;
    return (
      <span className="flex items-center gap-2 max-sm:hidden">
        <DcDataBar share={v / 100} tone="data" className="min-w-0 flex-1" />
        <span className={cn("dc-small-medium w-9 shrink-0 tabular-nums", v < 60 ? "text-dc-text" : "text-dc-ink")}>{v}%</span>
      </span>
    );
  };
  return (
    <div className="flex flex-col gap-5">
      <TitleRow
        title="Tickets & pricing"
        sub="Locked · final numbers"
        action={
          <DcButton onClick={download}>Download CSV</DcButton>
        }
      />
      <div className="flex flex-col gap-0.5 rounded-dc-lg bg-dc-sunken px-4 py-3.5">
        <p className="dc-small-medium text-dc-ink">Ticket types are locked now the event is over</p>
        <p className="dc-caption text-dc-text">An owner can reopen them from Closeout if something needs fixing.</p>
      </div>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <DcPanel>
          <DcPanelHeader eyebrow="Taken → came" meta={rows.length === 1 ? "1 ticket type" : `${rows.length} ticket types`} />
          <div role="row" className={cn(GRID, "dc-caption h-[34px] border-y border-dc-line bg-dc-sunken uppercase text-dc-muted")}>
            <span role="columnheader">Ticket</span>
            <span role="columnheader" className="text-right">Taken</span>
            <span role="columnheader" className="text-right">Came</span>
            <span role="columnheader" className="text-right max-sm:hidden">No-shows</span>
            <span role="columnheader" className="max-sm:hidden">Show-up</span>
          </div>
          <ul className="flex flex-col divide-y divide-dc-line">
            {rows.map((r) => (
              <li key={r.index} className={cn(GRID, "py-3")}>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="dc-small-medium text-dc-ink">{r.name}</span>
                  <span className="dc-caption text-dc-muted">
                    {priceText(r.price)}
                    {r.walkIns ? ` · incl. ${n(r.walkIns)} walk-ins` : r.hidden ? " · hidden link" : ""}
                  </span>
                </span>
                <span className="dc-small text-right text-dc-ink tabular-nums">{n(r.sold)}</span>
                <span className={cn("dc-small-medium text-right tabular-nums", r.came !== null ? "text-dc-ink" : "text-dc-muted")}>{r.came !== null ? n(r.came) : "—"}</span>
                <span className="dc-small text-right text-dc-text tabular-nums max-sm:hidden">{r.came !== null ? n(Math.max(0, r.sold - r.came)) : "—"}</span>
                {showUp(r.came, r.sold)}
              </li>
            ))}
            <li className={cn(GRID, "min-h-[53px] bg-dc-sunken py-3")}>
              <span className="dc-small-medium text-dc-ink">All tickets</span>
              <span className="dc-small-medium text-right text-dc-ink tabular-nums">{n(registered)}</span>
              <span className="dc-small-medium text-right text-dc-ink tabular-nums">{n(came)}</span>
              <span className="dc-small-medium text-right text-dc-ink tabular-nums max-sm:hidden">{n(Math.max(0, registered - came))}</span>
              {showUp(came, registered)}
            </li>
          </ul>
          {!byType ? <p className="dc-caption border-t border-dc-line px-5 py-3 text-dc-muted">Turnout by ticket type isn&apos;t counted yet: the totals are in the last row.</p> : null}
        </DcPanel>
        <DcPanel>
          <DcPanelHeader eyebrow="What the numbers say" />
          <ul className="flex flex-col gap-3.5 p-5">
            {notes.length ? (
              notes.slice(0, 4).map((x) => (
                <li key={x.title} className="flex flex-col gap-0.5">
                  <span className="dc-small-medium text-dc-ink">{x.title}</span>
                  <span className="dc-caption text-dc-text">{x.body}</span>
                </li>
              ))
            ) : (
              <li className="dc-small text-dc-text">Nothing stood out.</li>
            )}
          </ul>
        </DcPanel>
      </div>
    </div>
  );
}

/**
 * F8.5 "What the numbers say": types that filled (and how many of them came), the walk-ins, then the type with the
 * most room left. "Business Track filled first — half didn't come", "Walk-ins all came", "App Track had room to spare".
 */
export function finalNotes(rows: Pick<Row, "name" | "capacity" | "sold" | "came" | "walkIns">[], walkIns: number): { title: string; body: string }[] {
  const notes: { title: string; body: string }[] = [];
  const full = rows.filter((r) => r.capacity !== null && r.capacity > 0 && r.sold >= r.capacity);
  for (const r of full) {
    const filled = `${r.name} ${full.length === 1 ? "filled first" : "filled up"}`;
    if (r.came !== null && r.sold > 0) {
      const away = 1 - r.came / r.sold;
      const tail = away >= 0.45 && away <= 0.55 ? " — half didn’t come" : away > 0.3 ? ` — ${Math.round(away * 100)}% didn’t come` : "";
      notes.push({ title: `${filled}${tail}`, body: tail ? `${n(r.sold)} taken, ${n(r.came)} came. Next time: a waitlist, or ask people to confirm the day before.` : `All ${n(r.capacity!)} places taken. Next time: more places, or a waitlist.` });
    } else notes.push({ title: filled, body: `All ${n(r.capacity!)} places taken. Next time: more places, or a waitlist.` });
  }
  if (walkIns > 0) {
    const on = rows.filter((r) => (r.walkIns ?? 0) > 0);
    notes.push({ title: "Walk-ins all came", body: `${n(walkIns)} ${walkIns === 1 ? "person" : "people"} registered at the door${on.length === 1 ? `, all on ${on[0]!.name}` : ""}.` });
  }
  const spare = rows
    .filter((r) => r.capacity !== null && r.capacity > r.sold)
    .sort((a, b) => (b.capacity! - b.sold) / b.capacity! - (a.capacity! - a.sold) / a.capacity!)[0];
  if (spare) notes.push({ title: `${spare.name} had room to spare`, body: `${n(spare.capacity! - spare.sold)} of ${n(spare.capacity!)} seats stayed empty.` });
  return notes;
}

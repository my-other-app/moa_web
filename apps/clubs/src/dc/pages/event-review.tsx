"use client";

/**
 * Guests › Review queue (Figma F3.1, F3.2, F3.4, F3.5).
 *
 * Registrations that wait for the club's yes, oldest first: tabs by status
 * with counts, search, each person's ticket type and answers, Confirm or
 * Decline per row or for the picked rows (or every waiting one), Back to
 * review for a declined one. "Review one by one" shows one person's answers
 * in full with keys (J / K to move, C confirm, D decline, S skip). When
 * registrations have closed with people still waiting, a banner offers to
 * decline them all with a note (F3.4); once the event is over and nobody
 * waits, the page sums up what was received and decided (F3.5).
 *
 * It's the current requests API, whose rule differs from the design's on
 * one point (PARITY G70): a decision is sent at once — confirming emails the
 * ticket (or a pay link), declining emails them when asked to. There is no
 * "decided, not told yet" stage, so no "Send outcomes" (F3.3). Not in the
 * product either: a private team note per person (G71), and the
 * "For next time" tips (G72).
 */

import * as React from "react";
import {
  ArrowLeftIcon,
  CheckIcon,
  CommandIcon,
  DownloadIcon,
  EyeIcon,
  KeyboardIcon,
  SendIcon,
} from "lucide-react";
import { cn } from "@moa/ui";

import { useAccess } from "@/features/access";
import type { EventDetail } from "@/features/events";
import { useEventAnalytics } from "@/features/registrations";
import {
  ConfirmDialog,
  DeclineDialog,
  STATUS_LABEL,
  answerRows,
  indiaTime,
  totalOf,
  useBulkDecision,
  useConfirmRequest,
  useExportRequests,
  useReopenRequest,
  useSendOutcomes,
  useUndecideRequest,
  useRequestList,
  type RegistrationRequest,
  type RequestCounts,
  type RequestStatus,
  type RequestTab,
} from "@/features/requests";

import {
  DcEventHeader,
  stageOf,
  useDcEvent,
  type StageKey,
} from "../event/event-frame";
import { V2 } from "../shell/nav";
import { useDcPage } from "../shell/dc-shell";
import {
  DcBars,
  DcAvatar,
  DcButton,
  DcCheckbox,
  DcChip,
  DcKpiCard,
  DcPanel,
  DcSearchField,
  DcTag,
  type TagTone,
  DcErrorState,
  DcSkeletonPage,
  useIsClient,
} from "@moa/dc";

const n = (v: number) => v.toLocaleString("en-IN");
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "?";
const DAY = 86_400_000;
function waited(iso: string, now: number) {
  const ms = Math.max(0, now - Date.parse(iso));
  if (ms < DAY) return `${Math.max(1, Math.round(ms / 3_600_000))} h`;
  const d = Math.floor(ms / DAY);
  return `${d} ${d === 1 ? "day" : "days"}`;
}
const OUTCOME_TONE: Record<RequestStatus, TagTone> = {
  pending: "warn",
  approved: "good",
  declined: "neutral",
  withdrawn: "neutral",
  lapsed: "neutral",
  closed: "neutral",
};

type Fields = { key: string; label?: string | null }[];
function fieldsOf(d: EventDetail): Fields {
  const raw = (d as { additional_details?: unknown }).additional_details;
  return Array.isArray(raw)
    ? raw.flatMap((f) =>
        f && typeof f === "object" && "key" in f
          ? [
              {
                key: String((f as { key: unknown }).key),
                label: (f as { label?: string | null }).label ?? null,
              },
            ]
          : [],
      )
    : [];
}
const flat = (v: string | string[]) => (Array.isArray(v) ? v.join(", ") : v);

/** `preselect` (preview only): tick the first N waiting rows, as Figma F3.1 draws the bulk bar. */
export function DcEventReview({
  eventId,
  mode,
  preselect,
}: {
  eventId: number;
  mode?: "one";
  preselect?: number;
}) {
  const { detail, summary } = useDcEvent(eventId);
  const client = useIsClient();
  const [now] = React.useState(() => Date.now());
  const d = detail.data;
  const head = useRequestList(eventId, "pending", "");
  const counts = head.data?.pages[0]?.counts;
  useDcPage({
    crumbs: [
      { label: "Events", href: `${V2}/events` },
      { label: d?.name ?? "Event", href: `${V2}/events/${eventId}` },
      { label: "Review queue" },
    ],
    eventId,
    counts: {
      ...(summary.data?.registered
        ? { "Guest list": summary.data.registered }
        : {}),
      ...(counts?.pending ? { "Review queue": counts.pending } : {}),
    },
  });
  if (detail.isError) return <DcErrorState onRetry={() => detail.refetch()} />;
  if (!d || !client) return <DcSkeletonPage />;
  const stage = stageOf(d, summary.data);
  return (
    <div className="flex flex-col gap-5">
      <DcEventHeader
        detail={d}
        summary={summary.data}
        stage={stage}
        now={now}
      />
      {head.isError ? (
        <DcErrorState onRetry={() => head.refetch()} />
      ) : head.data === undefined ? (
        <div
          className="h-64 animate-pulse rounded-dc-lg bg-dc-sunken"
          aria-busy="true"
        />
      ) : head.data.pages[0] === null ? (
        <DcPanel className="px-6 py-12 text-center">
          <p className="dc-body-medium text-dc-ink">
            Reviewing registrations isn&apos;t on this server yet
          </p>
          <p className="dc-small mt-1 text-dc-text">
            It comes with the next update of MyOtherApp.
          </p>
        </DcPanel>
      ) : (
        <Body
          detail={d}
          stage={stage}
          now={now}
          counts={counts!}
          placesLeft={head.data.pages[0]?.places_left ?? null}
          hold={{
            on: Boolean(head.data.pages[0]?.hold_outcomes),
            unsent: head.data.pages[0]?.unsent ?? 0,
          }}
          initialOne={mode === "one"}
          preselect={preselect}
        />
      )}
    </div>
  );
}

/** O22 decide-then-send (BATCH4 3a, waits on deploy): decisions kept until "Send outcomes"; off (and on older servers) each goes out at once. */
type Hold = { on: boolean; unsent: number };

function Body({
  detail: d,
  stage,
  now,
  counts,
  placesLeft,
  hold,
  initialOne,
  preselect,
}: {
  detail: EventDetail;
  stage: StageKey;
  now: number;
  counts: RequestCounts;
  placesLeft: number | null;
  hold: Hold;
  initialOne: boolean;
  preselect?: number;
}) {
  const [one, setOne] = React.useState(initialOne && counts.pending > 0);
  const regClosed =
    Boolean(d.reg_enddate && Date.parse(d.reg_enddate) < now) ||
    stage === "live" ||
    stage === "closed";
  const done = stage === "closed" && counts.pending === 0;
  if (one && counts.pending > 0)
    return (
      <OneByOne
        detail={d}
        now={now}
        counts={counts}
        placesLeft={placesLeft}
        onBack={() => setOne(false)}
      />
    );
  return (
    <Queue
      detail={d}
      now={now}
      counts={counts}
      placesLeft={placesLeft}
      hold={hold}
      regClosed={regClosed}
      done={done}
      onOne={() => setOne(true)}
      preselect={preselect}
    />
  );
}

// ─── The queue (F3.1, F3.4) ──────────────────────────────────────────────

type Dialog =
  | null
  | { kind: "confirm"; ids: string[]; name?: string }
  | { kind: "confirm-all" }
  | { kind: "decline"; ids: string[]; name?: string }
  | { kind: "decline-all" };

function Queue({
  detail: d,
  now,
  counts,
  placesLeft,
  hold,
  regClosed,
  done,
  onOne,
  preselect,
}: {
  detail: EventDetail;
  now: number;
  counts: RequestCounts;
  placesLeft: number | null;
  hold: Hold;
  regClosed: boolean;
  done: boolean;
  onOne: () => void;
  preselect?: number;
}) {
  const eventId = d.id;
  const { can } = useAccess();
  const canDecide = Boolean(can.edit_events);
  const [tab, setTab] = React.useState<RequestTab>(
    counts.pending || !done ? "pending" : "approved",
  );
  const [input, setInput] = React.useState("");
  const [q, setQ] = React.useState("");
  React.useEffect(() => {
    const t = window.setTimeout(() => setQ(input.trim()), 350);
    return () => window.clearTimeout(t);
  }, [input]);
  const list = useRequestList(eventId, tab, q);
  const rows = (list.data?.pages ?? []).flatMap((p) => p?.items ?? []);
  const [picks, setPicks] = React.useState<{ view: string; ids: Set<string> }>({
    view: "",
    ids: new Set(),
  });
  const view = `${tab}|${q}`;
  const selected = picks.view === view ? picks.ids : new Set<string>();
  const setSelected = (ids: Set<string>) => {
    setPicks({ view, ids });
    setAll(false);
  };
  // "Select all N waiting" (F3.1): the bar's Confirm/Decline then act on every waiting person, not just the rows loaded.
  const [all, setAll] = React.useState(false);
  const seeded = React.useRef(false);
  React.useEffect(() => {
    if (seeded.current || !preselect || !rows.length) return;
    seeded.current = true;
    setPicks({ view, ids: new Set(rows.slice(0, preselect).map((r) => r.id)) });
  }, [preselect, rows, view]);
  const [dialog, setDialog] = React.useState<Dialog>(null);
  const bulk = useBulkDecision(eventId);
  const confirmOne = useConfirmRequest(eventId);
  const reopen = useReopenRequest(eventId);
  const send = useSendOutcomes(eventId);
  const undecide = useUndecideRequest(eventId);
  // F3.3: decided but not told yet count apart from the people still waiting for a decision.
  const unsent = hold.unsent;
  const undecided = Math.max(0, counts.pending - unsent);
  const exporter = useExportRequests(eventId);
  const fields = React.useMemo(() => fieldsOf(d), [d]);
  const pendingRows = tab === "pending" ? rows : [];
  const oldest = pendingRows[0]?.submitted_at;
  const total = totalOf(counts);

  const tabs: { key: RequestTab; label: string; count: number }[] = [
    {
      key: "pending",
      label: regClosed && counts.pending ? "Still waiting" : "Waiting",
      count: unsent ? undecided : counts.pending,
    },
    { key: "approved", label: "Confirmed", count: counts.approved },
    { key: "declined", label: "Declined", count: counts.declined },
    ...(counts.withdrawn
      ? [
          {
            key: "withdrawn" as const,
            label: "Cancelled",
            count: counts.withdrawn,
          },
        ]
      : []),
    ...(counts.lapsed
      ? [{ key: "lapsed" as const, label: "Expired", count: counts.lapsed }]
      : []),
    ...(counts.closed
      ? [{ key: "closed" as const, label: "Closed", count: counts.closed }]
      : []),
    { key: "all", label: "All", count: total },
  ];

  const subtitle = done
    ? "Closed — read-only. Every registration got an answer."
    : regClosed && counts.pending
      ? `Registrations closed${d.reg_enddate ? ` ${indiaTime(d.reg_enddate)}` : ""} · ${n(counts.pending)} still waiting · ${n(counts.approved)} confirmed`
      : unsent
        ? `${n(undecided)} waiting · ${n(unsent)} decided but not told yet · ${n(counts.approved)} confirmed earlier`
        : [
            `${n(counts.pending)} waiting`,
            oldest ? `oldest ${waited(oldest, now)}` : null,
            `${n(counts.approved)} confirmed`,
            placesLeft === null
              ? "no cap on places"
              : `${n(placesLeft)} places left`,
          ]
            .filter(Boolean)
            .join(" · ");

  return (
    <div className="flex flex-col gap-5">
      <div className="flex min-h-[50px] flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="dc-title-l text-dc-ink">Review queue</h2>
          <p className="dc-small text-dc-text">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {counts.pending > 0 && canDecide ? (
            <DcButton size="header" icon={CommandIcon} onClick={onOne}>
              Review one by one
            </DcButton>
          ) : null}
          {can.exports && !exporter.missing ? (
            <DcButton
              size="header"
              icon={DownloadIcon}
              disabled={exporter.isPending}
              onClick={() => exporter.mutate("csv")}
            >
              Export
            </DcButton>
          ) : null}
        </div>
      </div>

      {done ? <Summary eventId={eventId} counts={counts} /> : null}

      {!done && regClosed && counts.pending > 0 ? (
        <div className="flex flex-wrap items-center gap-3 rounded-dc-lg border border-dc-warn-line bg-dc-warn-bg px-4 py-3">
          <p className="dc-small min-w-0 flex-1 text-dc-ink">
            {n(counts.pending)}{" "}
            {counts.pending === 1 ? "person was" : "people were"} never answered
            before registrations closed. Decide now — or decline them all with
            one kind note.
          </p>
          {canDecide ? (
            <DcButton onClick={() => setDialog({ kind: "decline-all" })}>
              Decline {n(counts.pending)} and notify
            </DcButton>
          ) : null}
        </div>
      ) : !done && unsent > 0 ? (
        // Figma F3.3: the kept decisions, and the one button that tells everyone.
        <div className="flex flex-wrap items-center gap-3 rounded-dc-lg bg-dc-hero px-5 pt-4 pb-3.5">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p className="dc-small-medium text-dc-on-dark">
              {n(unsent)} {unsent === 1 ? "decision is" : "decisions are"} not
              sent yet
            </p>
            <p className="dc-small text-dc-on-dark-muted">
              Confirmed people get their ticket · declined people get a kind
              note you can edit
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <DcButton
              size="sm"
              icon={EyeIcon}
              href={`${V2}/events/${eventId}/messages/automatic`}
            >
              Preview emails
            </DcButton>
            {canDecide ? (
              <DcButton
                size="sm"
                tone="accent"
                icon={SendIcon}
                disabled={send.isPending}
                onClick={() => send.mutate(undefined)}
              >
                {send.isPending
                  ? "Sending…"
                  : `Send ${n(unsent)} ${unsent === 1 ? "outcome" : "outcomes"}`}
              </DcButton>
            ) : null}
          </div>
        </div>
      ) : !done && counts.pending > 0 ? (
        <div className="rounded-dc-lg border border-dc-link-blue bg-dc-link-soft px-3.5 py-2.5">
          <p className="dc-small text-dc-ink">
            {hold.on
              ? "Decide now, tell people later — decisions stay private until you send outcomes, so you can change your mind."
              : "Confirming sends their ticket at once (a paid ticket sends a link to pay and holds the place). Declining can tell them, with a short note — or not."}
          </p>
        </div>
      ) : null}

      {!done || total > 0 ? (
        <>
          {/* Figma F3.1 toolbar: App Chips, a spacer, the 240 search field. */}
          <div className="flex flex-wrap items-center gap-2">
            {tabs.map((t) => (
              <DcChip
                key={t.key}
                on={tab === t.key}
                label={t.label}
                count={n(t.count)}
                onClick={() => setTab(t.key)}
              />
            ))}
            <span className="flex-1" />
            <DcSearchField
              value={input}
              onChange={setInput}
              placeholder="Name, email or answer"
              label="Search"
              className="w-full max-w-[240px]"
            />
          </div>

          {/* Figma F3.1 table: rows 63 tall, 16 in, 12 apart; Person 230 · Ticket 90 · answers · Decide 170. */}
          <DcPanel role="table" aria-label="Registrations">
            {(selected.size || all) && canDecide ? (
              <div className="flex flex-wrap items-center gap-2.5 bg-dc-hero px-4 py-2.5">
                <DcCheckbox
                  checked={false}
                  indeterminate
                  aria-label="Clear the selection"
                  onChange={() => setSelected(new Set())}
                />
                <span className="dc-small-medium text-dc-on-dark">
                  {n(all ? counts.pending : selected.size)} selected
                </span>
                <DcButton
                  size="sm"
                  icon={CheckIcon}
                  disabled={bulk.running}
                  onClick={() =>
                    setDialog(
                      all
                        ? { kind: "confirm-all" }
                        : { kind: "confirm", ids: [...selected] },
                    )
                  }
                >
                  Confirm {n(all ? counts.pending : selected.size)}
                </DcButton>
                <DcButton
                  size="sm"
                  disabled={bulk.running}
                  onClick={() =>
                    setDialog(
                      all
                        ? { kind: "decline-all" }
                        : { kind: "decline", ids: [...selected] },
                    )
                  }
                >
                  Decline {n(all ? counts.pending : selected.size)}
                </DcButton>
                <span className="flex-1" />
                {!all && counts.pending > selected.size ? (
                  <button
                    type="button"
                    className="dc-small-medium text-dc-accent hover:underline"
                    onClick={() => setAll(true)}
                  >
                    Select all {n(counts.pending)} waiting
                  </button>
                ) : null}
              </div>
            ) : null}
            <div
              role="row"
              className="flex items-center gap-3 bg-dc-sunken px-4 py-2.5 max-md:hidden"
            >
              {tab === "pending" && canDecide ? (
                <DcCheckbox
                  aria-label="Pick everyone shown"
                  checked={
                    rows.length > 0 && rows.every((r) => selected.has(r.id))
                  }
                  indeterminate={
                    selected.size > 0 && !rows.every((r) => selected.has(r.id))
                  }
                  onChange={(e) =>
                    setSelected(
                      e.target.checked
                        ? new Set(rows.map((r) => r.id))
                        : new Set(),
                    )
                  }
                />
              ) : null}
              <span
                role="columnheader"
                className="dc-eyebrow w-[230px] shrink-0 text-dc-muted"
              >
                Person
              </span>
              <span
                role="columnheader"
                className="dc-eyebrow w-[90px] shrink-0 text-dc-muted max-lg:hidden"
              >
                Ticket
              </span>
              <span
                role="columnheader"
                className="dc-eyebrow min-w-0 flex-1 text-dc-muted max-xl:hidden"
              >
                Their answers
              </span>
              <span
                role="columnheader"
                className="dc-eyebrow w-[170px] shrink-0 text-dc-muted max-xl:ml-auto"
              >
                {tab === "pending" ? "Decide" : "Outcome"}
              </span>
            </div>
            {list.isPending ? (
              <div className="border-t border-dc-line p-4">
                <div className="h-24 animate-pulse rounded-dc bg-dc-sunken" />
              </div>
            ) : (
              rows.map((r) => (
                <Row
                  key={r.id}
                  r={r}
                  now={now}
                  fields={fields}
                  pickable={tab === "pending" && canDecide}
                  picked={all || selected.has(r.id)}
                  onPick={(v) => {
                    const next = new Set(
                      all ? rows.map((x) => x.id) : selected,
                    );
                    if (v) next.add(r.id);
                    else next.delete(r.id);
                    setSelected(next);
                  }}
                  canDecide={canDecide}
                  confirming={
                    confirmOne.isPending && confirmOne.variables?.id === r.id
                  }
                  onConfirm={() => confirmOne.mutate(r)}
                  onDecline={() =>
                    setDialog({
                      kind: "decline",
                      ids: [r.id],
                      name: r.full_name,
                    })
                  }
                  onReopen={() => reopen.mutate(r)}
                  changing={
                    undecide.isPending && undecide.variables?.id === r.id
                  }
                  onChange={() => undecide.mutate(r)}
                />
              ))
            )}
            {list.isSuccess && rows.length === 0 ? (
              <p className="dc-small border-t border-dc-line px-5 py-10 text-center text-dc-text">
                {q
                  ? `Nobody matches “${q}”.`
                  : tab === "pending"
                    ? "Nobody is waiting. New registrations land here first."
                    : `No one is ${(TAB_WORD[tab] ?? "here").toLowerCase()}.`}
              </p>
            ) : null}
            {list.hasNextPage ? (
              <div className="border-t border-dc-line p-3 text-center">
                <DcButton
                  size="sm"
                  disabled={list.isFetchingNextPage}
                  onClick={() => void list.fetchNextPage()}
                >
                  {list.isFetchingNextPage ? "Loading…" : "Show more"}
                </DcButton>
              </div>
            ) : null}
          </DcPanel>
        </>
      ) : null}

      {dialog?.kind === "confirm" || dialog?.kind === "confirm-all" ? (
        <ConfirmDialog
          count={dialog.kind === "confirm" ? dialog.ids.length : counts.pending}
          name={dialog.kind === "confirm" ? dialog.name : null}
          placesLeft={placesLeft}
          running={bulk.running}
          progress={bulk.progress}
          onClose={() => setDialog(null)}
          onConfirm={() =>
            void bulk
              .run(
                dialog.kind === "confirm"
                  ? { kind: "confirm", ids: dialog.ids }
                  : { kind: "confirm-all", total: counts.pending },
                dialog.kind === "confirm" ? dialog.name : null,
              )
              .then(() => {
                setDialog(null);
                setSelected(new Set());
              })
          }
        />
      ) : null}
      {dialog?.kind === "decline" || dialog?.kind === "decline-all" ? (
        <DeclineDialog
          count={dialog.kind === "decline" ? dialog.ids.length : counts.pending}
          name={dialog.kind === "decline" ? dialog.name : null}
          running={bulk.running}
          progress={bulk.progress}
          onClose={() => setDialog(null)}
          onDecline={({ notify, note }) =>
            void bulk
              .run(
                dialog.kind === "decline"
                  ? { kind: "decline", ids: dialog.ids, notify, note }
                  : {
                      kind: "decline-all",
                      total: counts.pending,
                      notify,
                      note,
                    },
                dialog.kind === "decline" ? dialog.name : null,
              )
              .then(() => {
                setDialog(null);
                setSelected(new Set());
              })
          }
        />
      ) : null}
    </div>
  );
}

const TAB_WORD: Partial<Record<RequestTab, string>> = {
  approved: "Confirmed",
  declined: "Declined",
  withdrawn: "Cancelled",
  lapsed: "Expired",
  closed: "Closed",
  all: "Here",
};

function Row({
  r,
  now,
  fields,
  pickable,
  picked,
  onPick,
  canDecide,
  confirming,
  onConfirm,
  onDecline,
  onReopen,
  changing,
  onChange,
}: {
  r: RegistrationRequest;
  now: number;
  fields: Fields;
  pickable: boolean;
  picked: boolean;
  onPick: (v: boolean) => void;
  canDecide: boolean;
  confirming: boolean;
  onConfirm: () => void;
  onDecline: () => void;
  onReopen: () => void;
  changing: boolean;
  onChange: () => void;
}) {
  const answers = answerRows(r.answers, fields).filter((a) => flat(a.value));
  // The quoted line is the free-text answer (a sentence or anything long); the short answers sit above it.
  const long = [...answers]
    .reverse()
    .find(
      (a) => flat(a.value).length > 40 || /[.!?]$/.test(flat(a.value).trim()),
    );
  const short = answers
    .filter((a) => a !== long && flat(a.value).length <= 40)
    .slice(0, 3)
    .map((a) => flat(a.value));
  const age = waited(r.submitted_at, now);
  const late = now - Date.parse(r.submitted_at) >= 3 * DAY;
  const pending = r.status === "pending";
  // O22: a waiting request with a decision kept, not sent yet (F3.3).
  const kept = pending ? r.decision : null;
  return (
    <div
      role="row"
      className={cn(
        "flex min-h-[63px] items-center gap-3 border-t border-dc-line px-4 py-3 max-md:flex-wrap",
        picked && "bg-dc-accent-soft",
      )}
    >
      {pickable ? (
        <DcCheckbox
          aria-label={`Pick ${r.full_name}`}
          checked={picked}
          onChange={(e) => onPick(e.target.checked)}
        />
      ) : null}
      <span
        role="cell"
        className="flex w-[230px] min-w-0 shrink-0 items-center gap-2.5 max-md:flex-1"
      >
        <DcAvatar text={initials(r.full_name)} />
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="dc-small-medium truncate text-dc-ink">
            {r.full_name}
          </span>
          <span
            className={cn(
              "dc-caption truncate",
              pending && late && !kept ? "text-dc-warn-ink" : "text-dc-muted",
            )}
          >
            {kept
              ? "not told yet"
              : pending
                ? `waiting ${age}`
                : r.decided_at
                  ? `${STATUS_LABEL[r.status].toLowerCase()} ${indiaTime(r.decided_at)}${r.decided_by ? ` by ${r.decided_by}` : ""}`
                  : (r.email ?? "")}
          </span>
        </span>
      </span>
      <span
        role="cell"
        className="dc-small w-[90px] shrink-0 truncate text-dc-text max-lg:hidden"
      >
        {r.ticket_type?.name ?? "—"}
      </span>
      <span
        role="cell"
        className="flex min-w-0 flex-1 flex-col gap-0.5 max-xl:hidden"
      >
        {answers.length ? (
          <>
            {short.length ? (
              <span className="dc-small truncate text-dc-ink">
                {short.join(" · ")}
              </span>
            ) : null}
            {long ? (
              <span className="dc-small truncate text-dc-text">
                “{flat(long.value)}”
              </span>
            ) : null}
          </>
        ) : (
          <span className="dc-small text-dc-muted">No answers</span>
        )}
      </span>
      <span
        role="cell"
        className="flex w-[170px] shrink-0 items-center justify-end gap-1.5 max-xl:ml-auto"
      >
        {kept ? (
          <>
            <DcTag tone={kept === "approve" ? "good" : "neutral"} size="sm">
              {kept === "approve" ? "Confirmed" : "Declined"}
            </DcTag>
            {canDecide ? (
              <button
                type="button"
                disabled={changing}
                className="dc-small-medium text-dc-link hover:underline disabled:opacity-50"
                onClick={onChange}
                title="Take the decision back; they wait undecided"
              >
                Change
              </button>
            ) : null}
          </>
        ) : pending ? (
          canDecide ? (
            <>
              <DcButton
                size="sm"
                icon={CheckIcon}
                disabled={confirming}
                onClick={onConfirm}
              >
                {confirming ? "Confirming…" : "Confirm"}
              </DcButton>
              <DcButton size="sm" tone="ghost" onClick={onDecline}>
                Decline
              </DcButton>
            </>
          ) : (
            <DcTag tone="warn" size="sm">
              Waiting
            </DcTag>
          )
        ) : (
          <>
            <DcTag tone={OUTCOME_TONE[r.status]} size="sm">
              {STATUS_LABEL[r.status]}
            </DcTag>
            {canDecide && (r.status === "declined" || r.status === "lapsed") ? (
              <button
                type="button"
                className="dc-small-medium text-dc-link hover:underline"
                onClick={onReopen}
                title="Put them back in the queue to decide again"
              >
                Back to review
              </button>
            ) : null}
          </>
        )}
      </span>
    </div>
  );
}

// ─── One by one (F3.2) ───────────────────────────────────────────────────

function OneByOne({
  detail: d,
  now,
  counts,
  placesLeft,
  onBack,
}: {
  detail: EventDetail;
  now: number;
  counts: RequestCounts;
  placesLeft: number | null;
  onBack: () => void;
}) {
  const eventId = d.id;
  const list = useRequestList(eventId, "pending", "");
  const rows = (list.data?.pages ?? []).flatMap((p) => p?.items ?? []);
  const [decided, setDecided] = React.useState<
    { id: string; name: string; outcome: "confirmed" | "declined" }[]
  >([]);
  const [at, setAt] = React.useState(0);
  const [declining, setDeclining] = React.useState<RegistrationRequest | null>(
    null,
  );
  const confirm = useConfirmRequest(eventId);
  const bulk = useBulkDecision(eventId);
  const fields = React.useMemo(() => fieldsOf(d), [d]);
  const index = Math.min(at, Math.max(0, rows.length - 1));
  const r = rows[index];
  const reviewed = decided.length;

  const doConfirm = React.useCallback(() => {
    if (!r || confirm.isPending) return;
    confirm.mutate(r, {
      onSuccess: () =>
        setDecided((x) => [
          ...x,
          { id: r.id, name: r.full_name, outcome: "confirmed" },
        ]),
    });
  }, [r, confirm]);
  const move = React.useCallback(
    (step: number) =>
      setAt((i) => Math.max(0, Math.min(rows.length - 1, i + step))),
    [rows.length],
  );

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (
        declining ||
        (t &&
          (t.tagName === "INPUT" ||
            t.tagName === "TEXTAREA" ||
            t.isContentEditable)) ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey
      )
        return;
      const k = e.key.toLowerCase();
      if (k === "j") move(1);
      else if (k === "k") move(-1);
      else if (k === "s") move(1);
      else if (k === "c") doConfirm();
      else if (k === "d" && r) setDeclining(r);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [move, doConfirm, r, declining]);

  const answers = r
    ? answerRows(r.answers, fields).filter((a) => flat(a.value))
    : [];
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="dc-title-l text-dc-ink">Review one by one</h2>
          <p className="dc-small text-dc-text">
            {r ? `${n(index + 1)} of ${n(counts.pending)}` : "Nobody left"}
            {reviewed ? ` · ${n(reviewed)} decided` : ""} · J / K to move · C
            confirm · D decline · S skip
          </p>
        </div>
        <DcButton icon={ArrowLeftIcon} onClick={onBack}>
          Back to the list
        </DcButton>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
        <DcPanel className="overflow-hidden max-lg:hidden">
          <ul className="flex flex-col divide-y divide-dc-line">
            {decided.map((x) => (
              <li
                key={x.id}
                className="flex items-center gap-3 px-4 py-2.5 opacity-70"
              >
                <DcAvatar text={initials(x.name)} size={24} />
                <span className="dc-small min-w-0 flex-1 truncate text-dc-ink">
                  {x.name}
                </span>
                <span
                  className={cn(
                    "dc-caption",
                    x.outcome === "confirmed"
                      ? "text-dc-good-ink"
                      : "text-dc-muted",
                  )}
                >
                  {x.outcome === "confirmed" ? "✓" : "✕"}
                </span>
              </li>
            ))}
            {rows.map((x, i) => (
              <li key={x.id}>
                <button
                  type="button"
                  onClick={() => setAt(i)}
                  className={cn(
                    "flex w-full items-center gap-3 px-4 py-2.5 text-left",
                    i === index ? "bg-dc-accent-soft" : "hover:bg-dc-subtle",
                  )}
                >
                  <DcAvatar text={initials(x.full_name)} size={24} />
                  <span className="dc-small min-w-0 flex-1 truncate text-dc-ink">
                    {x.full_name}
                  </span>
                  <span className="dc-mono text-[12px] text-dc-muted">
                    {waited(x.submitted_at, now)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {list.hasNextPage ? (
            <div className="border-t border-dc-line p-2 text-center">
              <DcButton
                size="sm"
                tone="ghost"
                onClick={() => void list.fetchNextPage()}
              >
                Show more
              </DcButton>
            </div>
          ) : null}
        </DcPanel>

        {r ? (
          <DcPanel className="flex flex-col gap-5 p-6">
            <div className="flex flex-wrap items-start gap-3">
              <DcAvatar text={initials(r.full_name)} size={36} />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="dc-title-m text-dc-ink">{r.full_name}</span>
                <span className="dc-small text-dc-text">
                  {[
                    r.ticket_type ? `${r.ticket_type.name} ticket` : null,
                    `registered ${waited(r.submitted_at, now)} ago`,
                    r.email,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </div>
              <DcTag tone="warn">Waiting {waited(r.submitted_at, now)}</DcTag>
            </div>
            {answers.length ? (
              <dl className="flex flex-col gap-4">
                {answers.map((a) => (
                  <div key={a.key} className="flex flex-col gap-0.5">
                    <dt className="dc-caption text-dc-text">
                      {a.label || a.key}
                    </dt>
                    <dd className="dc-body text-dc-ink">{flat(a.value)}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="dc-small text-dc-text">
                They didn&apos;t answer any questions.
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2 border-t border-dc-line pt-5">
              <DcButton
                icon={CheckIcon}
                disabled={confirm.isPending}
                onClick={doConfirm}
              >
                Confirm · C
              </DcButton>
              <DcButton onClick={() => setDeclining(r)}>Decline · D</DcButton>
              <DcButton tone="ghost" onClick={() => move(1)}>
                Skip · S
              </DcButton>
              <span className="dc-caption ml-auto text-dc-muted">
                {placesLeft === null
                  ? "Confirming sends their ticket now"
                  : `${n(placesLeft)} places left · confirming sends their ticket now`}
              </span>
            </div>
          </DcPanel>
        ) : (
          <DcPanel className="px-6 py-12 text-center">
            <p className="dc-body-medium text-dc-ink">Everyone has an answer</p>
            <p className="dc-small mt-1 text-dc-text">
              New registrations land in the queue first.
            </p>
          </DcPanel>
        )}
      </div>

      {declining ? (
        <DeclineDialog
          count={1}
          name={declining.full_name}
          running={bulk.running}
          progress={bulk.progress}
          onClose={() => setDeclining(null)}
          onDecline={({ notify, note }) =>
            void bulk
              .run(
                { kind: "decline", ids: [declining.id], notify, note },
                declining.full_name,
              )
              .then(() => {
                setDecided((x) => [
                  ...x,
                  {
                    id: declining.id,
                    name: declining.full_name,
                    outcome: "declined",
                  },
                ]);
                setDeclining(null);
              })
          }
        />
      ) : null}
    </div>
  );
}

// ─── After the event (F3.5) ──────────────────────────────────────────────

function Summary({
  eventId,
  counts,
}: {
  eventId: number;
  counts: RequestCounts;
}) {
  const analytics = useEventAnalytics(eventId);
  const total = totalOf(counts);
  const days = analytics.data?.requests_by_day ?? [];
  const peak = days.reduce(
    (best, d, i) => (d.count > (days[best]?.count ?? -1) ? i : best),
    0,
  );
  const short = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
  });
  const range = days.length
    ? `${short.format(new Date(days[0]!.date))} – ${short.format(new Date(days[days.length - 1]!.date))}`
    : "";
  const gone = counts.withdrawn + counts.lapsed + counts.closed;
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DcKpiCard
          label="Received"
          value={n(total)}
          caption={range || "Every registration that asked"}
        />
        <DcKpiCard
          label="Confirmed"
          value={n(counts.approved)}
          caption={
            total
              ? `${Math.round((counts.approved / total) * 100)}% of received`
              : ""
          }
        />
        <DcKpiCard
          label="Declined"
          value={n(counts.declined)}
          caption={
            total
              ? `${Math.round((counts.declined / total) * 100)}% of received`
              : ""
          }
        />
        <DcKpiCard
          label="Withdrew or closed"
          value={n(gone)}
          caption={
            [
              counts.withdrawn ? `${n(counts.withdrawn)} cancelled` : null,
              counts.lapsed ? `${n(counts.lapsed)} didn't pay in time` : null,
              counts.closed ? `${n(counts.closed)} never reviewed` : null,
            ]
              .filter(Boolean)
              .join(" · ") || "None"
          }
        />
      </div>
      {days.length > 1 ? (
        <DcPanel>
          <header className="flex min-h-[50px] items-center justify-between gap-3 border-b border-dc-line px-5 py-4">
            <h3 className="dc-eyebrow text-dc-muted">Registrations per day</h3>
            <span className="dc-caption text-dc-muted">
              busiest {short.format(new Date(days[peak]!.date))}
            </span>
          </header>
          <div className="px-5 pt-5 pb-4">
            <DcBars
              values={days.map((x) => x.count)}
              highlight={peak}
              label="Registrations asked per day"
              height={110}
            />
            <div className="dc-mono mt-2 flex justify-between text-[12px] text-dc-muted">
              <span>{short.format(new Date(days[0]!.date))}</span>
              <span>
                {short.format(new Date(days[peak]!.date))} ·{" "}
                {n(days[peak]!.count)}
              </span>
              <span>{short.format(new Date(days[days.length - 1]!.date))}</span>
            </div>
          </div>
        </DcPanel>
      ) : null}
    </div>
  );
}

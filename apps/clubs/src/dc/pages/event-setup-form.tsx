"use client";

/**
 * Setup › Sign-up form (Figma F12.2, F12.3).
 *
 * The questions are the event form's `additional_details`, edited here and
 * saved with the event through the same host as every Setup page — so a live
 * event's changed questions still show what that does to the people already
 * in, and still offer to ask them for the new answers (missing-answers
 * contract). Every rule is @moa/questions': keys that keep their answers when
 * a question is reworded, conditions on earlier choice questions to any depth,
 * moves that carry a question's branch, deletes that ask about it, options a
 * condition uses that can't be removed.
 *
 * Right: the form as a guest fills it, questions appearing as answers change.
 */

import * as React from "react";
import { useFieldArray, useWatch } from "react-hook-form";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CornerDownRightIcon,
  GitBranchIcon,
  MoreHorizontalIcon,
  PlusIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";
import {
  CHOICE_TYPES,
  canBeParent,
  canMove,
  checkOptionChange,
  checkTypeChange,
  descendantKeys,
  depthOf,
  moveQuestion,
  nameOf,
  orList,
  relabel,
  removeQuestion,
  setCondition,
  subtreeIndices,
  uniqueKey,
  visibility,
  type Answers,
  type Question,
} from "@moa/questions";
import {
  AlertDialog,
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
} from "@moa/ui";

import { useAnswersSummary } from "@/features/answers";
import { ANSWER_TYPES, type EventFormValues } from "@/features/event-form";

import { DcEventFormHost, useDcEventForm } from "../event/event-form-host";
import { DcEventHeader, stageOf, useDcEvent } from "../event/event-frame";
import { V2 } from "../shell/nav";
import { useDcPage } from "../shell/dc-shell";
import { DcSwitch, dcInput } from "../ui/form";
import { DcButton, DcPanel, DcPanelHeader } from "../ui/primitives";
import { DcErrorState, DcSkeletonPage } from "../ui/states";
import { useIsClient } from "../ui/use-client";

type Draft = NonNullable<EventFormValues["additional_details"]>[number];

const STARTERS = [
  { label: "College", field_type: "text" },
  { label: "Year of study", field_type: "number" },
  {
    label: "T-shirt size",
    field_type: "radio",
    options: ["S", "M", "L", "XL"],
  },
  { label: "Team name", field_type: "text" },
] as const;

const INDENT_PX = 20;
const n = (v: number) => v.toLocaleString("en-IN");
const dirty = { shouldDirty: true } as const;

export function DcEventSetupForm({ eventId }: { eventId: number }) {
  const { detail, summary } = useDcEvent(eventId);
  const client = useIsClient();
  const [now] = React.useState(() => Date.now());
  const d = detail.data;
  useDcPage({
    crumbs: [
      { label: "Events", href: `${V2}/events` },
      { label: d?.name ?? "Event", href: `${V2}/events/${eventId}` },
      { label: "Sign-up form" },
    ],
    eventId,
  });
  if (detail.isError) return <DcErrorState onRetry={() => detail.refetch()} />;
  if (!d || !client) return <DcSkeletonPage />;
  return (
    <div className="flex flex-col gap-5">
      <DcEventHeader
        detail={d}
        summary={summary.data}
        stage={stageOf(d, summary.data)}
        now={now}
      />
      <DcEventFormHost eventId={eventId}>
        <FormBody />
      </DcEventFormHost>
    </div>
  );
}

/** "Only shown when “You are…” is Student". */
function shownWhen(list: readonly Draft[], q: Draft): string | null {
  const c = q.show_if;
  if (!c) return null;
  const parent = list.find((p) => p.key === c.key);
  const name = parent?.label?.trim() || c.key;
  return `Only shown when “${name}” ${parent?.field_type === "checkbox" ? "includes" : "is"} ${orList(c.any_of) || "…"}`;
}

function FormBody() {
  const { form, eventId, context } = useDcEventForm();
  const questions = useFieldArray({
    control: form.control,
    name: "additional_details",
  });
  const live = (useWatch({
    control: form.control,
    name: "additional_details",
  }) ?? []) as Draft[];
  const summary = useAnswersSummary(eventId, true);
  const answeredBy = React.useMemo(
    () =>
      new Map((summary.data?.questions ?? []).map((q) => [q.key, q.answered])),
    [summary.data],
  );
  const answeredTotal = summary.data?.questions?.length
    ? Math.max(...summary.data.questions.map((q) => q.answered))
    : 0;
  const [announce, setAnnounce] = React.useState("");
  const [deleting, setDeleting] = React.useState<number | null>(null);
  const current = () => (form.getValues("additional_details") ?? []) as Draft[];

  const add = (q: {
    label: string;
    field_type: string;
    options?: readonly string[];
  }) =>
    questions.append({
      key: uniqueKey(
        q.label,
        current().map((x) => x.key),
      ),
      label: q.label,
      field_type: q.field_type as "text",
      required: true,
      fresh: true,
      ...(q.options ? { options: [...q.options] } : {}),
    });
  const restructure = (next: Draft[] | null, said: string) => {
    if (!next) return;
    questions.replace(next);
    setAnnounce(said);
  };
  const confirmDelete = (index: number, children: "delete" | "keep") => {
    const list = current();
    const me = list[index];
    if (!me) return;
    const under = subtreeIndices(list, index).length - 1;
    restructure(
      removeQuestion(list, index, children),
      children === "delete"
        ? `Deleted ${nameOf(me)} and the ${under === 1 ? "question" : `${under} questions`} under it.`
        : `Deleted ${nameOf(me)}. The questions under it are now always shown.`,
    );
    setDeleting(null);
  };
  const deletingQ = deleting !== null ? live[deleting] : undefined;
  const deletingUnder = deletingQ
    ? live.filter((q) => descendantKeys(live, deletingQ.key).has(q.key))
    : [];
  const one = deletingUnder.length === 1;
  const direct = deletingQ
    ? live.filter((q) => q.show_if?.key === deletingQ.key).length
    : 0;
  const listErr = (
    form.formState.errors.additional_details as { message?: string } | undefined
  )?.message;
  const sub = [
    "Name and email are always asked",
    live.length
      ? `${live.length} more ${live.length === 1 ? "question" : "questions"}`
      : "nothing more",
    context.status !== "draft" && answeredTotal
      ? `${n(answeredTotal)} people have answered`
      : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="dc-title-l text-dc-ink">Sign-up form</h2>
        <p className="dc-small text-dc-text">{sub}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="dc-small text-dc-text">Add</span>
        {STARTERS.filter((s) => !live.some((q) => q.label === s.label)).map(
          (s) => (
            <DcButton key={s.label} icon={PlusIcon} onClick={() => add(s)}>
              {s.label}
            </DcButton>
          ),
        )}
        <DcButton
          icon={PlusIcon}
          onClick={() =>
            questions.append({
              key: "",
              label: "",
              field_type: "text",
              required: true,
              fresh: true,
            })
          }
        >
          Your own question
        </DcButton>
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-3">
          {questions.fields.length === 0 ? (
            <p className="dc-small rounded-dc-xl border border-dashed border-dc-line px-5 py-10 text-center text-dc-text">
              Only a name and an email are asked. Every question you add is one
              more reason to stop halfway, so keep it to what you will use.
            </p>
          ) : null}
          <ul
            className="flex flex-col gap-3"
            aria-label="Sign-up questions, in the order they are asked"
          >
            {questions.fields.map((item, index) => (
              <QuestionCard
                key={item.id}
                index={index}
                list={live}
                followsLabel={live[index]?.fresh === true}
                answered={
                  live[index]?.fresh
                    ? 0
                    : (answeredBy.get(live[index]?.key ?? "") ?? 0)
                }
                onMove={(dir) => {
                  const list = current();
                  const me = list[index];
                  if (!me) return;
                  restructure(
                    moveQuestion(list, index, dir),
                    `Moved ${nameOf(me)} ${dir}.`,
                  );
                }}
                onCondition={(showIf) => {
                  const list = current();
                  const me = list[index];
                  if (!me) return;
                  restructure(
                    setCondition(list, index, showIf),
                    showIf
                      ? `${nameOf(me)} is now asked only on certain answers. Pick the answers that show it.`
                      : `${nameOf(me)} is now always shown.`,
                  );
                }}
                onDelete={() => {
                  const list = current();
                  const me = list[index];
                  if (!me) return;
                  if (descendantKeys(list, me.key).size) setDeleting(index);
                  else {
                    questions.remove(index);
                    setAnnounce(`Deleted ${nameOf(me)}.`);
                  }
                }}
              />
            ))}
          </ul>
          {listErr ? (
            <p role="alert" className="dc-small text-dc-bad-ink">
              {listErr}
            </p>
          ) : null}
        </div>
        <aside className="xl:sticky xl:top-5">
          <FormPreview questions={live} />
        </aside>
      </div>

      <p aria-live="polite" role="status" className="sr-only">
        {announce}
      </p>

      <AlertDialog
        open={deleting !== null}
        onOpenChange={(o) => (o ? null : setDeleting(null))}
      >
        <AlertDialogContent className="dc rounded-dc-modal border-dc-line bg-dc-bg">
          <AlertDialogHeader>
            <AlertDialogTitle className="dc-title-m text-dc-ink">
              Delete {nameOf(deletingQ)}?
            </AlertDialogTitle>
            <AlertDialogDescription className="dc-body text-dc-text">
              {one
                ? "One question is"
                : `${deletingUnder.length} questions are`}{" "}
              asked only on its answers:{" "}
              {deletingUnder.map((q) => q.label?.trim() || q.key).join(", ")}.
              Delete {one ? "it" : "them"} too, or keep {one ? "it" : "them"}:{" "}
              {direct === 1 ? "the one" : "those"} directly under it{" "}
              {direct === 1 ? "is" : "are"} then asked of everyone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:justify-between">
            <AlertDialogCancel className="dc-body-medium h-9 rounded-dc-img border-dc-line bg-dc-bg text-dc-ink">
              Cancel
            </AlertDialogCancel>
            <div className="flex flex-wrap gap-2">
              <DcButton
                onClick={() =>
                  deleting !== null && confirmDelete(deleting, "keep")
                }
              >
                Keep {one ? "it" : "them"}, always shown
              </DcButton>
              <DcButton
                tone="dark"
                className="bg-dc-live border-dc-live text-white"
                onClick={() =>
                  deleting !== null && confirmDelete(deleting, "delete")
                }
              >
                Delete {one ? "it" : "them"} too
              </DcButton>
            </div>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/* ── A question ───────────────────────────────────────────────────────── */

const ITEM =
  "dc-body gap-2.5 rounded-dc px-2.5 py-2 text-dc-ink focus:bg-dc-sunken focus:text-dc-ink [&_svg]:text-dc-muted";

function QuestionCard({
  index,
  list,
  followsLabel,
  answered,
  onMove,
  onCondition,
  onDelete,
}: {
  index: number;
  list: Draft[];
  followsLabel: boolean;
  answered: number;
  onMove: (dir: "up" | "down") => void;
  onCondition: (showIf: { key: string; any_of: string[] } | null) => void;
  onDelete: () => void;
}) {
  const { form, save, saving } = useDcEventForm();
  const [refused, setRefused] = React.useState<string | null>(null);
  const [editCond, setEditCond] = React.useState(false);
  const q = list[index];
  if (!q) return null;
  const number = index + 1;
  const depth = depthOf(list, q.key);
  const cond = shownWhen(list, q);
  const parent = q.show_if
    ? list.find((p) => p.key === q.show_if?.key)
    : undefined;
  const under = descendantKeys(list, q.key);
  const eligible = list
    .slice(0, index)
    .filter(
      (p) =>
        p.key &&
        canBeParent(p as Question) &&
        !under.has(p.key) &&
        p.key !== q.key,
    );
  const parentChoices =
    parent && !eligible.includes(parent) ? [parent, ...eligible] : eligible;
  // What it was when the page opened (or last saved): a question people answered says what a change does to them.
  const saved = (
    (form.formState.defaultValues?.additional_details ?? []) as Draft[]
  ).find((s) => s?.key === q.key && !q.fresh);
  const changed =
    Boolean(saved) &&
    JSON.stringify({
      l: saved?.label,
      t: saved?.field_type,
      o: saved?.options ?? [],
    }) !== JSON.stringify({ l: q.label, t: q.field_type, o: q.options ?? [] });
  const removedOptions = saved
    ? (saved.options ?? []).filter((o) => !(q.options ?? []).includes(o))
    : [];
  const errs =
    (
      form.formState.errors.additional_details as unknown as
        Record<number, Record<string, { message?: string }>> | undefined
    )?.[index] ?? {};
  const undo = () => {
    if (!saved) return;
    form.setValue(`additional_details.${index}`, saved as never, dirty);
    setRefused(null);
  };

  return (
    <li
      aria-label={`Question ${number}${q.label ? `, ${q.label}` : ""}`}
      className={cn(
        "flex flex-col gap-3.5 rounded-dc-xl border bg-dc-bg p-4 sm:px-5",
        changed && answered > 0
          ? "border-2 border-dc-info p-[15px] sm:px-[19px]"
          : depth > 0
            ? "border-dc-good-line border-l-[3px]"
            : "border-dc-line",
      )}
      style={
        depth > 1
          ? { marginInlineStart: `${Math.min(depth - 1, 4) * INDENT_PX}px` }
          : undefined
      }
    >
      {cond ? (
        <button
          type="button"
          onClick={() => setEditCond((v) => !v)}
          aria-expanded={editCond}
          className="dc-caption inline-flex items-center gap-1 self-start rounded-dc-xs bg-dc-good-bg px-2 py-1 text-dc-good-ink hover:brightness-95"
        >
          <CornerDownRightIcon className="size-3" aria-hidden="true" />
          {cond}
        </button>
      ) : null}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="flex min-w-[200px] flex-1 items-center gap-3 max-sm:basis-full">
          <span className="dc-mono shrink-0 text-dc-muted">Q{number}</span>
          <input
            aria-label={`Question ${number}`}
            value={q.label ?? ""}
            placeholder="Write the question"
            onChange={(e) => {
              form.setValue(
                `additional_details.${index}.label`,
                e.target.value,
                dirty,
              );
              const all = form.getValues("additional_details") ?? [];
              const next = relabel(all, index, e.target.value, followsLabel);
              const key = next[index]?.key ?? "";
              if (key === (all[index]?.key ?? "")) return;
              form.setValue(`additional_details.${index}.key`, key, {
                shouldValidate: true,
              });
              next.forEach((c, j) => {
                if (
                  j !== index &&
                  c.show_if &&
                  c.show_if.key !== all[j]?.show_if?.key
                )
                  form.setValue(
                    `additional_details.${j}.show_if.key`,
                    c.show_if.key,
                  );
              });
            }}
            className="dc-small-medium min-w-0 flex-1 rounded-dc-xs bg-transparent px-1 py-1 text-dc-ink outline-none placeholder:text-dc-muted hover:bg-dc-subtle focus:bg-dc-subtle"
          />
        </span>
        <select
          aria-label={`Answer type for question ${number}`}
          value={q.field_type}
          onChange={(e) => {
            const problem = checkTypeChange(
              list as Question[],
              index,
              e.target.value,
            );
            if (problem) return setRefused(problem.message);
            setRefused(null);
            form.setValue(
              `additional_details.${index}.field_type`,
              e.target.value as never,
              dirty,
            );
          }}
          className={cn(
            dcInput,
            "w-[180px] cursor-pointer py-2 max-sm:min-w-0 max-sm:flex-1",
          )}
        >
          {ANSWER_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`More for question ${number}`}
              className="grid size-8 shrink-0 place-items-center rounded-dc-img text-dc-ink hover:bg-dc-sunken data-[state=open]:bg-dc-sunken"
            >
              <MoreHorizontalIcon
                className="size-[18px]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="dc w-56 rounded-dc-lg border border-dc-line bg-dc-bg p-1"
          >
            <DropdownMenuItem
              className={ITEM}
              disabled={!canMove(list, index, "up")}
              onClick={() => onMove("up")}
            >
              <ArrowUpIcon className="size-4" strokeWidth={1.75} /> Move up
            </DropdownMenuItem>
            <DropdownMenuItem
              className={ITEM}
              disabled={!canMove(list, index, "down")}
              onClick={() => onMove("down")}
            >
              <ArrowDownIcon className="size-4" strokeWidth={1.75} /> Move down
            </DropdownMenuItem>
            {q.show_if ? (
              <DropdownMenuItem
                className={ITEM}
                onClick={() => onCondition(null)}
              >
                <GitBranchIcon className="size-4" strokeWidth={1.75} /> Always
                show this question
              </DropdownMenuItem>
            ) : null}
            <DropdownMenuSeparator className="bg-dc-line" />
            <DropdownMenuItem
              className={cn(
                ITEM,
                "text-dc-live focus:text-dc-live [&_svg]:text-dc-live",
              )}
              onClick={onDelete}
            >
              <Trash2Icon className="size-4" strokeWidth={1.75} /> Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {errs.label?.message || errs.key?.message ? (
        <p className="dc-caption text-dc-bad-ink">
          {errs.label?.message ?? errs.key?.message}
        </p>
      ) : null}

      {CHOICE_TYPES.has(q.field_type ?? "") ? (
        <Options
          index={index}
          list={list}
          removed={removedOptions}
          onRefused={setRefused}
          error={errs.options?.message}
        />
      ) : null}

      {refused ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-dc-lg bg-dc-warn-bg px-3.5 py-2.5"
        >
          <p className="dc-caption min-w-0 flex-1 text-dc-text">
            <span className="dc-small-medium text-dc-ink">Kept. </span>
            {refused}
          </p>
          <button
            type="button"
            aria-label="Dismiss"
            onClick={() => setRefused(null)}
            className="text-dc-muted hover:text-dc-ink"
          >
            <XIcon className="size-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {q.show_if && (editCond || !q.show_if.any_of.length) ? (
        <div
          role="group"
          aria-label={`When question ${number} is asked`}
          className="flex flex-col gap-2.5 rounded-dc-lg bg-dc-subtle px-3.5 py-3"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="dc-small-medium text-dc-ink">
              Only show this if
            </span>
            <select
              aria-label="The question it depends on"
              value={q.show_if.key}
              onChange={(e) => onCondition({ key: e.target.value, any_of: [] })}
              className={cn(dcInput, "w-auto min-w-[10rem] py-1.5")}
            >
              {parentChoices.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.label?.trim() || p.key}
                </option>
              ))}
            </select>
            <span className="dc-small text-dc-text">
              {parent?.field_type === "checkbox" ? "includes any of" : "is"}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(parent?.options ?? [])
              .filter((o) => o.trim())
              .map((o) => {
                const on = q.show_if?.any_of.includes(o) ?? false;
                return (
                  <button
                    key={o}
                    type="button"
                    aria-pressed={on}
                    onClick={() => {
                      const anyOf = on
                        ? (q.show_if?.any_of ?? []).filter((v) => v !== o)
                        : [...(q.show_if?.any_of ?? []), o];
                      form.setValue(
                        `additional_details.${index}.show_if.any_of`,
                        (parent?.options ?? []).filter((v) =>
                          anyOf.includes(v),
                        ),
                        {
                          shouldDirty: true,
                          shouldValidate: form.formState.isSubmitted,
                        },
                      );
                    }}
                    className={cn(
                      "dc-caption rounded-dc-xs border px-2 py-1",
                      on
                        ? "border-dc-accent-line bg-dc-accent text-dc-on-accent"
                        : "border-dc-line bg-dc-bg text-dc-ink hover:border-dc-line-hover",
                    )}
                  >
                    {o}
                  </button>
                );
              })}
          </div>
          {errs.show_if?.message ? (
            <p className="dc-caption text-dc-bad-ink">{errs.show_if.message}</p>
          ) : null}
          <div className="flex gap-2">
            <DcButton size="sm" onClick={() => setEditCond(false)}>
              Done
            </DcButton>
            <DcButton size="sm" tone="ghost" onClick={() => onCondition(null)}>
              Always show this question
            </DcButton>
          </div>
        </div>
      ) : null}

      {changed && answered > 0 ? (
        <div className="flex flex-col gap-3 rounded-dc-lg bg-dc-warn-bg px-4 py-3 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p className="dc-small-medium text-dc-ink">
              {n(answered)} {answered === 1 ? "person" : "people"} answered this
            </p>
            <p className="dc-caption text-dc-text">
              Old answers are kept
              {removedOptions.length
                ? `, including ${orList(removedOptions.map((o) => `“${o}”`))}`
                : ""}
              . New guests see the new{" "}
              {q.options?.length ? "choices" : "question"}. Saving shows who
              this affects first.
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <DcButton size="sm" onClick={undo}>
              Undo
            </DcButton>
            <DcButton size="sm" tone="accent" disabled={saving} onClick={save}>
              {saving ? "Saving…" : "Save change"}
            </DcButton>
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <DcSwitch
          on={Boolean(q.required)}
          label={`Question ${number} must be answered`}
          onChange={(v) =>
            form.setValue(`additional_details.${index}.required`, v, dirty)
          }
        />
        <span className="dc-caption text-dc-text">
          {q.required
            ? q.show_if
              ? "Must be answered when shown"
              : "Must be answered"
            : "Optional"}
        </span>
        <span className="ml-auto flex items-center gap-3">
          {answered > 0 ? (
            <span
              className={cn(
                "dc-caption",
                q.show_if ? "text-dc-muted" : "text-dc-link",
              )}
            >
              Answered by {n(answered)}
            </span>
          ) : null}
          {!q.show_if && eligible.length ? (
            <button
              type="button"
              onClick={() => {
                const nearest = eligible[eligible.length - 1];
                if (nearest) {
                  onCondition({ key: nearest.key, any_of: [] });
                  setEditCond(true);
                }
              }}
              className="dc-caption text-dc-link hover:underline"
            >
              Only show this if…
            </button>
          ) : null}
        </span>
      </div>
    </li>
  );
}

/** A choice question's options as chips you type into; removed ones that people picked show struck through. */
function Options({
  index,
  list,
  removed,
  onRefused,
  error,
}: {
  index: number;
  list: Draft[];
  removed: string[];
  onRefused: (m: string | null) => void;
  error?: string;
}) {
  const { form } = useDcEventForm();
  const q = list[index];
  const options = q?.options ?? [];
  const ref = React.useRef<HTMLDivElement>(null);
  const change = (next: string[], focus?: number) => {
    const problem = checkOptionChange(list as Question[], index, next);
    if (problem) return onRefused(problem.message);
    onRefused(null);
    form.setValue(`additional_details.${index}.options`, next, {
      shouldDirty: true,
      shouldValidate: form.formState.isSubmitted,
    });
    if (focus !== undefined)
      requestAnimationFrame(() =>
        ref.current
          ?.querySelectorAll<HTMLInputElement>("input")
          [focus]?.focus(),
      );
  };
  const label = q?.label?.trim() || `question ${index + 1}`;
  return (
    <div className="flex flex-col gap-1.5">
      <div
        ref={ref}
        role="group"
        aria-label={`Choices for ${label}`}
        className="flex flex-wrap items-center gap-1.5"
      >
        {options.map((o, i) => (
          <span
            key={i}
            className="group relative inline-flex items-center rounded-dc-xs border border-dc-line bg-dc-bg focus-within:border-dc-info"
          >
            <input
              value={o}
              aria-label={`Choice ${i + 1} of ${label}`}
              placeholder={`Choice ${i + 1}`}
              size={Math.max(2, o.length || 8)}
              onChange={(e) =>
                change(options.map((v, j) => (j === i ? e.target.value : v)))
              }
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  change(
                    [...options.slice(0, i + 1), "", ...options.slice(i + 1)],
                    i + 1,
                  );
                }
                if (e.key === "Backspace" && o === "") {
                  e.preventDefault();
                  change(
                    options.filter((_, j) => j !== i),
                    Math.max(0, i - 1),
                  );
                }
              }}
              className="dc-caption bg-transparent px-2 py-1 text-dc-ink outline-none placeholder:text-dc-muted"
            />
            <button
              type="button"
              aria-label={`Remove choice ${o || i + 1}`}
              onClick={() => change(options.filter((_, j) => j !== i))}
              className="hidden pr-1.5 text-dc-muted group-focus-within:inline group-hover:inline hover:text-dc-ink"
            >
              <XIcon className="size-3" aria-hidden="true" />
            </button>
          </span>
        ))}
        {removed.map((o) => (
          <span
            key={`gone-${o}`}
            title="Removed: people who picked it keep their answer"
            className="dc-caption rounded-dc-xs border border-dashed border-dc-line-hover px-2 py-1 text-dc-muted line-through"
          >
            {o}
          </span>
        ))}
        <button
          type="button"
          onClick={() => change([...options, ""], options.length)}
          className="dc-caption inline-flex items-center gap-1 rounded-dc-xs border border-dashed border-dc-line px-2 py-1 text-dc-text hover:border-dc-line-hover hover:text-dc-ink"
        >
          <PlusIcon className="size-3" aria-hidden="true" /> Choice
        </button>
      </div>
      {error ? <p className="dc-caption text-dc-bad-ink">{error}</p> : null}
    </div>
  );
}

/* ── Form preview ─────────────────────────────────────────────────────── */

function FormPreview({ questions }: { questions: Draft[] }) {
  const [answers, setAnswers] = React.useState<Answers>({});
  const shown = visibility(questions as Question[], answers);
  const visible = questions.filter((q) => shown.get(q.key) !== false);
  const hidden = questions.filter(
    (q) =>
      shown.get(q.key) === false &&
      q.show_if &&
      answers[q.show_if.key] !== undefined,
  );
  const set = (key: string, v: unknown) =>
    setAnswers((a) => ({ ...a, [key]: v }));
  return (
    <DcPanel className="bg-dc-subtle">
      <DcPanelHeader eyebrow="Form preview" meta="Answer as a guest would" />
      <div className="flex flex-col gap-3.5 px-5 py-4">
        <p className="dc-caption text-dc-text">
          {questions.length
            ? `Asking ${visible.length} of ${questions.length} — questions appear as answers change`
            : "Only a name and an email are asked."}
        </p>
        {visible.map((q) => (
          <label key={q.key || q.label} className="flex flex-col gap-1.5">
            <span className="dc-eyebrow text-dc-muted">
              {q.label?.trim() || "Untitled question"}
              {q.required ? "" : " · optional"}
            </span>
            <PreviewInput
              q={q}
              value={answers[q.key]}
              onChange={(v) => set(q.key, v)}
            />
          </label>
        ))}
        {hidden.length ? (
          <p className="dc-caption text-dc-text">
            {hidden
              .slice(0, 2)
              .map((h) => {
                const a = answers[h.show_if!.key];
                return `${h.label?.trim() || "A question"} is hidden because the answer is ${Array.isArray(a) ? a.join(", ") || "blank" : String(a || "blank")}.`;
              })
              .join(" ")}
          </p>
        ) : null}
        {Object.keys(answers).length ? (
          <DcButton
            size="sm"
            className="self-start"
            onClick={() => setAnswers({})}
          >
            Start again
          </DcButton>
        ) : null}
      </div>
    </DcPanel>
  );
}

function PreviewInput({
  q,
  value,
  onChange,
}: {
  q: Draft;
  value: unknown;
  onChange: (v: unknown) => void;
}) {
  const opts = (q.options ?? []).filter((o) => o.trim());
  if (q.field_type === "radio" || q.field_type === "select") {
    return (
      <select
        value={typeof value === "string" ? value : ""}
        onChange={(e) => onChange(e.target.value)}
        className={cn(dcInput, "cursor-pointer")}
      >
        <option value="">Choose one</option>
        {opts.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    );
  }
  if (q.field_type === "checkbox") {
    const picked = Array.isArray(value) ? (value as string[]) : [];
    return (
      <span className="flex flex-wrap gap-1.5">
        {opts.map((o) => {
          const on = picked.includes(o);
          return (
            <button
              key={o}
              type="button"
              aria-pressed={on}
              onClick={() =>
                onChange(on ? picked.filter((p) => p !== o) : [...picked, o])
              }
              className={cn(
                "dc-caption rounded-dc-xs border px-2 py-1",
                on
                  ? "border-dc-accent-line bg-dc-accent text-dc-on-accent"
                  : "border-dc-line bg-dc-bg text-dc-ink",
              )}
            >
              {o}
            </button>
          );
        })}
      </span>
    );
  }
  if (q.field_type === "textarea")
    return (
      <textarea
        rows={3}
        value={typeof value === "string" ? value : ""}
        onChange={(e) => onChange(e.target.value)}
        className={cn(dcInput, "resize-none")}
      />
    );
  const type =
    q.field_type === "datetime"
      ? "datetime-local"
      : q.field_type === "tel" ||
          q.field_type === "email" ||
          q.field_type === "url" ||
          q.field_type === "number" ||
          q.field_type === "date" ||
          q.field_type === "time"
        ? q.field_type
        : "text";
  return (
    <input
      type={type}
      value={typeof value === "string" ? value : ""}
      onChange={(e) => onChange(e.target.value)}
      className={dcInput}
    />
  );
}

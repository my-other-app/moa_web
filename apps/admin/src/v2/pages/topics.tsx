"use client";

/**
 * T1 Topics (706:8831), as Figma draws it: the topic tree (GET
 * /interests/list, small) in the app's order, each row a drag handle, the
 * emoji, "N interests · N followers" (followers per topic: batch 6 D26,
 * left out on an older server), the interests as tags (as many as fit on
 * one line; a tag opens Edit / Move to another topic / Delete with today's
 * tested dialogs) and Edit. Edit opens the side panel "Editing: {topic}"
 * (Name, Web address "/topics/…" that keeps the old link working, Emoji;
 * Delete topic… / Save); New topic opens the same panel empty; New
 * interest picks its topic in today's dialog. Drag a row (or focus its
 * handle and press ↑ / ↓) to reorder (POST /interests/reorder). "Where
 * topics show" lists the four places the order is used.
 *
 * Waits on deploy (batch 6 D26): followers per topic and the old address
 * that keeps working after a slug change (slug_aliases kind topic).
 * `?size=` shows the first N rows ("8 topics · showing 6"), as PL1's.
 */

import * as React from "react";
import { MenuIcon } from "lucide-react";
import { useListParams, type Topic } from "@moa/app-kit";
import { DcButton, DcPanel, DcTag } from "@moa/dc";
import { cn } from "@moa/ui";

import { DeleteInterestDialog, InterestDialog, MoveInterestDialog, slugify, topicFormSchema, useCreateTopic, useDeleteTopic, useReorder, useTopicTree, useUpdateTopic, type TopicFormInput, type TopicInterest } from "@/features/interests";
import { useTopicFollowers } from "../data/batch6";
import { AdminConfirm } from "../ui/confirm";
import { Facts, PanelHead, TwoColumns } from "../ui/detail";
import { AdminTextField } from "../ui/field";
import { num } from "../ui/list-screen";
import { AdminPageHeader } from "../ui/page-header";
import { LimitedButton, useCanV2 } from "../ui/role-limit";
import { SectionError, SectionLoading } from "../ui/section";
import { ListEmpty } from "../ui/table";

/** The form's first problem, in the schema's own words; null when it can be saved. */
export function topicProblem(input: TopicFormInput): string | null {
  const r = topicFormSchema.safeParse(input);
  return r.success ? null : (r.error.issues[0]?.message ?? "Check the fields");
}

/** The tree with the topic at `from` moved to `to`, and the reorder body (drag and the handle's arrow keys). */
export function moveTopic(tree: readonly Topic[], from: number, to: number): { next: Topic[]; body: { topics: number[] } } {
  const next = [...tree];
  if (from < 0 || from >= next.length) return { next, body: { topics: next.map((t) => t.id) } };
  const clamped = Math.max(0, Math.min(next.length - 1, to));
  const [moved] = next.splice(from, 1);
  next.splice(clamped, 0, moved!);
  return { next, body: { topics: next.map((t) => t.id) } };
}

/** "/topics/ai-ml" ↔ "ai-ml": the field shows the whole path, the server keeps the slug. */
export const slugFromPath = (v: string) => v.trim().toLowerCase().replace(/^\/?(topics\/)?/, "");

/** The side panel: edit a topic, or a new one. */
function TopicEditor({ topic, onDone, onDelete }: { topic: Topic | null; onDone: () => void; onDelete: () => void }) {
  const [name, setName] = React.useState(topic?.name ?? "");
  const [slug, setSlug] = React.useState(topic?.slug ?? "");
  const [icon, setIcon] = React.useState(topic?.icon_type === "emoji" ? (topic.icon ?? "") : "");
  const create = useCreateTopic();
  const update = useUpdateTopic();
  const input: TopicFormInput = { name, slug: slug || slugify(name), icon, color: topic?.color ?? "", description: topic?.description ?? "" };
  const problem = topicProblem(input);
  const busy = create.isPending || update.isPending;
  return (
    <DcPanel>
      <PanelHead eyebrow={topic ? `Editing: ${topic.name}` : "New topic"} />
      <form
        className="flex flex-col gap-3 px-5 py-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (problem || busy) return;
          if (topic) await update.mutateAsync({ id: topic.id, input });
          else await create.mutateAsync(input);
          onDone();
        }}
      >
        <AdminTextField label="Name" value={name} onChange={setName} error={name && problem ? problem : null} />
        <AdminTextField
          label="Web address"
          value={`/topics/${slug}`}
          onChange={(v) => setSlug(slugFromPath(v))}
          placeholder={`/topics/${slugify(name) || "tech"}`}
          hint={topic ? "Changing it keeps the old link working" : "Lower-case letters, numbers and dashes"}
        />
        <AdminTextField label="Emoji" value={icon} onChange={setIcon} placeholder="💻" />
        <div className="flex items-center gap-2">
          {topic ? (
            <LimitedButton cap="manage_content" tone="ghost" onClick={onDelete}>
              Delete topic…
            </LimitedButton>
          ) : (
            <DcButton size="sm" tone="ghost" onClick={onDone}>
              Cancel
            </DcButton>
          )}
          <span className="flex-1" />
          <DcButton size="sm" tone="accent" type="submit" disabled={problem != null || busy}>
            {topic ? "Save" : "Add topic"}
          </DcButton>
        </div>
      </form>
    </DcPanel>
  );
}

const WHERE: [string, string][] = [
  ["App onboarding", "Pick 3 interests"],
  ["Explore tab", "Browse by topic"],
  ["Website", "/topics pages"],
  ["Club profiles", "Focus areas"],
];

export function Topics() {
  const tree = useTopicTree();
  const followers = useTopicFollowers();
  const reorder = useReorder();
  const remove = useDeleteTopic();
  const params = useListParams({ pageSize: 25 });
  const size = Number(params.param("size")) || null;
  const [editing, setEditing] = React.useState<number | "new" | null>(null);
  const [deleting, setDeleting] = React.useState<Topic | null>(null);
  const [newInterest, setNewInterest] = React.useState(false);
  const [dragging, setDragging] = React.useState<number | null>(null);
  const [interest, setInterest] = React.useState<{ topic: Topic; interest: TopicInterest | null; mode: "menu" | "edit" | "move" | "delete" } | null>(null);
  const canEdit = useCanV2("manage_content");
  const topics = tree.data ?? [];
  const shown = size ? topics.slice(0, size) : topics;
  const editTopic = typeof editing === "number" ? (topics.find((t) => t.id === editing) ?? null) : null;

  function moveTo(from: number, to: number) {
    if (reorder.isPending || from === to) return;
    const { next, body } = moveTopic(topics, from, to);
    reorder.mutate({ body, next });
  }

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="Topics"
        subtitle="The order here is the order people see in the app and on myotherapp.in/topics"
        actions={
          canEdit ? (
            <>
              <DcButton onClick={() => setNewInterest(true)}>New interest</DcButton>
              <DcButton onClick={() => setEditing("new")}>New topic</DcButton>
            </>
          ) : null
        }
      />
      <TwoColumns
        sideWidth={340}
        main={
          <DcPanel>
            <PanelHead eyebrow={tree.data ? `${num(topics.length)} ${topics.length === 1 ? "topic" : "topics"}${shown.length < topics.length ? ` · showing ${num(shown.length)}` : ""}` : "Topics"} meta={canEdit ? "Drag to reorder" : "In the app’s order"} />
            {tree.isError ? (
              <SectionError what="Topics" error={tree.error} onRetry={() => void tree.refetch()} retrying={tree.isFetching} />
            ) : !tree.data ? (
              <SectionLoading rows={5} />
            ) : topics.length === 0 ? (
              <ListEmpty>No topics yet.</ListEmpty>
            ) : (
              <ol>
                {shown.map((t, i) => {
                  const f = followers.data?.get(t.id);
                  return (
                    <li
                      key={t.id}
                      draggable={canEdit}
                      onDragStart={(e) => {
                        setDragging(i);
                        e.dataTransfer.effectAllowed = "move";
                      }}
                      onDragOver={(e) => {
                        if (dragging != null) e.preventDefault();
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (dragging != null) moveTo(dragging, i);
                        setDragging(null);
                      }}
                      onDragEnd={() => setDragging(null)}
                      className={cn("flex h-[65px] items-center gap-3 border-t border-dc-line px-5", editing === t.id && "bg-dc-accent-soft", dragging === i && "opacity-60")}
                    >
                      {canEdit ? (
                        <button
                          type="button"
                          aria-label={`Move ${t.name}: drag, or press up / down`}
                          disabled={reorder.isPending}
                          onKeyDown={(e) => {
                            if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                              e.preventDefault();
                              moveTo(i, i + (e.key === "ArrowUp" ? -1 : 1));
                            }
                          }}
                          className="dc-press grid size-9 shrink-0 cursor-grab place-items-center rounded-dc-img text-dc-ink hover:bg-dc-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dc-link"
                        >
                          <MenuIcon className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
                        </button>
                      ) : null}
                      <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-dc-img bg-dc-sunken text-base">
                        {t.icon_type === "emoji" && t.icon ? t.icon : t.name.charAt(0)}
                      </span>
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <p className="dc-small-medium truncate text-dc-ink">{t.name}</p>
                        <p className="dc-caption truncate text-dc-muted">{[`${num(t.interests.length)} ${t.interests.length === 1 ? "interest" : "interests"}`, f != null ? `${num(f)} followers` : null].filter(Boolean).join(" · ")}</p>
                      </div>
                      {/* As many tags as fit on one line (Figma's 3–4); the rest wrap out of sight. */}
                      <div className="hidden h-7 max-w-[290px] flex-wrap justify-end gap-1.5 overflow-hidden sm:flex">
                        {t.interests.map((x) =>
                          canEdit ? (
                            <button key={x.id} type="button" className="rounded-dc-full focus-visible:outline-2 focus-visible:outline-dc-link" onClick={() => setInterest({ topic: t, interest: x, mode: "menu" })}>
                              <DcTag tone="neutral" dot={false} className="hover:text-dc-ink">
                                {x.name}
                              </DcTag>
                            </button>
                          ) : (
                            <DcTag key={x.id} tone="neutral" dot={false}>
                              {x.name}
                            </DcTag>
                          )
                        )}
                      </div>
                      <LimitedButton cap="manage_content" tone="ghost" aria-label={`Edit ${t.name}`} onClick={() => setEditing(t.id)}>
                        Edit
                      </LimitedButton>
                    </li>
                  );
                })}
              </ol>
            )}
          </DcPanel>
        }
        side={
          <>
            {editing === "new" || editTopic ? <TopicEditor key={String(editing)} topic={editTopic} onDone={() => setEditing(null)} onDelete={() => editTopic && setDeleting(editTopic)} /> : null}
            <Facts eyebrow="Where topics show" rows={WHERE} />
          </>
        }
      />
      <AdminConfirm
        open={interest?.mode === "menu"}
        onOpenChange={(v) => (v ? undefined : setInterest(null))}
        spec={{
          title: interest?.interest?.name ?? "Interest",
          body: `In ${interest?.topic.name ?? ""}.`,
          confirmLabel: "Edit",
          content: (
            <div className="flex flex-wrap gap-2">
              <DcButton size="sm" onClick={() => setInterest((v) => (v ? { ...v, mode: "move" } : v))}>
                Move to another topic…
              </DcButton>
              <DcButton size="sm" tone="ghost" onClick={() => setInterest((v) => (v ? { ...v, mode: "delete" } : v))}>
                Delete…
              </DcButton>
            </div>
          ),
        }}
        onConfirm={async () => setInterest((v) => (v ? { ...v, mode: "edit" } : v))}
      />
      <InterestDialog open={interest?.mode === "edit" || newInterest} topics={topics} existing={newInterest ? undefined : (interest?.interest ?? undefined)} topicId={newInterest ? (editTopic?.id ?? undefined) : interest?.topic.id} ready onClose={() => (setInterest(null), setNewInterest(false))} />
      {interest?.mode === "move" && interest.interest ? <MoveInterestDialog interest={interest.interest} from={interest.topic} topics={topics} onClose={() => setInterest(null)} /> : null}
      {interest?.mode === "delete" && interest.interest ? <DeleteInterestDialog interest={interest.interest} onClose={() => setInterest(null)} onMissing={() => setInterest(null)} /> : null}
      <AdminConfirm
        open={deleting != null}
        onOpenChange={(v) => (v ? undefined : setDeleting(null))}
        spec={{
          title: `Delete ${deleting?.name ?? ""}?`,
          body: deleting?.interests.length
            ? `It still has ${deleting.interests.length} ${deleting.interests.length === 1 ? "interest" : "interests"}. Move or delete them first (click an interest).`
            : "Events and clubs filed under it lose the topic. This can’t be undone.",
          confirmLabel: "Delete topic",
          danger: true,
          valid: !deleting?.interests.length,
        }}
        onConfirm={async () => {
          await remove.mutateAsync({ id: deleting!.id });
          setEditing(null);
        }}
      />
    </div>
  );
}

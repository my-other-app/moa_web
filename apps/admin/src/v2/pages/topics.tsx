"use client";

/**
 * T1 Topics (706:8831): the topic tree (GET /interests/list, small) with
 * each topic's emoji, interest chips and its clubs / upcoming events
 * (GET /interests/topics). Move up / down (POST /interests/reorder, the
 * keyboard path for Figma's drag), Edit (name, web address, emoji: PUT
 * /category/{id}), Delete… (a topic with interests is refused by the
 * server; the dialog says so), New topic. Interests inside a topic (W4):
 * each chip opens Edit / Move to another topic / Delete (today's tested
 * dialogs: nobody who picked an interest loses it on a move), and
 * "+ Interest" adds one to that topic.
 *
 * Waits on deploy (batch 6 D26): followers per topic (GET
 * /interests/admin/topic-followers; an older server leaves the count out)
 * and the old address that keeps working after a slug change (server side:
 * slug_aliases kind topic; renames from before the deploy have no alias).
 */

import * as React from "react";
import { ArrowDownIcon, ArrowUpIcon } from "lucide-react";
import type { Topic } from "@moa/app-kit";
import { DcButton, DcPanel, DcPanelHeader } from "@moa/dc";

import { DeleteInterestDialog, InterestDialog, MoveInterestDialog, reorderTopic, slugify, topicFormSchema, useCreateTopic, useDeleteTopic, useReorder, useTopicStats, useTopicTree, useUpdateTopic, type TopicFormInput, type TopicInterest } from "@/features/interests";
import { useTopicFollowers } from "../data/batch6";
import { AdminConfirm } from "../ui/confirm";
import { AdminTextField } from "../ui/field";
import { countEyebrow, num, useRowAction } from "../ui/list-screen";
import { AdminPageHeader } from "../ui/page-header";
import { LimitedButton, useCanV2 } from "../ui/role-limit";
import { SectionError, SectionLoading } from "../ui/section";
import { ListEmpty } from "../ui/table";

/** The form's first problem, in the schema's own words; null when it can be saved. */
export function topicProblem(input: TopicFormInput): string | null {
  const r = topicFormSchema.safeParse(input);
  return r.success ? null : (r.error.issues[0]?.message ?? "Check the fields");
}

function TopicDialog({ open, onOpenChange, topic }: { open: boolean; onOpenChange: (v: boolean) => void; topic: Topic | null }) {
  const [name, setName] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [icon, setIcon] = React.useState("");
  const create = useCreateTopic();
  const update = useUpdateTopic();
  const [wasOpen, setWasOpen] = React.useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (open) {
      setName(topic?.name ?? "");
      setSlug(topic?.slug ?? "");
      setIcon(topic?.icon_type === "emoji" ? (topic.icon ?? "") : "");
    }
  }
  const input: TopicFormInput = { name, slug: slug || slugify(name), icon, color: topic?.color ?? "", description: topic?.description ?? "" };
  const problem = topicProblem(input);
  return (
    <AdminConfirm
      open={open}
      onOpenChange={onOpenChange}
      spec={{
        title: topic ? `Edit ${topic.name}` : "New topic",
        body: topic?.slug && slug && slug !== topic.slug ? `The address changes from /topics/${topic.slug} to /topics/${slug}.` : undefined,
        content: (
          <div className="flex flex-col gap-3">
            <AdminTextField label="Name" value={name} onChange={setName} error={name && problem ? problem : null} />
            <AdminTextField label="Web address" value={slug} onChange={(v) => setSlug(v.toLowerCase())} placeholder={slugify(name) || "tech"} hint="Lower-case letters, numbers and dashes" />
            <AdminTextField label="Emoji" value={icon} onChange={setIcon} placeholder="💻" />
          </div>
        ),
        confirmLabel: topic ? "Save" : "Add topic",
        valid: problem == null,
      }}
      onConfirm={() => (topic ? update.mutateAsync({ id: topic.id, input }) : create.mutateAsync(input))}
    />
  );
}

export function Topics() {
  const tree = useTopicTree();
  const stats = useTopicStats();
  const followers = useTopicFollowers();
  const reorder = useReorder();
  const remove = useDeleteTopic();
  const act = useRowAction<Topic, "edit" | "delete">();
  const [adding, setAdding] = React.useState(false);
  const [interest, setInterest] = React.useState<{ topic: Topic; interest: TopicInterest | null; mode: "menu" | "edit" | "move" | "delete" } | null>(null);
  const canEdit = useCanV2("manage_content");
  const byId = new Map((stats.data ?? []).map((s) => [s.id, s]));
  const topics = tree.data ?? [];

  function move(id: number, delta: -1 | 1) {
    if (reorder.isPending) return;
    const { next, body } = reorderTopic(topics, id, delta);
    reorder.mutate({ body, next });
  }

  return (
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        title="Topics"
        subtitle="What people pick at sign-up and what events and clubs are filed under"
        actions={
          <>
            {canEdit ? (
              <DcButton size="sm" tone="accent" onClick={() => setAdding(true)}>
                New topic
              </DcButton>
            ) : null}
          </>
        }
      />
      <DcPanel>
        <DcPanelHeader eyebrow={countEyebrow(tree.data?.length, "topic", "topics")} meta="In the order the app shows them" />
        {tree.isError ? (
          <SectionError what="Topics" error={tree.error} onRetry={() => void tree.refetch()} retrying={tree.isFetching} />
        ) : !tree.data ? (
          <SectionLoading rows={5} />
        ) : topics.length === 0 ? (
          <ListEmpty>No topics yet.</ListEmpty>
        ) : (
          <ol>
            {topics.map((t, i) => {
              const s = byId.get(t.id);
              return (
                <li key={t.id} className="flex items-center gap-3 border-t border-dc-line px-5 py-3">
                  <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-dc bg-dc-sunken text-base">
                    {t.icon_type === "emoji" && t.icon ? t.icon : t.name.charAt(0)}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <p className="dc-small-medium truncate text-dc-ink">
                      {t.name} <span className="dc-caption text-dc-muted">/{t.slug}</span>
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {t.interests.length === 0 ? <span className="dc-caption text-dc-muted">No interests yet</span> : null}
                      {t.interests.map((x) =>
                        canEdit ? (
                          <button key={x.id} type="button" onClick={() => setInterest({ topic: t, interest: x, mode: "menu" })} className="dc-caption rounded-dc-full border border-dc-line px-2 py-0.5 text-dc-text hover:border-dc-line-hover hover:text-dc-ink">
                            {x.name}
                          </button>
                        ) : (
                          <span key={x.id} className="dc-caption rounded-dc-full border border-dc-line px-2 py-0.5 text-dc-text">
                            {x.name}
                          </span>
                        )
                      )}
                      {canEdit ? (
                        <button type="button" onClick={() => setInterest({ topic: t, interest: null, mode: "edit" })} className="dc-caption rounded-dc-full border border-dashed border-dc-line px-2 py-0.5 text-dc-link hover:border-dc-line-hover">
                          + Interest
                        </button>
                      ) : null}
                    </div>
                  </div>
                  <p className="dc-caption hidden w-40 text-right text-dc-muted sm:block">
                    {stats.isError ? "Counts didn’t load" : s ? `${num(s.clubs)} clubs · ${num(s.upcoming_events)} coming up` : ""}
                    {followers.data?.has(t.id) ? (
                      <>
                        <br />
                        {num(followers.data.get(t.id))} following
                      </>
                    ) : null}
                  </p>
                  <div className="flex shrink-0 gap-1">
                    <LimitedButton cap="manage_content" tone="ghost" aria-label={`Move ${t.name} up`} disabled={i === 0 || reorder.isPending} onClick={() => move(t.id, -1)}>
                      <ArrowUpIcon className="size-4" />
                    </LimitedButton>
                    <LimitedButton cap="manage_content" tone="ghost" aria-label={`Move ${t.name} down`} disabled={i === topics.length - 1 || reorder.isPending} onClick={() => move(t.id, 1)}>
                      <ArrowDownIcon className="size-4" />
                    </LimitedButton>
                    <LimitedButton cap="manage_content" tone="ghost" onClick={() => act.open(t, "edit")}>
                      Edit
                    </LimitedButton>
                    <LimitedButton cap="manage_content" tone="ghost" danger onClick={() => act.open(t, "delete")}>
                      Delete…
                    </LimitedButton>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </DcPanel>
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
      <InterestDialog open={interest?.mode === "edit"} topics={topics} existing={interest?.interest ?? undefined} topicId={interest?.topic.id} ready onClose={() => setInterest(null)} />
      {interest?.mode === "move" && interest.interest ? <MoveInterestDialog interest={interest.interest} from={interest.topic} topics={topics} onClose={() => setInterest(null)} /> : null}
      {interest?.mode === "delete" && interest.interest ? <DeleteInterestDialog interest={interest.interest} onClose={() => setInterest(null)} onMissing={() => setInterest(null)} /> : null}
      <TopicDialog open={adding || act.action === "edit"} onOpenChange={(v) => (v ? undefined : (setAdding(false), act.close()))} topic={act.action === "edit" ? act.row : null} />
      <AdminConfirm
        open={act.action === "delete"}
        onOpenChange={(v) => (v ? undefined : act.close())}
        spec={{
          title: `Delete ${act.row?.name ?? ""}?`,
          body: act.row?.interests.length
            ? `It still has ${act.row.interests.length} ${act.row.interests.length === 1 ? "interest" : "interests"}. Move or delete them first (click an interest).`
            : "Events and clubs filed under it lose the topic. This can’t be undone.",
          confirmLabel: "Delete topic",
          danger: true,
          valid: !act.row?.interests.length,
        }}
        onConfirm={() => remove.mutateAsync({ id: act.row!.id })}
      />
    </div>
  );
}

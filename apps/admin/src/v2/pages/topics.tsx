"use client";

/**
 * T1 Topics (706:8831): the topic tree (GET /interests/list, small) with
 * each topic's emoji, interest chips and its clubs / upcoming events
 * (GET /interests/topics). Move up / down (POST /interests/reorder, the
 * keyboard path for Figma's drag), Edit (name, web address, emoji: PUT
 * /category/{id}), Delete… (a topic with interests is refused by the
 * server; the dialog says so), New topic. Editing interests inside a topic
 * stays on today's /interests page until W4.
 *
 * Waits on backend (D26): followers per topic; the old address redirecting
 * after a slug change (check).
 */

import * as React from "react";
import { ArrowDownIcon, ArrowUpIcon } from "lucide-react";
import type { Topic } from "@moa/app-kit";
import { DcButton, DcPanel, DcPanelHeader } from "@moa/dc";

import { reorderTopic, slugify, topicFormSchema, useCreateTopic, useDeleteTopic, useReorder, useTopicStats, useTopicTree, useUpdateTopic, type TopicFormInput } from "@/features/interests";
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
  const reorder = useReorder();
  const remove = useDeleteTopic();
  const act = useRowAction<Topic, "edit" | "delete">();
  const [adding, setAdding] = React.useState(false);
  const canEdit = useCanV2("manage_content");
  const byId = new Map((stats.data ?? []).map((s) => [s.id, s]));
  const topics = tree.data ?? [];

  function move(id: number, delta: -1 | 1) {
    if (reorder.isPending) return;
    const { next, body } = reorderTopic(topics, id, delta);
    reorder.mutate({ body, next });
  }

  return (
    <div className="flex flex-col gap-5 p-6">
      <AdminPageHeader
        title="Topics"
        subtitle="What people pick at sign-up and what events and clubs are filed under"
        actions={
          <>
            <DcButton size="sm" tone="ghost" href="/interests">
              Edit interests
            </DcButton>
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
                    <p className="dc-caption truncate text-dc-muted">
                      {t.interests.length ? t.interests.map((x) => x.name).join(" · ") : "No interests yet"}
                    </p>
                  </div>
                  <p className="dc-caption hidden w-40 text-right text-dc-muted sm:block">
                    {stats.isError ? "Counts didn’t load" : s ? `${num(s.clubs)} clubs · ${num(s.upcoming_events)} coming up` : ""}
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
      <TopicDialog open={adding || act.action === "edit"} onOpenChange={(v) => (v ? undefined : (setAdding(false), act.close()))} topic={act.action === "edit" ? act.row : null} />
      <AdminConfirm
        open={act.action === "delete"}
        onOpenChange={(v) => (v ? undefined : act.close())}
        spec={{
          title: `Delete ${act.row?.name ?? ""}?`,
          body: act.row?.interests.length
            ? `It still has ${act.row.interests.length} ${act.row.interests.length === 1 ? "interest" : "interests"}. Move them to another topic on the interests page first.`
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

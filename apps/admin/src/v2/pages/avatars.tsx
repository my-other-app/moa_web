"use client";

/**
 * AV1 Avatars (715:17676), as Figma draws it: Shown / Hidden chips with
 * counts; KPIs People using an avatar (N% of profiles) / Most picked /
 * Hidden; the catalogue as 144px cards (picture, name, "N people"), one
 * picked at a time; under the grid the picked one's line ("Teal fox
 * selected · added 3 Jan 2025 · hiding it keeps it for the 2,904 people
 * already using it") with Replace image (name + picture, PUT
 * /avatar/update/{id}) and Hide / Show again; Delete… (owners) only on a
 * hidden one. Add avatar (POST /avatar/create). Drag a card (or focus it
 * and press ← / →) to reorder ("first 12 show at sign-up").
 *
 * Proposed (batch 23, G16; optional): list `?include_hidden=true` with
 * per-avatar `hidden`, `users_count`, `created_at`, `sort_order` and the
 * wrapper's `people_using` / `profiles_total`; POST /user/avatar/{id}/hide
 * and /unhide; POST /user/avatar/reorder {ids}. Today's server: everything
 * shows, counts read "—", Hide / reorder say "not on this server yet".
 * `?size=` shows the first N cards (the frame's 12), as PL1's.
 */

import * as React from "react";
import Image from "next/image";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, pickImage, useListParams } from "@moa/app-kit";
import { ApiError } from "@moa/api";
import { DcButton, DcChip, DcKpiCard, DcPanel } from "@moa/dc";
import { cn, toast } from "@moa/ui";

import { useAvatarCatalogue, type AppAvatar } from "@/features/avatars";
import { AdminConfirm } from "../ui/confirm";
import { AdminTextField } from "../ui/field";
import { KpiRow, PanelHead } from "../ui/detail";
import { dayLabel, num, useRowAction } from "../ui/list-screen";
import { AdminPageHeader } from "../ui/page-header";
import { LimitedButton, useCanV2 } from "../ui/role-limit";
import { SectionError, SectionLoading } from "../ui/section";
import { ListEmpty, initialsOf } from "../ui/table";

export const AVATAR_NAME_MAX = 20;

/** The server's own rule (1–20 characters), said before the round trip. */
export function avatarNameProblem(name: string): string | null {
  const n = name.trim();
  if (!n) return "Give it a name.";
  if (n.length > AVATAR_NAME_MAX) return `At most ${AVATAR_NAME_MAX} characters.`;
  return null;
}

function form(fields: { name?: string; file?: File | null }, fileKey = "avatar"): FormData {
  const fd = new FormData();
  if (fields.name !== undefined) fd.set("name", fields.name.trim());
  if (fields.file) fd.set(fileKey, fields.file);
  return fd;
}

function useAvatarMutation<V>(fn: (v: V) => Promise<unknown>, done: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: async () => {
      toast.success(done);
      await qc.invalidateQueries({ queryKey: ["avatars"] });
    },
    onError: (e) => toast.error(e instanceof ApiError && (e.status === 404 || e.status === 405) ? "Not on this server yet." : e instanceof Error ? e.message : "That didn’t go through."),
  });
}

/** "61% of profiles" (exported for tests); null without both numbers. */
export function shareOfProfiles(using: number | null, profiles: number | null): string | null {
  if (using == null || !profiles) return null;
  return `${Math.round((using / profiles) * 100)}% of profiles`;
}

/** The catalogue with `id` moved to `to` (drag or arrow keys), as the ids the reorder sends. */
export function moveAvatar(ids: readonly number[], id: number, to: number): number[] {
  const from = ids.indexOf(id);
  if (from < 0) return [...ids];
  const next = ids.filter((x) => x !== id);
  next.splice(Math.max(0, Math.min(next.length, to)), 0, id);
  return next;
}

const people = (n: number | null | undefined) => (n == null ? "—" : `${num(n)} ${n === 1 ? "person" : "people"}`);

function AvatarDialog({ open, onOpenChange, avatar }: { open: boolean; onOpenChange: (v: boolean) => void; avatar: AppAvatar | null }) {
  const [name, setName] = React.useState("");
  const [file, setFile] = React.useState<File | null>(null);
  const create = useAvatarMutation((v: { name: string; file: File }) => api.post("/api/v1/user/avatar/create", form(v)), "Avatar added");
  const update = useAvatarMutation((v: { id: number; name: string; file: File | null }) => api.put(`/api/v1/user/avatar/update/${v.id}`, form(v)), "Avatar saved");
  const [wasOpen, setWasOpen] = React.useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (open) {
      setName(avatar?.name ?? "");
      setFile(null);
    }
  }
  const problem = avatarNameProblem(name);
  return (
    <AdminConfirm
      open={open}
      onOpenChange={onOpenChange}
      spec={{
        title: avatar ? `Edit ${avatar.name}` : "Add an avatar",
        content: (
          <div className="flex flex-col gap-3">
            <AdminTextField label="Name" value={name} onChange={setName} error={name && problem ? problem : null} hint={`Up to ${AVATAR_NAME_MAX} characters`} />
            <label className="flex flex-col gap-1.5">
              <span className="dc-small-medium text-dc-ink">{avatar ? "Replace image (optional)" : "Image"}</span>
              <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="dc-small text-dc-text" />
            </label>
          </div>
        ),
        confirmLabel: avatar ? "Save" : "Add avatar",
        valid: !problem && (avatar != null || file != null),
      }}
      onConfirm={() => (avatar ? update.mutateAsync({ id: avatar.id, name, file }) : create.mutateAsync({ name, file: file! }))}
    />
  );
}

export function Avatars() {
  const list = useAvatarCatalogue();
  const params = useListParams({ pageSize: 25 });
  const view = params.param("view") === "hidden" ? "hidden" : "shown";
  const size = Number(params.param("size")) || null;
  const remove = useAvatarMutation((id: number) => api.del(`/api/v1/user/avatar/delete/${id}`), "Avatar deleted");
  const hide = useAvatarMutation((v: { id: number; hidden: boolean }) => api.post(`/api/v1/user/avatar/${v.id}/${v.hidden ? "hide" : "unhide"}`, {}), "Saved");
  const reorder = useAvatarMutation((ids: number[]) => api.post("/api/v1/user/avatar/reorder", { ids }), "Order saved");
  const act = useRowAction<AppAvatar, "edit" | "delete">();
  const [adding, setAdding] = React.useState(false);
  const [picked, setPicked] = React.useState<number | null>(null);
  const [dragging, setDragging] = React.useState<number | null>(null);
  const canEdit = useCanV2("manage_content");
  const canDelete = useCanV2("destroy");
  const all = list.data?.items ?? [];
  const shown = all.filter((a) => !a.hidden);
  const hidden = all.filter((a) => a.hidden);
  const here = view === "hidden" ? hidden : shown;
  const cards = size ? here.slice(0, size) : here;
  const sel = here.find((a) => a.id === picked) ?? here[0] ?? null;
  const counted = all.some((a) => a.users_count != null);
  const using = list.data?.people_using ?? (counted ? all.reduce((n, a) => n + (a.users_count ?? 0), 0) : null);
  const top = counted ? [...all].sort((a, b) => (b.users_count ?? 0) - (a.users_count ?? 0))[0] : null;
  const ids = shown.map((a) => a.id);
  const move = (id: number, to: number) => {
    if (view !== "shown" || reorder.isPending) return;
    const next = moveAvatar(ids, id, to);
    if (next.join() !== ids.join()) reorder.mutate(next);
  };

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="Avatars"
        subtitle="Pictures people can pick for their profile when they don’t upload a photo"
        actions={canEdit ? <DcButton onClick={() => setAdding(true)}>Add avatar</DcButton> : null}
      />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Avatars">
        <DcChip on={view === "shown"} label="Shown" count={list.data ? num(shown.length) : undefined} onClick={() => params.setParam("view", undefined)} />
        <DcChip on={view === "hidden"} label="Hidden" count={list.data ? num(hidden.length) : undefined} onClick={() => params.setParam("view", "hidden")} />
      </div>
      <KpiRow cols={3}>
        <DcKpiCard label="People using an avatar" value={num(using)} caption={shareOfProfiles(using, list.data?.profiles_total ?? null) ?? "of every profile"} />
        <DcKpiCard label="Most picked" value={top?.name ?? "—"} caption={top ? people(top.users_count) : "counts not on this server yet"} />
        <DcKpiCard label="Hidden" value={list.data ? num(hidden.length) : "—"} caption="Kept for people already using them" />
      </KpiRow>
      <DcPanel>
        <PanelHead eyebrow={list.data ? `${num(here.length)} ${view}` : view === "hidden" ? "Hidden" : "Shown"} meta={view === "shown" ? "Drag to reorder · first 12 show at sign-up" : "Not offered to new people"} />
        {list.isError ? (
          <SectionError what="Avatars" error={list.error} onRetry={() => void list.refetch()} retrying={list.isFetching} />
        ) : !list.data ? (
          <SectionLoading rows={3} />
        ) : here.length === 0 ? (
          <ListEmpty>{view === "hidden" ? "Nothing hidden." : "No avatars yet. People without a photo get their initials."}</ListEmpty>
        ) : (
          <>
            <ul className="flex flex-wrap items-start gap-3 px-5 py-4">
              {cards.map((a, i) => {
                const src = pickImage(a.image, ["thumbnail", "medium", "original"]);
                const on = sel?.id === a.id;
                return (
                  <li
                    key={a.id}
                    draggable={canEdit && view === "shown"}
                    onDragStart={() => setDragging(a.id)}
                    onDragOver={(e) => dragging != null && e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (dragging != null) move(dragging, ids.indexOf(a.id));
                      setDragging(null);
                    }}
                    onDragEnd={() => setDragging(null)}
                  >
                    <button
                      type="button"
                      aria-pressed={on}
                      aria-label={`${a.name}, ${people(a.users_count)}`}
                      onClick={() => setPicked(a.id)}
                      onKeyDown={(e) => {
                        if (canEdit && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
                          e.preventDefault();
                          move(a.id, ids.indexOf(a.id) + (e.key === "ArrowLeft" ? -1 : 1));
                        }
                      }}
                      className={cn(
                        "flex w-[144px] flex-col items-center gap-2 rounded-dc-xl bg-dc-bg py-[14px] text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dc-link",
                        on ? "border-2 border-dc-accent-line" : "border border-dc-line hover:border-dc-line-hover",
                        dragging === a.id && "opacity-60"
                      )}
                    >
                      {src ? (
                        <span className="relative size-10 overflow-hidden rounded-full bg-dc-sunken">
                          <Image src={src} alt="" fill sizes="40px" className="object-cover" />
                        </span>
                      ) : (
                        // No picture yet: initials, in Figma's two alternating stand-in tones.
                        <span aria-hidden="true" className={cn("grid size-10 place-items-center rounded-full", i % 2 ? "dc-body-medium bg-dc-accent-soft text-dc-ink" : "dc-caption bg-[#e3f3ee] text-dc-link-text [.dark_&]:bg-[#163029]")}>
                          {initialsOf(a.name)}
                        </span>
                      )}
                      <span className="flex w-full flex-col gap-2 px-2">
                        <span className="dc-small truncate text-dc-ink">{a.name}</span>
                        <span className="dc-caption text-dc-muted">{people(a.users_count)}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {sel ? (
              <div className="flex min-h-[57px] flex-wrap items-center gap-3 border-t border-dc-line px-5 py-3">
                <p className="dc-small min-w-0 flex-1 text-dc-ink">
                  {[`${sel.name} selected`, sel.created_at ? `added ${dayLabel(sel.created_at)}` : null, sel.hidden ? `hidden: only the ${people(sel.users_count)} already using it keep it` : `hiding it keeps it for the ${sel.users_count != null ? people(sel.users_count) : "people"} already using it`].filter(Boolean).join(" · ")}
                </p>
                <LimitedButton cap="manage_content" onClick={() => act.open(sel, "edit")}>
                  Replace image
                </LimitedButton>
                <LimitedButton cap="manage_content" tone="ghost" disabled={hide.isPending} onClick={() => hide.mutate({ id: sel.id, hidden: !sel.hidden })}>
                  {sel.hidden ? "Show again" : "Hide"}
                </LimitedButton>
                {sel.hidden && canDelete ? (
                  <LimitedButton cap="destroy" danger onClick={() => act.open(sel, "delete")}>
                    Delete…
                  </LimitedButton>
                ) : null}
              </div>
            ) : null}
          </>
        )}
      </DcPanel>
      <AvatarDialog open={adding || act.action === "edit"} onOpenChange={(v) => (v ? undefined : (setAdding(false), act.close()))} avatar={act.action === "edit" ? act.row : null} />
      <AdminConfirm
        open={act.action === "delete"}
        onOpenChange={(v) => (v ? undefined : act.close())}
        spec={{ title: `Delete ${act.row?.name ?? ""}?`, body: "People using it get their initials instead. This can’t be undone.", confirmLabel: "Delete", danger: true }}
        onConfirm={() => remove.mutateAsync(act.row!.id)}
      />
    </div>
  );
}

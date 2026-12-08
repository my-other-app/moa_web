"use client";

/**
 * AV1 Avatars (715:17676), the parts the API has: the catalogue as a grid
 * (GET /user/avatar/list, a small whole table), Add an avatar (POST
 * /avatar/create: image + name ≤ 20), Replace image / Rename (PUT
 * /avatar/update/{id}), Delete… with a confirm (DELETE /avatar/delete/{id},
 * owners only).
 *
 * Waits on backend (G16): Hidden tab and Hide, drag to reorder ("first 12
 * at sign-up"), KPIs using an avatar / most picked / hidden.
 */

import * as React from "react";
import Image from "next/image";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, pickImage } from "@moa/app-kit";
import { DcButton, DcPanel, DcPanelHeader } from "@moa/dc";
import { toast } from "@moa/ui";

import { useAvatars, type AppAvatar } from "@/features/avatars";
import { AdminConfirm } from "../ui/confirm";
import { AdminTextField } from "../ui/field";
import { countEyebrow, useRowAction } from "../ui/list-screen";
import { AdminPageHeader } from "../ui/page-header";
import { LimitedButton, useCanV2 } from "../ui/role-limit";
import { SectionError, SectionLoading } from "../ui/section";
import { ListEmpty } from "../ui/table";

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
  });
}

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
  const list = useAvatars();
  const remove = useAvatarMutation((id: number) => api.del(`/api/v1/user/avatar/delete/${id}`), "Avatar deleted");
  const act = useRowAction<AppAvatar, "edit" | "delete">();
  const [adding, setAdding] = React.useState(false);
  const canEdit = useCanV2("manage_content");

  return (
    <div className="flex flex-col gap-5 p-6">
      <AdminPageHeader
        title="Avatars"
        subtitle="The pictures people pick when they sign up without a photo"
        actions={
          canEdit ? (
            <DcButton size="sm" tone="accent" onClick={() => setAdding(true)}>
              Add an avatar
            </DcButton>
          ) : null
        }
      />
      <DcPanel>
        <DcPanelHeader eyebrow={countEyebrow(list.data?.length, "avatar shown", "avatars shown")} meta="In sign-up order" />
        {list.isError ? (
          <SectionError what="Avatars" error={list.error} onRetry={() => void list.refetch()} retrying={list.isFetching} />
        ) : !list.data ? (
          <SectionLoading rows={3} />
        ) : list.data.length === 0 ? (
          <ListEmpty>No avatars yet. People without a photo get their initials.</ListEmpty>
        ) : (
          <ul className="grid grid-cols-2 gap-3 border-t border-dc-line p-5 sm:grid-cols-4 lg:grid-cols-6">
            {list.data.map((a) => {
              const src = pickImage(a.image, ["medium", "thumbnail", "original"]);
              return (
                <li key={a.id} className="flex flex-col gap-2 rounded-dc-xl border border-dc-line p-2.5">
                  <div className="relative aspect-square overflow-hidden rounded-dc-img bg-dc-sunken">
                    {src ? <Image src={src} alt={a.name} fill sizes="160px" className="object-cover" /> : null}
                  </div>
                  <p className="dc-small-medium truncate text-dc-ink">{a.name}</p>
                  <div className="flex gap-1.5">
                    <LimitedButton cap="manage_content" tone="ghost" onClick={() => act.open(a, "edit")}>
                      Edit
                    </LimitedButton>
                    <LimitedButton cap="destroy" tone="ghost" danger onClick={() => act.open(a, "delete")}>
                      Delete…
                    </LimitedButton>
                  </div>
                </li>
              );
            })}
          </ul>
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

"use client";

/**
 * Club › Posts & templates (Figma F35.1, F35.2, F35.4, F35.5): the club's
 * posts to its followers, the email templates every event starts from, and
 * the merch catalogue, under one header with a chip each.
 *
 * - Posts: the Threads API. A post goes out when it is posted; a new post
 *   takes text, a photo or a poll, and whether followers get a push.
 * - Email templates: the club's email library; Edit opens the email editor.
 * - Merch: the club catalogue; add and edit use the catalogue's item sheet
 *   (photo, price, who gets it free, sizes, stock).
 *
 * What the design draws and the product doesn't have: PARITY G150–G154.
 */

import * as React from "react";
import Link from "next/link";
import { ImageIcon, ListChecksIcon, MoreHorizontalIcon, PinIcon } from "lucide-react";
import { pickImage } from "@moa/app-kit";
import {
  cn,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@moa/ui";

import { audienceLine, ItemSheet, leftLine, priceLabel, useClubStore, useDeleteClubItem, type ClubStoreItem } from "@/features/catalogue";
import { useMyClub } from "@/features/club";
import { stageLabel, type LibraryOverview } from "@/features/emails";
import { useLibraryOverview } from "@/features/emails/queries";
import { useFollowersInsights } from "@/features/followers";
import { MAX_BODY, MAX_POLL_OPTIONS, useCreateThread, useDeleteThread, useSetPinned, useThreadsPage, type Thread } from "@/features/threads";

import { useDcPage } from "../shell/dc-shell";
import { V2 } from "../shell/nav";
import { DcChoiceCard, DcField, DcSwitch, dcInput } from "../ui/form";
import { DcButton, DcPageHeader, DcPanel, DcPanelHeader, DcTag } from "../ui/primitives";
import { DcErrorState } from "../ui/states";

export type PostsTab = "posts" | "emails" | "merch";
const n = (v: number) => v.toLocaleString("en-IN");
const when = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short" });
const TH = "dc-eyebrow py-3 pr-3 text-left font-normal text-dc-muted";
const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "?";

export function DcPosts({ tab }: { tab: PostsTab }) {
  const label = { posts: "Posts", emails: "Email templates", merch: "Merch" }[tab];
  useDcPage({ crumbs: tab === "posts" ? [{ label: "Posts & templates" }] : [{ label: "Posts & templates", href: `${V2}/posts` }, { label }] });
  const posts = useThreadsPage({ scope: "all", sort: "newest", offset: 0, limit: 12 });
  const library = useLibraryOverview();
  const store = useClubStore();
  const [composing, setComposing] = React.useState(false);
  const [item, setItem] = React.useState<ClubStoreItem | "new" | null>(null);

  const chips: { key: PostsTab; label: string; count?: number; href: string }[] = [
    { key: "posts", label: "Posts", count: posts.data?.total, href: `${V2}/posts` },
    { key: "emails", label: "Email templates", count: library.data?.templates.length, href: `${V2}/posts/emails` },
    { key: "merch", label: "Merch", count: store.data?.length, href: `${V2}/posts/merch` },
  ];

  return (
    <div className="flex flex-col gap-6">
      <DcPageHeader
        title="Posts & templates"
        subtitle="Club posts, email templates and merch — reused by every event"
        actions={
          tab === "posts" ? (
            <DcButton tone="accent" onClick={() => setComposing(true)}>
              New post
            </DcButton>
          ) : tab === "merch" ? (
            <DcButton tone="accent" onClick={() => setItem("new")}>
              Add item
            </DcButton>
          ) : null
        }
      />
      <nav aria-label="Posts & templates" className="-mt-1 flex flex-wrap gap-2">
        {chips.map((c) => {
          const on = c.key === tab;
          return (
            <Link
              key={c.key}
              href={c.href}
              aria-current={on ? "page" : undefined}
              className={cn("dc-small-medium inline-flex h-8 items-center gap-1.5 rounded-full border px-3 transition-colors", on ? "border-dc-accent-line bg-dc-accent text-dc-on-accent" : "border-dc-line bg-dc-bg text-dc-ink hover:border-dc-line-hover")}
            >
              {c.label}
              {c.count != null ? <span className={cn("dc-mono text-[11px]", on ? "opacity-70" : "text-dc-muted")}>{n(c.count)}</span> : null}
            </Link>
          );
        })}
      </nav>

      {tab === "posts" ? (
        <>
          <Posts items={posts.data?.items ?? []} loading={posts.isPending} error={posts.isError} onRetry={() => void posts.refetch()} />
          <Templates data={library.data} loading={library.isPending} limit={3} />
        </>
      ) : tab === "emails" ? (
        library.isError ? <DcErrorState onRetry={() => void library.refetch()} /> : <Templates data={library.data} loading={library.isPending} />
      ) : (
        <Merch items={store.data ?? []} loading={store.isPending} error={store.isError} onRetry={() => void store.refetch()} onOpen={setItem} />
      )}

      {composing ? <NewPost onClose={() => setComposing(false)} /> : null}
      {item ? <ItemSheet open onOpenChange={(o) => (o ? null : setItem(null))} item={item === "new" ? null : item} /> : null}
    </div>
  );
}

/* ── F35.1 Posts ──────────────────────────────────────────────────────── */

function Posts({ items, loading, error, onRetry }: { items: Thread[]; loading: boolean; error: boolean; onRetry: () => void }) {
  const pin = useSetPinned();
  const del = useDeleteThread();
  const [remove, setRemove] = React.useState<Thread | null>(null);
  if (error) return <DcErrorState onRetry={onRetry} />;
  if (loading)
    return (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="h-[150px] animate-pulse rounded-dc-xl bg-dc-sunken" />
        ))}
      </div>
    );
  if (!items.length)
    return (
      <div className="dc-small rounded-dc-xl border border-dashed border-dc-line px-6 py-10 text-center text-dc-text">
        No posts yet. A post reaches the club’s followers in the app — news, a photo from the day, or a quick poll.
      </div>
    );
  return (
    <>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {items.map((t) => {
          const photo = pickImage(t.image, ["medium", "thumbnail", "original"]);
          const [first, ...rest] = t.body.split("\n");
          return (
            <article key={t.id} className="flex flex-col gap-2.5 rounded-dc-xl border border-dc-line bg-dc-bg p-5">
              <div className="flex items-center gap-2">
                <DcTag tone="good" size="sm">
                  Posted
                </DcTag>
                {t.pinned ? (
                  <DcTag tone="info" size="sm" dot={false}>
                    <PinIcon className="size-3" aria-hidden="true" /> Pinned
                  </DcTag>
                ) : null}
                {t.kind === "poll" ? (
                  <DcTag tone="neutral" size="sm" dot={false}>
                    Poll
                  </DcTag>
                ) : null}
                <span className="flex-1" />
                <DropdownMenu>
                  <DropdownMenuTrigger className="grid size-7 place-items-center rounded-dc-img text-dc-text hover:bg-dc-subtle" aria-label="More">
                    <MoreHorizontalIcon className="size-4" aria-hidden="true" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="dc border-dc-line bg-dc-bg text-dc-ink">
                    <DropdownMenuItem className="dc-small" onSelect={() => pin.mutate({ id: t.id, pinned: !t.pinned })}>
                      {t.pinned ? "Unpin" : "Pin to the top"}
                    </DropdownMenuItem>
                    <DropdownMenuItem className="dc-small" asChild>
                      <Link href="/threads">Comments ({t.comments})</Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem className="dc-small text-dc-bad-ink" onSelect={() => setRemove(t)}>
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              <p className="dc-body-medium line-clamp-2 text-dc-ink">{first}</p>
              {rest.join(" ").trim() ? <p className="dc-small line-clamp-2 text-dc-text">{rest.join(" ")}</p> : null}
              {photo ? (
                // eslint-disable-next-line @next/next/no-img-element -- the API's own photo
                <img src={photo} alt="" className="h-28 w-full rounded-dc-lg object-cover" />
              ) : null}
              <p className="dc-caption mt-auto text-dc-muted">
                Posted {when.format(new Date(t.created_at))} · {n(t.views)} seen · {n(t.likes)} likes · {n(t.comments)} comments
              </p>
            </article>
          );
        })}
      </div>
      {remove ? (
        <Dialog open onOpenChange={(o) => !o && !del.isPending && setRemove(null)}>
          <DialogContent className="dc gap-0 overflow-hidden border-dc-line bg-dc-bg p-0 text-dc-ink sm:max-w-[440px]">
            <DialogHeader className="gap-1 px-6 pt-6 pb-4 text-left">
              <DialogTitle className="dc-title-m text-dc-ink">Delete this post?</DialogTitle>
              <DialogDescription className="dc-small text-dc-text">It leaves the club page and followers’ feeds, with its comments and votes. A push already sent stays sent.</DialogDescription>
            </DialogHeader>
            <div className="flex justify-end gap-2 border-t border-dc-line px-6 py-4">
              <DcButton tone="ghost" onClick={() => setRemove(null)} disabled={del.isPending}>
                Cancel
              </DcButton>
              <DcButton tone="dark" disabled={del.isPending} onClick={() => del.mutate(remove.id, { onSuccess: () => setRemove(null) })}>
                {del.isPending ? "Deleting…" : "Delete"}
              </DcButton>
            </div>
          </DialogContent>
        </Dialog>
      ) : null}
    </>
  );
}

/* ── F35.2 New post ───────────────────────────────────────────────────── */

function NewPost({ onClose }: { onClose: () => void }) {
  const club = useMyClub();
  const followers = useFollowersInsights();
  const create = useCreateThread();
  const [body, setBody] = React.useState("");
  const [add, setAdd] = React.useState<"none" | "photo" | "poll">("none");
  const [photo, setPhoto] = React.useState<File | null>(null);
  const [options, setOptions] = React.useState(["", ""]);
  const [notify, setNotify] = React.useState(true);
  const file = React.useRef<HTMLInputElement>(null);
  const filled = options.map((o) => o.trim()).filter(Boolean);
  const pollOk = add !== "poll" || (filled.length >= 2 && new Set(filled.map((o) => o.toLowerCase())).size === filled.length);
  const ok = body.trim().length > 0 && body.length <= MAX_BODY && pollOk && (add !== "photo" || photo);
  const post = () =>
    create.mutate(
      { input: { body: body.trim(), notify_followers: notify, poll_options: add === "poll" ? options.map((o) => o.trim()) : [] }, photo: add === "photo" ? photo : null },
      { onSuccess: onClose }
    );
  return (
    <Sheet open onOpenChange={(o) => !o && !create.isPending && onClose()}>
      <SheetContent side="right" className="dc flex w-full flex-col gap-0 border-dc-line bg-dc-bg p-0 text-dc-ink sm:max-w-[480px]">
        <SheetHeader className="gap-1 border-b border-dc-line px-6 py-5 pr-12">
          <SheetTitle className="dc-title-m text-dc-ink">New post</SheetTitle>
          <SheetDescription className="dc-small text-dc-text">From {club.data?.name ?? "the club"} to its followers</SheetDescription>
        </SheetHeader>
        <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-5">
          <DcField label="Text" htmlFor="post-body" hint={`${body.length} of ${MAX_BODY}`}>
            <textarea id="post-body" rows={3} value={body} maxLength={MAX_BODY} onChange={(e) => setBody(e.target.value)} className={cn(dcInput, "resize-none")} />
          </DcField>
          <div className="flex flex-col gap-2">
            <p className="dc-small-medium text-dc-ink">Add</p>
            <div className="grid grid-cols-2 gap-2">
              <DcChoiceCard on={add === "photo"} icon={ImageIcon} title="Photo" body={photo ? "1 added" : "One picture"} onClick={() => setAdd(add === "photo" ? "none" : "photo")} />
              <DcChoiceCard on={add === "poll"} icon={ListChecksIcon} title="Poll" body={`2–${MAX_POLL_OPTIONS} options`} onClick={() => setAdd(add === "poll" ? "none" : "poll")} />
            </div>
          </div>
          {add === "photo" ? (
            <div className="flex items-center gap-3 rounded-dc-lg border border-dashed border-dc-line px-4 py-3">
              <span className="dc-small min-w-0 flex-1 truncate text-dc-ink">{photo ? photo.name : "No picture yet"}</span>
              <DcButton size="sm" onClick={() => file.current?.click()}>
                {photo ? "Change" : "Choose"}
              </DcButton>
              {photo ? (
                <DcButton size="sm" tone="ghost" onClick={() => setPhoto(null)}>
                  Remove
                </DcButton>
              ) : null}
              <input ref={file} type="file" accept="image/*" className="hidden" onChange={(e) => (setPhoto(e.target.files?.[0] ?? null), (e.target.value = ""))} />
            </div>
          ) : null}
          {add === "poll" ? (
            <div className="flex flex-col gap-2">
              {options.map((o, i) => (
                <input key={i} value={o} maxLength={60} placeholder={`Option ${i + 1}`} aria-label={`Option ${i + 1}`} onChange={(e) => setOptions(options.map((x, j) => (j === i ? e.target.value : x)))} className={dcInput} />
              ))}
              {options.length < MAX_POLL_OPTIONS ? (
                <button type="button" className="dc-small-medium self-start text-dc-link hover:underline" onClick={() => setOptions([...options, ""])}>
                  Add an option
                </button>
              ) : null}
              {!pollOk && filled.length >= 2 ? <p className="dc-caption text-dc-bad-ink">Two options say the same thing.</p> : null}
            </div>
          ) : null}
          <div className="flex items-center justify-between gap-4">
            <span className="flex flex-col">
              <span className="dc-small-medium text-dc-ink">Notify on the app</span>
              <span className="dc-caption text-dc-text">A push to {followers.data ? n(followers.data.total) : "the club’s"} followers</span>
            </span>
            <DcSwitch on={notify} onChange={setNotify} label="Notify on the app" />
          </div>
          {notify ? (
            <div className="rounded-dc-lg bg-dc-warn-bg px-4 py-3">
              <p className="dc-small-medium text-dc-ink">A notification can’t be taken back</p>
              <p className="dc-caption text-dc-text">Deleting the post later doesn’t unsend the push.</p>
            </div>
          ) : null}
        </div>
        <SheetFooter className="flex-row items-center gap-3 border-t border-dc-line px-6 py-4">
          <span className="dc-caption flex-1 text-dc-muted">Goes to the club page and followers’ feeds</span>
          <DcButton tone="ghost" onClick={onClose} disabled={create.isPending}>
            Close
          </DcButton>
          <DcButton tone="accent" disabled={!ok || create.isPending} onClick={post}>
            {create.isPending ? "Posting…" : "Post now"}
          </DcButton>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

/* ── Email templates (F35.1 panel; F35.3 is the email editor) ─────────── */

function Templates({ data, loading, limit }: { data: LibraryOverview | undefined; loading: boolean; limit?: number }) {
  const list = data?.templates ?? [];
  const shown = limit ? list.slice(0, limit) : list;
  return (
    <DcPanel>
      <DcPanelHeader eyebrow="Email templates" meta="used by Automatic emails in every event" action={limit && list.length > limit ? `All ${list.length}` : undefined} href={`${V2}/posts/emails`} />
      <ul className="divide-y divide-dc-line">
        {loading
          ? Array.from({ length: 3 }, (_, i) => (
              <li key={i} className="px-5 py-3">
                <div className="h-9 animate-pulse rounded-dc bg-dc-sunken" />
              </li>
            ))
          : shown.map((t) => (
              <li key={t.id} className="flex items-center gap-4 px-5 py-3">
                <span className="min-w-0 flex-1">
                  <span className="dc-small-medium block truncate text-dc-ink">{t.label || t.name}</span>
                  <span className="dc-caption block truncate text-dc-text">{[stageLabel(t.stage), t.subject].filter(Boolean).join(" · ")}</span>
                </span>
                <span className="dc-small hidden shrink-0 text-dc-text sm:inline">
                  {t.usage.events ? `${n(t.usage.events)} event${t.usage.events === 1 ? "" : "s"}` : "No events yet"}
                  {t.usage.customised ? ` · ${t.usage.customised} own copy` : ""}
                </span>
                {!t.enabled ? (
                  <DcTag tone="neutral" size="sm">
                    Off
                  </DcTag>
                ) : null}
                <Link href={`/emails/${encodeURIComponent(t.id)}`} className="dc-small-medium shrink-0 text-dc-ink hover:underline">
                  Edit
                </Link>
              </li>
            ))}
        {!loading && !shown.length ? <li className="dc-small px-5 py-6 text-center text-dc-text">No templates yet.</li> : null}
      </ul>
    </DcPanel>
  );
}

/* ── F35.4 Merch ──────────────────────────────────────────────────────── */

function Merch({ items, loading, error, onRetry, onOpen }: { items: ClubStoreItem[]; loading: boolean; error: boolean; onRetry: () => void; onOpen: (i: ClubStoreItem) => void }) {
  const del = useDeleteClubItem();
  const [remove, setRemove] = React.useState<ClubStoreItem | null>(null);
  if (error) return <DcErrorState onRetry={onRetry} />;
  const state = (i: ClubStoreItem): [string, "good" | "warn" | "neutral" | "bad"] =>
    i.stock !== null && i.left === 0 ? ["Sold out", "bad"] : i.stock !== null && i.left <= Math.max(10, i.stock * 0.1) ? ["Running low", "warn"] : i.on_sale ? (i.price > 0 ? ["On sale", "good"] : ["Free", "good"]) : i.free_roles.length ? ["Given free", "good"] : ["Not for sale", "neutral"];
  return (
    <>
      <div className="rounded-dc-xl bg-dc-link-soft px-4 py-3">
        <p className="dc-small-medium text-dc-ink">One list for sold and free items</p>
        <p className="dc-caption text-dc-text">Each event’s Swag & merch ticks the items it offers. Stock is shared by every event.</p>
      </div>
      <DcPanel>
        <DcPanelHeader eyebrow="Items" meta={String(items.length)} />
        <table className="w-full table-fixed border-collapse">
          <thead className="bg-dc-sunken max-md:hidden">
            <tr>
              <th className={cn(TH, "pl-5")}>Item</th>
              <th className={cn(TH, "w-[30%] max-lg:hidden")}>How it’s given</th>
              <th className={cn(TH, "w-[22%]")}>Stock</th>
              <th className={cn(TH, "w-[130px]")} />
              <th className="w-12" aria-label="Actions" />
            </tr>
          </thead>
          <tbody className="divide-y divide-dc-line">
            {loading
              ? Array.from({ length: 3 }, (_, i) => (
                  <tr key={i}>
                    <td colSpan={5} className="px-5 py-3">
                      <div className="h-9 animate-pulse rounded-dc bg-dc-sunken" />
                    </td>
                  </tr>
                ))
              : items.map((i) => {
                  const [tag, tone] = state(i);
                  return (
                    <tr key={i.id} className="cursor-pointer hover:bg-dc-subtle" onClick={() => onOpen(i)}>
                      <td className="py-3 pr-3 pl-5">
                        <span className="flex min-w-0 items-center gap-3">
                          <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-dc-img border border-dc-line bg-dc-subtle">
                            {i.photo_url ? (
                              // eslint-disable-next-line @next/next/no-img-element -- the API's own photo
                              <img src={i.photo_url} alt="" className="size-full object-cover" />
                            ) : (
                              <span className="dc-caption text-dc-text">{initials(i.name)}</span>
                            )}
                          </span>
                          <span className="min-w-0">
                            <span className="dc-small-medium block truncate text-dc-ink">{i.name}</span>
                            <span className="dc-caption block truncate text-dc-text">{i.variants.length ? i.variants.map((v) => v.label).join(", ") : (i.description ?? "One size")}</span>
                          </span>
                        </span>
                      </td>
                      <td className="dc-small truncate py-3 pr-3 text-dc-text max-lg:hidden">{[priceLabel(i.price), audienceLine(i)].join(" · ")}</td>
                      <td className="dc-small truncate py-3 pr-3 text-dc-text max-md:hidden">
                        {i.stock === null ? "No limit" : leftLine(i)}
                        {i.held ? ` · ${n(i.held)} held` : ""}
                      </td>
                      <td className="py-3 pr-3 text-right max-md:hidden">
                        <DcTag tone={tone} size="sm">
                          {tag}
                        </DcTag>
                      </td>
                      <td className="py-3 pr-3" onClick={(e) => e.stopPropagation()}>
                        <DropdownMenu>
                          <DropdownMenuTrigger className="grid size-8 place-items-center rounded-dc-img text-dc-text hover:bg-dc-subtle" aria-label="More">
                            <MoreHorizontalIcon className="size-4" aria-hidden="true" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="dc border-dc-line bg-dc-bg text-dc-ink">
                            <DropdownMenuItem className="dc-small" onSelect={() => onOpen(i)}>
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem className="dc-small text-dc-bad-ink" onSelect={() => setRemove(i)}>
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  );
                })}
          </tbody>
        </table>
        {!loading && !items.length ? <p className="dc-small px-5 py-8 text-center text-dc-text">No items yet. Add a T-shirt, stickers or a kit, then tick it on an event.</p> : null}
      </DcPanel>
      {remove ? (
        <Dialog open onOpenChange={(o) => !o && !del.isPending && setRemove(null)}>
          <DialogContent className="dc gap-0 overflow-hidden border-dc-line bg-dc-bg p-0 text-dc-ink sm:max-w-[440px]">
            <DialogHeader className="gap-1 px-6 pt-6 pb-4 text-left">
              <DialogTitle className="dc-title-m text-dc-ink">Delete {remove.name}?</DialogTitle>
              <DialogDescription className="dc-small text-dc-text">
                {remove.events.length ? `It is still offered on ${remove.events.length} event${remove.events.length === 1 ? "" : "s"}; deleting it takes it off ${remove.events.length === 1 ? "that event" : "those events"} too. ` : "No event offers it. "}Orders already paid for it stay as they are.
              </DialogDescription>
            </DialogHeader>
            <div className="flex justify-end gap-2 border-t border-dc-line px-6 py-4">
              <DcButton tone="ghost" onClick={() => setRemove(null)} disabled={del.isPending}>
                Cancel
              </DcButton>
              <DcButton tone="dark" disabled={del.isPending} onClick={() => del.mutate({ id: remove.id, name: remove.name }, { onSuccess: () => setRemove(null) })}>
                {del.isPending ? "Deleting…" : "Delete"}
              </DcButton>
            </div>
          </DialogContent>
        </Dialog>
      ) : null}
    </>
  );
}

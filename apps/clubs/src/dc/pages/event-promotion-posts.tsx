"use client";

/**
 * Promotion › Posts & share kit (Figma F15.1–F15.3).
 *
 * The share kit: the event's poster and, per network, the words and its own
 * tracking link, ready to post by hand (GET /social/share-kit, on every plan).
 * Download kit saves all of it as one zip.
 *
 * Automatic posting is a real feature when the server has it: posts an
 * editor wrote wait here for an owner or admin (F15.2), and the scheduled
 * campaign stays on its current page (MISSING_PAGES §12). Where the server
 * has no social posting, the design's "Posting for you is coming" note shows.
 *
 * Not in the product (PARITY G59–G62): a 9:16 story poster, sending a post
 * back to its editor, on-the-day quick posts (F15.3) and the recap (F15.4).
 */

import * as React from "react";
import { CheckIcon, ImageIcon } from "lucide-react";
import { saveZip, type ZipEntry } from "@moa/app-kit";
import { toast } from "@moa/ui";

import type { EventDetail } from "@/features/events";
import {
  copyText,
  downloadImage,
  postable,
  usePostAction,
  useShareKitAll,
  useSocialAccounts,
  useSocialOnServer,
  useSocialRole,
  useSocialSettings,
  useEventPosts,
  PLATFORM_LABEL,
  isPlatform,
  type ShareKitRow,
  type SocialPost,
} from "@/features/social";

import { DcEventHeader, stageOf, useDcEvent, type StageKey } from "../event/event-frame";
import { V2 } from "../shell/nav";
import { useDcPage } from "../shell/dc-shell";
import { DcButton, DcPanel } from "../ui/primitives";
import { DcErrorState, DcSkeletonPage } from "../ui/states";
import { useIsClient } from "../ui/use-client";

/** The design's order: the two most used first. */
const ORDER = ["instagram", "whatsapp", "linkedin", "facebook", "x"];
const NAME: Record<string, string> = { whatsapp: "WhatsApp" };
const nameOf = (p: string) => NAME[p] ?? (isPlatform(p) ? PLATFORM_LABEL[p] : p.charAt(0).toUpperCase() + p.slice(1));
/** The shape each network's own poster is cut to (backend social/models SIZES). */
const SHAPE: Record<string, string> = { facebook: "1.9:1", linkedin: "1.9:1", x: "16:9" };
const shortOf = (url: string) => url.replace(/^https?:\/\//, "");
const baseName = (d: EventDetail) =>
  (d.slug || d.name || `event-${d.id}`)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "event";

export function DcEventPromotionPosts({ eventId }: { eventId: number }) {
  const { detail, summary } = useDcEvent(eventId);
  const client = useIsClient();
  const [now] = React.useState(() => Date.now());
  const d = detail.data;
  useDcPage({
    crumbs: [{ label: "Events", href: `${V2}/events` }, { label: d?.name ?? "Event", href: `${V2}/events/${eventId}` }, { label: "Posts & share kit" }],
    eventId,
  });
  if (detail.isError) return <DcErrorState onRetry={() => detail.refetch()} />;
  if (!d || !client) return <DcSkeletonPage />;
  const stage = stageOf(d, summary.data);
  return (
    <div className="flex flex-col gap-5">
      <DcEventHeader detail={d} summary={summary.data} stage={stage} now={now} />
      <Body detail={d} stage={stage} />
    </div>
  );
}

function Body({ detail: d, stage }: { detail: EventDetail; stage: StageKey }) {
  const shown = stage === "published" || stage === "live" || stage === "closed";
  const kit = useShareKitAll(d.id, shown);
  const role = useSocialRole();
  const on = useSocialOnServer(role.see);
  const live = on === true;
  const posts = useEventPosts(d.id, live);
  const waiting = (posts.data?.posts ?? []).filter((p) => p.status === "needs_approval");
  const rows = [...(kit.data?.platforms ?? [])].sort((a, b) => rank(a.platform) - rank(b.platform));
  const [zipping, setZipping] = React.useState(false);

  const download = async () => {
    setZipping(true);
    try {
      const entries: ZipEntry[] = [];
      let missed = 0;
      const seen = new Map<string, string>();
      for (const r of rows) {
        entries.push({ name: `${r.platform}.txt`, data: r.link ? `${r.text}\n\n${r.link}\n` : `${r.text}\n` });
        if (!r.image_url) continue;
        if (seen.has(r.image_url)) continue;
        try {
          const res = await fetch(r.image_url, { mode: "cors" });
          if (!res.ok) throw new Error(String(res.status));
          const blob = await res.blob();
          const ext = blob.type === "image/png" ? "png" : blob.type === "image/webp" ? "webp" : "jpg";
          const name = `poster-${r.platform}.${ext}`;
          seen.set(r.image_url, name);
          entries.push({ name, data: new Uint8Array(await blob.arrayBuffer()) });
        } catch {
          missed += 1;
        }
      }
      await saveZip(entries, `${baseName(d)}-share-kit`);
      if (missed) toast.warning("Kit saved without some posters", { description: "Download those from each network's row." });
      else toast.success("Share kit saved");
    } catch {
      toast.error("Couldn't make the kit — copy each text instead");
    } finally {
      setZipping(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="dc-title-l text-dc-ink">Posts &amp; share kit</h2>
          <p className="dc-small text-dc-text">
            {stage === "live" ? "Ready to post while it's happening" : stage === "closed" ? "The kit still works — every link keeps counting" : "Ready to post by hand · each one carries its own tracking link"}
          </p>
        </div>
        {rows.length ? (
          <DcButton tone={waiting.length ? "secondary" : "accent"} onClick={() => void download()} disabled={zipping}>
            {zipping ? "Making the kit…" : "Download kit"}
          </DcButton>
        ) : null}
      </div>

      {waiting.map((p) => (
        <ApprovalCard key={p.id} eventId={d.id} post={p} />
      ))}

      {!shown ? (
        <DcPanel className="flex flex-col items-center gap-2 px-6 py-12 text-center">
          <p className="dc-body-medium text-dc-ink">{stage === "cancelled" ? "The event is cancelled" : "Publish the event to get its share kit"}</p>
          <p className="dc-small max-w-[52ch] text-dc-text">
            {stage === "cancelled"
              ? "Nothing here is shared any more."
              : "Once it's published, each network gets its words, the right poster and its own tracking link."}
          </p>
        </DcPanel>
      ) : (
        <>
          <PostingNotice eventId={d.id} on={on} />
          {stage === "live" ? <PhotosCard /> : null}
          {kit.isError ? (
            <DcErrorState onRetry={() => kit.refetch()} />
          ) : !kit.data ? (
            <div className="grid gap-4 md:grid-cols-[300px_minmax(0,1fr)]" aria-busy="true">
              <div className="aspect-[4/5] animate-pulse rounded-dc-lg bg-dc-sunken" />
              <div className="flex flex-col gap-3">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-[136px] animate-pulse rounded-dc-lg bg-dc-sunken" />
                ))}
              </div>
            </div>
          ) : rows.length === 0 ? (
            <DcPanel className="px-6 py-10 text-center">
              <p className="dc-small text-dc-text">The share kit isn&apos;t ready yet. Try again in a minute.</p>
            </DcPanel>
          ) : (
            <Kit detail={d} rows={rows} />
          )}
        </>
      )}
    </div>
  );
}

const rank = (p: string) => {
  const i = ORDER.indexOf(p);
  return i < 0 ? ORDER.length : i;
};

// ─── The kit ─────────────────────────────────────────────────────────────

function Kit({ detail, rows }: { detail: EventDetail; rows: ShareKitRow[] }) {
  const portrait = rows.find((r) => r.platform === "instagram")?.image_url ?? null;
  const square = rows.find((r) => r.platform === "whatsapp")?.image_url ?? null;
  const base = baseName(detail);
  return (
    <div className="grid items-start gap-4 md:grid-cols-[minmax(0,240px)_minmax(0,1fr)] lg:grid-cols-[300px_minmax(0,1fr)]">
      <div className="flex flex-col gap-3 max-md:mx-auto max-md:w-full max-md:max-w-[300px] md:sticky md:top-5">
        <div className="relative grid aspect-[4/5] place-items-center overflow-hidden rounded-dc-lg bg-dc-good-bg">
          {portrait ? (
            // eslint-disable-next-line @next/next/no-img-element -- the poster on the media CDN
            <img src={portrait} alt={`${detail.name} poster`} className="absolute inset-0 size-full object-cover" />
          ) : (
            <span className="dc-caption text-dc-good-ink">Event poster · 4:5</span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {portrait ? (
            <DcButton size="sm" onClick={() => void downloadImage(portrait, `${base}-4x5`)}>
              Download 4:5
            </DcButton>
          ) : null}
          {square ? (
            <DcButton size="sm" onClick={() => void downloadImage(square, `${base}-square`)}>
              Square 1:1
            </DcButton>
          ) : null}
        </div>
      </div>
      <ul className="flex min-w-0 flex-col gap-3">
        {rows.map((r) => (
          <KitRow key={r.platform} row={r} base={base} />
        ))}
      </ul>
    </div>
  );
}

function KitRow({ row: r, base }: { row: ShareKitRow; base: string }) {
  const [copied, setCopied] = React.useState(false);
  const name = nameOf(r.platform);
  const copy = async () => {
    const ok = await copyText(r.text);
    if (ok) {
      setCopied(true);
      toast.success(`${name} text copied`);
      window.setTimeout(() => setCopied(false), 1600);
    } else toast.error("Couldn't copy. Select the text and copy by hand.");
  };
  const shape = SHAPE[r.platform];
  return (
    <li>
      <DcPanel className="flex flex-col gap-3 px-5 py-4">
        <div className="flex items-start gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="dc-small-medium text-dc-ink">{name}</span>
            {r.link ? <span className="dc-mono truncate text-[12px] text-dc-muted">{shortOf(r.link)}</span> : null}
          </div>
          <span className="flex shrink-0 items-center gap-1.5">
            {shape && r.image_url ? (
              <DcButton size="sm" tone="ghost" icon={ImageIcon} onClick={() => void downloadImage(r.image_url!, `${base}-${r.platform}`)} aria-label={`Download the ${name} poster`}>
                <span className="max-sm:hidden">Poster {shape}</span>
              </DcButton>
            ) : null}
            <DcButton size="sm" icon={copied ? CheckIcon : undefined} onClick={() => void copy()}>
              {copied ? "Copied" : "Copy text"}
            </DcButton>
          </span>
        </div>
        <p className="dc-small rounded-dc bg-dc-sunken px-3 py-2.5 whitespace-pre-line text-dc-ink">{r.text}</p>
      </DcPanel>
    </li>
  );
}

// ─── Posting for you ─────────────────────────────────────────────────────

function Notice({ title, body, action }: { title: string; body: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-dc-lg bg-dc-link-soft px-4 py-3.5">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="dc-small-medium text-dc-ink">{title}</p>
        <p className="dc-caption text-dc-text">{body}</p>
      </div>
      {action}
    </div>
  );
}

/** Whether posts go out by themselves: not on this server, no account yet, or the campaign's count. */
function PostingNotice({ eventId, on }: { eventId: number; on: boolean | undefined }) {
  const role = useSocialRole();
  const accounts = useSocialAccounts(on === true);
  const posts = useEventPosts(eventId, on === true);
  if (on === false || !role.see) {
    return <Notice title="Posting for you is coming" body="Until then, copy the text and download the poster for each network. Clicks still count in Links." />;
  }
  if (on === undefined || !accounts.data || !posts.data) return null;
  const usable = postable(accounts.data);
  const campaign = `/events/${eventId}/promote`;
  if (!usable.length) {
    return (
      <Notice
        title="Let the club's accounts post for you"
        body={role.manage ? "Connect Instagram, Facebook, LinkedIn or X once and this event's posts go out by themselves. Until then, post the kit by hand." : "Ask the club's owner or an admin to connect the club's accounts. Until then, post the kit by hand."}
        action={role.manage ? <DcButton size="sm" href="/settings/social">Connect accounts</DcButton> : undefined}
      />
    );
  }
  const list = posts.data.posts;
  const scheduled = list.filter((p) => p.status === "scheduled").length;
  const done = list.filter((p) => p.status === "done").length;
  const words = [scheduled ? `${scheduled} scheduled` : null, done ? `${done} posted` : null].filter(Boolean).join(" · ");
  return (
    <Notice
      title={list.length ? `Posts from ${usable.map((a) => PLATFORM_LABEL[a.platform]).join(", ")}${words ? ` — ${words}` : ""}` : "No posts planned yet"}
      body={list.length ? "Each post goes out by itself at its time. The kit below is for posting by hand too." : "Plan the announcement, a reminder and a last call, and they go out from the club's accounts by themselves."}
      action={<DcButton size="sm" href={campaign}>{list.length ? "Open campaign" : "Plan posts"}</DcButton>}
    />
  );
}

function ApprovalCard({ eventId, post }: { eventId: number; post: SocialPost }) {
  const role = useSocialRole();
  const settings = useSocialSettings(true);
  const action = usePostAction(eventId);
  const first = post.targets[0];
  const where = Array.from(new Set(post.targets.map((t) => PLATFORM_LABEL[t.platform]))).join(", ");
  const by = post.created_by?.name;
  return (
    <section className="flex flex-col gap-3 rounded-dc-lg border-2 border-dc-accent-line bg-dc-bg px-5 py-4" aria-label={`${post.name}: waiting for approval`}>
      <p className="dc-eyebrow text-dc-muted">Waits for an owner or admin</p>
      <h3 className="dc-body-medium text-dc-ink">
        {post.name}
        {where ? ` · ${where}` : ""}
        {by ? <span className="text-dc-text"> by {by}</span> : null}
      </h3>
      {first?.text ? <p className="dc-small rounded-dc bg-dc-sunken px-3 py-2.5 whitespace-pre-line text-dc-ink">{first.text}</p> : null}
      <div className="flex flex-wrap items-center gap-3">
        <p className="dc-caption min-w-0 flex-1 text-dc-text">
          {settings.data?.approval_required ? "Approval for editors' posts is on — set in " : "Set who approves in "}
          <a href="/settings/social" className="text-dc-link hover:underline">
            Social accounts
          </a>
          .
        </p>
        <DcButton size="sm" href={`/events/${eventId}/promote`}>
          Edit
        </DcButton>
        {role.manage ? (
          <DcButton size="sm" tone="accent" disabled={action.isPending} onClick={() => action.mutate({ action: "approve", postId: post.id })}>
            Approve
          </DcButton>
        ) : (
          <span className="dc-caption text-dc-muted">An owner or admin approves it</span>
        )}
      </div>
    </section>
  );
}

// ─── On the day ──────────────────────────────────────────────────────────

/** F15.3's photo card: the club site's photo library is where the day's photos go today. */
function PhotosCard() {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-dc-lg border border-dashed border-dc-line px-5 py-4">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="dc-small-medium text-dc-ink">Today&apos;s photos</p>
        <p className="dc-caption text-dc-text">Add them as you go — they fill the club site&apos;s gallery.</p>
      </div>
      <DcButton size="sm" href="/website">
        Add photos
      </DcButton>
    </div>
  );
}

"use client";

/**
 * Event day › Swag & merch (Figma F14.1–F14.3).
 *
 * Two kinds of item, one list:
 * - swag given at the door (merch items: who gets it, stock by size,
 *   handed out by door mode or by hand);
 * - the club's store items this event offers (free for some roles, sold
 *   to others; stock shared with the club).
 * Before (F14.1): every item with who gets it and how much is held or
 * sold, sizes asked. Live (F14.2): handed out and sold so far, sizes left at
 * the door, what's paid and not collected. After (F14.3): the final count,
 * sales into Money, paid items not collected.
 * Adding and editing open the current pages (/events/{id}/merch, /store).
 *
 * Not in the product (PARITY G105–G106): offering another size when one
 * runs out, returning an event's leftover swag to the club's stock.
 */

import * as React from "react";
import { MoreHorizontalIcon, PlusIcon } from "lucide-react";
import type { EventSummary } from "@moa/app-kit";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, cn } from "@moa/ui";

import type { EventDetail } from "@/features/events";
import { useMerchItems, whoGetsIt, type MerchItem } from "@/features/merch";
import { audienceLine, useStoreItems, useStoreSummary, type StoreItem } from "@/features/store";

import { DcEventHeader, stageOf, useDcEvent, type StageKey } from "../event/event-frame";
import { V2 } from "../shell/nav";
import { useDcPage } from "../shell/dc-shell";
import { DcButton, DcDataBar, DcKpiCard, DcPanel, DcPanelHeader, DcTag, type TagTone } from "../ui/primitives";
import { DcErrorState, DcSkeletonPage } from "../ui/states";
import { useIsClient } from "../ui/use-client";

const n = (v: number) => v.toLocaleString("en-IN");
const inr = (v: number) => `₹${v.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
const OVERLAY = "dc border-dc-line bg-dc-bg text-dc-ink";

/** One row of the list, whichever kind of item it is. */
type Row = {
  key: string;
  name: string;
  sub: string;
  free: boolean;
  forSale: boolean;
  who: string;
  /** Given or sold at this event. */
  used: number;
  /** What this event can still give: its own stock, or the club's left. */
  left: number;
  sold: boolean;
  sizes: { label: string; used: number; left: number; stock: number }[];
  href: string;
};

function fromMerch(m: MerchItem, eventId: number): Row {
  const sizes = m.variants.map((v) => ({ label: v.label, used: v.collected, left: Math.max(0, v.stock - v.collected - v.reserved), stock: v.stock }));
  return {
    key: `m${m.id}`,
    name: m.name,
    sub: sizes.length ? `Sizes ${sizes[0]!.label}–${sizes.at(-1)!.label}` : m.sponsor ? `From ${m.sponsor}` : "One size",
    free: true,
    forSale: false,
    who: whoGetsIt(m),
    used: m.handed_out,
    left: Math.max(0, m.total - m.handed_out - m.reserved),
    sold: false,
    sizes,
    href: `/events/${eventId}/merch`,
  };
}

function fromStore(s: StoreItem, eventId: number): Row {
  const priced = s.price > 0;
  return {
    key: `s${s.id}`,
    name: s.name,
    sub: priced ? `${inr(s.price)}${s.variants.length ? " · size chosen at sign-up" : ""}` : (s.description ?? "From the club’s store"),
    free: !priced || s.free_roles.length > 0,
    forSale: priced,
    who: audienceLine(s),
    used: s.sold,
    left: s.left,
    sold: priced,
    sizes: s.variants.map((v) => ({ label: v.label, used: v.sold, left: v.left, stock: v.stock })),
    href: `/events/${eventId}/store`,
  };
}

export function DcEventSwag({ eventId }: { eventId: number }) {
  const { detail, summary } = useDcEvent(eventId);
  const client = useIsClient();
  const [now] = React.useState(() => Date.now());
  const d = detail.data;
  useDcPage({
    crumbs: [{ label: "Events", href: `${V2}/events` }, { label: d?.name ?? "Event", href: `${V2}/events/${eventId}` }, { label: "Swag & merch" }],
    eventId,
  });
  if (detail.isError) return <DcErrorState onRetry={() => detail.refetch()} />;
  if (!d || !client) return <DcSkeletonPage />;
  const stage = stageOf(d, summary.data);
  return (
    <div className="flex flex-col gap-5">
      <DcEventHeader detail={d} summary={summary.data} stage={stage} now={now} />
      <Body detail={d} summary={summary.data} stage={stage} />
    </div>
  );
}

function Body({ detail: d, summary: s, stage }: { detail: EventDetail; summary: EventSummary | undefined; stage: StageKey }) {
  const merch = useMerchItems(d.id);
  const store = useStoreItems(d.id);
  const shop = useStoreSummary(d.id);
  const rows = [...(merch.data ?? []).map((m) => fromMerch(m, d.id)), ...(store.data ?? []).map((x) => fromStore(x, d.id))];
  const loading = merch.isLoading || store.isLoading;
  const after = stage === "closed" || stage === "cancelled";
  const live = stage === "live";
  const sized = rows.find((r) => r.sizes.length > 1);
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="dc-title-l text-dc-ink">Swag & merch</h2>
          <p className="dc-small text-dc-text">
            {after
              ? "What was handed out, what was sold, and what’s left"
              : live
                ? "Door mode shows each guest’s items as they check in"
                : `${n(rows.length)} ${rows.length === 1 ? "item" : "items"} · given free or sold at sign-up`}
          </p>
        </div>
        {!live && !after ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <DcButton tone="accent" icon={PlusIcon}>
                Add an item
              </DcButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className={cn(OVERLAY, "min-w-[240px]")}>
              <DropdownMenuItem asChild>
                <a href={`/events/${d.id}/store`}>From the club’s items</a>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <a href={`/events/${d.id}/merch`}>Swag for this event only</a>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>
      {after ? (
        <After rows={rows} revenue={shop.data?.revenue ?? 0} toHandOver={shop.data?.to_hand_over ?? 0} eventId={d.id} />
      ) : live ? (
        <Live rows={rows} sized={sized} checkedIn={s?.checked_in ?? 0} toHandOver={shop.data?.to_hand_over ?? 0} eventId={d.id} />
      ) : (
        <Before rows={rows} loading={loading} sized={sized} asked={shop.data?.sizes ?? []} askedItem={shop.data?.sizes_item ?? null} eventId={d.id} />
      )}
    </div>
  );
}

/* ── Before (F14.1) ───────────────────────────────────────────────────── */

const ITEM = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-5 py-3.5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_150px_32px]";

function Before({ rows, loading, sized, asked, askedItem, eventId }: { rows: Row[]; loading: boolean; sized: Row | undefined; asked: { label: string; sold: number }[]; askedItem: string | null; eventId: number }) {
  const sizes = asked.length ? asked.map((a) => ({ label: a.label, value: a.sold })) : (sized?.sizes ?? []).map((z) => ({ label: z.label, value: z.stock }));
  const max = Math.max(1, ...sizes.map((z) => z.value));
  const shared = rows.filter((r) => r.key.startsWith("s"));
  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <DcPanel className="overflow-hidden">
        <DcPanelHeader eyebrow="Items" meta="Picked up at the door" />
        {rows.length ? (
          <>
            <div className={cn(ITEM, "dc-caption border-b border-dc-line bg-dc-sunken py-2.5 text-dc-muted uppercase max-md:hidden")}>
              <span>Item</span>
              <span>Who gets it</span>
              <span>Given · left</span>
              <span />
            </div>
            <ul className="divide-y divide-dc-line">
              {rows.map((r) => (
                <li key={r.key} className={ITEM}>
                  <span className="flex min-w-0 flex-col">
                    <span className="dc-body text-dc-ink">{r.name}</span>
                    <span className="dc-caption truncate text-dc-muted">{r.sub}</span>
                  </span>
                  <span className="flex min-w-0 items-center gap-1.5 max-md:col-span-2 max-md:row-start-2">
                    {r.free ? <DcTag tone="good">Free</DcTag> : null}
                    {r.forSale ? (
                      <DcTag tone="neutral" dot={false}>
                        For sale
                      </DcTag>
                    ) : null}
                    <span className="dc-small min-w-0 truncate rounded-full border border-dc-line bg-dc-sunken px-2.5 py-0.5 text-dc-text" title={r.who}>
                      {r.who.replace(/^Everyone who checks in$/, "Everyone")}
                    </span>
                  </span>
                  <span className="flex flex-col gap-1.5 max-md:col-start-2 max-md:row-start-1">
                    <span className="dc-small text-dc-ink">{r.sold ? `${n(r.used)} sold · ${n(r.left)} left` : `${n(r.used)} given · ${n(r.left)} left`}</span>
                    <DcDataBar share={r.used + r.left ? r.used / (r.used + r.left) : 0} tone="good" className="w-[130px]" />
                  </span>
                  <Menu label={r.name} href={r.href} />
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div className="flex flex-col items-start gap-3 px-5 py-6">
            <p className="dc-small text-dc-muted">{loading ? "Loading…" : "No swag or merch yet. Give a T-shirt or stickers at the door, or sell the club’s hoodies at sign-up."}</p>
            {!loading ? (
              <DcButton size="sm" href={`/events/${eventId}/store`}>
                Add from the club’s items
              </DcButton>
            ) : null}
          </div>
        )}
      </DcPanel>
      <div className="flex flex-col gap-5">
        {sizes.length ? (
          <DcPanel className="overflow-hidden">
            <DcPanelHeader eyebrow={asked.length ? `${askedItem ?? "Sizes"} — sizes asked` : `${sized?.name ?? "Sizes"} — stock`} meta={asked.length ? "From sign-ups" : undefined} />
            <div className="flex flex-col gap-3.5 px-5 py-4">
              {sizes.map((z) => (
                <div key={z.label} className="flex flex-col gap-1.5">
                  <span className="flex items-center justify-between">
                    <span className="dc-small text-dc-ink">{z.label}</span>
                    <span className="dc-small text-dc-ink">{n(z.value)}</span>
                  </span>
                  <DcDataBar share={z.value / max} tone="good" />
                </div>
              ))}
            </div>
          </DcPanel>
        ) : null}
        {shared.length ? (
          <div className="rounded-dc-lg border border-dc-info-line bg-dc-link-soft px-4 py-3">
            <p className="dc-small-medium text-dc-ink">Stock is shared with the club</p>
            <p className="dc-caption text-dc-text">What’s left of the club’s items is left for every event that offers them. Swag added for this event only has its own stock.</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* ── Live (F14.2) ─────────────────────────────────────────────────────── */

function Live({ rows, sized, checkedIn, toHandOver, eventId }: { rows: Row[]; sized: Row | undefined; checkedIn: number; toHandOver: number; eventId: number }) {
  const tiles = rows.slice(0, 3);
  const low = sized?.sizes.filter((z) => z.stock > 0 && z.left / z.stock < 0.15) ?? [];
  return (
    <>
      {tiles.length ? (
        <div className={cn("grid gap-3 sm:gap-4", tiles.length === 3 ? "sm:grid-cols-3" : tiles.length === 2 ? "sm:grid-cols-2" : "")}>
          {tiles.map((r) => (
            <DcKpiCard compact key={r.key} label={`${r.name} ${r.sold ? "sold" : "handed out"}`} value={n(r.used)} caption={r.sold ? `${n(r.left)} left in stock` : `Of ${n(checkedIn)} checked in so far`} href={r.href} />
          ))}
        </div>
      ) : (
        <p className="dc-small text-dc-muted">No swag or merch at this event.</p>
      )}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        {sized ? (
          <DcPanel className="overflow-hidden">
            <DcPanelHeader eyebrow={`${sized.name} by size`} meta={sized.sold ? "left in stock" : "left at the door"} />
            <div className="dc-caption grid grid-cols-[minmax(0,1fr)_96px_72px_minmax(0,130px)] gap-x-3 border-b border-dc-line bg-dc-sunken px-5 py-2.5 text-dc-muted uppercase">
              <span>Size</span>
              <span className="text-right">{sized.sold ? "Sold" : "Handed out"}</span>
              <span className="text-right">Left</span>
              <span />
            </div>
            <ul className="divide-y divide-dc-line">
              {sized.sizes.map((z) => (
                <li key={z.label} className="grid grid-cols-[minmax(0,1fr)_96px_72px_minmax(0,130px)] items-center gap-x-3 px-5 py-3.5">
                  <span className="dc-body text-dc-ink">{z.label}</span>
                  <span className="dc-small text-right text-dc-ink">{n(z.used)}</span>
                  <span className="dc-small text-right text-dc-ink">{n(z.left)}</span>
                  <span>{low.includes(z) ? <DcTag tone={z.left ? "warn" : "bad"}>{z.left ? "Running low" : "Gone"}</DcTag> : null}</span>
                </li>
              ))}
            </ul>
          </DcPanel>
        ) : (
          <span className="max-xl:hidden" />
        )}
        <div className="flex flex-col gap-5">
          {low.length ? (
            <div className="rounded-dc-lg border border-dc-warn-line bg-dc-warn-bg px-4 py-3">
              <p className="dc-small-medium text-dc-ink">
                {low.map((z) => z.label).join(", ")} {low.length === 1 ? "is" : "are"} running low — {low.map((z) => `${n(z.left)} ${z.label}`).join(", ")} left
              </p>
              <p className="dc-caption text-dc-text">Door mode says so when a size has gone; volunteers can hand another size by hand.</p>
            </div>
          ) : null}
          {toHandOver ? (
            <div className="flex items-center justify-between gap-3 rounded-dc-lg border border-dc-line bg-dc-sunken px-4 py-3">
              <span className="flex min-w-0 flex-col">
                <span className="dc-small-medium text-dc-ink">{n(toHandOver)} paid {toHandOver === 1 ? "order" : "orders"} to hand over</span>
                <span className="dc-caption text-dc-text">Door mode shows them when the guest checks in.</span>
              </span>
              <DcButton size="sm" href={`/events/${eventId}/store`} className="shrink-0">
                Orders
              </DcButton>
            </div>
          ) : null}
          <div className="rounded-dc-lg border border-dc-line bg-dc-sunken px-4 py-3">
            <p className="dc-small-medium text-dc-ink">Not on the list?</p>
            <p className="dc-caption text-dc-text">Volunteers can hand an item over by hand — it shows in the log with their name.</p>
          </div>
        </div>
      </div>
    </>
  );
}

/* ── After (F14.3) ────────────────────────────────────────────────────── */

const FINAL = "grid grid-cols-[minmax(0,1fr)_56px_56px] items-center gap-x-3 gap-y-1 px-5 py-3.5 md:grid-cols-[minmax(0,1fr)_72px_72px_200px]";

function After({ rows, revenue, toHandOver, eventId }: { rows: Row[]; revenue: number; toHandOver: number; eventId: number }) {
  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <DcPanel className="overflow-hidden">
        <DcPanelHeader eyebrow="Final count" meta={`${n(rows.length)} ${rows.length === 1 ? "item" : "items"}`} />
        {rows.length ? (
          <>
            <div className={cn(FINAL, "dc-caption border-b border-dc-line bg-dc-sunken py-2.5 text-dc-muted uppercase")}>
              <span>Item</span>
              <span className="text-right">Given</span>
              <span className="text-right">Left</span>
              <span className="max-md:hidden" />
            </div>
            <ul className="divide-y divide-dc-line">
              {rows.map((r) => {
                const tag: { tone: TagTone; word: string } | null = r.key.startsWith("s") && r.left ? { tone: "neutral", word: "In club stock" } : null;
                return (
                  <li key={r.key} className={FINAL}>
                    <span className="flex min-w-0 flex-col">
                      <span className="dc-body text-dc-ink">{r.name}</span>
                      <span className="dc-caption truncate text-dc-muted">{r.forSale ? r.sub : "Free"}</span>
                    </span>
                    <span className="dc-small-medium text-right text-dc-ink">{n(r.used)}</span>
                    <span className="dc-small text-right text-dc-ink">{n(r.left)}</span>
                    <span className="max-md:col-start-1 md:pl-2">
                      {tag ? (
                        <DcTag tone={tag.tone} dot={false}>
                          {tag.word}
                        </DcTag>
                      ) : null}
                    </span>
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <p className="dc-small px-5 py-6 text-dc-muted">No swag or merch at this event.</p>
        )}
      </DcPanel>
      <div className="flex flex-col gap-5">
        {toHandOver ? (
          <div className="flex items-center justify-between gap-3 rounded-dc-lg border border-dc-warn-line bg-dc-warn-bg px-4 py-3">
            <span className="flex min-w-0 flex-col">
              <span className="dc-small-medium text-dc-ink">
                {n(toHandOver)} paid {toHandOver === 1 ? "order wasn’t" : "orders weren’t"} collected
              </span>
              <span className="dc-caption text-dc-text">Hand them over later from the orders, or refund them.</span>
            </span>
            <DcButton size="sm" href={`/events/${eventId}/store`} className="shrink-0">
              Orders
            </DcButton>
          </div>
        ) : null}
        {revenue ? (
          <div className="rounded-dc-lg border border-dc-line bg-dc-sunken px-4 py-3">
            <p className="dc-small-medium text-dc-ink">Merch sales: {inr(revenue)}</p>
            <p className="dc-caption text-dc-text">Shows in Closeout › Money with the ticket money.</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Menu({ label, href }: { label: string; href: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-label={`More for ${label}`} className="grid size-8 place-items-center justify-self-end rounded-dc-img text-dc-text hover:bg-dc-sunken hover:text-dc-ink max-md:hidden">
          <MoreHorizontalIcon className="size-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={cn(OVERLAY, "min-w-[160px]")}>
        <DropdownMenuItem asChild>
          <a href={href}>Edit</a>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

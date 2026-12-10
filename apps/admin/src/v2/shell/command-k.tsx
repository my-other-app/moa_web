"use client";

/**
 * K1 ⌘K (699:3940): one search over People / Clubs / Events / Organisations
 * / Payments, then **Actions** and **Go to** (the nav this admin sees).
 * Typing ">" first shows actions only. ↑ ↓ move, Enter opens, ⌘Enter (Ctrl
 * on Windows) opens in a new tab. Motion per MO1: fade + 98 → 100 %, 160 ms;
 * results are not animated.
 *
 * Backend batch 3 G3 (waits on deploy): GET /admin/search (one call, five
 * groups, payments by exact pay_/order_/receipt id). On an older server
 * the palette asks today's people / clubs / events lists instead (no
 * organisations or payments group).
 */

import * as React from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { Building2Icon, CalendarIcon, CreditCardIcon, GiftIcon, InboxIcon, LandmarkIcon, SearchIcon, UserIcon, WalletIcon, ZapIcon, type LucideIcon } from "lucide-react";
import { isRouteMissing } from "@moa/api";
import { api } from "@moa/app-kit";
import { Dialog, DialogContent, DialogDescription, DialogTitle, cn } from "@moa/ui";

import { fetchClubs } from "@/features/clubs";
import { fetchEvents } from "@/features/events";
import { fetchUsers } from "@/features/users";
import { target, type V2Group } from "../nav";
import { roleCan, type CapabilityV2, type RoleOrNone } from "../roles";

export type KGroup = "Clubs" | "People" | "Events" | "Organisations" | "Payments" | "Actions" | "Go to";

export interface KHit {
  id: string;
  group: KGroup;
  label: string;
  sub?: string | null;
  href: string;
  icon?: LucideIcon;
}

const s = z.string().nullish();
const n = z.number().nullish().catch(null);
const id = z.union([z.number(), z.string()]).transform(String);
/** Plan as a name or {name} (proposed on /admin/search clubs, read as optional). */
const planName = z
  .union([z.string(), z.object({ name: z.string() }).passthrough().transform((p) => p.name)])
  .nullish()
  .catch(null);
const clubSchema = z.object({ id, name: z.string(), slug: s, is_verified: z.boolean().nullish(), city: s, followers_count: n, plan: planName, open_cases: n, owed: n }).passthrough();
const searchSchema = z.object({
  groups: z
    .object({
      people: z.array(z.object({ id, full_name: s, username: s, email: s, created_at: s }).passthrough()).catch([]),
      clubs: z.array(clubSchema).catch([]),
      events: z.array(z.object({ id, name: z.string(), event_datetime: s }).passthrough()).catch([]),
      orgs: z.array(z.object({ id, name: z.string(), type: s }).passthrough()).catch([]),
      payments: z.array(z.object({ id, razorpay_payment_id: s, amount: z.number().nullish(), status: s, label: s, created_at: s }).passthrough()).catch([]),
    })
    .partial()
    .catch({}),
});
export type KClub = z.infer<typeof clubSchema>;

const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
const count = (v: number) => v.toLocaleString("en-IN");
const PAID = new Set(["captured", "paid", "success", "completed"]);

/** "Kayal Labs’" / "GDG’s" (K1's possessive on club actions). */
export function possessive(name: string): string {
  return /s$/i.test(name.trim()) ? `${name.trim()}’` : `${name.trim()}’s`;
}

/** The one search's groups as rows, in K1's order, and the top club (exported for tests). */
export function searchResults(raw: unknown): { hits: KHit[]; club: KClub | null } {
  const g = searchSchema.parse(raw).groups;
  const out: KHit[] = [];
  for (const c of g.clubs ?? []) {
    const sub = [c.is_verified === true ? "Verified" : c.is_verified === false ? "Waiting for checks" : null, c.city, c.followers_count != null ? `${count(c.followers_count)} followers` : null, c.plan ? `${c.plan} plan` : null];
    out.push({ id: `c${c.id}`, group: "Clubs", label: c.name, sub: sub.filter(Boolean).join(" · ") || c.slug, href: `/v2/clubs/${c.id}` });
  }
  for (const p of g.people ?? []) {
    const since = p.created_at && !Number.isNaN(Date.parse(p.created_at)) ? `app user since ${new Date(p.created_at).getFullYear()}` : null;
    out.push({ id: `u${p.id}`, group: "People", label: p.full_name || p.username || p.email || `#${p.id}`, sub: [p.email, since].filter(Boolean).join(" · "), href: `/v2/people/${p.id}` });
  }
  for (const e of g.events ?? []) out.push({ id: `e${e.id}`, group: "Events", label: e.name, sub: e.event_datetime ? new Date(e.event_datetime).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : null, href: `/v2/events/${e.id}` });
  for (const o of g.orgs ?? []) out.push({ id: `o${o.id}`, group: "Organisations", label: o.name, sub: o.type, href: `/v2/organisations/${o.id}` });
  for (const p of g.payments ?? []) {
    const ref = p.razorpay_payment_id || p.id;
    const when = p.created_at && !Number.isNaN(Date.parse(p.created_at)) ? `${p.status && PAID.has(p.status) ? "paid" : (p.status ?? "")} ${day(p.created_at)}`.trim() : p.status;
    out.push({ id: `p${p.id}`, group: "Payments", label: p.label || ref, sub: [p.amount != null ? `₹${p.amount.toLocaleString("en-IN")}` : null, when, p.label ? ref : null].filter(Boolean).join(" · "), href: `/v2/payments?q=${encodeURIComponent(ref)}` });
  }
  return { hits: out, club: g.clubs?.[0] ?? null };
}

/** Back-compat for tests: just the rows. */
export function hitsFromSearch(raw: unknown): KHit[] {
  return searchResults(raw).hits;
}

/** K1's actions and pages about the top club ("Give a plan to Kayal Labs", its cases, its statement). */
export function clubHits(club: KClub | null, role: RoleOrNone): KHit[] {
  if (!club) return [];
  const out: KHit[] = [];
  if (roleCan(role, "manage_money")) out.push({ id: `ka-plan${club.id}`, group: "Actions", icon: GiftIcon, label: `Give a plan to ${club.name}`, sub: "Money · owners and finance", href: `/v2/clubs/${club.id}?tab=plan` });
  if (roleCan(role, "moderate"))
    out.push({ id: `ka-cases${club.id}`, group: "Actions", icon: InboxIcon, label: `Open ${possessive(club.name)} support cases`, sub: club.open_cases != null ? `${count(club.open_cases)} open` : "Support", href: `/v2/support?q=${encodeURIComponent(club.name)}` });
  if (roleCan(role, "manage_money"))
    out.push({ id: `kg-stmt${club.id}`, group: "Go to", icon: WalletIcon, label: `Payouts › ${club.name} statement`, sub: club.owed != null ? `₹${count(club.owed)} owed` : "Payout statement", href: `/v2/payouts/${club.id}` });
  return out;
}

async function searchEverything(q: string): Promise<{ hits: KHit[]; club: KClub | null }> {
  try {
    return searchResults(await api.get<unknown>("/api/v1/admin/search", { query: { q, per_group: 5 } }));
  } catch (e) {
    if (!isRouteMissing(e)) throw e;
  }
  const [clubs, people, events] = await Promise.all([fetchClubs({ search: q, offset: 0, limit: 5 }), fetchUsers({ search: q, offset: 0, limit: 5 }), fetchEvents({ search: q, offset: 0, limit: 5 })]);
  return searchResults({
    groups: {
      clubs: clubs.items.map((c) => ({ id: c.id, name: c.name, slug: c.slug, is_verified: c.is_verified })),
      people: people.items.map((u) => ({ id: u.id, full_name: u.full_name, username: u.username, email: u.email })),
      events: events.items.map((e) => ({ id: e.id, name: e.name, event_datetime: e.event_datetime })),
    },
  });
}

/** K1's Actions: what an admin starts from anywhere; each needs a capability. */
export const K_ACTIONS: { label: string; href: string; cap: CapabilityV2; words?: string }[] = [
  { label: "Review club applications", href: "/v2/clubs?view=waiting", cap: "moderate", words: "approve verify" },
  { label: "Look at flagged content", href: "/v2/flagged", cap: "moderate", words: "reports" },
  { label: "Write a push to everyone", href: "/v2/push", cap: "broadcast", words: "notification send" },
  { label: "Record a payout", href: "/v2/payouts", cap: "manage_money", words: "pay club" },
  { label: "Answer disputes", href: "/v2/disputes", cap: "handle_disputes", words: "chargeback" },
  { label: "Give a badge", href: "/v2/badges", cap: "manage_content", words: "award" },
  { label: "Take a backup", href: "/v2/backups", cap: "see_internal", words: "snapshot" },
  { label: "My security", href: "/v2/security", cap: "view", words: "password two-factor sessions" },
  { label: "Choose what I get", href: "/v2/notifications", cap: "view", words: "notifications bell mute" },
];

/** Actions and pages matching the words; ">" = actions only (exported for tests). */
export function localHits(term: string, role: RoleOrNone, groups: readonly V2Group[]): KHit[] {
  const actionsOnly = term.trimStart().startsWith(">");
  const q = term.replace(/^\s*>/, "").trim().toLowerCase();
  const match = (...t: (string | undefined)[]) => !q || t.some((x) => x?.toLowerCase().includes(q));
  const acts = K_ACTIONS.filter((a) => roleCan(role, a.cap) && match(a.label, a.words)).map((a): KHit => ({ id: `a${a.href}${a.label}`, group: "Actions", label: a.label, href: a.href }));
  if (actionsOnly) return acts;
  const pages: KHit[] = [];
  for (const g of groups) {
    if (g.items.length === 0) {
      if (match(g.label)) pages.push({ id: `g${g.id}`, group: "Go to", icon: g.icon, label: g.label, href: target(g) });
      continue;
    }
    for (const i of g.items) if (match(i.label, g.label)) pages.push({ id: `g${i.id}`, group: "Go to", icon: g.icon, label: i.label, sub: g.label, href: target(i) });
  }
  return [...acts.slice(0, q ? 5 : 3), ...pages.slice(0, q ? 6 : 0)];
}

const GROUP_ICON: Record<KGroup, LucideIcon> = {
  Clubs: Building2Icon,
  People: UserIcon,
  Events: CalendarIcon,
  Organisations: LandmarkIcon,
  Payments: CreditCardIcon,
  Actions: ZapIcon,
  "Go to": WalletIcon,
};
const ORDER: KGroup[] = ["Clubs", "People", "Events", "Organisations", "Payments", "Actions", "Go to"];

/** K1's group order, each group's rows kept in the order they came (exported for tests). */
export function orderHits(hits: KHit[]): KHit[] {
  return ORDER.flatMap((g) => hits.filter((h) => h.group === g));
}

export function CommandK({ open, onOpenChange, role, groups }: { open: boolean; onOpenChange: (v: boolean) => void; role: RoleOrNone; groups: readonly V2Group[] }) {
  const router = useRouter();
  const [term, setTerm] = React.useState("");
  const [debounced, setDebounced] = React.useState("");
  const [active, setActive] = React.useState(0);
  const latest = React.useRef(open);
  React.useLayoutEffect(() => {
    latest.current = open;
  });

  React.useEffect(() => {
    const t = setTimeout(() => setDebounced(term), 200);
    return () => clearTimeout(t);
  }, [term]);

  React.useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!latest.current);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onOpenChange]);

  const words = debounced.trim();
  const remote = useQuery({
    queryKey: ["admin-v2", "k", words],
    queryFn: () => searchEverything(words),
    enabled: open && words.length >= 2 && !words.startsWith(">"),
    staleTime: 10_000,
  });
  const found = words.startsWith(">") ? null : (remote.data ?? null);
  const hits = orderHits([...(found?.hits ?? []), ...clubHits(found?.club ?? null, role), ...localHits(term, role, groups)]);
  const index = hits.length ? Math.min(active, hits.length - 1) : 0;

  function go(hit: KHit, newTab: boolean) {
    if (newTab) {
      window.open(hit.href, "_blank", "noopener");
      return;
    }
    onOpenChange(false);
    setTerm("");
    router.push(hit.href);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive(Math.min(index + 1, hits.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive(Math.max(index - 1, 0));
    } else if (e.key === "Enter" && hits[index]) {
      e.preventDefault();
      go(hits[index]!, e.metaKey || e.ctrlKey);
    }
  }

  let last = "";
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        overlayClassName="bg-[rgb(17_24_39/0.5)]"
        className="dc dc-admin-k top-[120px] flex max-h-[calc(100dvh-160px)] translate-y-0 flex-col gap-0 overflow-hidden rounded-2xl border border-dc-line !bg-dc-bg p-0 text-dc-ink shadow-[0_16px_48px_rgb(0_0_0/0.18)] sm:max-w-[680px] lg:left-[calc(50%+140px)]"
      >
        <DialogTitle className="sr-only">Search</DialogTitle>
        <DialogDescription className="sr-only">Find people, clubs, events, organisations and payments, or start an action. Type &gt; for actions only.</DialogDescription>
        <div className="flex shrink-0 items-center gap-2.5 border-b border-dc-line px-5 py-4">
          <SearchIcon className="size-[18px] shrink-0 text-dc-ink" strokeWidth={1.75} aria-hidden="true" />
          <input
            autoFocus
            value={term}
            onChange={(e) => {
              setTerm(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            placeholder="Search people, clubs, events, payments… or > for actions"
            aria-label="Search everything"
            className="h-7 min-w-0 flex-1 bg-transparent text-[16px] leading-[22px] font-semibold text-dc-ink caret-dc-ink outline-none placeholder:font-normal placeholder:text-dc-muted"
          />
          {remote.isFetching ? <span className="dc-caption shrink-0 text-dc-muted">Searching…</span> : null}
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="h-7 shrink-0 rounded-full border border-dc-line bg-dc-sunken pr-2.5 pl-2 text-[13px] leading-[18px] font-medium text-dc-text hover:text-dc-ink focus-visible:outline-2 focus-visible:outline-dc-link"
          >
            Esc
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto px-2 pt-2 pb-2.5" role="listbox" aria-label="Results">
          {remote.isError ? <p className="dc-small px-3 py-2 text-dc-bad-ink">Search didn’t load. Try again.</p> : null}
          {hits.length === 0 ? (
            <p className="dc-small p-4 text-center text-dc-muted">{words.length < 2 ? "Type at least two letters." : remote.isFetching ? "Looking…" : `Nothing matched “${words}”.`}</p>
          ) : (
            hits.map((h, i) => {
              const header = h.group !== last ? h.group : null;
              last = h.group;
              const on = i === index;
              const Icon = h.icon ?? GROUP_ICON[h.group];
              return (
                <React.Fragment key={h.id}>
                  {header ? <p className="dc-eyebrow pt-2.5 pb-1 pl-3 text-dc-muted">{header}</p> : null}
                  <button
                    type="button"
                    role="option"
                    aria-selected={on}
                    onClick={(e) => go(h, e.metaKey || e.ctrlKey)}
                    onMouseEnter={() => setActive(i)}
                    className={cn("flex w-full shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-left", on ? "bg-dc-accent-soft" : "hover:bg-dc-subtle")}
                  >
                    <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", on ? "bg-dc-accent" : "bg-dc-sunken")}>
                      <Icon className="size-[18px] text-dc-ink" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-[13px] leading-[18px] font-medium text-dc-ink">{h.label}</span>
                      {h.sub ? <span className="dc-caption truncate text-dc-muted">{h.sub}</span> : null}
                    </span>
                    {h.group === "Actions" ? (
                      <span className="shrink-0 rounded-full border border-dc-accent-line bg-dc-accent-soft py-1 pr-2.5 pl-2 text-[13px] leading-[18px] font-medium text-dc-ink">Action</span>
                    ) : on ? (
                      <span className="dc-caption shrink-0 text-dc-muted">Enter ↵</span>
                    ) : null}
                  </button>
                </React.Fragment>
              );
            })
          )}
        </div>
        <div className="dc-caption flex shrink-0 gap-4 border-t border-dc-line bg-dc-sunken px-5 py-3 whitespace-pre text-dc-text">
          <span>{"↑ ↓  move"}</span>
          <span>{"Enter  open"}</span>
          <span>{"⌘ Enter  open in a new tab"}</span>
          <span>Type “&gt;” for actions only</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}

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
import { SearchIcon } from "lucide-react";
import { isRouteMissing } from "@moa/api";
import { api } from "@moa/app-kit";
import { Dialog, DialogContent, DialogDescription, DialogTitle, cn } from "@moa/ui";

import { fetchClubs } from "@/features/clubs";
import { fetchEvents } from "@/features/events";
import { fetchUsers } from "@/features/users";
import { target, type V2Group } from "../nav";
import { roleCan, type CapabilityV2, type RoleOrNone } from "../roles";

export interface KHit {
  id: string;
  group: string;
  label: string;
  sub?: string | null;
  href: string;
}

const s = z.string().nullish();
const id = z.union([z.number(), z.string()]).transform(String);
const searchSchema = z.object({
  groups: z
    .object({
      people: z.array(z.object({ id, full_name: s, username: s, email: s }).passthrough()).catch([]),
      clubs: z.array(z.object({ id, name: z.string(), slug: s, is_verified: z.boolean().nullish() }).passthrough()).catch([]),
      events: z.array(z.object({ id, name: z.string(), event_datetime: s }).passthrough()).catch([]),
      orgs: z.array(z.object({ id, name: z.string(), type: s }).passthrough()).catch([]),
      payments: z.array(z.object({ id, razorpay_payment_id: s, amount: z.number().nullish(), status: s }).passthrough()).catch([]),
    })
    .partial()
    .catch({}),
});

/** The one search's groups as rows, in K1's order (exported for tests). */
export function hitsFromSearch(raw: unknown): KHit[] {
  const g = searchSchema.parse(raw).groups;
  const out: KHit[] = [];
  for (const c of g.clubs ?? []) out.push({ id: `c${c.id}`, group: "Clubs", label: c.name, sub: [c.slug, c.is_verified === false ? "waiting for checks" : null].filter(Boolean).join(" · "), href: `/v2/clubs/${c.id}` });
  for (const p of g.people ?? []) out.push({ id: `u${p.id}`, group: "People", label: p.full_name || p.username || p.email || `#${p.id}`, sub: p.email, href: `/v2/people/${p.id}` });
  for (const e of g.events ?? []) out.push({ id: `e${e.id}`, group: "Events", label: e.name, sub: e.event_datetime ? new Date(e.event_datetime).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : null, href: `/v2/events/${e.id}` });
  for (const o of g.orgs ?? []) out.push({ id: `o${o.id}`, group: "Organisations", label: o.name, sub: o.type, href: `/v2/organisations/${o.id}` });
  for (const p of g.payments ?? []) {
    const ref = p.razorpay_payment_id || p.id;
    out.push({ id: `p${p.id}`, group: "Payments", label: ref, sub: [p.amount != null ? `₹${p.amount.toLocaleString("en-IN")}` : null, p.status].filter(Boolean).join(" · "), href: `/v2/payments?q=${encodeURIComponent(ref)}` });
  }
  return out;
}

async function searchEverything(q: string): Promise<KHit[]> {
  try {
    return hitsFromSearch(await api.get<unknown>("/api/v1/admin/search", { query: { q, per_group: 5 } }));
  } catch (e) {
    if (!isRouteMissing(e)) throw e;
  }
  const [clubs, people, events] = await Promise.all([fetchClubs({ search: q, offset: 0, limit: 5 }), fetchUsers({ search: q, offset: 0, limit: 5 }), fetchEvents({ search: q, offset: 0, limit: 5 })]);
  return hitsFromSearch({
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
  const acts = K_ACTIONS.filter((a) => roleCan(role, a.cap) && match(a.label, a.words)).map((a) => ({ id: `a${a.href}${a.label}`, group: "Actions", label: a.label, href: a.href }));
  if (actionsOnly) return acts;
  const pages: KHit[] = [];
  for (const g of groups) {
    if (g.items.length === 0) {
      if (match(g.label)) pages.push({ id: `g${g.id}`, group: "Go to", label: g.label, href: target(g) });
      continue;
    }
    for (const i of g.items) if (match(i.label, g.label)) pages.push({ id: `g${i.id}`, group: "Go to", label: i.label, sub: g.label, href: target(i) });
  }
  return [...acts.slice(0, q ? 5 : 3), ...pages.slice(0, q ? 6 : 0)];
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
  const hits = [...(words.startsWith(">") ? [] : (remote.data ?? [])), ...localHits(term, role, groups)];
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
      <DialogContent className="dc dc-admin-k overflow-hidden rounded-dc-xl border border-dc-line bg-dc-bg p-0 sm:max-w-[640px]">
        <DialogTitle className="sr-only">Search</DialogTitle>
        <DialogDescription className="sr-only">Find people, clubs, events, organisations and payments, or start an action. Type &gt; for actions only.</DialogDescription>
        <div className="flex items-center gap-2 border-b border-dc-line px-4">
          <SearchIcon className="size-4 shrink-0 text-dc-muted" aria-hidden="true" />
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
            className="dc-small h-12 w-full bg-transparent text-dc-ink outline-none placeholder:text-dc-muted"
          />
          {remote.isFetching ? <span className="dc-caption text-dc-muted">Searching…</span> : null}
        </div>
        <div className="max-h-[420px] overflow-y-auto p-2" role="listbox" aria-label="Results">
          {remote.isError ? <p className="dc-small px-3 py-2 text-dc-bad-ink">Search didn’t load. Try again.</p> : null}
          {hits.length === 0 ? (
            <p className="dc-small p-4 text-center text-dc-muted">{words.length < 2 ? "Type at least two letters." : remote.isFetching ? "Looking…" : `Nothing matched “${words}”.`}</p>
          ) : (
            hits.map((h, i) => {
              const header = h.group !== last ? h.group : null;
              last = h.group;
              return (
                <React.Fragment key={h.id}>
                  {header ? <p className="dc-eyebrow px-2 pt-3 pb-1 text-dc-muted">{header}</p> : null}
                  <button
                    type="button"
                    role="option"
                    aria-selected={i === index}
                    onClick={(e) => go(h, e.metaKey || e.ctrlKey)}
                    onMouseEnter={() => setActive(i)}
                    className={cn("flex w-full items-center gap-3 rounded-dc-img px-2 py-2 text-left", i === index ? "bg-dc-sunken" : "hover:bg-dc-subtle")}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="dc-small-medium block truncate text-dc-ink">{h.label}</span>
                      {h.sub ? <span className="dc-caption block truncate text-dc-muted">{h.sub}</span> : null}
                    </span>
                    {i === index ? <span className="dc-caption shrink-0 text-dc-muted">↵ open · ⌘↵ new tab</span> : null}
                  </button>
                </React.Fragment>
              );
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

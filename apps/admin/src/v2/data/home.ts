"use client";

/**
 * H1 Home's reads from backend batch 3 (waits on deploy):
 *   - GET /admin/needs-you (G1/D5): every queue's count, oldest or due, in
 *     one cached statement;
 *   - GET /admin/health (G2/D3): each part ok / warn / down / off.
 * On an older server both give null: Home falls back to the sidebar's own
 * counts for the waiting list and says Health isn't on this server yet.
 */

import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { nullIfRouteMissing } from "@moa/api";
import { api } from "@moa/app-kit";

const A = "/api/v1/admin";
const nn = z.coerce.number().nullish().catch(null);

export const needsYouSchema = z.object({
  total: nn,
  queues: z
    .array(
      z
        .object({
          key: z.string(),
          label: z.string().catch(""),
          count: z.coerce.number().catch(0),
          oldest_at: z.string().nullish(),
          due_at: z.string().nullish(),
          late: nn,
          due_soon: nn,
          dead_today: nn,
        })
        .passthrough(),
    )
    .catch([]),
  generated_at: z.string().nullish(),
});
export type NeedsYou = z.infer<typeof needsYouSchema>;
export type NeedsQueue = NeedsYou["queues"][number];

export function useNeedsYou() {
  return useQuery({
    queryKey: ["admin-v2", "needs-you"],
    queryFn: () => nullIfRouteMissing(async () => needsYouSchema.parse(await api.get<unknown>(`${A}/needs-you`))),
    staleTime: 30_000,
    refetchInterval: 60_000,
    retry: false,
  });
}

export const HEALTH_STATES = ["ok", "warn", "down", "off"] as const;
export type HealthState = (typeof HEALTH_STATES)[number];
const state = z.enum(HEALTH_STATES).catch("off");
const part = z.object({ status: state }).passthrough().nullish().catch(null);

export const healthSchema = z.object({
  status: state,
  api: part,
  database: part,
  redis: part,
  queue: part,
  mail: part,
  whatsapp: part,
  push: part,
  payments: part,
  webhooks: part,
  generated_at: z.string().nullish(),
});
export type Health = z.infer<typeof healthSchema>;

export function usePlatformHealth() {
  return useQuery({
    queryKey: ["admin-v2", "health"],
    queryFn: () => nullIfRouteMissing(async () => healthSchema.parse(await api.get<unknown>(`${A}/health`))),
    staleTime: 15_000,
    refetchInterval: 60_000,
    retry: false,
  });
}

/** Where each queue is worked, and the one action the row offers (H1: Respond, Open queue, Review…). */
export const QUEUE_TARGET: Record<string, { href: string; action: string }> = {
  disputes: { href: "/v2/disputes", action: "Respond" },
  refunds_failed: { href: "/v2/payments?view=failed", action: "Look" },
  support: { href: "/v2/support", action: "Open queue" },
  club_applications: { href: "/v2/clubs?view=waiting", action: "Review" },
  flagged_content: { href: "/v2/flagged", action: "Review" },
  mail_unanswered: { href: "/v2/mail", action: "Open inbox" },
  whatsapp_unanswered: { href: "/v2/whatsapp", action: "Open inbox" },
  jobs_stuck: { href: "/v2/jobs", action: "View job" },
  duplicate_speakers: { href: "/v2/speakers/duplicates", action: "Compare" },
  /* Batch 8 item 3 (waits on deploy): clubs below zero for 30+ days. */
  negative_balances: { href: "/v2/payouts/negative", action: "Review" },
};

/** H1's order, most urgent first: money deadlines, people waiting on a reply, then housekeeping. */
export const QUEUE_ORDER = ["disputes", "refunds_failed", "support", "club_applications", "flagged_content", "mail_unanswered", "whatsapp_unanswered", "jobs_stuck", "duplicate_speakers", "negative_balances"];

type Tone = "good" | "warn" | "bad" | "info" | "neutral";
export interface QueueLine {
  key: string;
  title: string;
  detail: string | null;
  /** RS2 (1024): the shorter line Figma draws when the full one doesn't fit. */
  narrow?: string;
  /** RS3 (390): the phone's short line. */
  phone?: string;
  tag: { tone: Tone; text: string };
  href: string;
  action: string;
}

const day = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
/** "Wed 9 Dec" (Intl gives "Wed, 9 Dec"). */
export function shortDay(d: Date): string {
  return day.format(d).replace(",", "");
}

/** "40 minutes", "3 hours", "2 days" (exported for tests). */
export function span(mins: number): string {
  const m = Math.max(0, Math.round(mins));
  if (m < 60) return `${m} minute${m === 1 ? "" : "s"}`;
  const h = Math.round(m / 60);
  if (h < 48) return `${h} hour${h === 1 ? "" : "s"}`;
  const d = Math.round(h / 24);
  return `${d} days`;
}

const n = (v: number) => v.toLocaleString("en-IN");
const minsFrom = (iso: string | null | undefined, now: Date) => {
  const t = iso ? new Date(iso).getTime() : NaN;
  return Number.isNaN(t) ? null : (t - now.getTime()) / 60_000;
};
const extra = (q: NeedsQueue, k: string) => (q as Record<string, unknown>)[k];

/**
 * H1's rows from the queues: one row each, mail and WhatsApp folded into one
 * "Mail and WhatsApp" row as drawn. Extras the server may add (waits on
 * backend batch 3): flagged `top_reason` {label, count}, jobs `job_name`.
 */
export function queueLines(queues: readonly NeedsQueue[], now = new Date()): QueueLine[] {
  const by = new Map(queues.filter((q) => q.count > 0).map((q) => [q.key, q]));
  const out: QueueLine[] = [];
  for (const key of QUEUE_ORDER) {
    const q = by.get(key);
    if (!q || !QUEUE_TARGET[key]) continue;
    const t = QUEUE_TARGET[key]!;
    const base = { key, href: t.href, action: t.action };
    if (key === "disputes") {
      const due = minsFrom(q.due_at, now);
      out.push({ ...base, title: "Disputes", detail: `${n(q.count)} open${q.due_at && due != null ? ` · the first must be answered by ${shortDay(new Date(q.due_at))}` : ""}`, ...(q.due_at && due != null ? { narrow: `${n(q.count)} open · answer by ${shortDay(new Date(q.due_at))}`, phone: `Answer by ${shortDay(new Date(q.due_at))}` } : {}), tag: due == null ? { tone: "bad", text: `${n(q.count)} open` } : due < 0 ? { tone: "bad", text: `Overdue ${span(-due)}` } : { tone: "bad", text: `Due in ${span(due)}` } });
    } else if (key === "refunds_failed") {
      out.push({ ...base, title: "Failed refunds", detail: `${n(q.count)} didn’t go through`, tag: { tone: "bad", text: `${n(q.count)} failed` } });
    } else if (key === "support") {
      out.push({ ...base, title: "Support cases", detail: `${n(q.count)} open${q.late ? ` · ${n(q.late)} past their reply time` : ""}`, phone: `${n(q.count)} open${q.late ? ` · ${n(q.late)} late` : ""}`, tag: q.late ? { tone: "bad", text: `${n(q.late)} late` } : { tone: "neutral", text: `${n(q.count)} open` } });
    } else if (key === "club_applications") {
      const old = minsFrom(q.oldest_at, now);
      out.push({ ...base, title: "Club applications", detail: `${n(q.count)} waiting${old != null ? ` · oldest sent ${span(-old)} ago` : ""}`, phone: `${n(q.count)} waiting`, tag: old != null ? { tone: "warn", text: `Oldest ${span(-old)}` } : { tone: "warn", text: `${n(q.count)} waiting` } });
    } else if (key === "flagged_content") {
      const r = extra(q, "top_reason") as { label?: string; count?: number } | undefined;
      out.push({ ...base, title: "Flagged content", detail: `${n(q.count)} report${q.count === 1 ? "" : "s"}${r?.label && r.count ? ` · ${n(r.count)} for ${r.label}` : ""}`, phone: `${n(q.count)} report${q.count === 1 ? "" : "s"}`, tag: { tone: "warn", text: `${n(q.count)} new` } });
    } else if (key === "mail_unanswered" || key === "whatsapp_unanswered") {
      if (out.some((l) => l.key === "inbox")) continue;
      const m = by.get("mail_unanswered")?.count ?? 0;
      const w = by.get("whatsapp_unanswered")?.count ?? 0;
      const parts = [m ? `${n(m)} unread email${m === 1 ? "" : "s"}` : null, w ? `${n(w)} WhatsApp chat${w === 1 ? "" : "s"} waiting` : null].filter(Boolean);
      out.push({ ...base, key: "inbox", href: m ? QUEUE_TARGET.mail_unanswered!.href : QUEUE_TARGET.whatsapp_unanswered!.href, title: "Mail and WhatsApp", detail: parts.join(" · "), phone: `${n(m + w)} unread`, tag: { tone: "info", text: `${n(m + w)} unread` } });
    } else if (key === "jobs_stuck") {
      const name = extra(q, "job_name");
      const old = minsFrom(q.oldest_at, now);
      out.push({ ...base, title: "Background jobs", detail: typeof name === "string" && old != null ? `“${name}” stuck for ${span(-old)}` : `${n(q.count)} stuck`, tag: { tone: "warn", text: `${n(q.count)} stuck` } });
    } else if (key === "negative_balances") {
      const amt = Number(extra(q, "amount") ?? 0);
      const old = minsFrom(q.oldest_at, now);
      out.push({ ...base, title: "Clubs negative 30+ days", detail: `${n(q.count)} club${q.count === 1 ? "" : "s"} owe${q.count === 1 ? "s" : ""} us${amt ? ` ₹${n(Math.abs(amt))}` : ""}${old != null ? ` · the longest since ${shortDay(new Date(q.oldest_at!))}` : ""}`, tag: { tone: "warn", text: `${n(q.count)} club${q.count === 1 ? "" : "s"}` } });
    } else if (key === "duplicate_speakers") {
      out.push({ ...base, title: "Duplicate speakers", detail: `${n(q.count)} possible duplicate${q.count === 1 ? "" : "s"} to merge`, tag: { tone: "neutral", text: `${n(q.count)} pair${q.count === 1 ? "" : "s"}` } });
    }
  }
  return out;
}

/** The health rows in Figma's order: label and which part (exported for tests). */
export const HEALTH_ROWS: { key: keyof Omit<Health, "status" | "generated_at">; label: string; href?: string }[] = [
  { key: "payments", label: "Payments", href: "/v2/payments" },
  { key: "mail", label: "Email delivery", href: "/v2/delivery" },
  { key: "whatsapp", label: "WhatsApp", href: "/v2/delivery?view=templates" },
  { key: "push", label: "App push", href: "/v2/push" },
  { key: "webhooks", label: "Club webhooks", href: "/v2/delivery?view=webhooks" },
  { key: "queue", label: "Background jobs", href: "/v2/jobs" },
  { key: "database", label: "Database" },
];

/** One part's line as H1 draws it: "Razorpay answering", "98.6% delivered today", "2 endpoints failing" (exported for tests). */
export function healthDetail(key: string, p: Record<string, unknown> | null | undefined): string | null {
  if (!p) return null;
  const num = (v: unknown) => (typeof v === "number" ? v : null);
  if (key === "mail") {
    const today = num((p.today as Record<string, unknown> | undefined)?.delivered_pct);
    if (today != null) return `${today}% delivered today`;
    const d = num((p.last_24h as Record<string, unknown> | undefined)?.delivered_pct);
    return d != null ? `${d}% delivered, last 24 h` : null;
  }
  if (key === "webhooks") {
    const f = num(p.failing);
    return f != null ? (f ? `${f} endpoint${f === 1 ? "" : "s"} failing` : "none failing") : null;
  }
  if (key === "queue") {
    const s = num(p.stuck);
    const w = num(p.waiting);
    return [s ? `${s} stuck` : null, w != null ? `${w} waiting` : null].filter(Boolean).join(" · ") || null;
  }
  if (key === "payments") {
    const r = num(p.refunds_failed);
    const d = num(p.disputes_open);
    return [d ? `${d} disputes open` : null, r ? `${r} refunds failed` : null].filter(Boolean).join(" · ") || "Razorpay answering";
  }
  if (key === "whatsapp") {
    const t = p.templates as Record<string, unknown> | undefined;
    if (!t || num(t.total) == null) return null;
    const a = num(t.approved) ?? 0;
    return a === num(t.total) ? "Templates approved" : `${a} of ${num(t.total)} templates approved`;
  }
  if (key === "push") {
    const s = num(p.sent_today);
    return s != null ? `${s.toLocaleString("en-IN")} sent today` : null;
  }
  if (key === "database") {
    const ms = num(p.latency_ms);
    return ms != null ? `${ms} ms` : null;
  }
  return null;
}

/** The tag on a health row: "Working", or the count that's wrong ("2 failing", "1 stuck"). */
export function healthTag(key: string, p: { status: HealthState } & Record<string, unknown>): string {
  const num = (v: unknown) => (typeof v === "number" && v > 0 ? v : null);
  if (p.status !== "ok") {
    if (key === "webhooks" && num(p.failing)) return `${p.failing} failing`;
    if (key === "queue" && num(p.stuck)) return `${p.stuck} stuck`;
  }
  return HEALTH_WORD[p.status];
}

export const HEALTH_WORD: Record<HealthState, string> = { ok: "Working", warn: "Look", down: "Down", off: "Off" };

/** Today's money by kind (D1, batch 6), as the server sends it. */
export interface CollectedToday {
  collected_tickets?: number | null;
  collected_plans?: number | null;
  collected_split?: { tickets?: number | null; store?: number | null; plans?: number | null; credit_packs?: number | null } | null;
}

/**
 * The caption under "Collected today" (exported for tests):
 *   - batch 6 `collected_split`: "Tickets ₹500 · store ₹200 · plans ₹999 · packs ₹250",
 *     store and packs only when there were any;
 *   - batch 3 tickets + plans: "Tickets ₹39,700 · plans ₹8,500";
 *   - neither: "tickets and plans".
 */
export function collectedCaption(t: CollectedToday, money: (n: number) => string): string {
  const s = t.collected_split;
  if (s && s.tickets != null && s.plans != null) {
    return [
      `Tickets ${money(s.tickets)}`,
      s.store ? `store ${money(s.store)}` : null,
      `plans ${money(s.plans)}`,
      s.credit_packs ? `packs ${money(s.credit_packs)}` : null,
    ]
      .filter(Boolean)
      .join(" · ");
  }
  if (t.collected_tickets != null && t.collected_plans != null) return `Tickets ${money(t.collected_tickets)} · plans ${money(t.collected_plans)}`;
  return "tickets and plans";
}

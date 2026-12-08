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

/** Where each queue is worked, and the one action the row offers (Figma: Respond, Review, Open…). */
export const QUEUE_TARGET: Record<string, { href: string; action: string }> = {
  support: { href: "/v2/support", action: "Open cases" },
  club_applications: { href: "/v2/clubs?view=waiting", action: "Review" },
  flagged_content: { href: "/v2/flagged", action: "Review" },
  disputes: { href: "/v2/disputes", action: "Respond" },
  refunds_failed: { href: "/v2/payments?view=failed", action: "Look" },
  mail_unanswered: { href: "/v2/mail", action: "Open" },
  whatsapp_unanswered: { href: "/v2/whatsapp", action: "Open" },
  jobs_stuck: { href: "/v2/jobs", action: "View jobs" },
  duplicate_speakers: { href: "/v2/speakers/duplicates", action: "Compare" },
};

/** "oldest 3 h ago", "due in 2 days", "2 late" — the row's second line (exported for tests). */
export function queueMeta(q: Pick<NeedsQueue, "key" | "oldest_at" | "due_at" | "late" | "due_soon" | "dead_today">, now = new Date()): string | null {
  const parts: string[] = [];
  if (q.late) parts.push(`${q.late} past their reply time`);
  if (q.due_soon) parts.push(`${q.due_soon} due within 48 h`);
  if (q.dead_today) parts.push(`${q.dead_today} gave up today`);
  const when = q.due_at ?? q.oldest_at;
  if (when) {
    const t = new Date(when).getTime();
    if (!Number.isNaN(t)) {
      const mins = Math.round((t - now.getTime()) / 60_000);
      parts.push(q.due_at ? (mins >= 0 ? `next due in ${span(mins)}` : `overdue by ${span(-mins)}`) : `oldest ${span(-mins)} ago`);
    }
  }
  return parts.length ? parts.join(" · ") : null;
}

function span(mins: number): string {
  const m = Math.max(0, mins);
  if (m < 60) return `${m} min`;
  const h = Math.round(m / 60);
  if (h < 48) return `${h} h`;
  return `${Math.round(h / 24)} days`;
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

/** One part's line: "98.2% delivered, 24 h", "2 failing", "3 stuck" (exported for tests). */
export function healthDetail(key: string, p: Record<string, unknown> | null | undefined): string | null {
  if (!p) return null;
  const num = (v: unknown) => (typeof v === "number" ? v : null);
  if (key === "mail") {
    const d = num((p.last_24h as Record<string, unknown> | undefined)?.delivered_pct);
    return d != null ? `${d}% delivered, last 24 h` : null;
  }
  if (key === "webhooks") {
    const f = num(p.failing);
    return f != null ? (f ? `${f} failing` : "none failing") : null;
  }
  if (key === "queue") {
    const s = num(p.stuck);
    const w = num(p.waiting);
    return [s ? `${s} stuck` : null, w != null ? `${w} waiting` : null].filter(Boolean).join(" · ") || null;
  }
  if (key === "payments") {
    const r = num(p.refunds_failed);
    const d = num(p.disputes_open);
    return [d ? `${d} disputes open` : null, r ? `${r} refunds failed` : null].filter(Boolean).join(" · ") || "no trouble";
  }
  if (key === "whatsapp") {
    const t = p.templates as Record<string, unknown> | undefined;
    return t && num(t.total) != null ? `${num(t.approved) ?? 0} of ${num(t.total)} templates approved` : null;
  }
  if (key === "database") {
    const ms = num(p.latency_ms);
    return ms != null ? `${ms} ms` : null;
  }
  return null;
}

export const HEALTH_WORD: Record<HealthState, string> = { ok: "Fine", warn: "Look", down: "Down", off: "Off" };

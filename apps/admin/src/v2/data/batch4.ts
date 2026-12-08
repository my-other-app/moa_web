"use client";

/**
 * Backend batches 4 and 5 (feat/scale-clubs-v2, docs/scale/BATCH4.md items
 * 2, 3, A–H and BATCH5.md item 2), built, not deployed yet. Same rule as
 * console.ts: a read on an older server gives null ("not on this server
 * yet"), never a zero; a write on an older server fails with the server's
 * own words in the dialog.
 */

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { api } from "@moa/app-kit";

const A = "/api/v1/admin";

/* ── A: Ask an owner, on a support case ─────────────────────────────────── */

export const askOwnerReplySchema = z.object({
  alert_id: z.coerce.number().nullish(),
  message_id: z.coerce.number().nullish(),
  owner: z.object({ id: z.coerce.number(), name: z.string().nullish() }).passthrough().nullish(),
});

/** A question of 3–2000 characters (the note it becomes; exported for tests). */
export const validOwnerQuestion = (v: string): boolean => v.trim().length >= 3 && v.trim().length <= 2000;

export function useAskOwner(caseId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { ownerId: number; question: string }) =>
      askOwnerReplySchema.parse(await api.post<unknown>(`${A}/support/cases/${caseId}/ask-owner`, { owner_id: input.ownerId, question: input.question.trim() })),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["support"] });
      void qc.invalidateQueries({ queryKey: ["admin-v2", "support"] });
    },
  });
}

/* ── G: Email the club's owner (M3, C1) ─────────────────────────────────── */

export const EMAIL_SUBJECT_MAX = 150;
export const EMAIL_MESSAGE_MAX = 5000;

export function validOwnerEmail(subject: string, message: string): boolean {
  const s = subject.trim();
  const m = message.trim();
  return s.length >= 1 && s.length <= EMAIL_SUBJECT_MAX && m.length >= 1 && m.length <= EMAIL_MESSAGE_MAX;
}

export function useEmailClubOwner() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { clubId: number; subject: string; message: string }) =>
      api.post<unknown>(`${A}/clubs/${input.clubId}/email-owner`, { subject: input.subject.trim(), message: input.message.trim() }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin-v2", "activity"] }),
  });
}

/* ── BATCH5 2: the Verified tag ──────────────────────────────────────────── */

export function useSetVerifiedTag(clubId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { verified: boolean; note?: string }) => api.put<unknown>(`${A}/clubs/${clubId}/verified`, { verified: input.verified, note: input.note?.trim() || null }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin-v2", "clubs", "moderation", clubId] });
      void qc.invalidateQueries({ queryKey: ["admin-v2", "activity"] });
      void qc.invalidateQueries({ queryKey: ["clubs"] });
    },
  });
}

/* ── F: Delivery health actions ─────────────────────────────────────────── */

export function useRecheckTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => api.post<unknown>(`${A}/whatsapp/templates/${encodeURIComponent(name)}/recheck`, {}),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["whatsapp-templates"] });
      void qc.invalidateQueries({ queryKey: ["admin-v2", "delivery-health"] });
    },
  });
}

export function useTellClub() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (endpointId: string | number) => api.post<unknown>(`${A}/delivery-health/webhooks/${endpointId}/tell-club`, {}),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin-v2", "delivery-health"] }),
  });
}

/** Told within the last day: the server refuses again (409 TOLD_RECENTLY). */
export function toldRecently(at: string | null | undefined, now = new Date()): boolean {
  if (!at) return false;
  const d = new Date(at);
  return !Number.isNaN(d.getTime()) && now.getTime() - d.getTime() < 24 * 3600_000;
}

/* ── Item 2: payments split into ticket and store parts ─────────────────── */

export type PaymentSource = "ticket" | "store";

/** The amount a row shows in a view: its part there, or the whole (exported for tests). */
export function partAmount(row: { amount?: number | null; ticket_amount?: number | null; merch_amount?: number | null }, source: PaymentSource | null): number | null {
  if (source === "ticket") return row.ticket_amount ?? (row.merch_amount == null ? (row.amount ?? null) : Math.max(0, (row.amount ?? 0) - row.merch_amount));
  if (source === "store") return row.merch_amount ?? null;
  return row.amount ?? null;
}

export const REFUND_METHOD_LABEL: Record<string, string> = {
  auto: "Refunded automatically",
  admin: "Refunded by an admin",
  club: "Refunded by the club",
  razorpay: "Refunded at Razorpay",
  self_cancel: "Guest cancelled (refund less fee)",
};

/* ── C: reports list extras ─────────────────────────────────────────────── */

export const REPORT_REASONS = [
  { value: "", label: "Any reason" },
  { value: "spam", label: "Spam" },
  { value: "harassment", label: "Harassment" },
  { value: "hate", label: "Hate" },
  { value: "sexual", label: "Sexual content" },
  { value: "violence", label: "Violence" },
  { value: "misinformation", label: "Misinformation" },
  { value: "other", label: "Other" },
] as const;

/** "3 earlier reports, 1 upheld"; null when none or an older server (exported for tests). */
export function earlierReportsLabel(e: { reports?: number | null; upheld?: number | null } | null | undefined): string | null {
  if (!e || !e.reports) return null;
  const r = `${e.reports} earlier report${e.reports === 1 ? "" : "s"}`;
  return e.upheld ? `${r}, ${e.upheld} upheld` : r;
}

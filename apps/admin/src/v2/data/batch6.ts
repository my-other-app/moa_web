"use client";

/**
 * Backend batch 6 (feat/scale-clubs-v2, docs/scale/BATCH6.md, the C rows and
 * the games / payout-statement paging), built, not deployed yet. Same rule
 * as console.ts and batch4.ts: every new field is optional and parsed with
 * `.catch(null)`, a new route read on an older server gives null ("not on
 * this server yet"), never a zero, and a write on an older server fails
 * with the server's own words.
 */

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { ApiError, nullIfRouteMissing } from "@moa/api";
import { api } from "@moa/app-kit";
import { DuplicateLeadError, readMatches } from "@/features/leads/schemas";

const A = "/api/v1/admin";

const IST = "Asia/Kolkata";
const istDay = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: IST });
const shortDate = (d: Date) => d.toLocaleDateString("en-GB", { timeZone: IST, day: "numeric", month: "short" });
const parse = (iso: string | null | undefined): Date | null => {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
};

/** "14 Dec" in India time; null when missing or unreadable (exported for tests). */
export function shortDay(iso: string | null | undefined): string | null {
  const d = parse(iso);
  return d ? shortDate(d) : null;
}

/* ── D21: admins' last active + two-factor due ─────────────────────────── */

/**
 * S1's "Last active" (exported for tests): "Now" (under 2 minutes),
 * "12 min ago", "3 h ago" (same India day), "Yesterday", "2 days ago"
 * (under a month), else "14 Nov". `undefined` (an older server) is "—";
 * null (never signed in) is "Not yet".
 */
export function lastActiveWord(iso: string | null | undefined, now = new Date()): string {
  if (iso === undefined) return "—";
  const d = parse(iso);
  if (!d) return "Not yet";
  const mins = Math.max(0, (now.getTime() - d.getTime()) / 60_000);
  if (mins < 2) return "Now";
  if (mins < 60) return `${Math.floor(mins)} min ago`;
  if (istDay(d) === istDay(now)) return "Today"; // S1: Figma says "Today" past the first hour
  const days = Math.round((Date.parse(istDay(now)) - Date.parse(istDay(d))) / 86_400_000);
  if (days <= 1) return "Yesterday";
  if (days < 30) return `${days} days ago`;
  return shortDate(d);
}

/** Two-factor off with a due date (D21; exported for tests): "Due by 14 Dec" (warn), or overdue (bad); null without one. */
export function twoFactorDue(a: { two_factor: boolean; two_factor_due_by?: string | null; two_factor_blocked?: boolean | null }): { label: string; tone: "warn" | "bad" } | null {
  if (a.two_factor) return null;
  if (a.two_factor_blocked) return { label: "Two-factor overdue", tone: "bad" };
  const day = shortDay(a.two_factor_due_by);
  return day ? { label: `Due by ${day}`, tone: "warn" } : null;
}

/* ── D11: the club's side of a report ──────────────────────────────────── */

/** N5 reader lines (exported for tests): "Club told 7 Dec", "Club removed it 8 Dec"; [] on an older server. */
export function clubSideLines(r: { club_told_at?: string | null; club_action?: string | null; club_action_at?: string | null }): { told: string | null; action: string | null } {
  const told = shortDay(r.club_told_at);
  const at = shortDay(r.club_action_at);
  const action = r.club_action ? `Club ${r.club_action === "removed" ? "removed it" : r.club_action}${at ? ` ${at}` : ""}` : null;
  return { told: told ? `Club told ${told}` : null, action };
}

/* ── D16: an organisation's students ───────────────────────────────────── */

/** OR2 "Students" caption (exported for tests): "40 with an @college.edu email", or why there's no split. */
export function studentsCaption(a: { students_with_college_email?: number | null; college_domain?: string | null }): string {
  if (!a.college_domain) return "no college domain on file";
  return `${(a.students_with_college_email ?? 0).toLocaleString("en-IN")} with an @${a.college_domain} email`;
}

/* ── D23: Trash "Deleted by X · 7 Dec" ─────────────────────────────────── */

export type TrashKind = "club" | "event" | "org";

export const deletedBySchema = z.object({
  items: z
    .array(
      z.object({
        id: z.coerce.number(),
        deleted_by: z.object({ id: z.coerce.number().nullish(), name: z.string().nullish() }).nullish().catch(null),
        deleted_at: z.string().nullish().catch(null),
        /** S5: null until a timed purge exists. */
        removed_for_good_at: z.string().nullish().catch(null),
        /** Proposed (batch 22, optional): "rejected" | "deleted", and the reason given. */
        how: z.string().nullish().catch(null),
        reason: z.string().nullish().catch(null),
      }),
    )
    .catch([]),
});
export type DeletedBy = z.infer<typeof deletedBySchema>["items"][number];

/** One read per Trash page and kind (≤50 ids); null on an older server. */
export function useDeletedBy(kind: TrashKind, ids: readonly number[]) {
  const list = ids.slice(0, 50);
  return useQuery({
    queryKey: ["admin-v2", "trash", "deleted-by", kind, list.join(",")],
    queryFn: async (): Promise<Map<number, DeletedBy> | null> => {
      const page = await nullIfRouteMissing(async () => deletedBySchema.parse(await api.get<unknown>(`${A}/trash/deleted-by`, { query: { kind, ids: list.join(",") } })));
      return page ? new Map(page.items.map((i) => [i.id, i])) : null;
    },
    enabled: list.length > 0,
    staleTime: 60_000,
    retry: false,
  });
}

/** "Deleted by Asha · 7 Dec", "Deleted 7 Dec", or "—" when the log has nothing (exported for tests). */
export function deletedByLine(d: DeletedBy | null | undefined): string {
  if (!d) return "—";
  const at = shortDay(d.deleted_at);
  const who = d.deleted_by?.name;
  if (who) return `Deleted by ${who}${at ? ` · ${at}` : ""}`;
  return at ? `Deleted ${at}` : "—";
}

/* ── D24: last night's backup ──────────────────────────────────────────── */

const when = (iso: string | null | undefined): string | null => {
  const d = parse(iso);
  return d ? d.toLocaleString("en-GB", { timeZone: IST, day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true }).replace(",", "") : null;
};

/**
 * S7's nightly card (exported for tests): the tag and one line.
 * ok "Last night’s backup: 412.0 MB, 8 Dec 3:00 am"; failed (the scrubbed
 * error); late "No good run since 6 Dec 3:00 am"; never "No nightly run
 * recorded yet". `size` formats bytes (the page's sizeLabel).
 */
export function nightlyLine(
  n: { state: "ok" | "failed" | "late" | "never"; last_run_at?: string | null; last_ok_at?: string | null; size_bytes?: number | null; last_ok_size_bytes?: number | null; error?: string | null },
  size: (bytes: number) => string,
): { tone: "good" | "bad" | "warn" | "neutral"; tag: string; line: string } {
  if (n.state === "ok") {
    const bytes = n.size_bytes ?? n.last_ok_size_bytes;
    return { tone: "good", tag: "OK", line: [bytes != null ? size(bytes) : null, when(n.last_ok_at ?? n.last_run_at)].filter(Boolean).join(", ") || "Ran on time" };
  }
  if (n.state === "failed") {
    const last = when(n.last_ok_at);
    return { tone: "bad", tag: "Failed", line: `${n.error || "The last run failed"}${last ? ` · last good run ${last}` : ""}` };
  }
  if (n.state === "late") {
    const last = when(n.last_ok_at);
    return { tone: "warn", tag: "Late", line: last ? `No good run since ${last}` : "No good run in the last 26 hours" };
  }
  return { tone: "neutral", tag: "Never ran", line: "No nightly run recorded yet (the new backup script writes one after its first run)" };
}

/* ── D26: followers per topic ──────────────────────────────────────────── */

const topicFollowersSchema = z.array(z.object({ topic_id: z.coerce.number(), followers: z.coerce.number().catch(0) })).catch([]);

/** topic id → people following it; null on an older server (or when the read fails: the line just leaves it out). */
export function useTopicFollowers() {
  return useQuery({
    queryKey: ["admin-v2", "topics", "followers"],
    queryFn: async (): Promise<Map<number, number> | null> => {
      const rows = await nullIfRouteMissing(async () => topicFollowersSchema.parse(await api.get<unknown>("/api/v1/interests/admin/topic-followers")));
      return rows ? new Map(rows.map((r) => [r.topic_id, r.followers])) : null;
    },
    staleTime: 60_000,
    retry: false,
  });
}

/* ── N3 / D9: a mail thread → lead; "Already a lead" ───────────────────── */

export const LEAD_VIA_WORD: Record<string, string> = { contact: "same contact", domain: "same email domain", name: "same name" };

export const leadMatchSchema = z.object({
  email: z.string().nullish().catch(null),
  domain: z.string().nullish().catch(null),
  leads: z
    .array(z.object({
        id: z.coerce.number(),
        name: z.string(),
        city: z.string().nullish(),
        stage: z.string().nullish(),
        type: z.string().nullish(),
        via: z.string().nullish().catch(null),
        // Proposed (N3's lead card): "Owner Rahul P. · stage: Talking · last contact 18 Nov".
        owner_name: z.string().nullish().catch(null),
        last_contact_at: z.string().nullish().catch(null),
      }))
    .catch([]),
});
export type LeadMatch = z.infer<typeof leadMatchSchema>;

/**
 * GET /admin/mail/threads/{id}/lead-match: the leads the sender already is
 * (by contact, then by domain). Null on an older server; a 403 (not on the
 * Support or Sales team) also reads as null: the bar just stays away.
 */
export function useThreadLeadMatch(threadId: number | null) {
  return useQuery({
    queryKey: ["admin-v2", "mail", "lead-match", threadId],
    queryFn: async () => {
      try {
        return await nullIfRouteMissing(async () => leadMatchSchema.parse(await api.get<unknown>(`${A}/mail/threads/${threadId}/lead-match`)));
      } catch (e) {
        if (e instanceof ApiError && e.status === 403) return null;
        throw e;
      }
    },
    enabled: threadId != null,
    staleTime: 60_000,
    retry: false,
  });
}

/**
 * POST /admin/mail/threads/{id}/to-lead (batch 6): the thread's case, then
 * its lead. 201 → the lead (its id). A lead that may repeat one already
 * there → DuplicateLeadError (send again with `force`); an older server →
 * 404 (isRouteMissing).
 */
export async function threadToLead(threadId: number, type: string, force = false): Promise<{ id: number }> {
  let refusal: Promise<unknown> | null = null;
  try {
    const raw = await api.post<unknown>(`${A}/mail/threads/${threadId}/to-lead`, force ? { type, force: true } : { type }, {
      onResponse: (response) => {
        if (response.status === 409) refusal = response.clone().json().catch(() => null);
      },
    });
    return z.object({ id: z.coerce.number() }).passthrough().parse(raw);
  } catch (error) {
    if (error instanceof ApiError && error.status === 409 && error.errorCode !== "ALREADY_A_LEAD") {
      const matches = readMatches(await refusal) ?? readMatches({ errors: error.fieldErrors });
      if (matches) throw new DuplicateLeadError(matches, error.message);
    }
    throw error;
  }
}

export function useThreadToLead(threadId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { type: string; force?: boolean }) => threadToLead(threadId, input.type, input.force),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin-v2", "mail", "lead-match", threadId] });
      void qc.invalidateQueries({ queryKey: ["leads"] });
    },
  });
}

/* ── D35: a lead that is already an organisation ───────────────────────── */

const leadOrgSchema = z.object({
  id: z.coerce.number(),
  name: z.string(),
  type: z.string().nullish(),
  is_blocked: z.boolean().nullish().catch(null),
  via: z.string().nullish().catch(null),
  /** Proposed (LD1, optional): "6 clubs · 4,812 followers". */
  clubs_count: z.coerce.number().nullish().catch(null),
  followers_count: z.coerce.number().nullish().catch(null),
});
export type LeadOrg = z.infer<typeof leadOrgSchema>;

/**
 * The lead's `linked.organisations` (batch 6 D35), and the rest of `linked`
 * without it (so the generic "On the platform" list doesn't show it twice;
 * exported for tests). `orgs` is null on an older server (no key).
 */
export function splitLeadOrgs(linked: Record<string, unknown> | null | undefined): { orgs: LeadOrg[] | null; rest: Record<string, unknown> | null } {
  if (!linked || !("organisations" in linked)) return { orgs: null, rest: linked ?? null };
  const { organisations, ...rest } = linked;
  const parsed = z.array(leadOrgSchema).safeParse(organisations);
  return { orgs: parsed.success ? parsed.data : [], rest };
}

/* ── GM1 / MS1: server paging with a cursor ────────────────────────────── */

/** Whether a search has a word of 3+ letters (the server's rule; 422 QUERY_TOO_SHORT otherwise; exported for tests). */
export function searchable(q: string): boolean {
  return /[\p{L}\p{M}\p{N}]{3,}/u.test(q);
}

/**
 * Keyset pages behind the page-number pager: the cursor that opens each
 * page, per filter set (exported for tests). Page 1 opens with null; page n
 * with the `next_cursor` page n − 1 gave. A page with no known cursor (a
 * deep link, a reload) is null: the screen goes back to page 1.
 */
export function cursorFor(known: Readonly<Record<string, string>>, filterKey: string, page: number): string | null | undefined {
  if (page <= 1) return null;
  return known[`${filterKey}|${page}`];
}

/** Remembers page n + 1's cursor once page n arrives (exported for tests). */
export function rememberCursor(known: Readonly<Record<string, string>>, filterKey: string, page: number, next: string | null | undefined): Record<string, string> {
  const k = `${filterKey}|${page + 1}`;
  if (!next || known[k] === next) return known as Record<string, string>;
  return { ...known, [k]: next };
}

/**
 * Page-number paging over cursors (GM1, MS1): the `after` to send, and what
 * to do with each reply. `enabled` is false until the server shows it pages
 * (an older server sends every row, paged here as before).
 */
export function useCursorPages(filterKey: string, page: number, setPage: (p: number) => void, enabled: boolean) {
  const [known, setKnown] = React.useState<Record<string, string>>({});
  const after = enabled ? cursorFor(known, filterKey, page) : null;
  const toFirst = React.useRef(setPage);
  React.useEffect(() => {
    toFirst.current = setPage;
  });
  React.useEffect(() => {
    if (after === undefined) toFirst.current(1);
  }, [after]);
  const remember = React.useCallback((p: number, next: string | null | undefined) => setKnown((k) => rememberCursor(k, filterKey, p, next)), [filterKey]);
  return { after: after ?? null, remember };
}

/* ── D15: an event's sign-ups per India day (E2's chart) ───────────────── */

export const signupsByDaySchema = z.object({
  days: z.number().catch(14),
  series: z.array(z.object({ day: z.string(), signups: z.number().catch(0) })).catch([]),
  in_range: z.number().catch(0),
  total: z.number().catch(0),
});
export type SignupsByDay = z.infer<typeof signupsByDaySchema>;

/** GET /events/admin/{id}/signups-by-day?days= ; null on an older server. */
export function useSignupsByDay(eventId: number, days = 14) {
  return useQuery({
    queryKey: ["admin-v2", "events", "detail", String(eventId), "signups-by-day", days],
    queryFn: async () => {
      const raw = await nullIfRouteMissing(() => api.get<unknown>(`/api/v1/events/admin/${eventId}/signups-by-day`, { query: { days } }));
      return raw == null ? null : signupsByDaySchema.parse(raw);
    },
    staleTime: 60_000,
  });
}

/* ── E2 "Guests who need a fix" (asked of the backend; proposed names, PARITY §4.2) ── */

export const guestFixSchema = z.object({
  kind: z.enum(["bounced_email", "unknown_college", "duplicate"]).catch("bounced_email"),
  registration_id: z.string().nullish(),
  name: z.string().nullish(),
  email: z.string().nullish(),
  college: z.string().nullish(),
  guests: z.number().nullish(),
});
export type GuestFix = z.infer<typeof guestFixSchema>;

/** A fix row's words and button (exported for tests). */
export function guestFixRow(f: GuestFix): { title: string; line: string; button: string } {
  if (f.kind === "unknown_college") return { title: "Unknown college", line: `${f.guests ?? 1} ${(f.guests ?? 1) === 1 ? "guest" : "guests"} typed “${f.college ?? ""}”`, button: "Match college" };
  if (f.kind === "duplicate") return { title: "Duplicate sign-up", line: `${f.name ?? "Someone"} signed up twice`, button: "Merge" };
  return { title: f.name ?? "A guest", line: ["Email bounced", f.email].filter(Boolean).join(" · "), button: "Fix email" };
}

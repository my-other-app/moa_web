import { z } from "zod";

import { missingKeysSchema } from "@/features/answers/schemas";

/**
 * Registrations under review ("Review registrations before sending
 * tickets"), as the club's API sends them (the contracts:
 * feature-register/approvals-contract.md and review-wording-contract.md).
 * In code and in the API they are still "requests".
 *
 * With the setting on, a registration waits for the club's review and holds
 * no place. The club confirms it (a free ticket goes out at once; a paid one
 * gets a pay link and a held place) or declines it.
 * The queue is oldest first, (submitted_at, id), and the lists page by a
 * keyset cursor (`next`), never by offset.
 */

export const REQUEST_STATUSES = ["pending", "approved", "declined", "withdrawn", "lapsed", "closed"] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

/** The club's words for each status (review-wording-contract.md, section 0). */
export const STATUS_LABEL: Record<RequestStatus, string> = {
  pending: "Under review",
  approved: "Confirmed",
  declined: "Declined",
  withdrawn: "Cancelled",
  lapsed: "Expired",
  closed: "Closed",
};

/**
 * The page's tabs, in the order a registration moves. Expired and Closed
 * show only once any registration is (not paid in time; the event ended or
 * was cancelled): OPTIONAL_TABS.
 */
export const STATUS_TABS: readonly RequestStatus[] = ["pending", "approved", "declined", "withdrawn"];
export const OPTIONAL_TABS: readonly RequestStatus[] = ["lapsed", "closed"];

/** A tab: one status, or every request (`status=all`, newest first). */
export type RequestTab = RequestStatus | "all";
export const TAB_LABEL: Record<RequestTab, string> = { ...STATUS_LABEL, all: "All" };

/** The most requests one call may name (or take, with all_pending): the server's 500. */
/** How the list is ordered (GET …/requests `sort` + `order`); "" is the server's own: the queue oldest first, others newest first. */
export const REQUEST_SORTS = [
  { value: "", label: "Default order" },
  { value: "submitted:asc", label: "Oldest first" },
  { value: "submitted:desc", label: "Newest first" },
  { value: "name:asc", label: "Name A–Z" },
  { value: "name:desc", label: "Name Z–A" },
  { value: "email:asc", label: "Email A–Z" },
  { value: "email:desc", label: "Email Z–A" },
] as const;
export type RequestSort = (typeof REQUEST_SORTS)[number]["value"];

/** A correction of a request: only the fields sent change; answers merge by question key. */
export interface RequestCorrection {
  full_name?: string;
  email?: string;
  phone?: string;
  answers?: Record<string, unknown>;
}

export const MAX_IDS_PER_CALL = 500;
/**
 * What the dashboard confirms per call. Under the server's 500 so each call
 * is about one of its transactions (it confirms 100 at a time) and finishes
 * well inside the gateway's time, and so the progress bar moves.
 */
export const CHUNK_SIZE = 100;
/** What it declines per call: the server's most, since a decline is one statement however many it takes. */
export const DECLINE_CHUNK_SIZE = MAX_IDS_PER_CALL;
/** A page of the list. */
export const PAGE_SIZE = 50;
/** The longest note a decline can carry. */
export const NOTE_MAX = 300;

const optionalText = z.string().nullish().transform((v) => v ?? null);
const idText = z.union([z.string(), z.number()]).nullish().transform((v) => (v === null || v === undefined ? null : String(v)));

/** An unknown status reads as closed: shown, never offered an action the server would refuse. */
const statusSchema = z.string().transform((s): RequestStatus => ((REQUEST_STATUSES as readonly string[]).includes(s) ? (s as RequestStatus) : "closed"));

/** Who decided: a name, or a person object from a server that sends one. */
const decidedBySchema = z
  .union([z.string(), z.object({ full_name: z.string().nullish(), name: z.string().nullish(), email: z.string().nullish() }).passthrough()])
  .nullish()
  .transform((v) => (v === null || v === undefined ? null : typeof v === "string" ? v : (v.full_name ?? v.name ?? v.email ?? null)));

export const requestSchema = z.object({
  id: z.string(),
  status: statusSchema,
  full_name: z.string().nullish().transform((v) => v?.trim() || "Unnamed"),
  email: optionalText,
  phone: optionalText,
  ticket_type: z
    .object({ id: z.coerce.number(), name: z.string() })
    .nullish()
    .catch(null)
    .transform((v) => v ?? null),
  /** The form's answers: read by answerRows, whatever shape they come in. */
  answers: z.unknown().optional(),
  submitted_at: z.string(),
  decided_at: optionalText,
  decided_by: decidedBySchema,
  decline_note: optionalText,
  registration_id: idText,
  /** An approved paid request: the place is held until then. */
  pay_by: optionalText,
  /** The code they typed, re-checked when they're confirmed (code_invalid when it no longer applies). */
  discount_code: optionalText,
  /** A confirmed paid ticket's price, its code taken off; null until then, and for a free one. */
  amount: z.coerce.number().nullish().catch(null).transform((v) => (v === null || v === undefined || Number.isNaN(v) ? null : v)),
  /** They asked for their ticket on WhatsApp too. */
  whatsapp_opt_in: z.boolean().catch(false).default(false),
  /** The questions they must answer and haven't, by key in form order (missing-answers contract §1.4); [] when none. */
  missing_answers: missingKeysSchema,
  /**
   * O22 decide-then-send (BATCH4 3a, waits on deploy): a decision kept on a
   * waiting request and not sent yet; null when undecided, and from a
   * server before it.
   */
  decision: z
    .enum(["approve", "decline", "decline_quiet"])
    .nullish()
    .catch(null)
    .transform((v) => v ?? null),
  decision_note: optionalText,
  /** G71 private team note (BATCH6 E2, waits on deploy): never shown to the guest; null from a server before it. */
  team_note: optionalText,
  team_note_at: optionalText,
  team_note_by_name: optionalText,
  /** Where they came from, one line (BATCH6 E3, waits on deploy): "Instagram", "newsletter / email", "Walk-up at the door"; null when unknown. */
  source: optionalText,
});
export type RegistrationRequest = z.infer<typeof requestSchema>;

export type RequestCounts = Record<RequestStatus, number>;

/** Numbers only: `counts` also carries objects (BATCH6 `unsent_by_outcome`), which must not void the record. */
const rawCountsSchema = z.record(z.string(), z.unknown()).catch({});
/** BATCH6 E1: decided-not-sent by outcome; null from a server before it. */
const unsentByOutcomeSchema = z
  .object({ confirmed: z.number().catch(0), declined: z.number().catch(0), declined_quietly: z.number().catch(0) })
  .nullish()
  .catch(null)
  .transform((v) => v ?? null);
const statusCounts = (c: Record<string, number>) => Object.fromEntries(REQUEST_STATUSES.map((s) => [s, Math.max(0, Math.trunc(c[s] ?? 0))])) as RequestCounts;

export const requestPageSchema = z
  .object({
    items: z.array(requestSchema),
    next: z.string().nullish().transform((v) => v || null),
    counts: rawCountsSchema,
    /** Places the event has left for someone new; null: no cap. */
    places_left: z.number().nullish().transform((v) => (v === null || v === undefined ? null : Math.max(0, v))),
    /** O22: confirms and declines are kept until "Send outcomes" (false from a server before it). */
    hold_outcomes: z.boolean().nullish().catch(null),
  })
  .transform(({ counts: raw, ...page }) => {
    const counts = Object.fromEntries(Object.entries(raw).filter(([, v]) => typeof v === "number")) as Record<string, number>;
    return {
    ...page,
    counts: statusCounts(counts),
    hold_outcomes: page.hold_outcomes ?? false,
    /** The server has decide-then-send (BATCH4 3a): it sends `hold_outcomes`. */
    holdKnown: page.hold_outcomes !== null && page.hold_outcomes !== undefined,
    /** BATCH6 E1 (waits on deploy): `counts.unsent_by_outcome`; null from a server before it. */
    unsentByOutcome: unsentByOutcomeSchema.parse(raw.unsent_by_outcome),
    /** O22: waiting requests with a decision kept, not sent yet (`counts.unsent`; 0 from a server before it). */
    unsent: typeof counts.unsent === "number" && Number.isFinite(counts.unsent) ? Math.max(0, Math.trunc(counts.unsent)) : 0,
    /**
     * Everyone who ever asked, as the server counts it (`counts.total`); null
     * from a server before it, which also has no export yet.
     */
    total: typeof counts.total === "number" && Number.isFinite(counts.total) ? Math.max(0, Math.trunc(counts.total)) : null,
  };
  });
export type RequestPage = z.infer<typeof requestPageSchema>;

const skippedSchema = z.array(z.object({ id: z.coerce.string(), reason: z.string().catch("unknown") })).catch([]);

export const approveResultSchema = z.object({
  approved: z
    .array(z.object({ id: z.coerce.string(), registration_id: idText, pay_by: optionalText }))
    .catch([]),
  skipped: skippedSchema,
  places_left: z.number().nullish().transform((v) => (v === null || v === undefined ? null : Math.max(0, v))),
  /** O22: decided and kept, not sent (decide-then-send). */
  held: z.array(z.coerce.string()).catch([]).default([]),
});
export type ApproveResult = Omit<z.infer<typeof approveResultSchema>, "held"> & { held?: string[] };

export const declineResultSchema = z.object({
  declined: z.array(z.coerce.string()).catch([]),
  skipped: skippedSchema,
  /** O22: decided and kept, not sent (decide-then-send). */
  held: z.array(z.coerce.string()).catch([]).default([]),
});

/** O22: POST …/requests/send-outcomes. */
export const sendOutcomesResultSchema = z.object({
  approved: z.array(z.object({ id: z.coerce.string() }).passthrough()).catch([]).default([]),
  declined: z.array(z.coerce.string()).catch([]).default([]),
  skipped: skippedSchema.default([]),
  places_left: z.number().nullish().transform((v) => (v === null || v === undefined ? null : Math.max(0, v))),
  unsent: z.number().catch(0).default(0),
});
export type SendOutcomesResult = z.infer<typeof sendOutcomesResultSchema>;

/** O22: POST …/requests/undecide. */
export const undecideResultSchema = z.object({
  undecided: z.array(z.coerce.string()).catch([]).default([]),
  skipped: skippedSchema.default([]),
});
export type DeclineResult = Omit<z.infer<typeof declineResultSchema>, "held"> & { held?: string[] };

/** Reopen's answer: the ones back in the queue, and the ones that couldn't be (not_reopenable, already_open). */
export const reopenResultSchema = z.object({
  reopened: z.array(z.coerce.string()).catch([]).default([]),
  skipped: skippedSchema.default([]),
});
export type ReopenResult = z.infer<typeof reopenResultSchema>;

export const totalOf = (c: RequestCounts | null | undefined): number => (c ? REQUEST_STATUSES.reduce((sum, s) => sum + c[s], 0) : 0);

// ─── Words ──────────────────────────────────────────────────────────────

const num = (n: number) => n.toLocaleString("en-IN");
export const people = (n: number) => `${num(n)} ${n === 1 ? "person" : "people"}`;

/**
 * Why the server skipped a request, after "because". The contract's
 * reasons; anything else is said as the server named it.
 */
export const SKIP_REASON: Record<string, string> = {
  not_pending: "they were already reviewed or cancelled, or someone else was reviewing them at that moment",
  event_full: "the event is full",
  type_sold_out: "their ticket type is sold out",
  type_unavailable: "their ticket type isn't available any more",
  already_registered: "they're already registered",
  code_invalid: "their discount code no longer applies, so their registration stays under review (they're never charged full price without being asked)",
  event_closed: "the event has closed",
  // Reopening.
  not_reopenable: "their registration isn't declined or expired any more",
  already_open: "they have registered again since, and that registration is still open",
};

export function skipReasonText(reason: string): string {
  return SKIP_REASON[reason] ?? `of “${reason.replace(/_/g, " ")}”`;
}

/** Skips grouped by reason, the largest first: "10 because the event is full". */
export function skippedLines(skipped: Iterable<string>): { reason: string; count: number; text: string }[] {
  const byReason = new Map<string, number>();
  for (const reason of skipped) byReason.set(reason, (byReason.get(reason) ?? 0) + 1);
  return [...byReason.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([reason, count]) => ({ reason, count, text: `${num(count)} because ${skipReasonText(reason)}` }));
}

const RUPEES = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 0 });
const PAISE = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** ₹199, ₹99.50. */
export const rupees = (value: number) => (Number.isInteger(value) ? RUPEES : PAISE).format(value);

/** "26 Oct 2026, 3:45 pm": a moment in India time, the zone the clubs run in. */
const INDIA = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

export function indiaTime(value: string | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "—" : INDIA.format(d);
}

// ─── Answers ────────────────────────────────────────────────────────────

/** One of the event's own questions, as its detail lists them. */
export interface QuestionField {
  key: string;
  label?: string | null;
}

const answerValue = (v: unknown): string => {
  if (Array.isArray(v)) return v.map((x) => answerValue(x)).filter(Boolean).join(", ");
  if (v === null || v === undefined) return "";
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (typeof v === "object") {
    const o = v as Record<string, unknown>;
    if ("value" in o) return answerValue(o.value);
    return JSON.stringify(v);
  }
  return String(v);
};

/** An answer to show: the ticked options of a several-choices question as a list, anything else as text. */
const answerOf = (v: unknown): string | string[] => {
  const inner = v && typeof v === "object" && !Array.isArray(v) && "value" in (v as object) ? (v as Record<string, unknown>).value : v;
  return Array.isArray(inner) ? inner.map((x) => answerValue(x)).filter(Boolean) : answerValue(inner);
};

/** One answer as a row: a several-choices question's ticked options as a list, anything else as text ("" when blank). */
export interface AnswerRow {
  key: string;
  label: string;
  value: string | string[];
}

/**
 * The form's answers as rows to read: the event's questions first, in its
 * order and by its labels (as the attendee detail shows them), then
 * anything else they answered. Takes `{key: answer}`, `{key: {label,
 * value}}` or `[{key, label, value}]`: the contract says the answers are
 * "keyed and labelled", and this reads any of those.
 */
export function answerRows(answers: unknown, fields: readonly QuestionField[] = []): AnswerRow[] {
  const byKey = new Map<string, { label: string | null; value: string | string[] }>();
  if (Array.isArray(answers)) {
    for (const a of answers) {
      if (!a || typeof a !== "object") continue;
      const o = a as Record<string, unknown>;
      const key = String(o.key ?? o.label ?? byKey.size);
      byKey.set(key, { label: typeof o.label === "string" ? o.label : null, value: answerOf(o.value ?? o.answer) });
    }
  } else if (answers && typeof answers === "object") {
    for (const [key, v] of Object.entries(answers as Record<string, unknown>)) {
      const labelled = v && typeof v === "object" && !Array.isArray(v) && "value" in (v as object);
      const label = labelled && typeof (v as Record<string, unknown>).label === "string" ? ((v as Record<string, unknown>).label as string) : null;
      byKey.set(key, { label, value: answerOf(v) });
    }
  }
  const rows: AnswerRow[] = [];
  for (const f of fields) {
    const a = byKey.get(f.key);
    if (!a) continue;
    rows.push({ key: f.key, label: f.label || a.label || f.key, value: a.value });
    byKey.delete(f.key);
  }
  for (const [key, a] of byKey) rows.push({ key, label: a.label || key.replace(/_/g, " "), value: a.value });
  return rows;
}

/** Sorts ids into queue order, oldest first: what the server confirms first. */
export function queueOrder<T extends { id: string; submitted_at: string }>(rows: readonly T[]): T[] {
  const at = (s: string) => {
    const t = Date.parse(s);
    return Number.isNaN(t) ? Number.POSITIVE_INFINITY : t;
  };
  return [...rows].sort((a, b) => at(a.submitted_at) - at(b.submitted_at) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

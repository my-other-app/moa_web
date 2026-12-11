import { z } from "zod";

/**
 * The figures endpoints, parsed at the boundary.
 *
 * Shared between the clubs app (its event console and dashboard) and the
 * admin app (its event and club pages, its overview), so the two can never
 * disagree about what a bucket or a door looks like.
 */

export const arrivalBucketSchema = z.object({
  starts_at: z.string(),
  admits: z.number(),
  cumulative: z.number(),
});

export const doorFiguresSchema = z.object({
  door_id: z.string().nullable(),
  name: z.string(),
  kind: z.string(),
  admits: z.number(),
  share_pct: z.number(),
  last_admit_at: z.string().nullable(),
  peak_admits: z.number(),
  /** Asked of the backend (F5.2 "4 walk-ups · 4 lost tickets"): tickets reissued at this desk; absent from a server without it. */
  lost_tickets: z.number().nullish(),
  /** Asked of the backend (F5.2 "Kiran V. 156 · Neha S. 41 · Rahul P. 7"): everyone who scanned here, staff and owner too, most first; absent from a server without it. */
  scanners: z.array(z.object({ id: z.number().nullable(), name: z.string().nullable(), admits: z.number() })).nullish(),
});

export const typeFiguresSchema = z.object({
  role: z.string(),
  label: z.string(),
  color: z.string(),
  registered: z.number(),
  checked_in: z.number(),
});

export const deliveryFiguresSchema = z.object({
  channel: z.string(),
  sent: z.number(),
  failed: z.number(),
  skipped: z.number(),
  pending: z.number(),
});

export const viaFiguresSchema = z.object({
  via: z.string(),
  label: z.string(),
  admits: z.number(),
});

export const eventFiguresSchema = z.object({
  total_admitted: z.number(),
  arrivals: z.array(arrivalBucketSchema).default([]),
  by_door: z.array(doorFiguresSchema).default([]),
  by_type: z.array(typeFiguresSchema).default([]),
  deliveries: z.array(deliveryFiguresSchema).default([]),
  via: z.array(viaFiguresSchema).default([]),
  cards: z.object({ printed: z.number(), failed: z.number(), holders: z.number() }),
  timing: z.object({
    first_admit_at: z.string().nullable(),
    last_admit_at: z.string().nullable(),
    peak_starts_at: z.string().nullable(),
    peak_admits: z.number(),
    half_house_at: z.string().nullable(),
    half_house_minutes: z.number().nullable(),
    /** Asked of the backend (F5.4 "doors opened 08:30"): when the door actually opened; absent from a server without it. */
    door_opened_at: z.string().nullish(),
  }),
  contacts: z.object({ phone: z.number(), email: z.number(), bounced: z.number() }),
});

export type EventFigures = z.infer<typeof eventFiguresSchema>;

/** `cancelled` is set only by cancelling the event (POST /events/{id}/cancel), and is final. */
export const EVENT_STATUSES = ["draft", "published", "live", "closed", "archived", "cancelled"] as const;
export type EventLifecycle = (typeof EVENT_STATUSES)[number];

export const recentCheckInSchema = z.object({
  id: z.string(),
  name: z.string(),
  door: z.string(),
  by: z.string().nullable(),
  via: z.string(),
  checked_in_at: z.string(),
});

/** A count from the server: a whole number, never below zero; absent or odd, 0. */
const count = z.coerce
  .number()
  .catch(0)
  .transform((v) => (Number.isFinite(v) ? Math.max(0, Math.trunc(v)) : 0));
const optionalCount = z
  .number()
  .nullish()
  .catch(null)
  .transform((v) => (v === null || v === undefined || !Number.isFinite(v) ? null : Math.max(0, Math.trunc(v))));
const optionalText = z
  .string()
  .nullish()
  .catch(null)
  .transform((v) => v || null);

/**
 * "Confirm each registration": the event's requests as figures (the
 * summary's `requests`, the closeout's too). `total` is everyone who asked;
 * `approved` splits into `approved_paid` and `approved_awaiting_payment` on a
 * paid event; `lapsed` were confirmed and didn't pay in time; `closed` were
 * closed unanswered (the event ended, was deleted or cancelled, or they
 * registered another way). `added_directly` registered without asking (the
 * desk, an import, before the switch), so asked-and-confirmed plus added
 * directly is the registered count.
 */
export const requestFiguresSchema = z.object({
  enabled: z.boolean().catch(false).default(false),
  total: count,
  pending: count,
  approved: count,
  declined: count,
  withdrawn: count,
  lapsed: count,
  closed: count,
  approved_paid: count,
  approved_awaiting_payment: count,
  awaiting_payment_amount: z.coerce
    .number()
    .catch(0)
    .transform((v) => (Number.isFinite(v) ? Math.max(0, v) : 0)),
  earliest_hold_expires_at: optionalText,
  checked_in: count,
  oldest_pending_at: optionalText,
  avg_decision_hours: z
    .number()
    .nullish()
    .catch(null)
    .transform((v) => (v === null || v === undefined || !Number.isFinite(v) ? null : Math.max(0, v))),
  added_directly: count,
});
export type RequestFigures = z.infer<typeof requestFiguresSchema>;

/**
 * The event's places, from the same calculation the ticket picker uses:
 * held places (confirmed, not yet paid) count; waiting requests don't.
 * `capacity` (and `left`) null: no cap.
 */
export const placesSchema = z.object({
  capacity: optionalCount,
  taken: count,
  held: count,
  left: optionalCount,
});
export type Places = z.infer<typeof placesSchema>;

/** Optional on every response that carries it: absent, wrong or null, it reads as null (an older server). */
export const requestFiguresField = requestFiguresSchema
  .nullish()
  .catch(null)
  .transform((v) => v ?? null);
const placesField = placesSchema
  .nullish()
  .catch(null)
  .transform((v) => v ?? null);

/** Whether an event has request figures worth showing: it confirms each registration, or anyone ever asked. */
export function hasRequestFigures(r: RequestFigures | null | undefined): r is RequestFigures {
  return Boolean(r && (r.enabled || r.total > 0));
}

export const eventSummarySchema = z.object({
  event_id: z.number(),
  status: z.enum(EVENT_STATUSES).catch("published"),
  /** O21 (backend batch 3, item 18): `ended` = the end passed and closeout isn't done (status still published/live). Optional until deployed. */
  stage: z.string().nullish().catch(null),
  status_clock: z.boolean(),
  door_open: z.boolean(),
  /** BATCH14 item 2 (waits on deploy): scans made in the door's test mode; nobody was admitted by them. */
  test_scans: z.object({ count: z.number().catch(0), first_at: z.string().nullish(), at: z.string().nullish() }).nullish().catch(null),
  starts_at: z.string(),
  ends_at: z.string(),
  /** Backend ask (12 Dec): when the event actually ended (its last door shut, or ended by hand); "ended 18:20" in the header (Figma F8.5). Optional. */
  ended_at: z.string().nullish().catch(null),
  timezone: z.string(),
  capacity: z.number().nullable(),
  registered: z.number(),
  checked_in: z.number(),
  recent: z.array(recentCheckInSchema).default([]),
  by_source: z.array(z.object({ source: z.string(), label: z.string(), registered: z.number(), checked_in: z.number() })).default([]),
  merch: z.array(z.object({ item_id: z.string(), name: z.string(), collected: z.number(), total: z.number() })).default([]),
  tickets: z.object({
    issued: z.number(),
    missing: z.number(),
    pending: z.number(),
    older_design: z.number(),
    revoked: z.number(),
    design_version: z.number(),
  }),
  retention: z.object({ mode: z.string(), state: z.string().nullable(), run_at: z.string().nullable() }),
  analytics: eventFiguresSchema,
  from_report: z.boolean(),
  generated_at: z.string(),
  /** Registration requests waiting for the club to confirm them (0 from an API without requests). */
  /** Guests on the list signed in to the MyOtherApp app on a phone; 0 from an API without it. */
  app: z.object({ with_app: z.number().catch(0) }).catch({ with_app: 0 }).default({ with_app: 0 }),
  requests_pending: z.number().catch(0),
  /** The requests as figures (null: an older server, or an event that never confirmed anyone). */
  requests: requestFiguresField,
  /** The event's places as the ticket picker counts them (null: an older server). */
  places: placesField,
  /** Door volunteers the event asks for and how many confirmed (absent: an API without it; Figma F1.2 "2 of 4 door volunteers confirmed"). */
  volunteers: z.object({ needed: z.number(), confirmed: z.number() }).nullish().catch(null),
  /** Backend ask (F2.3 "door mode on 3 phones"): team phones in door mode now. Absent: not said. */
  door_phones: z.number().nullish().catch(null),
  /** The next reminder email waiting to go out (absent: none, or an API without it; Figma F1.2 "Reminder email scheduled"). */
  reminder: z.object({ scheduled_at: z.string() }).nullish().catch(null),
});

export type EventSummary = z.infer<typeof eventSummarySchema>;
export type RecentCheckIn = z.infer<typeof recentCheckInSchema>;

export const attentionItemSchema = z.object({
  kind: z.string(),
  tone: z.enum(["red", "amber"]).catch("amber"),
  title: z.string(),
  body: z.string(),
  event_id: z.number().nullable(),
});

export const liveEventSchema = z.object({
  event_id: z.number(),
  name: z.string(),
  club: z.string().nullable(),
  registered: z.number(),
  checked_in: z.number(),
  gates: z.array(z.string()).default([]),
  volunteers: z.number(),
  door_open: z.boolean(),
  starts_at: z.string(),
});

export const dashboardStatsSchema = z.object({
  events: z.object({
    total: z.number(),
    draft: z.number(),
    published: z.number(),
    live: z.number(),
    closed: z.number(),
    archived: z.number(),
  }),
  on_file: z.number(),
  retention_due: z.number(),
  next_retention_at: z.string().nullable(),
  doors_open: z.number(),
});

export const clubDashboardSchema = z.object({
  stats: dashboardStatsSchema,
  attention: z.array(attentionItemSchema).default([]),
  live: z.array(liveEventSchema).default([]),
  generated_at: z.string(),
});

export const platformDoorsSchema = clubDashboardSchema.extend({ clubs_live: z.number() });

export const clubLifetimeSchema = z.object({
  events_run: z.number(),
  registered: z.number(),
  guests_admitted: z.number(),
  average_turnout_pct: z.number().nullable(),
  reports_delivered: z.number(),
});

export type AttentionItem = z.infer<typeof attentionItemSchema>;
export type LiveEvent = z.infer<typeof liveEventSchema>;
export type ClubDashboard = z.infer<typeof clubDashboardSchema>;
export type PlatformDoors = z.infer<typeof platformDoorsSchema>;
export type ClubLifetime = z.infer<typeof clubLifetimeSchema>;

/** Where each attention item leads: the page where the decision is made. */
export function attentionPath(item: AttentionItem): string | null {
  if (item.event_id === null) return null;
  switch (item.kind) {
    case "RETENTION_FAILED":
    case "NO_RECIPIENTS":
    case "DRAFT_STARTED":
      return `/events/${item.event_id}/closeout`;
    case "BOUNCED":
    case "TICKETS_MISSING":
    case "REDESIGNED_AFTER_ISSUE":
      return `/events/${item.event_id}/attendees`;
    // People waiting for the club to confirm their registration.
    case "REQUESTS_PENDING":
      return `/events/${item.event_id}/requests`;
    default:
      return `/events/${item.event_id}`;
  }
}

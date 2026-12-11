import { paginatedSchema } from "@moa/api";
import { z } from "zod";

import { missingKeysSchema } from "@/features/answers/schemas";
import { deliveryBriefSchema } from "@/features/deliveries";
import { partialText } from "@/lib/masked";

/**
 * What someone is attending as, which picks the ticket and certificate
 * variant they are issued. Mirrors the backend's RegistrationRole.
 */
export const REGISTRATION_ROLES = ["attendee", "speaker", "staff"] as const;
export type RegistrationRole = (typeof REGISTRATION_ROLES)[number];

export const registrationSchema = z.object({
  // A UUID, not an integer — the attendance endpoint takes it as a path param.
  id: z.string(),
  /** Masked for door staff ("•••• 4321"), like the email and phone (lib/masked). */
  ticket_id: partialText.optional(),
  event_id: z.coerce.number().nullish(),
  full_name: z.string().nullish(),
  name: z.string().nullish(),
  email: partialText.optional(),
  phone: partialText.optional(),
  /** Set by the provider's bounce notice; later sends skip the address until it is corrected. */
  email_bounced_at: z.string().nullish(),
  email_bounce_reason: z.string().nullish(),
  /** The admission number the ticket prints beside the scan code. */
  admission_no: z.string().nullish(),
  /** The ticket type it was bought as (docs/TICKETING.md); null on an event with one type. */
  ticket_type_name: z.string().nullish().catch(null),
  institution: z.string().nullish(),
  // Left out for door staff.
  actual_amount: z.number().nullish().catch(null),
  paid_amount: z.number().nullish().catch(null),
  is_paid: z.boolean().default(false),
  is_attended: z.boolean().default(false),
  /** When they came in. The detail has it; on the list it is a backend ask (F2.3 "In · 10:09"). */
  attended_on: z.string().nullish(),
  is_won: z.boolean().default(false),
  /*
   * Defaulted rather than required: every row has one server-side, but a
   * cached response from before the field existed must still parse.
   */
  role: z.enum(REGISTRATION_ROLES).default("attendee"),
  created_at: z.string().nullish(),
  // The ticket's own state: whether it was taken back, and what was sent for it.
  ticket_revoked_at: z.string().nullish(),
  ticket_deliveries: z.array(deliveryBriefSchema).default([]),
  /**
   * The questions they must answer and haven't (blank, or a choice that is
   * no longer an option), by key in form order (missing-answers contract
   * §1.4). [] when none, and from a server without it.
   */
  missing_answers: missingKeysSchema,
  user: z
    .object({
      id: z.coerce.number().nullish(),
      full_name: z.string().nullish(),
      username: z.string().nullish(),
      email: z.string().nullish(),
    })
    .passthrough()
    .nullish(),
});

export const registrationPageSchema = paginatedSchema(registrationSchema);

/** One guest in full: the record, and everything that was sent to them. */
export const registrationDetailSchema = registrationSchema.extend({
  additional_details: z.record(z.unknown()).nullish(),
  certificate_issued_at: z.string().nullish(),
  certificate_revoked_at: z.string().nullish(),
  certificate_deliveries: z.array(deliveryBriefSchema).default([]),
  updated_at: z.string().nullish(),
  /** As on a list row, when the detail carries it; null when it doesn't (the row's own list says). */
  missing_answers: z.array(z.string()).nullish().catch(null),
});
export type RegistrationDetail = z.infer<typeof registrationDetailSchema>;

export const importLogSchema = z.object({
  id: z.string(),
  task_name: z.string(),
  status: z.string(),
  created_at: z.string(),
  imported: z.number().default(0),
  failed: z.number().default(0),
  issues: z.array(z.string()).default([]),
});
export type ImportLog = z.infer<typeof importLogSchema>;

/**
 * A question on the event's registration form, as the event carries it. A
 * conditional one comes with its `show_if` and, since old apps are sent
 * `required: false` for it, the club's setting in `required_when_shown`
 * (conditional-questions contract §5; read with requiredWhenShown).
 */
export const eventFieldSchema = z
  .object({
    key: z.string(),
    label: z.string().nullish(),
    field_type: z.string().nullish(),
    options: z.array(z.string()).nullish(),
    required: z.boolean().nullish(),
    show_if: z.object({ key: z.string(), any_of: z.array(z.string()) }).nullish().catch(null),
    required_when_shown: z.boolean().nullish(),
  })
  .passthrough();
export type EventField = z.infer<typeof eventFieldSchema>;

/** One day's requests: the day (YYYY-MM-DD, India) and how many asked. */
export interface RequestDay {
  date: string;
  count: number;
}

function requestsByDay(raw: unknown): RequestDay[] {
  const rows: unknown[] = Array.isArray(raw)
    ? raw
    : raw && typeof raw === "object"
      ? Object.entries(raw as Record<string, unknown>).map(([date, count]) => ({ date, count }))
      : [];
  return rows
    .flatMap((r) => {
      if (!r || typeof r !== "object") return [];
      const o = r as Record<string, unknown>;
      const date = o.date ?? o.day ?? o.time;
      const count = Number(o.count ?? o.value ?? o.requests ?? 0);
      return typeof date === "string" && date && Number.isFinite(count) ? [{ date, count: Math.max(0, Math.trunc(count)) }] : [];
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

export const eventAnalyticsSchema = z
  .object({
    total_registrations: z.number().default(0),
    total_revenue: z.number().default(0),
    attendance_rate: z.number().default(0),
    conversion_rate: z.number().default(0),
    /*
     * Declared properly rather than left as `unknown`. All of this is
     * computed per event and was displayed nowhere -- a club running a paid
     * event could not see what it earned, whether anyone turned up, or which
     * colleges they came from beyond a bare count.
     */
    payment_status: z
      .object({ paid: z.number().default(0), unpaid: z.number().default(0) })
      .nullish(),
    attendance_status: z
      .object({ attended: z.number().default(0), absent: z.number().default(0) })
      .nullish(),
    top_institutions: z
      .array(z.object({ name: z.string(), value: z.number() }))
      .default([]),
    /*
     * These two were not in the schema at all and survived only because it is
     * `.passthrough()`. The backend has been computing when people register
     * through the day, and when they checked in, and nothing ever read it.
     */
    registration_time: z
      .object({
        morning: z.number().default(0),
        afternoon: z.number().default(0),
        evening: z.number().default(0),
        night: z.number().default(0),
      })
      .nullish(),
    attendance_over_time: z
      .array(z.object({ time: z.string(), count: z.number() }))
      .default([]),
    /*
     * Distinct institutions across every registration. `top_institutions` is
     * sliced to the five largest server-side, so its length is not this
     * number -- an event with fifty colleges would read 5.
     */
    total_institutions: z.number().default(0),
    /*
     * Confirm each registration. Everyone who asked (null: an older server),
     * requests per page view (a ratio), and the requests by the day people
     * asked, read leniently: [{date, count}] (or day/value), or {date: count}.
     */
    requests_total: z.number().nullish().catch(null).transform((v) => (v === null || v === undefined ? null : Math.max(0, Math.trunc(v)))),
    requests_per_view: z.number().nullish().catch(null).transform((v) => (v === null || v === undefined || !Number.isFinite(v) ? null : Math.max(0, v))),
    requests_by_day: z.unknown().transform(requestsByDay),
  })
  .passthrough();

export type Registration = z.infer<typeof registrationSchema>;
export type EventAnalytics = z.infer<typeof eventAnalyticsSchema>;

/** The guest list's orders (GET …/list `sort` + `order`); "" is the server's own, names A to Z. */
export const GUEST_SORTS = [
  { value: "", label: "Name A–Z" },
  { value: "name:desc", label: "Name Z–A" },
  { value: "email:asc", label: "Email A–Z" },
  { value: "registered:desc", label: "Newest registered" },
  { value: "registered:asc", label: "Oldest registered" },
  { value: "checked_in:desc", label: "Latest check-ins" },
] as const;

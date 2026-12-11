import { paginatedSchema } from "@moa/api";
import { pictureSchema } from "@moa/app-kit";
import { z } from "zod";

/** GET /admin/audit-log — who did what. */
export const auditEntrySchema = z.object({
  id: z.coerce.number(),
  action: z.string(),
  entity_type: z.string().nullish(),
  entity_id: z.string().nullish(),
  summary: z.string().nullish(),
  details: z.record(z.unknown()).nullish(),
  ip_address: z.string().nullish(),
  created_at: z.string(),
  /* Proposed (batch 19), S2's Record column: "Payment · Arjun Nair", "Topic · AI & ML". */
  entity_label: z.string().nullish().catch(null),
  actor: z
    .object({
      id: z.coerce.number().nullish(),
      full_name: z.string().nullish(),
      email: z.string().nullish(),
      /** Their picture, already resolved by the API: a photo, else the avatar they picked. */
      avatar: pictureSchema,
    })
    .nullish(),
});

export const auditPageSchema = paginatedSchema(auditEntrySchema).extend({
  /**
   * The search the API applied (its words, one space apart), or null for
   * none. Absent from an API from before the log could be searched: that
   * is how the page knows not to offer a search box it would ignore.
   */
  search: z.string().nullish(),
  /* Proposed (batch 19), S2 "Today · 42 changes": changes per India day over the filters, newest first. */
  days: z.array(z.object({ date: z.string(), count: z.number() })).nullish().catch(null),
});

/** GET /admin/notifications — one row per send, not per recipient. */
export const sentNotificationSchema = z.object({
  title: z.string().nullish(),
  description: z.string().nullish(),
  event_id: z.coerce.number().nullish(),
  event_name: z.string().nullish(),
  club_name: z.string().nullish(),
  sent_count: z.number().default(0),
  read_count: z.number().default(0),
  created_at: z.string().nullish(),
  /* Backend batch 4 E (null from an older server). */
  club_id: z.coerce.number().nullish().catch(null),
  opened_pct: z.coerce.number().nullish().catch(null),
  big: z.boolean().nullish().catch(null),
  /** Open reports on the club or its posts, now. */
  reported: z.coerce.number().nullish().catch(null),
  /** Used its plan's announcements this month. */
  at_limit: z.boolean().nullish().catch(null),
});

/** Proposed (batch 23, optional; CA1's KPIs over the whole range, not the page). */
export const sentSummarySchema = z.object({
  clubs: z.coerce.number().nullish().catch(null),
  reached: z.coerce.number().nullish().catch(null),
  reached_change_pct: z.coerce.number().nullish().catch(null),
  opened_median_pct: z.coerce.number().nullish().catch(null),
  clubs_at_limit: z.coerce.number().nullish().catch(null),
  limit_per_day: z.coerce.number().nullish().catch(null),
});

export const sentNotificationPageSchema = paginatedSchema(sentNotificationSchema).extend({ summary: sentSummarySchema.nullish().catch(null) });

export type AuditEntry = z.infer<typeof auditEntrySchema>;
export type SentNotification = z.infer<typeof sentNotificationSchema>;

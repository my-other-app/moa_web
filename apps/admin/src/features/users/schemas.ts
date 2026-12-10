import { paginatedSchema } from "@moa/api";
import { imageFieldSchema, pictureSchema, profilePicturesSchema } from "@moa/app-kit";
import { z } from "zod";

/**
 * Runtime shape of an admin user row.
 *
 * Written by hand rather than taken from the generated types because the
 * backend publishes these fields as `anyOf: [string, {}]` (see
 * @moa/api's zod-helpers for why), which generates as `unknown`. Validating
 * here gives the table real types and fails loudly if the shape changes.
 */
export const adminUserSchema = z.object({
  /* B1's person picker: "8 events" (proposed on the list rows; absent → the email alone). */
  events_attended: z.number().nullish(),
  id: z.coerce.number(),
  full_name: z.string().nullish(),
  email: z.string().nullish(),
  phone: z.string().nullish(),
  username: z.string(),
  user_type: z.string(),
  provider: z.string().nullish(),
  created_at: z.string().nullish(),
  updated_at: z.string().nullish(),
  /* Suspension state, on the row rather than only in the detail drawer: the
     v2 table badges it and the "Suspended" saved view filters on it. */
  is_active: z.boolean().default(true),
  /* Null for anyone who is not an admin, on both the list and the detail.
     The column is NOT NULL and defaults to `owner`, so the backend nulls it
     per row -- read raw, every signup looks like a platform owner. */
  admin_role: z.string().nullish(),
  /* The person's pictures: the photo they uploaded and the avatar they
     picked. The API has always sent them on every row; this schema used to
     strip them, so the list could only ever draw initials. */
  profile: profilePicturesSchema,
});

export const adminUserPageSchema = paginatedSchema(adminUserSchema);

export type AdminUser = z.infer<typeof adminUserSchema>;
export type AdminUserPage = z.infer<typeof adminUserPageSchema>;

/** Aggregates from GET /user/admin/{id}. Counted in SQL, so cheap. */
export const adminUserStatsSchema = z.object({
  clubs_following: z.number().default(0),
  events_registered: z.number().default(0),
  events_attended: z.number().default(0),
  events_won: z.number().default(0),
  badges_earned: z.number().default(0),
  total_paid: z.number().default(0),
  /* P1 data, backend batch 9 item 6 (PARITY §4.1); optional, null until deployed. */
  events_upcoming: z.number().nullish().catch(null),
  events_past: z.number().nullish().catch(null),
  /** Came to, of the events that have ended ("73% of past events" = this / events_past). */
  events_past_attended: z.number().nullish().catch(null),
  payments_count: z.number().nullish().catch(null),
  payments_refunded: z.number().nullish().catch(null),
  latest_follow: z.object({ club_id: z.number().nullish(), name: z.string().nullish(), at: z.string().nullish() }).nullish().catch(null),
});

export const adminUserDetailSchema = adminUserSchema.extend({
  stats: adminUserStatsSchema,
  /* `is_active` and `admin_role` come from the base row -- both endpoints
     report them the same way, so restating them here would be a second
     source of truth for the same field. */
  suspended_reason: z.string().nullish(),
  profile: z
    .object({
      id: z.coerce.number().nullish(),
      full_name: z.string().nullish(),
      whatsapp: z.string().nullish(),
      // A picture that does not parse is no picture, not a page that fails.
      profile_pic: pictureSchema,
      avatar: z
        .object({ id: z.coerce.number(), name: z.string(), image: pictureSchema })
        .passthrough()
        .nullish()
        .catch(null),
      org: z
        .object({ id: z.coerce.number(), name: z.string() })
        .passthrough()
        .nullish(),
    })
    .passthrough()
    .nullish(),
  interests: z
    .array(
      z
        .object({ id: z.coerce.number(), name: z.string() })
        .passthrough()
    )
    .nullish(),
});

/** A club the user follows, as GET /user/admin/{id}/clubs returns it. */
export const userClubSchema = z.object({
  id: z.coerce.number(),
  name: z.string(),
  slug: z.string().nullish(),
  logo: imageFieldSchema,
  location_name: z.string().nullish(),
  followers_count: z.number().default(0),
  is_following: z.boolean().default(false),
});

/** One registration, as GET /user/admin/{id}/events returns it. */
export const userEventSchema = z.object({
  ticket_id: z.string(),
  full_name: z.string().nullish(),
  email: z.string().nullish(),
  phone: z.string().nullish(),
  is_paid: z.boolean().default(false),
  actual_amount: z.number().nullish(),
  paid_amount: z.number().nullish(),
  /* P1 data, backend batch 9 item 6: checked in, refunded in full (optional, waits on deploy). */
  is_attended: z.boolean().nullish().catch(null),
  is_refunded: z.boolean().nullish().catch(null),
  event: z.object({
    id: z.coerce.number(),
    name: z.string(),
    slug: z.string().nullish(),
    poster: imageFieldSchema,
    event_datetime: z.string().nullish(),
    location_name: z.string().nullish(),
    /** Batch 9 item 6 (waits on deploy). */
    status: z.string().nullish().catch(null),
    is_online: z.boolean().default(false),
    has_prize: z.boolean().default(false),
    club: z.object({ id: z.coerce.number(), name: z.string() }).passthrough().nullish(),
    category: z.object({ id: z.coerce.number(), name: z.string() }).passthrough().nullish(),
  }).passthrough(),
});

/** GET /badges/user/{id}. */
export const userBadgesSchema = z.object({
  user_id: z.coerce.number(),
  badges: z
    .array(
      z.object({
        id: z.coerce.number(),
        name: z.string().nullish(),
        description: z.string().nullish(),
        emoji: z.string().nullish(),
        slug: z.string().nullish(),
        awarded_at: z.string().nullish(),
      }).passthrough()
    )
    .default([]),
});

export const userClubPageSchema = paginatedSchema(userClubSchema);
export const userEventPageSchema = paginatedSchema(userEventSchema);

export type AdminUserDetail = z.infer<typeof adminUserDetailSchema>;
export type UserClub = z.infer<typeof userClubSchema>;
export type UserEvent = z.infer<typeof userEventSchema>;
export type UserBadges = z.infer<typeof userBadgesSchema>;

/** The capability tiers the backend enforces. */
export const ADMIN_ROLES = [
  { value: "viewer", label: "Viewer", hint: "Read everything, change nothing" },
  { value: "support", label: "Support", hint: "Approve, suspend, award, announce" },
  { value: "owner", label: "Owner", hint: "Everything, including refunds and deletion" },
] as const;

/** PUT /user/admin/{id} — a genuine partial update; omitted fields are kept. */
export const userEditSchema = z.object({
  full_name: z.string().trim().min(2, "Name is required").max(100),
  email: z.string().trim().email("Enter a valid email"),
  phone: z.string().trim().max(20).optional(),
});

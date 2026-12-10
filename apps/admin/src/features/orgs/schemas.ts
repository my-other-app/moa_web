import { z } from "zod";

import { imageFieldSchema } from "@moa/app-kit";

export const orgSchema = z.object({
  id: z.coerce.number(),
  name: z.string(),
  type: z.string().nullish(),
  address: z.string().nullish(),
  phone: z.string().nullish(),
  email: z.string().nullish(),
  website: z.string().nullish(),
  /* Batch 8 item 9 (waits on deploy): "CET", "Kollam"; null on an older server. */
  short_name: z.string().nullish(),
  city: z.string().nullish(),
  /* Proposed (batch 19), OR2: "Kochi, Kerala", "on MyOtherApp since Jan 2025", "Added by Nikhil Varma · 4 Jan 2025". */
  region: z.string().nullish().catch(null),
  created_at: z.string().nullish().catch(null),
  created_by_name: z.string().nullish().catch(null),
  logo: imageFieldSchema,
  is_blocked: z.boolean().default(false),
});

/**
 * /orgs/list is unpaginated today but may gain an envelope later, so accept
 * both shapes and normalise to an array. One tolerant parse here is cheaper
 * than a breaking change rippling through the page.
 */
export const orgListSchema = z
  .union([z.array(orgSchema), z.object({ items: z.array(orgSchema) })])
  .transform((value) => (Array.isArray(value) ? value : value.items));

export type Org = z.infer<typeof orgSchema>;

/** The backend's OrgTypes enum, in full. */
export const ORG_TYPES = [
  "school",
  "university",
  "college",
  "company",
  "ngo",
  "community",
  "other",
] as const;

export const orgTypeSchema = z.enum(ORG_TYPES);

/** GET /orgs/admin/{id}/analytics. */
export const orgAnalyticsSchema = z.object({
  total_clubs: z.number().default(0),
  total_events: z.number().default(0),
  total_followers: z.number().default(0),
  /* D16 (backend batch 6; undefined on an older server, so the tile stays away rather than read 0). */
  students: z.coerce.number().nullish().catch(null),
  students_with_college_email: z.coerce.number().nullish().catch(null),
  college_domain: z.string().nullish().catch(null),
  /* Proposed (batch 19), OR2 captions: "2 paying", "11 this term". */
  paying_clubs: z.coerce.number().nullish().catch(null),
  events_this_term: z.coerce.number().nullish().catch(null),
});

/**
 * Create and edit. PUT /orgs/update/{id} applies only the fields it receives
 * (`if value is not None`), so unlike clubs and events this is a genuine
 * partial update and omitting a field leaves it alone.
 */
export const orgFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Name needs at least 3 characters")
    .max(100, "Name can be at most 100 characters"),
  type: orgTypeSchema,
  address: z.string().trim().max(200).optional(),
  phone: z.string().trim().max(20).optional(),
  email: z.string().trim().email("Enter a valid email").or(z.literal("")).optional(),
  website: z.string().trim().max(100).optional(),
  short_name: z.string().trim().max(30, "At most 30 characters").optional(),
  city: z.string().trim().max(80, "At most 80 characters").optional(),
});

export type OrgFormInput = z.infer<typeof orgFormSchema>;

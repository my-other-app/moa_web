import { z } from "zod";

import { imageFieldSchema } from "@moa/app-kit";

export const avatarSchema = z.object({
  id: z.coerce.number(),
  name: z.string(),
  image: imageFieldSchema,
  /* Proposed (batch 23, G16; optional, absent on today's server): hidden from new picks but kept for
     people already using it, how many people use it, when it was added, its place in the order. */
  hidden: z.boolean().nullish().catch(null),
  users_count: z.coerce.number().nullish().catch(null),
  created_at: z.string().nullish().catch(null),
  sort_order: z.coerce.number().nullish().catch(null),
});

export const avatarListSchema = z
  .union([z.array(avatarSchema), z.object({ items: z.array(avatarSchema) })])
  .transform((value) => (Array.isArray(value) ? value : value.items));

/** The admin catalogue (AV1): the list plus the proposed totals when the server wraps it in `{ items, … }`. */
export const avatarCatalogueSchema = z
  .union([
    z.array(avatarSchema),
    z.object({
      items: z.array(avatarSchema),
      people_using: z.coerce.number().nullish().catch(null),
      profiles_total: z.coerce.number().nullish().catch(null),
    }),
  ])
  .transform((v) => (Array.isArray(v) ? { items: v, people_using: null, profiles_total: null } : { items: v.items, people_using: v.people_using ?? null, profiles_total: v.profiles_total ?? null }));

export type AppAvatar = z.infer<typeof avatarSchema>;
export type AvatarCatalogue = z.infer<typeof avatarCatalogueSchema>;

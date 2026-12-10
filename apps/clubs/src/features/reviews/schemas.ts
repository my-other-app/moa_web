import { z } from "zod";

/**
 * Attendee reviews for one event.
 *
 * The endpoint hand-serialises its rows and returns a pagination envelope with
 * `total` and `next` both null, so neither can be relied on: how many more
 * there are is inferred from whether a full page came back.
 */
export const reviewSchema = z.object({
  id: z.string(),
  rating: z.number(),
  review: z.string().nullish(),
  created_at: z.string().nullish(),
  /**
   * Ratings are anonymous to clubs (BATCH8 item 5, waits on deploy): the
   * server sends `user: null` and a "Meera N." `name` only when the guest
   * ticked show-my-name (`name_shown`). Who rated is never read here, even
   * from an older server that still sends `user`.
   */
  name: z.string().nullish().catch(null),
  name_shown: z.boolean().catch(false),
});

/** The rater's shared name, else "A guest". */
export function reviewerName(r: Pick<Review, "name" | "name_shown">): string {
  return r.name_shown && r.name?.trim() ? r.name.trim() : "A guest";
}

export const reviewPageSchema = z.object({
  items: z.array(reviewSchema).default([]),
  limit: z.number().nullish(),
  offset: z.number().nullish(),
  total: z.number().nullish(),
});

export type Review = z.infer<typeof reviewSchema>;
export type ReviewPage = z.infer<typeof reviewPageSchema>;

/** Counts per whole star, 5 down to 1. */
export function ratingDistribution(reviews: readonly Review[]): number[] {
  const buckets = [0, 0, 0, 0, 0];
  for (const review of reviews) {
    // Round rather than floor: a 4.5 belongs with the 5s, and flooring would
    // also push a stray 0 out of the array entirely.
    const star = Math.min(5, Math.max(1, Math.round(review.rating)));
    buckets[5 - star] = (buckets[5 - star] ?? 0) + 1;
  }
  return buckets;
}

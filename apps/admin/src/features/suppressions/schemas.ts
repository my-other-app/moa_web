import { z } from "zod";

export const SUPPRESSION_REASONS = ["bounce", "complaint"] as const;

export const suppressionSchema = z.object({
  email: z.string(),
  reason: z.string(),
  detail: z.string().nullish(),
  /* D31 (backend batch 6): the mail provider's own words; absent on an older server. */
  provider_message: z.string().nullish().catch(null),
  created_at: z.string().nullish(),
});
export type Suppression = z.infer<typeof suppressionSchema>;

export const suppressionPageSchema = z.object({
  items: z.array(suppressionSchema),
  total: z.number().catch(0),
  offset: z.number().catch(0),
  limit: z.number().catch(50),
  counts: z.object({ bounce: z.number().catch(0), complaint: z.number().catch(0), last_30_days: z.number().catch(0) }).catch({ bounce: 0, complaint: 0, last_30_days: 0 }),
});
export type SuppressionPage = z.infer<typeof suppressionPageSchema>;

export function reasonWords(reason: string): string {
  if (reason === "bounce") return "Bounced";
  if (reason === "complaint") return "Marked as spam";
  if (reason === "domain") return "Blocked domain";
  return reason;
}

/**
 * BA1's "What the provider said" (D31): the provider's message (batch 6),
 * else the stored detail (an older server; for a blocked domain the detail
 * is the domain itself).
 */
export function providerWords(s: Pick<Suppression, "reason" | "detail" | "provider_message">): string {
  if (s.provider_message) return s.provider_message;
  if (s.reason === "domain") return s.detail ? `The whole domain ${s.detail} is blocked` : "The whole domain is blocked";
  return s.detail || "—";
}

import { z } from "zod";

import { deliveryBriefSchema } from "@/features/deliveries";

export const CERTIFICATE_AUDIENCES = [
  { value: "checked_in", label: "Everyone who checked in", note: "The usual rule — a certificate says they were there." },
  { value: "everyone", label: "Everyone registered", note: "Including no-shows. For online events or courses." },
  { value: "roles", label: "Certain roles", note: "Speakers, volunteers or attendees only." },
] as const;
export type CertificateAudience = (typeof CERTIFICATE_AUDIENCES)[number]["value"];

export const issuePreviewSchema = z.object({
  eligible: z.number(),
  already_issued: z.number(),
  to_issue: z.number(),
  outdated: z.number(),
});
export type IssuePreview = z.infer<typeof issuePreviewSchema>;

export const issueResponseSchema = z.object({
  issued: z.number(),
  refreshed: z.number(),
  already_issued: z.number(),
});

/** How many issued certificates took the current design, and the design each role's now keep (an id, or "custom"). */
export const applyDesignResponseSchema = z.object({
  updated: z.number(),
  designs: z.record(z.string()).default({}),
});

export const certificateRowSchema = z.object({
  registration_id: z.string(),
  ticket_id: z.string(),
  number: z.string(),
  name: z.string(),
  email: z.string().nullish(),
  role: z.string(),
  /** The guest's ticket type (F9.4; backend ask s12, optional). */
  ticket_type: z.string().nullish(),
  status: z.enum(["issued", "revoked"]),
  issued_at: z.string().nullish(),
  revoked_at: z.string().nullish(),
  design_version: z.number().default(0),
  deliveries: z.array(deliveryBriefSchema).default([]),
});
export type CertificateRow = z.infer<typeof certificateRowSchema>;

export const certificatePageSchema = z.object({
  items: z.array(certificateRowSchema),
  total: z.number(),
  page: z.number(),
  page_size: z.number(),
});

export const certificateStateSchema = z.object({
  registration_id: z.string(),
  number: z.string(),
  revoked_at: z.string().nullish(),
});

/** Batch 12 (F9.3): the event's certificate design drawn for a sample guest, and how long issuing takes. */
export const samplePreviewSchema = z.object({
  image_url: z.string(),
  made_at: z.string(),
  design_version: z.number(),
  serial: z.string().catch(""),
  sample_name: z.string().catch(""),
  guests: z.number().catch(0),
  guests_basis: z.string().catch(""),
  estimate: z.object({ minutes: z.number().catch(0), per_minute: z.number().catch(0), text: z.string().catch("") }).nullish().catch(null),
});
export type SamplePreview = z.infer<typeof samplePreviewSchema>;

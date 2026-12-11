import { z } from "zod";

export const DELIVERY_STATUSES = ["pending", "sent", "failed", "skipped"] as const;
export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

export const DELIVERY_OUTCOMES = ["delivered", "read", "undelivered", "bounced", "complained"] as const;
export type DeliveryOutcome = (typeof DELIVERY_OUTCOMES)[number];

/**
 * Which number a WhatsApp send went from: "club" (the club's own) or
 * "platform" (MyOtherApp's) -- and, from MyOtherApp's when the club wanted its
 * own, why (`fallback_reason`, with Meta's code or ours). Newer servers only:
 * an older one leaves them out, and nothing is shown.
 */
const via = {
  via: z.enum(["club", "platform"]).nullish().catch(null),
  fallback_code: z.string().nullish().catch(null),
  fallback_reason: z.string().nullish().catch(null),
};

/** One channel's state for one guest, as the attendee list carries it. */
export const deliveryBriefSchema = z.object({
  channel: z.string(),
  status: z.enum(DELIVERY_STATUSES),
  error: z.string().nullish(),
  outcome: z.enum(DELIVERY_OUTCOMES).nullish(),
  reason: z.string().nullish(),
  attempts: z.number().default(0),
  sent_at: z.string().nullish(),
  ...via,
});
export type DeliveryBrief = z.infer<typeof deliveryBriefSchema>;

export const sendResponseSchema = z.object({
  queued: z.number(),
  already_sent: z.number(),
  revoked: z.number(),
  channels: z.array(z.string()),
});
export type SendResponse = z.infer<typeof sendResponseSchema>;

const channelModeSchema = z.enum(["email", "whatsapp", "both"]).catch("both");

/** GET/PUT .../delivery-channels: each automatic send's channels, and whether WhatsApp can send at all. */
export const deliveryChannelsStateSchema = z.object({
  ticket: channelModeSchema,
  reminder: channelModeSchema,
  certificate: channelModeSchema,
  whatsapp_available: z.boolean(),
  whatsapp_note: z.string().nullish(),
});
export type DeliveryChannelsState = z.infer<typeof deliveryChannelsStateSchema>;

export const ticketStateSchema = z.object({
  registration_id: z.string(),
  ticket_id: z.string(),
  revoked_at: z.string().nullish(),
});

export const providerSchema = z.object({ channel: z.string(), name: z.string(), configured: z.boolean(), note: z.string() });

export const deliverySummarySchema = z.object({
  kind: z.string(),
  registrations: z.number(),
  revoked: z.number(),
  /** Which channels have a provider behind them; one without sends nothing and says so. */
  providers: z.array(providerSchema).default([]),
  channels: z.array(
    z.object({
      channel: z.string(),
      sent: z.number(),
      failed: z.number(),
      skipped: z.number(),
      pending: z.number(),
      unsent: z.number(),
    })
  ),
});
export type DeliverySummary = z.infer<typeof deliverySummarySchema>;

export const certificateSummarySchema = z.object({
  issued: z.number(),
  revoked: z.number(),
  attended: z.number(),
  registrations: z.number(),
  outdated: z.number(),
  /** Issued with another design than their role's now: what applying the current design would change (doc-designs contract §6). */
  other_design: z.number().default(0),
  design_version: z.number(),
  channels: deliverySummarySchema.shape.channels,
});
export type CertificateSummary = z.infer<typeof certificateSummarySchema>;

export const deliveryLogRowSchema = z.object({
  id: z.string(),
  registration_id: z.string(),
  ticket_id: z.string(),
  name: z.string(),
  address: z.string().nullish(),
  kind: z.string(),
  /** A message's subject; nothing for a ticket or certificate. */
  what: z.string().nullish(),
  channel: z.string(),
  status: z.enum(DELIVERY_STATUSES),
  outcome: z.enum(DELIVERY_OUTCOMES).nullish(),
  reason: z.string().nullish(),
  attempts: z.number().default(0),
  sent_at: z.string().nullish(),
  outcome_at: z.string().nullish(),
  /** Backend ask (F4.5): the guest read it in the app anyway ("Leave it — they read it in the app"). */
  read_in_app: z.boolean().nullish().catch(null),
  ...via,
});
export type DeliveryLogRow = z.infer<typeof deliveryLogRowSchema>;

/**
 * "From your number", or "From MyOtherApp (fallback: <reason>)" when the club
 * wanted its own and it went from MyOtherApp's; plain "From MyOtherApp" when
 * that was the club's choice. Null when the server doesn't say (an email, an
 * older server).
 */
export function viaText(d: { via?: "club" | "platform" | null; fallback_code?: string | null; fallback_reason?: string | null }): string | null {
  // An email sent in WhatsApp's place: the server's own words say why.
  if (d.fallback_code?.startsWith("EMAIL_")) return d.fallback_reason?.trim() || "Sent by email instead of WhatsApp";
  if (d.via === "club") return "From your number";
  if (d.via !== "platform") return null;
  const why = d.fallback_reason?.trim() || d.fallback_code?.trim();
  return why ? `From MyOtherApp (fallback: ${why})` : "From MyOtherApp";
}

export const deliveryLogSchema = z.object({
  items: z.array(deliveryLogRowSchema),
  total: z.number(),
  page: z.number(),
  page_size: z.number(),
  tally: z.object({
    sent: z.number(),
    delivered: z.number(),
    awaiting: z.number(),
    bounced: z.number(),
    complained: z.number(),
    failed: z.number(),
    skipped: z.number(),
    pending: z.number(),
  }),
});
export type DeliveryLog = z.infer<typeof deliveryLogSchema>;

/** What became of one send, in a word a person can act on. */
export const verdictOf = (d: { status: DeliveryStatus; outcome?: DeliveryOutcome | null }) => {
  switch (d.outcome) {
    case "delivered":
      return { label: "Delivered", tone: "success" } as const;
    case "read":
      return { label: "Read", tone: "success" } as const;
    case "bounced":
      return { label: "Bounced", tone: "destructive" } as const;
    case "complained":
      return { label: "Marked as spam", tone: "destructive" } as const;
    case "undelivered":
      return { label: "Not delivered", tone: "warning" } as const;
    default:
      break;
  }
  if (d.status === "failed") return { label: "Refused", tone: "destructive" } as const;
  if (d.status === "skipped") return { label: "Skipped", tone: "default" } as const;
  if (d.status === "pending") return { label: "Queued", tone: "info" } as const;
  // Handed to the provider and nothing heard since. Not the same as arrived.
  return { label: "Sent", tone: "info" } as const;
};

export type DeliveryTally = DeliveryLog["tally"];

export const EMPTY_TALLY: DeliveryTally = { sent: 0, delivered: 0, awaiting: 0, bounced: 0, complained: 0, failed: 0, skipped: 0, pending: 0 };

/** Several tallies as one: the event's, from its tickets, certificates and messages. */
export const addTallies = (...tallies: (DeliveryTally | undefined)[]): DeliveryTally =>
  tallies.reduce<DeliveryTally>((acc, t) => {
    if (!t) return acc;
    const out = { ...acc };
    for (const k of Object.keys(out) as (keyof DeliveryTally)[]) out[k] += t[k];
    return out;
  }, EMPTY_TALLY);

/**
 * What a tally says, in the words the pages use. "Sent" is handed to the
 * mail provider; whether it arrived is only known once the provider reports
 * back, so the rate is of the sends heard about, and nothing when none are.
 */
export function tallyFigures(t: DeliveryTally | undefined) {
  const x = t ?? EMPTY_TALLY;
  // Heard back and not delivered: bounced, marked as spam, or not delivered at all.
  const didntArrive = Math.max(0, x.sent - x.delivered - x.awaiting);
  const known = x.delivered + didntArrive;
  return {
    ...x,
    sends: x.sent + x.failed + x.skipped + x.pending,
    didntArrive,
    undelivered: Math.max(0, didntArrive - x.bounced - x.complained),
    notSent: x.failed + x.skipped,
    problems: didntArrive + x.failed + x.skipped,
    known,
    deliveryRate: known > 0 ? Math.round((100 * x.delivered) / known) : null,
  };
}
export type TallyFigures = ReturnType<typeof tallyFigures>;

/** A send somebody should look at: refused, skipped, or reported back as not arrived. */
export const isProblem = (d: { status: DeliveryStatus; outcome?: DeliveryOutcome | null }) =>
  d.status === "failed" || d.status === "skipped" || d.outcome === "bounced" || d.outcome === "complained" || d.outcome === "undelivered";

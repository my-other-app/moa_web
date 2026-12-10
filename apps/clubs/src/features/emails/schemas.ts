import { z } from "zod";

/**
 * The email contract, as the server speaks it (camelCase on the wire). A
 * design is a theme and an ordered list of blocks; a template wraps a design
 * with its subject, audience, attachments and timer.
 */
export const EMAIL_STAGES = ["INVITE", "PRE_EVENT", "REMINDER", "POST_EVENT", "CUSTOM"] as const;
export const JOURNEY_STAGES = ["INVITE", "PRE_EVENT", "REMINDER", "POST_EVENT"] as const;
/**
 * The emails of "Review registrations before sending tickets"
 * (features/requests): sent by the server as a registration under review
 * moves, never on a timer or by hand. Library templates only (one per club
 * and stage, no event copies), always on; the club edits their words
 * (review-wording-contract.md, sections 2 and 5).
 */
export const REQUEST_STAGES = [
  "REQUEST_RECEIVED",
  "REQUEST_APPROVED",
  "REQUEST_APPROVED_PAY",
  "REQUEST_DECLINED",
  "REQUEST_LAPSED",
  "REQUEST_UNANSWERED",
] as const;
/** The library's heading for them, and the token menu's group for their tokens. */
export const REVIEW_GROUP = "Registration review";
export const KNOWN_STAGES = [...EMAIL_STAGES, ...REQUEST_STAGES] as const;
export type EmailStage = (typeof KNOWN_STAGES)[number];

export const STAGE_META: Record<EmailStage, { label: string; note: string; when?: string }> = {
  INVITE: { label: "Invite", note: "The ticket email. Goes out with the ticket, once it is switched on here." },
  PRE_EVENT: { label: "Pre-event", note: "The day before: venue, what to bring." },
  REMINDER: { label: "Reminder", note: "As the doors open, to guests not yet inside." },
  POST_EVENT: { label: "Post-event", note: "After the close: thanks, the certificate, what is next." },
  CUSTOM: { label: "Custom", note: "Any other email, sent by hand or on a timer." },
  REQUEST_RECEIVED: {
    label: "Thanks for registering",
    note: "Thanks them, says you review every registration, and links to their registration and to cancel it.",
    when: "as soon as someone registers for an event that reviews registrations",
  },
  REQUEST_APPROVED: {
    label: "Confirmed · ticket",
    note: "Their ticket, with the QR code, and the ticket PDF attached.",
    when: "when you confirm a free ticket. It is the ticket email for confirmed people, with the ticket attached.",
  },
  REQUEST_APPROVED_PAY: {
    label: "Confirmed · pay for the ticket",
    note: "The amount, the link to pay and the pay-by time. The ticket is held for them until then.",
    when: "when you confirm a paid ticket: the pay link and the pay-by time",
  },
  REQUEST_DECLINED: {
    label: "Not confirmed",
    note: "Thanks them for their interest, with your note if you wrote one.",
    when: 'when you decline someone and leave "Email them" on, with your note if you wrote one',
  },
  REQUEST_LAPSED: {
    label: "Expired · not paid in time",
    note: "Says their registration expired, with a link to register again.",
    when: "when a confirmed paid ticket isn't paid in time",
  },
  REQUEST_UNANSWERED: {
    label: "Closed before review",
    note: "Says their registration is closed and nothing was charged.",
    when: "when the event ends, or is deleted, while someone is still under review: once to each",
  },
};

/**
 * A stage as the server names it, as one this build knows: the request
 * emails in either case; anything newer reads as a custom email, so the
 * pages that list them show it rather than failing to load.
 */
export function stageOf(value: string): EmailStage {
  const upper = value.toUpperCase();
  return (KNOWN_STAGES as readonly string[]).includes(upper) ? (upper as EmailStage) : "CUSTOM";
}
const stageSchema = z.string().transform(stageOf);

export const isRequestStage = (stage: string): boolean => (REQUEST_STAGES as readonly string[]).includes(stage.toUpperCase());

/** A stage's name for a sentence, whatever the server called it. */
export function stageLabel(stage: string): string {
  const known = (KNOWN_STAGES as readonly string[]).includes(stage.toUpperCase()) ? STAGE_META[stage.toUpperCase() as EmailStage] : null;
  return known?.label ?? stage.toLowerCase().replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
}

export const DEFAULT_FOOTER = "{{org_name}}{% if organiser_email %} · {{organiser_email}}{% endif %}";

/**
 * The tokens of the registration review emails (the contract's section 5.3):
 * each with the stages it may be used in. The server sends them in its
 * context with `stages`; an older one without them gets these.
 */
export const REQUEST_TOKENS: readonly (EmailToken & { stages: readonly string[] })[] = [
  {
    key: "status_url",
    group: REVIEW_GROUP,
    label: "Link to their registration",
    sample: "https://myotherapp.in/requests/…",
    stages: ["REQUEST_RECEIVED", "REQUEST_APPROVED_PAY", "REQUEST_DECLINED", "REQUEST_LAPSED", "REQUEST_UNANSWERED"],
  },
  {
    key: "cancel_url",
    group: REVIEW_GROUP,
    label: "Link to cancel their registration",
    sample: "https://myotherapp.in/requests/…?withdraw=1",
    stages: ["REQUEST_RECEIVED", "REQUEST_APPROVED_PAY"],
  },
  { key: "pay_url", group: REVIEW_GROUP, label: "Link to pay", sample: "https://myotherapp.in/claim/…", stages: ["REQUEST_APPROVED_PAY"] },
  { key: "pay_amount", group: REVIEW_GROUP, label: "Amount to pay", sample: "₹499", stages: ["REQUEST_APPROVED_PAY"] },
  { key: "pay_by", group: REVIEW_GROUP, label: "Pay by", sample: "3 Nov, 6:00 PM IST", stages: ["REQUEST_APPROVED_PAY"] },
  { key: "decline_note", group: REVIEW_GROUP, label: "Your note", sample: "We had many more registrations than seats this time.", stages: ["REQUEST_DECLINED"] },
  {
    key: "event_url",
    group: REVIEW_GROUP,
    label: "Event page link",
    sample: "https://myotherapp.in/events/…",
    stages: ["REQUEST_RECEIVED", "REQUEST_APPROVED_PAY", "REQUEST_DECLINED", "REQUEST_LAPSED", "REQUEST_UNANSWERED"],
  },
];
const REQUEST_TOKEN_STAGES = new Map(REQUEST_TOKENS.map((t) => [t.key, t.stages]));

/** The tokens an email knows beyond the ticket's (the client's check; the server holds request tokens to their stages). */
export const EMAIL_TOKEN_KEYS: ReadonlySet<string> = new Set([
  "ticket_url",
  // "Give your ticket back" (ticket-self-cancel-contract.md): free tickets, before the event starts.
  // Offered where the server's token list has it, beside ticket_url.
  "cancel_ticket_url",
  "certificate_url",
  "organiser_email",
  "event_start",
  "doors_in",
  ...REQUEST_TOKENS.map((t) => t.key),
]);

/** A stage as the token's `stages` may name it: "REQUEST_RECEIVED", "request_received" or "RECEIVED". */
const fullStage = (s: string) => {
  const upper = s.trim().toUpperCase();
  return upper.startsWith("REQUEST_") || (KNOWN_STAGES as readonly string[]).includes(upper) ? upper : `REQUEST_${upper}`;
};

/**
 * The tokens a template of this stage may use, for its token menus: every
 * token without `stages` (any stage), and the ones whose stages include it.
 * The request tokens go under "Registration review" whatever group the
 * server gave them; a request email whose server sent none of them (an
 * older context) gets the contract's.
 */
export function tokensForStage(tokens: readonly EmailToken[], stage: string): EmailToken[] {
  const here = stage.toUpperCase();
  const out: EmailToken[] = [];
  for (const t of tokens) {
    const stages = t.stages ?? REQUEST_TOKEN_STAGES.get(t.key) ?? null;
    if (stages && !stages.map(fullStage).includes(here)) continue;
    out.push(REQUEST_TOKEN_STAGES.has(t.key) ? { ...t, group: REVIEW_GROUP } : t);
  }
  if (isRequestStage(here)) {
    for (const t of REQUEST_TOKENS) {
      if (t.stages.includes(here) && !out.some((o) => o.key === t.key)) out.push({ key: t.key, group: t.group, label: t.label, sample: t.sample });
    }
  }
  return out;
}

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a 6-digit hex colour, like #1db9a0.");

export const emailThemeSchema = z.object({
  font: z.enum(["sans", "serif", "mono"]).default("sans"),
  background: hex.default("#F3F4F1"),
  surface: hex.default("#FFFFFF"),
  text: hex.default("#141614"),
  muted: hex.default("#6B716C"),
  /** "brand" follows the ticket design's accent; otherwise a hex colour. */
  accent: z.string().default("brand"),
  accentText: hex.default("#FFFFFF"),
  radius: z.number().int().min(0).max(32).default(12),
  logo: z.enum(["org_logo", "none"]).default("org_logo"),
  footer: z.string().max(1000).default(DEFAULT_FOOTER),
});
export type EmailTheme = z.infer<typeof emailThemeSchema>;

export const blockStyleSchema = z.object({
  align: z.enum(["left", "center", "right"]).default("left"),
  color: hex.nullish(),
  background: hex.nullish(),
  size: z.number().int().min(10).max(72).nullish(),
  weight: z.enum(["400", "600", "700"]).nullish(),
  paddingTop: z.number().int().min(0).max(120).default(0),
  paddingBottom: z.number().int().min(0).max(120).default(8),
  letterSpacing: z.number().min(-2).max(12).default(0),
});
export type BlockStyle = z.infer<typeof blockStyleSchema>;

const base = { id: z.string().min(1).max(40), style: blockStyleSchema.default({}) };
/**
 * The server's limit on a block's text (app/core/mail/schema.py, Text): the
 * editor holds a block to it. This build read text as at most 2,000, while
 * the server saved up to 4,000, so one long paragraph made its template, the
 * event's Emails tab and the club's library all fail to load.
 */
export const EMAIL_TEXT_MAX = 4000;
// Read without a length check: what the server saved is what it will send,
// and no limit this build believes in should blank the screens that show it.
const text = z.string();

export const detailsRowSchema = z.object({ label: z.string().max(60), value: text });
export type DetailsRow = z.infer<typeof detailsRowSchema>;

export const emailBlockSchema = z.discriminatedUnion("kind", [
  z.object({ ...base, kind: z.literal("heading"), text, level: z.union([z.literal(1), z.literal(2)]).default(1) }),
  z.object({ ...base, kind: z.literal("paragraph"), text }),
  z.object({
    ...base,
    kind: z.literal("button"),
    label: z.string().max(120),
    href: z.string().max(1000),
    variant: z.enum(["primary", "secondary"]).default("primary"),
  }),
  z.object({
    ...base,
    kind: z.literal("image"),
    source: z.enum(["upload", "org_logo", "event_icon", "qr"]).default("upload"),
    imageKey: z.string().max(300).nullish(),
    alt: z.string().max(200).default(""),
    width: z.number().int().min(10).max(100).default(100),
    href: z.string().max(1000).nullish(),
  }),
  z.object({ ...base, kind: z.literal("divider"), color: hex.nullish() }),
  z.object({ ...base, kind: z.literal("spacer"), height: z.number().int().min(4).max(160).default(24) }),
  z.object({ ...base, kind: z.literal("list"), items: z.array(text).min(1).max(30), ordered: z.boolean().default(false) }),
  z.object({ ...base, kind: z.literal("details"), rows: z.array(detailsRowSchema).min(1).max(12) }),
  z.object({
    ...base,
    kind: z.literal("ticket_card"),
    showQr: z.boolean().default(true),
    showVenue: z.boolean().default(true),
    eyebrow: text.default("{{ticket_type}}"),
    title: text.default("{{attendee_name}}"),
    rows: z.array(detailsRowSchema).max(10).default([]),
    note: text.default("Show this code at the door, on your phone or printed."),
  }),
]);
export type EmailBlock = z.infer<typeof emailBlockSchema>;
export type BlockKind = EmailBlock["kind"];

export const BLOCK_META: Record<BlockKind, { label: string; note: string; glyph: string }> = {
  heading: { label: "Heading", note: "A title line.", glyph: "H" },
  paragraph: { label: "Paragraph", note: "Text, with **bold**, _italic_ and [links](https://…).", glyph: "¶" },
  button: { label: "Button", note: "One clear action: open the ticket, find the venue.", glyph: "▭" },
  image: { label: "Image", note: "A picture you upload, the club's logo, the event poster or the guest's QR.", glyph: "▣" },
  divider: { label: "Divider", note: "A thin rule between sections.", glyph: "—" },
  spacer: { label: "Spacer", note: "Breathing room.", glyph: "↕" },
  list: { label: "List", note: "Bullets or numbers.", glyph: "≡" },
  details: { label: "Details", note: "Label and value rows: when, where, what to bring.", glyph: "☰" },
  ticket_card: { label: "Ticket card", note: "The guest's name, admission number and QR in a card.", glyph: "🎟" },
};
export const BLOCK_KINDS = Object.keys(BLOCK_META) as BlockKind[];

export const emailDesignSchema = z.object({
  theme: emailThemeSchema.default({}),
  blocks: z.array(emailBlockSchema).max(60).default([]),
});
export type EmailDesign = z.infer<typeof emailDesignSchema>;

export const emailAttachmentsSchema = z.object({
  ticketPdf: z.boolean().default(false),
  certificatePdf: z.boolean().default(false),
});
export type EmailAttachments = z.infer<typeof emailAttachmentsSchema>;

export const AUDIENCE_WHO = [
  { value: "ALL", label: "Everyone registered", note: "Every guest with a ticket." },
  { value: "CHECKED_IN", label: "Checked in", note: "Guests who came through the door." },
  { value: "NOT_CHECKED_IN", label: "Not yet inside", note: "Guests who have not checked in." },
] as const;
export const emailAudienceSchema = z.object({
  /** CONFIRMED and WAITING_FOR_REVIEW come with backend batch 3 (O19; not deployed yet). */
  who: z.enum(["ALL", "CHECKED_IN", "NOT_CHECKED_IN", "CONFIRMED", "WAITING_FOR_REVIEW"]).default("ALL"),
  roles: z.array(z.string()).max(10).default([]),
  /** Only these guests (a message to one person); left out, the audience above. */
  registrationIds: z.array(z.string()).max(500).optional(),
});
export type EmailAudience = z.infer<typeof emailAudienceSchema>;

export const TRIGGER_MODES = [
  { value: "MANUAL", label: "By hand", note: "Sent when you press Send." },
  { value: "ON_TICKETS", label: "With the ticket", note: "Goes out whenever a ticket is sent." },
  { value: "BEFORE_START", label: "Before the start", note: "A timer, counted back from the event's start." },
  { value: "AFTER_END", label: "After the end", note: "A timer, counted on from the event's end." },
] as const;
export const emailTriggerSchema = z.object({
  mode: z.enum(["MANUAL", "ON_TICKETS", "BEFORE_START", "AFTER_END"]).default("MANUAL"),
  minutes: z.number().int().min(1).max(60 * 24 * 30).nullish(),
});
export type EmailTrigger = z.infer<typeof emailTriggerSchema>;

export const emailTemplateFieldsSchema = z.object({
  name: z.string().min(1).max(80),
  subject: z.string().min(1).max(200),
  design: emailDesignSchema.default({}),
  attachments: emailAttachmentsSchema.default({}),
  audience: emailAudienceSchema.default({}),
  trigger: emailTriggerSchema.default({}),
  channels: z.array(z.literal("email")).default(["email"]),
  enabled: z.boolean().default(true),
});
export type EmailTemplateFields = z.infer<typeof emailTemplateFieldsSchema>;

export const emailTemplateSchema = emailTemplateFieldsSchema.extend({
  id: z.string(),
  clubId: z.number(),
  eventId: z.number().nullable(),
  stage: stageSchema,
  version: z.number(),
  sourceId: z.string().nullish(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type EmailTemplate = z.infer<typeof emailTemplateSchema>;

export const messageSchema = z.object({
  id: z.string(),
  kind: z.enum(["BROADCAST", "TEMPLATE", "TEST"]),
  templateId: z.string().nullable(),
  scheduled: z.boolean(),
  subject: z.string().nullable(),
  body: z.string().default(""),
  audience: z.string(),
  roles: z.array(z.string()).default([]),
  channels: z.array(z.string()).default([]),
  status: z.enum(["SENDING", "SENT"]),
  recipients: z.number(),
  sentCount: z.number(),
  failedCount: z.number(),
  skippedCount: z.number(),
  /** BATCH6 E4 (waits on deploy): delivered or read, and bounced or complained; null from a server before it. */
  deliveredCount: z.number().nullish().catch(null).transform((v) => v ?? null),
  bouncedCount: z.number().nullish().catch(null).transform((v) => v ?? null),
  createdAt: z.string(),
  createdByName: z.string().nullish(),
  /** Asked of the backend (F4.1, 10 Dec): the stage of the template it came from (INVITE, REQUEST_RECEIVED, CUSTOM…) and that template's trigger mode; null from a server without it. */
  stage: z.string().nullish().catch(null).transform((v) => v ?? null),
  triggerMode: z.string().nullish().catch(null).transform((v) => v ?? null),
});
export type Message = z.infer<typeof messageSchema>;

export const journeyStageSchema = z.object({
  stage: stageSchema,
  label: z.string(),
  description: z.string(),
  template: emailTemplateSchema,
  dueAt: z.string().nullish(),
  lastMessage: messageSchema.nullish(),
});
export type JourneyStage = z.infer<typeof journeyStageSchema>;

export const templatesSchema = z.object({
  journey: z.array(journeyStageSchema),
  custom: z.array(emailTemplateSchema),
});
export type Templates = z.infer<typeof templatesSchema>;

export const emailTokenSchema = z.object({
  key: z.string(),
  group: z.string(),
  label: z.string(),
  sample: z.string(),
  note: z.string().nullish(),
  /** The stages it may be used in (the registration review emails' tokens); absent: any stage. */
  stages: z.array(z.string()).nullish().catch(null),
});
export type EmailToken = z.infer<typeof emailTokenSchema>;

export const emailContextSchema = z.object({
  tokens: z.array(emailTokenSchema),
  sampleValues: z.record(z.string()),
  brandPrimary: z.string(),
  logoUrl: z.string().nullish(),
  eventIconUrl: z.string().nullish(),
});
export type EmailContext = z.infer<typeof emailContextSchema>;

export const previewResponseSchema = z.object({
  subject: z.string(),
  html: z.string(),
  text: z.string(),
  problems: z.array(z.string()).default([]),
});
export type EmailPreview = z.infer<typeof previewResponseSchema>;

export const testSendResponseSchema = z.object({ sent: z.boolean(), to: z.string(), subject: z.string() });
export const audienceCountSchema = z.object({ recipients: z.number(), withoutEmail: z.number() });

export const messagePageSchema = z.object({
  items: z.array(messageSchema),
  total: z.number(),
  page: z.number(),
  pageSize: z.number(),
  /** Asked of the backend (F4.1, 10 Dec): the event's totals over every message, not just this page; null from a server without it. */
  summary: z
    .object({ messages: z.number(), sends: z.number(), guests: z.number(), deliveredPct: z.number(), readPct: z.number().nullable(), failed: z.number() })
    .nullish()
    .catch(null)
    .transform((v) => v ?? null),
  /** BATCH17: the signed-in club's current India calendar month, the summary's keys plus month/startsAt/endsAt (F4.1 "This month"); null from a server without it. */
  thisMonth: z
    .object({ sends: z.number(), deliveredPct: z.number().nullable(), readPct: z.number().nullable(), failed: z.number(), month: z.string().nullish(), startsAt: z.string().nullish(), endsAt: z.string().nullish() })
    .nullish()
    .catch(null)
    .transform((v) => v ?? null),
});

/** BATCH17 `GET /events/{id}/messages/after` (F4.4): the after-event journey's sends, drafts and how guests answered. */
export const afterEventSchema = z.object({
  thankYou: z.object({ messageId: z.string(), sentAt: z.string(), recipients: z.number() }).nullish().transform((v) => v ?? null),
  checkedIn: z.number().default(0),
  drafts: z
    .array(z.object({ templateId: z.string(), name: z.string(), subject: z.string().nullish(), enabled: z.boolean().nullish(), triggerMode: z.string().nullish(), dueAt: z.string().nullish(), updatedAt: z.string().nullish() }))
    .default([]),
  draftsTotal: z.number().default(0),
  replies: z.number().default(0),
  recommend: z
    .object({ score: z.number(), wouldRecommendPct: z.number(), passivesPct: z.number().nullish(), detractorsPct: z.number().nullish(), answers: z.number() })
    .nullish()
    .transform((v) => v ?? null),
  unsubscribed: z.number().default(0),
  unsubscribedSince: z.string().nullish().transform((v) => v ?? null),
  unsubscribedBy: z.object({ whatsapp: z.number(), emailComplaints: z.number() }).nullish(),
});
export type AfterEvent = z.infer<typeof afterEventSchema>;

export const messageDeliverySchema = z.object({
  registrationId: z.string(),
  name: z.string(),
  email: z.string().nullable(),
  ticketId: z.string(),
  channel: z.string(),
  status: z.string(),
  error: z.string().nullish(),
  sentAt: z.string().nullish(),
});

export const messageDetailSchema = z.object({
  message: messageSchema,
  deliveries: z.array(messageDeliverySchema),
  total: z.number(),
  page: z.number(),
  pageSize: z.number(),
});

export const uploadedEmailImageSchema = z.object({
  key: z.string(),
  url: z.string(),
  width: z.number(),
  height: z.number(),
});

/** Where a template lives: on one event, or in the club's library. */
export type EmailScope = { kind: "event"; eventId: number } | { kind: "library" };

const FIELD_KEYS = ["name", "subject", "design", "attachments", "audience", "trigger", "channels", "enabled"] as const;

/** Just the editable part of a template, for a save. */
export const fieldsOf = (t: EmailTemplateFields): EmailTemplateFields =>
  Object.fromEntries(FIELD_KEYS.map((k) => [k, t[k]])) as unknown as EmailTemplateFields;

export const newId = (kind: BlockKind) => `${kind.slice(0, 2)}-${Math.random().toString(36).slice(2, 8)}`;

/** A block of the kind, with sensible words in it. */
export const newBlock = (kind: BlockKind): EmailBlock => {
  const id = newId(kind);
  switch (kind) {
    case "heading":
      return { kind, id, text: "A heading", level: 1, style: blockStyleSchema.parse({}) };
    case "paragraph":
      return { kind, id, text: "Hi {{first_name}}, ", style: blockStyleSchema.parse({}) };
    case "button":
      return { kind, id, label: "Open your ticket", href: "{{ticket_url}}", variant: "primary", style: blockStyleSchema.parse({ align: "center", paddingTop: 8, paddingBottom: 16 }) };
    case "image":
      return { kind, id, source: "upload", imageKey: null, alt: "", width: 100, href: null, style: blockStyleSchema.parse({ align: "center" }) };
    case "divider":
      return { kind, id, color: null, style: blockStyleSchema.parse({ paddingTop: 8, paddingBottom: 8 }) };
    case "spacer":
      return { kind, id, height: 24, style: blockStyleSchema.parse({ paddingTop: 0, paddingBottom: 0 }) };
    case "list":
      return { kind, id, items: ["First thing", "Second thing"], ordered: false, style: blockStyleSchema.parse({}) };
    case "details":
      return {
        kind,
        id,
        rows: [
          { label: "When", value: "{{event_start}}" },
          { label: "Where", value: "{{venue}}" },
        ],
        style: blockStyleSchema.parse({ paddingTop: 8, paddingBottom: 8 }),
      };
    case "ticket_card":
      return {
        kind,
        id,
        showQr: true,
        showVenue: true,
        eyebrow: "{{ticket_type}}",
        title: "{{attendee_name}}",
        rows: [],
        note: "Show this code at the door, on your phone or printed.",
        style: blockStyleSchema.parse({ paddingTop: 8, paddingBottom: 8 }),
      };
  }
};

/** A blank custom email a club can start typing into. */
export const blankTemplate = (): EmailTemplateFields =>
  emailTemplateFieldsSchema.parse({
    name: "New email",
    subject: "A note about {{event_name}}",
    design: {
      blocks: [
        { ...newBlock("heading"), text: "Hello {{first_name}}" },
        { ...newBlock("paragraph"), text: "Write your message here." },
      ],
    },
  });

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** "2 days before the start", "with the ticket", "by hand". */
export const triggerSummary = (t: EmailTrigger): string => {
  if (t.mode === "MANUAL") return "By hand";
  if (t.mode === "ON_TICKETS") return "With the ticket";
  const m = t.minutes ?? 0;
  const span = m % 1440 === 0 ? plural(m / 1440, "day") : m % 60 === 0 ? plural(m / 60, "hour") : plural(m, "minute");
  return t.mode === "BEFORE_START" ? `${span} before the start` : `${span} after the end`;
};

export const audienceSummary = (a: EmailAudience): string => {
  const who = AUDIENCE_WHO.find((w) => w.value === a.who)?.label ?? a.who;
  return a.roles.length ? `${who} · ${a.roles.join(", ")}` : who;
};

// --- the Emails page (the library with its use and results) ----------------------------------------------------------------------

export const libraryFiguresSchema = z.object({
  messages: z.number(),
  recipients: z.number(),
  sent: z.number(),
  failed: z.number(),
  delivered: z.number(),
  bounced: z.number(),
  read: z.number(),
  delivery_rate: z.number().nullish(),
  open_rate: z.number().nullish(),
});

export const templateUsageSchema = z.object({
  events: z.number(),
  customised: z.number(),
  off: z.number(),
  sends: z.number(),
  recipients: z.number(),
  delivery_rate: z.number().nullish(),
  open_rate: z.number().nullish(),
  bounced: z.number(),
  last_sent_at: z.string().nullish(),
});

export const libraryTemplateSchema = emailTemplateSchema.extend({
  label: z.string(),
  usage: templateUsageSchema,
  /** The registration review emails' (additive): "request_received", "Registration review", and when it goes out. */
  key: z.string().nullish().catch(null),
  group: z.string().nullish().catch(null),
  when: z.string().nullish().catch(null),
});

/** One email the server sends by itself, as the library lists it: what it's called, its subject, and when it goes. */
export const automaticEmailSchema = z.object({
  key: z.string(),
  name: z.string(),
  subject: z.string().nullish(),
  when: z.string().nullish(),
  /** The heading it's listed under ("Registration review"; "Registration requests" from an older server). */
  group: z.string().nullish(),
  /** Whether the club can change it here (not yet: false). */
  customisable: z.boolean().catch(false),
});
export type AutomaticEmail = z.infer<typeof automaticEmailSchema>;
export type LibraryTemplate = z.infer<typeof libraryTemplateSchema>;

export const libraryOverviewSchema = z.object({
  figures: libraryFiguresSchema,
  previous: libraryFiguresSchema,
  delta: z.object({ messages: z.number(), recipients: z.number() }).nullish(),
  templates: z.array(libraryTemplateSchema),
  queue: z.array(z.object({ template_id: z.string(), stage: z.string(), label: z.string(), name: z.string(), event: z.object({ id: z.number(), name: z.string() }), due_at: z.string(), audience: z.string() })),
  recent: z.array(z.object({ id: z.string(), subject: z.string(), stage: z.string(), event: z.object({ id: z.number(), name: z.string() }), recipients: z.number(), sent: z.number(), failed: z.number(), scheduled: z.boolean(), created_at: z.string(), delivered: z.number(), read: z.number(), bounced: z.number() })),
  attention: z.object({ disabled_stages: z.array(z.string()), bounced_30d: z.number(), failed_30d: z.number() }),
  all_time: z.object({ messages: z.number(), recipients: z.number() }),
  generated_at: z.string(),
  /**
   * Emails that go out by themselves and aren't edited here: the
   * registration review emails from a server before they were templates
   * (a newer one sends them as templates, and this empty). Absent from an
   * API without them.
   */
  automatic: z.array(automaticEmailSchema).catch([]).default([]),
});
export type LibraryOverview = z.infer<typeof libraryOverviewSchema>;

// --- an event's own registration review emails (event-review-emails-contract.md, sections 2 and 4) --------------------------------

/**
 * One send-again of a review email to the people who already got it:
 * `GET /events/{id}/emails/review` (each stage's last) and
 * `POST …/review/{stage}/resend` answer it.
 */
export const reviewResendSchema = z.object({
  id: z.string(),
  stage: z.string(),
  createdAt: z.string(),
  createdBy: z.object({ id: z.union([z.number(), z.string()]).nullish(), name: z.string().nullish() }).nullish().catch(null),
  recipients: z.number().catch(0),
  sent: z.number().catch(0),
  failed: z.number().catch(0),
  skipped: z.number().catch(0),
  status: z.enum(["sending", "done"]).catch("done"),
});
export type ReviewResend = z.infer<typeof reviewResendSchema>;

/** Where an event's review email gets its words: its own copy, the club's library, or MyOtherApp's starter. */
export const REVIEW_SOURCES = ["event", "club", "default"] as const;
export type ReviewSource = (typeof REVIEW_SOURCES)[number];

/**
 * The template a review stage answers with. The club's or the starter's
 * may come without the bookkeeping an event's own copy has, so those parts
 * are read leniently: what the editor needs is the words.
 */
const reviewTemplateSchema = emailTemplateSchema.extend({
  id: z.string().catch(""),
  clubId: z.number().catch(0),
  eventId: z.number().nullable().catch(null),
  version: z.number().catch(0),
  createdAt: z.string().catch(""),
  updatedAt: z.string().catch(""),
});

export const reviewEmailSchema = z.object({
  stage: stageSchema,
  label: z.string().nullish().catch(null),
  source: z.enum(REVIEW_SOURCES).catch("club"),
  template: reviewTemplateSchema,
  clubTemplateId: z.string().nullish().catch(null),
  /** Whether a send-again makes sense for this stage (a timed nudge doesn't). */
  resendable: z.boolean().catch(false),
  /** How many people a send-again would reach right now. */
  eligible: z.number().catch(0),
  lastResend: reviewResendSchema.nullish().catch(null),
});
export type ReviewEmail = z.infer<typeof reviewEmailSchema>;
export const reviewEmailsSchema = z.array(reviewEmailSchema);

export const reviewResendCountSchema = z.object({ eligible: z.number(), withoutEmail: z.number().catch(0) });

/** Who a send-again of each stage reaches, for the confirm dialog's sentence. */
export const REVIEW_RESEND_WHO: Record<(typeof REQUEST_STAGES)[number], string> = {
  REQUEST_RECEIVED: "everyone still waiting for review",
  REQUEST_APPROVED: "everyone confirmed with a ticket, with their ticket attached",
  REQUEST_APPROVED_PAY: "everyone confirmed who hasn't paid yet",
  REQUEST_DECLINED: "everyone you declined, each with their own note",
  REQUEST_LAPSED: "everyone whose registration expired before they paid",
  REQUEST_UNANSWERED: "everyone whose registration closed before review",
};
export const reviewResendWho = (stage: string): string =>
  REVIEW_RESEND_WHO[stage.toUpperCase() as keyof typeof REVIEW_RESEND_WHO] ?? "everyone who already got it";

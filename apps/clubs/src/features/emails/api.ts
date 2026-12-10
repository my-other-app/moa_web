import { api } from "@moa/app-kit";
import { ApiError } from "@moa/api";

import {
  afterEventSchema,
  audienceCountSchema,
  emailContextSchema,
  emailTemplateSchema,
  messageDetailSchema,
  messagePageSchema,
  messageSchema,
  previewResponseSchema,
  templatesSchema,
  testSendResponseSchema,
  uploadedEmailImageSchema,
  type EmailAttachments,
  type EmailAudience,
  type EmailDesign,
  type EmailScope,
  type EmailStage,
  type EmailTemplateFields,
  libraryOverviewSchema,
  reviewEmailSchema,
  reviewEmailsSchema,
  reviewResendCountSchema,
  reviewResendSchema,
  emailTemplateFieldsSchema,
} from "./schemas";
import { z } from "zod";

export const scopeBase = (s: EmailScope) =>
  s.kind === "event" ? `/api/v1/events/${s.eventId}/emails` : "/api/v1/clubs/me/emails";

/** Where the editor for a template lives in the app. */
export const templateHref = (s: EmailScope, templateId: string) =>
  s.kind === "event" ? `/events/${s.eventId}/emails/${encodeURIComponent(templateId)}` : `/emails/${encodeURIComponent(templateId)}`;

export const scopeHref = (s: EmailScope) => (s.kind === "event" ? `/events/${s.eventId}/emails` : "/emails");

export async function fetchTemplates(eventId: number) {
  const raw = await api.get<unknown>(scopeBase({ kind: "event", eventId }));
  return templatesSchema.parse(raw);
}

export async function fetchLibrary() {
  const raw = await api.get<unknown>(scopeBase({ kind: "library" }));
  return z.array(emailTemplateSchema).parse(raw);
}

export async function fetchEmailContext(scope: EmailScope) {
  const raw = await api.get<unknown>(`${scopeBase(scope)}/context`);
  return emailContextSchema.parse(raw);
}

export async function fetchTemplate(scope: EmailScope, templateId: string) {
  const raw = await api.get<unknown>(`${scopeBase(scope)}/${encodeURIComponent(templateId)}`);
  return emailTemplateSchema.parse(raw);
}

export async function createTemplate(scope: EmailScope, fields: EmailTemplateFields, stage: EmailStage = "CUSTOM") {
  const raw = await api.post<unknown>(scopeBase(scope), { ...fields, stage });
  return emailTemplateSchema.parse(raw);
}

export async function saveTemplate(scope: EmailScope, templateId: string, fields: EmailTemplateFields) {
  const raw = await api.put<unknown>(`${scopeBase(scope)}/${encodeURIComponent(templateId)}`, fields);
  return emailTemplateSchema.parse(raw);
}

export async function deleteTemplate(scope: EmailScope, templateId: string) {
  await api.del<unknown>(`${scopeBase(scope)}/${encodeURIComponent(templateId)}`);
}

export async function duplicateTemplate(scope: EmailScope, templateId: string) {
  const raw = await api.post<unknown>(`${scopeBase(scope)}/${encodeURIComponent(templateId)}/duplicate`);
  return emailTemplateSchema.parse(raw);
}

export async function saveToLibrary(eventId: number, templateId: string) {
  const raw = await api.post<unknown>(`${scopeBase({ kind: "event", eventId })}/${encodeURIComponent(templateId)}/save-to-library`);
  return emailTemplateSchema.parse(raw);
}

export async function resetTemplate(eventId: number, templateId: string) {
  const raw = await api.post<unknown>(`${scopeBase({ kind: "event", eventId })}/${encodeURIComponent(templateId)}/reset`);
  return emailTemplateSchema.parse(raw);
}

/**
 * Puts a library email back to MyOtherApp's default words (the starter):
 * POST /clubs/me/emails/{id}/reset. The server bumps its version and answers
 * the template; 422 for a custom email, which has no default.
 */
export async function resetLibraryTemplate(templateId: string) {
  const raw = await api.post<unknown>(`${scopeBase({ kind: "library" })}/${encodeURIComponent(templateId)}/reset`);
  return emailTemplateSchema.parse(raw);
}

/**
 * Sends a template to its audience now. `clientRef` is one per press of
 * Send, the same on a retry of that press: the API answers a ref it has
 * seen with that message and mails nobody again. (An API from before the
 * ref reads no body here, and sends as it always did.)
 */
export async function sendTemplate(eventId: number, templateId: string, clientRef?: string) {
  const raw = await api.post<unknown>(`${scopeBase({ kind: "event", eventId })}/${encodeURIComponent(templateId)}/send`, clientRef ? { clientRef } : undefined);
  return messageSchema.parse(raw);
}

/** A fresh idempotency key (a UUID, as the API reads it) for one press of a send button. */
export function newClientRef(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  // randomUUID is for secure contexts only; a v4 UUID by hand otherwise.
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6]! & 0x0f) | 0x40;
  b[8] = (b[8]! & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export interface PreviewBody {
  subject: string;
  design: EmailDesign;
  registrationId?: string | null;
}

export async function previewEmail(scope: EmailScope, body: PreviewBody) {
  const raw = await api.post<unknown>(`${scopeBase(scope)}/preview`, body);
  return previewResponseSchema.parse(raw);
}

export async function sendTestEmail(eventId: number, body: PreviewBody & { to: string; attachments: EmailAttachments }) {
  const raw = await api.post<unknown>(`${scopeBase({ kind: "event", eventId })}/test`, body);
  return testSendResponseSchema.parse(raw);
}

export async function countAudience(eventId: number, audience: EmailAudience) {
  const raw = await api.post<unknown>(`${scopeBase({ kind: "event", eventId })}/audience`, audience);
  return audienceCountSchema.parse(raw);
}

export async function uploadEmailImage(scope: EmailScope, file: File) {
  const fd = new FormData();
  fd.append("file", file);
  const raw = await api.post<unknown>(`${scopeBase(scope)}/images`, fd);
  return uploadedEmailImageSchema.parse(raw);
}

const messagesBase = (eventId: number) => `/api/v1/events/${eventId}/messages`;

/** BATCH17 (F4.4): the after-event journey; null from a server without the route (404). */
export async function fetchAfterEvent(eventId: number) {
  try {
    return afterEventSchema.parse(await api.get<unknown>(`${messagesBase(eventId)}/after`));
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function fetchMessages(eventId: number, page: number, pageSize: number, order: "asc" | "desc" = "desc") {
  const raw = await api.get<unknown>(messagesBase(eventId), { query: { page, page_size: pageSize, order: order === "asc" ? "asc" : undefined } });
  return messagePageSchema.parse(raw);
}

export interface MessageBody {
  subject: string;
  body: string;
  design?: EmailDesign | null;
  attachments: EmailAttachments;
  audience: EmailAudience;
  clientRef: string;
}

export async function sendMessage(eventId: number, body: MessageBody) {
  const raw = await api.post<unknown>(messagesBase(eventId), body);
  return messageSchema.parse(raw);
}

export interface MessageQuery {
  problem?: boolean;
  search?: string | undefined;
  page: number;
  pageSize: number;
}

export async function fetchMessage(eventId: number, messageId: string, q: MessageQuery) {
  const raw = await api.get<unknown>(`${messagesBase(eventId)}/${encodeURIComponent(messageId)}`, {
    query: { problem: q.problem || undefined, search: q.search, page: q.page, page_size: q.pageSize },
  });
  return messageDetailSchema.parse(raw);
}

/** The library with how each email is used and what it did, the month, and what goes out next. */
export async function fetchLibraryOverview() {
  return libraryOverviewSchema.parse(await api.get<unknown>(`${scopeBase({ kind: "library" })}/overview`));
}

// --- an event's own registration review emails (event-review-emails-contract.md, section 2) ----------------------------------------

const reviewBase = (eventId: number) => `${scopeBase({ kind: "event", eventId })}/review`;

/** The editor of an event's own copy of a review email. */
export const reviewHref = (eventId: number, stage: string) => `/events/${eventId}/emails/review/${encodeURIComponent(stage.toLowerCase())}`;

/**
 * Whether an error means "this API has no review emails per event yet": its
 * bare 404, a 405, or — on an API from before them — the 422 of `review`
 * read as a template's id (a framework validation error, with no code).
 */
export function isReviewMissing(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false;
  if (error.status === 404 || error.status === 405) return error.errorCode === null;
  return error.status === 422 && error.errorCode === null;
}

/**
 * The six review emails as this event sends them (GET /review), or `null`
 * when the API doesn't have them per event yet: the section then hides.
 */
export async function fetchReviewEmails(eventId: number) {
  try {
    return reviewEmailsSchema.parse(await api.get<unknown>(reviewBase(eventId)));
  } catch (error) {
    if (isReviewMissing(error)) return null;
    throw error;
  }
}

/** Saves this event's own words for a stage (PUT /review/{stage}); the first save makes the copy. */
export async function saveReviewEmail(eventId: number, stage: string, fields: EmailTemplateFields) {
  const raw = await api.put<unknown>(`${reviewBase(eventId)}/${encodeURIComponent(stage.toUpperCase())}`, emailTemplateFieldsSchema.parse(fields));
  return reviewEmailSchema.shape.template.parse(raw);
}

/** Drops this event's own copy (DELETE /review/{stage}); answers the club's (or the default) template. */
export async function resetReviewEmail(eventId: number, stage: string) {
  const raw = await api.del<unknown>(`${reviewBase(eventId)}/${encodeURIComponent(stage.toUpperCase())}`);
  return reviewEmailSchema.shape.template.safeParse(raw).data ?? null;
}

/** How many a send-again reaches right now, and how many of them have no email. */
export async function countReviewResend(eventId: number, stage: string) {
  const raw = await api.post<unknown>(`${reviewBase(eventId)}/${encodeURIComponent(stage.toUpperCase())}/resend/count`);
  return reviewResendCountSchema.parse(raw);
}

/**
 * Sends the stage's current words again to the people who got it. One
 * `clientRef` per press, the same on a retry of that press: the API answers
 * a ref it has seen with that send and mails nobody twice.
 */
export async function resendReviewEmail(eventId: number, stage: string, clientRef: string) {
  const raw = await api.post<unknown>(`${reviewBase(eventId)}/${encodeURIComponent(stage.toUpperCase())}/resend`, { clientRef });
  return reviewResendSchema.parse(raw);
}

import { api } from "@moa/app-kit";
import { z } from "zod";
import { GATEWAY_PREFIX } from "@moa/auth";

import { eventAnalyticsSchema, importLogSchema, registrationDetailSchema, registrationPageSchema } from "./schemas";
import type { RegistrationRole } from "./schemas";

export interface RegistrationQuery {
  eventId: number;
  search?: string | undefined;
  isAttended?: boolean | undefined;
  isPaid?: boolean | undefined;
  /** Signed in to the app on a phone (true) or not (false). */
  hasApp?: boolean | undefined;
  role?: RegistrationRole | undefined;
  /** Only guests not reached on any channel. */
  delivery?: "not_delivered" | undefined;
  /** Only walk-ups made at the door (BATCH6 E4, waits on deploy); a server before it ignores it. */
  walkUp?: boolean | undefined;
  /** Only guests missing answers: "1" for any, or one question's key (missing-answers contract §1.4). */
  missing?: string | undefined;
  /** "field:direction" from GUEST_SORTS; unset: names A to Z. */
  sort?: string | undefined;
  offset: number;
  limit: number;
}

/** "registered:desc" → { sort: "registered", order: "desc" }; unset → nothing (names A to Z). */
function sortQuery(sort: string | undefined): { sort?: string; order?: string } {
  if (!sort) return {};
  const [field, order] = sort.split(":");
  return { sort: field, ...(order ? { order } : {}) };
}

export async function fetchRegistrations(q: RegistrationQuery) {
  const raw = await api.get<unknown>(`/api/v1/events/registration/${q.eventId}/list`, {
    query: {
      search: q.search,
      is_attended: q.isAttended,
      is_paid: q.isPaid,
      has_app: q.hasApp,
      role: q.role,
      delivery: q.delivery,
      walk_up: q.walkUp,
      missing: q.missing,
      ...sortQuery(q.sort),
      offset: q.offset,
      limit: q.limit,
    },
  });
  return registrationPageSchema.parse(raw);
}

export async function fetchRegistration(eventId: number, registrationId: string) {
  const raw = await api.get<unknown>(`/api/v1/events/registration/${eventId}/info/${encodeURIComponent(registrationId)}`);
  return registrationDetailSchema.parse(raw);
}

export interface RegistrationPatch {
  full_name?: string;
  email?: string;
  phone?: string | null;
  role?: RegistrationRole;
  additional_details?: Record<string, unknown>;
}

/** A correction: the registration's own name, contact, role and answers. */
export async function updateRegistration(eventId: number, registrationId: string, patch: RegistrationPatch) {
  const raw = await api.patch<unknown>(`/api/v1/events/registration/${eventId}/info/${encodeURIComponent(registrationId)}`, patch);
  return registrationDetailSchema.parse(raw);
}

/** Takes them off the list. The event's slug is typed to confirm. */
export async function removeRegistration(eventId: number, registrationId: string, confirmSlug: string) {
  await api.del<unknown>(`/api/v1/events/registration/${eventId}/info/${encodeURIComponent(registrationId)}`, undefined, {
    query: { confirm_slug: confirmSlug },
  });
}

export interface NewAttendee {
  full_name: string;
  email: string;
  phone?: string | null;
  role: RegistrationRole;
  additional_details?: Record<string, unknown>;
}

/** Added by hand. Nothing is emailed; Send tickets delivers theirs. */
export async function addAttendee(eventId: number, body: NewAttendee) {
  const raw = await api.post<unknown>(`/api/v1/events/registration/${eventId}/attendees`, body);
  return registrationDetailSchema.parse(raw);
}

export async function importRegistrations(eventId: number, file: File) {
  const fd = new FormData();
  fd.append("file", file);
  const raw = await api.post<unknown>(`/api/v1/events/registration/${eventId}/import`, fd);
  return importLogSchema.parse(raw);
}

export async function fetchImports(eventId: number) {
  const raw = await api.get<unknown>(`/api/v1/events/registration/${eventId}/imports`);
  return z.array(importLogSchema).parse(raw);
}

export async function fetchEventAnalytics(eventId: number) {
  const raw = await api.get<unknown>(`/api/v1/events/registration/${eventId}/analytics`);
  return eventAnalyticsSchema.parse(raw);
}

/**
 * Marks someone as having turned up. There is no un-mark endpoint. The
 * server requires the body (EventAttendanceUpdate): without it every click
 * was a 422.
 */
export async function markAttendance(eventId: number, registrationId: string) {
  await api.post<void>(
    `/api/v1/events/registration/${eventId}/attendance/${encodeURIComponent(registrationId)}`,
    { is_attended: true }
  );
}

/**
 * Mark which role someone is attending as.
 *
 * This is what makes an event's speaker or staff design reachable: the
 * renderer picks a variant by this value, so a design with no way to assign
 * it would never be issued to anyone.
 */
export async function setRegistrationRole(
  eventId: number,
  registrationId: string,
  role: RegistrationRole
) {
  await api.put<unknown>(
    `/api/v1/events/registration/${eventId}/role/${encodeURIComponent(registrationId)}`,
    { role }
  );
}

/**
 * Export is a file download, so it is a plain link rather than a fetch —
 * routing it through the gateway keeps the auth cookie first-party, and
 * letting the browser handle the response avoids buffering the whole file
 * into memory just to re-trigger a download.
 */
export function exportUrl(
  eventId: number,
  filters: { isAttended?: boolean; isPaid?: boolean; hasApp?: boolean } = {}
): string {
  const params = new URLSearchParams();
  if (filters.isAttended !== undefined) params.set("is_attended", String(filters.isAttended));
  if (filters.isPaid !== undefined) params.set("is_paid", String(filters.isPaid));
  if (filters.hasApp !== undefined) params.set("has_app", String(filters.hasApp));
  const qs = params.toString();
  return `${GATEWAY_PREFIX}/api/v1/events/registration/${eventId}/export${qs ? `?${qs}` : ""}`;
}

/**
 * GET …/registration/{id}/counts: the guest list's chips in one answer. Only
 * `walk_ups` is read from it (BATCH6 E4): null from a server without it, so
 * the Walk-ups chip shows only once the server can filter by it.
 */
export async function fetchGuestCounts(eventId: number): Promise<{ walk_ups: number | null }> {
  const raw = await api.get<unknown>(`/api/v1/events/registration/${eventId}/counts`);
  return z.object({ walk_ups: z.number().nullish().catch(null) }).catch({ walk_ups: null }).transform((v) => ({ walk_ups: v.walk_ups ?? null })).parse(raw);
}

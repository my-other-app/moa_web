import { api, fetchExport, withFormat, type ExportFormat } from "@moa/app-kit";
import { GATEWAY_PREFIX } from "@moa/auth";

import {
  CHUNK_SIZE,
  DECLINE_CHUNK_SIZE,
  MAX_IDS_PER_CALL,
  approveResultSchema, sendOutcomesResultSchema, undecideResultSchema,
  declineResultSchema,
  reopenResultSchema,
  requestPageSchema,
  requestSchema,
  type RequestCorrection,
  type RequestSort,
  type RequestTab,
} from "./schemas";

const base = (eventId: number) => `/api/v1/events/registration/${eventId}/requests`;

export interface RequestQuery {
  /** One status, or `all`. */
  status: RequestTab;
  /** Name, email or phone. */
  q?: string;
  /** The `next` cursor of the page before. */
  after?: string | null;
  limit?: number;
  /** Only those missing answers: "1" for any, or one question's key (missing-answers contract §1.4). */
  missing?: string;
  /** "field:direction" (REQUEST_SORTS), or "" for the server's own order. */
  sort?: RequestSort;
  /** BATCH6 E1 (waits on deploy): only waiting requests with a decision kept, not sent ("any", or one outcome). */
  decided?: "any" | "approve" | "decline";
}

/** "name:desc" → { sort: "name", order: "desc" }; "" → nothing (the server's own order). */
export function sortParams(sort: RequestSort | undefined): { sort?: string; order?: string } {
  if (!sort) return {};
  const [field, order] = sort.split(":");
  return { sort: field, order };
}

/** GET …/requests: one page of a status, oldest first, with every status's count and the places left. */
export async function fetchRequests(eventId: number, query: RequestQuery) {
  const raw = await api.get<unknown>(base(eventId), {
    // The server takes a search of up to 100 characters.
    query: {
      status: query.status,
      q: query.q?.trim().slice(0, 100) || undefined,
      after: query.after ?? undefined,
      limit: query.limit,
      missing: query.missing || undefined,
      decided: query.decided || undefined,
      ...sortParams(query.sort),
    },
  });
  return requestPageSchema.parse(raw);
}

/** PATCH …/requests/{id}: correct their name, email, phone or answers; nothing is decided or emailed. */
export async function correctRequest(eventId: number, requestId: string, patch: RequestCorrection) {
  const raw = await api.patch<unknown>(`${base(eventId)}/${encodeURIComponent(requestId)}`, patch);
  return requestSchema.parse(raw);
}

const guard = (ids: readonly string[]) => {
  if (ids.length > MAX_IDS_PER_CALL) throw new Error(`At most ${MAX_IDS_PER_CALL} requests per call (got ${ids.length}).`);
};

/** POST …/requests/approve with ids: the pending ones among them confirmed in queue order, the rest skipped with a reason. */
export async function approveRequests(eventId: number, ids: readonly string[]) {
  guard(ids);
  return approveResultSchema.parse(await api.post<unknown>(`${base(eventId)}/approve`, { ids }));
}

/** POST …/requests/approve with all_pending: the oldest `limit` waiting, whoever they are. */
export async function approveAllPending(eventId: number, limit: number = CHUNK_SIZE) {
  return approveResultSchema.parse(await api.post<unknown>(`${base(eventId)}/approve`, { all_pending: true, limit: Math.min(MAX_IDS_PER_CALL, Math.max(1, limit)) }));
}

export interface DeclineBody {
  ids: readonly string[];
  /** Email them to say so. */
  notify: boolean;
  /** A short note, in the email and on their request's page. */
  note?: string;
}

/** POST …/requests/decline. */
export async function declineRequests(eventId: number, body: DeclineBody) {
  guard(body.ids);
  const note = body.note?.trim();
  return declineResultSchema.parse(await api.post<unknown>(`${base(eventId)}/decline`, { ids: body.ids, notify: body.notify, ...(note ? { note } : {}) }));
}

/** POST …/requests/decline with all_pending: the oldest `limit` waiting, whoever they are. */
export async function declineAllPending(eventId: number, options: { limit?: number; notify: boolean; note?: string }) {
  const note = options.note?.trim();
  const limit = Math.min(MAX_IDS_PER_CALL, Math.max(1, options.limit ?? DECLINE_CHUNK_SIZE));
  return declineResultSchema.parse(await api.post<unknown>(`${base(eventId)}/decline`, { all_pending: true, limit, notify: options.notify, ...(note ? { note } : {}) }));
}

/** POST …/requests/reopen: declined or lapsed, back to waiting where they were in the queue. */
export async function reopenRequests(eventId: number, ids: readonly string[]) {
  guard(ids);
  return reopenResultSchema.parse(await api.post<unknown>(`${base(eventId)}/reopen`, { ids }));
}

/**
 * GET …/requests/export: every request (status, contact, ticket type,
 * answers, when asked and decided, by whom, the note, payment) as a CSV, or
 * with `format=xlsx` as an Excel workbook.
 */
export const requestsExportUrl = (eventId: number, format: ExportFormat = "csv") => withFormat(`${GATEWAY_PREFIX}${base(eventId)}/export`, format);

/**
 * The export, read through the gateway (the same cookie as every call) so a
 * server without the route answers with its bare 404 rather than a file of
 * JSON saved to the club's disk: the caller wraps it in nullIfRouteMissing.
 * Named as the server names it, else `requests-<event>.xlsx` or `.csv`.
 */
export async function fetchRequestsExport(eventId: number, format: ExportFormat): Promise<{ blob: Blob; filename: string }> {
  return fetchExport(requestsExportUrl(eventId), format, `requests-${eventId}`);
}

/** O22 (BATCH4 3a): send every decision kept on the event's waiting requests (or on `ids`): tickets, pay links, decline emails. */
export async function sendOutcomes(eventId: number, ids?: readonly string[]) {
  if (ids) guard(ids);
  return sendOutcomesResultSchema.parse(await api.post<unknown>(`${base(eventId)}/send-outcomes`, ids ? { ids } : {}));
}

/** O22: take back decisions not sent yet; the requests wait undecided again. */
export async function undecideRequests(eventId: number, ids: readonly string[]) {
  guard(ids);
  return undecideResultSchema.parse(await api.post<unknown>(`${base(eventId)}/undecide`, { ids }));
}

/** G71 (BATCH6 E2): the team's private note on a request; "" clears it. Never shown to the guest or sent. */
export async function saveTeamNote(eventId: number, requestId: string, note: string) {
  return api.put<unknown>(`${base(eventId)}/${encodeURIComponent(requestId)}/note`, { note: note.slice(0, 1000) });
}

/** O22 (BATCH4 3a): the event's decide-then-send switch. */
export async function saveHoldOutcomes(eventId: number, hold: boolean) {
  return api.put<unknown>(`${base(eventId)}/settings`, { hold_outcomes: hold });
}

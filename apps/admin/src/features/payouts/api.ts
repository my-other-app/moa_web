import { api } from "@moa/app-kit";

import { feeFetchSchema, overviewSchema, payoutSchema, statementSchema, type PayoutInput } from "./schemas";

const BASE = "/api/v1/admin/payouts";

export interface OverviewQuery {
  q?: string | undefined;
  owing?: boolean | undefined;
  /** A column clicked; unset: the list's own order. */
  sort?: string | undefined;
  order?: "asc" | "desc" | undefined;
  offset: number;
  limit: number;
}

export async function fetchPayoutOverview(query: OverviewQuery) {
  const raw = await api.get<unknown>(BASE, {
    query: { q: query.q, owing: query.owing ? true : undefined, sort: query.sort, order: query.order, offset: query.offset, limit: query.limit },
  });
  return overviewSchema.parse(raw);
}

export interface StatementQuery {
  from?: string | undefined;
  to?: string | undefined;
  /** Batch 6 MS1 (an older server ignores them): payments per page (≤500), the page before's `payments_next_cursor`, and a `pay_…` id or event-name words (3+ letters). */
  limit?: number | undefined;
  after?: string | null | undefined;
  q?: string | undefined;
}

export async function fetchStatement(clubId: number, query: StatementQuery = {}) {
  return statementSchema.parse(
    await api.get<unknown>(`${BASE}/clubs/${clubId}`, { query: { from: query.from, to: query.to, limit: query.limit || undefined, after: query.after || undefined, q: query.q || undefined } }),
  );
}

export async function recordPayout(clubId: number, input: PayoutInput) {
  const body = { ...input, note: input.note?.trim() || undefined, force: input.force ?? false };
  return payoutSchema.parse(await api.post<unknown>(`${BASE}/clubs/${clubId}`, body));
}

export async function voidPayout(payoutId: number, reason: string) {
  return payoutSchema.parse(await api.post<unknown>(`${BASE}/${payoutId}/void`, { reason }));
}

export async function fetchFees() {
  return feeFetchSchema.parse(await api.post<unknown>(`${BASE}/fees/fetch`));
}

/** The statement file (CSV; `withFormat(…, "xlsx")` for Excel), through the gateway like every call: the session cookie goes with it. */
export function statementCsvUrl(clubId: number, query: StatementQuery = {}): string {
  const params = new URLSearchParams();
  if (query.from) params.set("from", query.from);
  if (query.to) params.set("to", query.to);
  const qs = params.toString();
  return `/api/gateway${BASE}/clubs/${clubId}/statement.csv${qs ? `?${qs}` : ""}`;
}

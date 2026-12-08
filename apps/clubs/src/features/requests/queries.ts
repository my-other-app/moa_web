"use client";

import * as React from "react";
import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient, type InfiniteData, type QueryClient } from "@tanstack/react-query";
import { nullIfRouteMissing, qk } from "@moa/api";
import { saveBlob, type ExportFormat } from "@moa/app-kit";
import { toast } from "@moa/ui";

import { TICKETING_KEY } from "@/features/ticketing/queries";

import { approveAllPending, approveRequests, correctRequest, saveHoldOutcomes, saveTeamNote, declineAllPending, declineRequests, fetchRequests, fetchRequestsExport, reopenRequests, sendOutcomes, undecideRequests } from "./api";
import { confirmAllWaiting, confirmIds, declineAllWaiting, declineIds, summarise, type BulkOutcome, type BulkProgress } from "./bulk";
import {
  PAGE_SIZE,
  indiaTime,
  skipReasonText,
  skippedLines,
  type RegistrationRequest,
  type RequestCorrection,
  type RequestPage,
  type RequestSort,
  type RequestStatus,
  type RequestTab,
} from "./schemas";

/**
 * Every read here is `null` from a backend without registration requests
 * (the route answers FastAPI's bare 404): the dashboard goes out ahead of
 * its backend, and the Review tab and the event form's switch stay away
 * until the API has them.
 */
export const requestsKey = (eventId: number) => ["registration-requests", eventId] as const;
const countsKey = (eventId: number) => [...requestsKey(eventId), "counts"] as const;
const listsKey = (eventId: number) => [...requestsKey(eventId), "list"] as const;
// [..., "list", status, q, missing, sort, decided]: moveRows reads the status at [3].
const listKey = (eventId: number, status: RequestTab, q: string, missing: string, sort: RequestSort, decided: string) =>
  [...listsKey(eventId), status, q, missing, sort, decided] as const;

type Pages = InfiniteData<RequestPage | null, string | null>;

/**
 * The event's counts and places left (one row of its registrations under
 * review), or null when the API has no requests yet. What decides whether
 * the event shows a Review tab, and its badge.
 */
export function useRequestCounts(eventId: number, enabled = true) {
  return useQuery({
    queryKey: countsKey(eventId),
    queryFn: () => nullIfRouteMissing(() => fetchRequests(eventId, { status: "pending", limit: 1 })),
    enabled: eventId > 0 && enabled,
    staleTime: 15_000,
    retry: false,
  });
}

/** Whether this event's API has requests: true or false once known, undefined while asking. */
export function useRequestsOnServer(eventId: number | undefined): boolean | undefined {
  const q = useRequestCounts(eventId ?? 0, Boolean(eventId));
  if (!eventId || q.isError) return false;
  if (q.data === undefined) return undefined;
  return q.data !== null;
}

/** One status's requests (or all of them), a page at a time by the server's cursor ("Load more"); `missing` keeps those missing answers. */
export function useRequestList(eventId: number, status: RequestTab, q: string, missing = "", sort: RequestSort = "", decided: "" | "any" | "approve" | "decline" = "") {
  return useInfiniteQuery({
    queryKey: listKey(eventId, status, q, missing, sort, decided),
    queryFn: ({ pageParam }) =>
      nullIfRouteMissing(() => fetchRequests(eventId, { status, q, after: pageParam, limit: PAGE_SIZE, missing: missing || undefined, sort, decided: decided || undefined })),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last?.next ?? undefined,
    // Another tab or search keeps the counts and the toolbar on screen while it loads.
    placeholderData: keepPreviousData,
    staleTime: 10_000,
    retry: false,
  });
}

/** After a decision: the badge, the overview and attendees, ticket sales, the events list. */
function refreshAround(queryClient: QueryClient, eventId: number) {
  void queryClient.invalidateQueries({ queryKey: countsKey(eventId) });
  void queryClient.invalidateQueries({ queryKey: qk.events.all });
  void queryClient.invalidateQueries({ queryKey: TICKETING_KEY });
}

/**
 * One row decided from the list: it leaves the list it was on and the counts
 * move, in place, so the club keeps its place in a long list (on All it
 * stays, with its new status). The other lists are marked stale and read
 * again when opened.
 */
function moveRows(queryClient: QueryClient, eventId: number, ids: ReadonlySet<string>, from: RequestStatus, to: RequestStatus, placesLeft?: number | null) {
  const n = ids.size;
  for (const [key, data] of queryClient.getQueriesData<Pages>({ queryKey: listsKey(eventId) })) {
    if (!data) continue;
    // listKey: [..., "list", status, q]
    const status = key[3] as RequestTab;
    queryClient.setQueryData<Pages>(key, {
      ...data,
      pages: data.pages.map((p) =>
        p
          ? {
              ...p,
              items: status === from ? p.items.filter((r) => !ids.has(r.id)) : status === "all" ? p.items.map((r) => (ids.has(r.id) ? { ...r, status: to } : r)) : p.items,
              counts: { ...p.counts, [from]: Math.max(0, p.counts[from] - n), [to]: p.counts[to] + n },
              places_left: placesLeft === undefined ? p.places_left : placesLeft,
            }
          : p,
      ),
    });
  }
  void queryClient.invalidateQueries({ queryKey: listsKey(eventId), refetchType: "none" });
  refreshAround(queryClient, eventId);
}

/** Confirm one request from its row. */
/**
 * Correct a request's details (a support case: a misspelt name, an email
 * typo). The corrected row replaces the old one in every loaded list, so
 * the club keeps its place; a search that no longer matches is read again.
 */
export function useCorrectRequest(eventId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ requestId, patch }: { requestId: string; patch: RequestCorrection }) => correctRequest(eventId, requestId, patch),
    onSuccess: (row) => {
      for (const [key, data] of queryClient.getQueriesData<Pages>({ queryKey: listsKey(eventId) })) {
        if (!data) continue;
        queryClient.setQueryData<Pages>(key, {
          ...data,
          pages: data.pages.map((p) => (p ? { ...p, items: p.items.map((r) => (r.id === row.id ? row : r)) } : p)),
        });
      }
      void queryClient.invalidateQueries({ queryKey: listsKey(eventId), refetchType: "none" });
      // A confirmed request's registration was corrected too.
      if (row.registration_id) void queryClient.invalidateQueries({ queryKey: qk.events.all });
      toast.success("Details corrected");
    },
  });
}

export function useConfirmRequest(eventId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (r: RegistrationRequest) => approveRequests(eventId, [r.id]),
    onSuccess: (res, r) => {
      // O22: kept, not sent: the row shows its decision until "Send outcomes".
      if (res.held?.includes(r.id)) {
        toast.success(`${r.full_name} is marked confirmed — not sent yet`);
        void queryClient.invalidateQueries({ queryKey: listsKey(eventId) });
        return;
      }
      const ok = res.approved.find((a) => a.id === r.id);
      if (ok) {
        toast.success(ok.pay_by ? `${r.full_name} is confirmed. They were sent a link to pay by ${indiaTime(ok.pay_by)}.` : `${r.full_name} is confirmed. Their ticket is on its way.`);
        moveRows(queryClient, eventId, new Set([r.id]), "pending", "approved", res.places_left);
        return;
      }
      const why = res.skipped.find((s) => s.id === r.id)?.reason ?? "not_pending";
      toast.error(`${r.full_name} wasn't confirmed, because ${skipReasonText(why)}.`);
      if (why === "not_pending") {
        void queryClient.invalidateQueries({ queryKey: listsKey(eventId) });
        refreshAround(queryClient, eventId);
      }
    },
    onError: (e) => toast.error(e instanceof Error && e.message ? e.message : "That didn't go through. Try again."),
  });
}

/** Back to review: a declined or expired registration. */
export function useReopenRequest(eventId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (r: RegistrationRequest) => reopenRequests(eventId, [r.id]),
    onSuccess: (res, r) => {
      const refused = res.skipped.find((s) => s.id === r.id);
      if (refused) {
        toast.error(`${r.full_name} couldn't be put back under review, because ${skipReasonText(refused.reason)}.`);
        // Whatever it is now (decided again, or asked afresh), the lists say so.
        void queryClient.invalidateQueries({ queryKey: listsKey(eventId) });
        refreshAround(queryClient, eventId);
        return;
      }
      toast.success(`${r.full_name} is back under review`);
      moveRows(queryClient, eventId, new Set([r.id]), r.status, "pending");
    },
    onError: (e) => toast.error(e instanceof Error && e.message ? e.message : "That didn't go through. Try again."),
  });
}

/** What a bulk run is asked to do. */
export type BulkPlan =
  | { kind: "confirm"; ids: string[] }
  | { kind: "confirm-all"; total: number }
  | { kind: "decline"; ids: string[]; notify: boolean; note?: string }
  | { kind: "decline-all"; total: number; notify: boolean; note?: string };

/**
 * Runs a bulk decision with its progress, then starts every list again from
 * its first page (positions in a long list moved) and refreshes the rest.
 * The outcome is returned; the summary is toasted and the caller shows it.
 */
export function useBulkDecision(eventId: number) {
  const queryClient = useQueryClient();
  const [progress, setProgress] = React.useState<BulkProgress | null>(null);
  const [running, setRunning] = React.useState(false);

  const run = React.useCallback(
    async (plan: BulkPlan, name?: string | null): Promise<BulkOutcome> => {
      setRunning(true);
      setProgress(null);
      try {
        let out: BulkOutcome;
        if (plan.kind === "confirm") {
          out = await confirmIds(plan.ids, (ids) => approveRequests(eventId, ids), setProgress);
        } else if (plan.kind === "confirm-all") {
          out = await confirmAllWaiting(plan.total, (limit) => approveAllPending(eventId, limit), setProgress);
        } else if (plan.kind === "decline") {
          out = await declineIds(plan.ids, (part) => declineRequests(eventId, { ids: part, notify: plan.notify, note: plan.note }), { notify: plan.notify, note: plan.note }, setProgress);
        } else {
          out = await declineAllWaiting(plan.total, (limit) => declineAllPending(eventId, { limit, notify: plan.notify, note: plan.note }), { notify: plan.notify, note: plan.note }, setProgress);
        }
        const s = summarise(out, name);
        if (s.tone === "admit") toast.success(s.title);
        else if (s.tone === "caution") toast.warning(s.title);
        else toast.error(s.title);
        return out;
      } finally {
        setRunning(false);
        setProgress(null);
        void queryClient.resetQueries({ queryKey: listsKey(eventId) });
        refreshAround(queryClient, eventId);
      }
    },
    [eventId, queryClient],
  );

  return { run, running, progress };
}

/**
 * Export: every registration the event reviewed, as an Excel workbook or a
 * CSV (the format is the mutation's variable), through the gateway. A server
 * without the route (its bare 404) answers null: said once, and the button
 * goes (`missing`), rather than a file of JSON landing in Downloads.
 */
export function useExportRequests(eventId: number) {
  const [missing, setMissing] = React.useState(false);
  const mutation = useMutation({
    mutationFn: (format: ExportFormat) => nullIfRouteMissing(() => fetchRequestsExport(eventId, format)),
    onSuccess: (file) => {
      if (!file) {
        setMissing(true);
        toast.warning("Exporting registrations arrives with the next update of MyOtherApp.");
        return;
      }
      saveBlob(file.blob, file.filename);
      toast.success("Registrations under review exported");
    },
    onError: (e) => toast.error(e instanceof Error && e.message ? e.message : "The export didn't go through. Try again."),
  });
  return { ...mutation, missing };
}

/**
 * O22 decide-then-send (BATCH4 3a): send every kept decision (or those of
 * `ids`). Confirmations go out in queue order within the places; one that no
 * longer fits keeps its decision and is reported.
 */
export function useSendOutcomes(eventId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids?: readonly string[]) => sendOutcomes(eventId, ids),
    onSuccess: (res) => {
      const sent = res.approved.length + res.declined.length;
      const head = `${sent.toLocaleString("en-IN")} ${sent === 1 ? "outcome" : "outcomes"} sent`;
      if (res.skipped.length) toast.warning(`${head}, ${res.skipped.length.toLocaleString("en-IN")} kept: ${skippedLines(res.skipped.map((x) => x.reason)).map((l) => l.text).join("; ")}.`);
      else toast.success(`${head}. Tickets and emails are on their way.`);
      void queryClient.invalidateQueries({ queryKey: listsKey(eventId) });
      refreshAround(queryClient, eventId);
    },
    onError: (e) => toast.error(e instanceof Error && e.message ? e.message : "The outcomes weren't sent. Try again."),
  });
}

/** O22: "Change" on a decided row: the decision is taken back and they wait undecided. */
export function useUndecideRequest(eventId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (r: RegistrationRequest) => undecideRequests(eventId, [r.id]),
    onSuccess: (res, r) => {
      if (!res.undecided.includes(r.id)) toast.error(`${r.full_name}'s decision couldn't be taken back: it was sent already.`);
      void queryClient.invalidateQueries({ queryKey: listsKey(eventId) });
      void queryClient.invalidateQueries({ queryKey: countsKey(eventId) });
    },
    onError: (e) => toast.error(e instanceof Error && e.message ? e.message : "That didn't go through. Try again."),
  });
}

/** G71 (BATCH6 E2, waits on deploy): save the team's private note; the row takes the server's note. */
export function useTeamNote(eventId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, note }: { id: string; note: string }) => saveTeamNote(eventId, id, note),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: listsKey(eventId), refetchType: "none" }),
    onError: (e) => toast.error(e instanceof Error && e.message ? e.message : "The note wasn't saved. Try again."),
  });
}

/** O22 (BATCH4 3a): the event's decide-then-send switch. */
export function useHoldOutcomes(eventId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (hold: boolean) => saveHoldOutcomes(eventId, hold),
    onSuccess: (_r, hold) => {
      toast.success(hold ? "Decisions now wait until you send outcomes." : "Confirming and declining now tell people at once.");
      void queryClient.invalidateQueries({ queryKey: requestsKey(eventId) });
    },
    onError: (e) => toast.error(e instanceof Error && e.message ? e.message : "That didn't go through. Try again."),
  });
}

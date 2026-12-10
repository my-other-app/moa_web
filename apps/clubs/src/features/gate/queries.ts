"use client";

import * as React from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@moa/api";

import { captureContact, checkInByHand, letInAgain, fetchGateContext, fetchGateQuestGuest, handOverQuestReward, registerWalkup, saveGateAnswers, scanBatch, scanTicket, searchGuests, undoCheckIn, fetchGateStoreOrders, gateHandOver, fetchGateCatalog } from "./api";
import { askedAgainAt, isDue, scanQueue, supportsQueue, type QueuedScan } from "./lib/queue";
import { looksLikeAdmissionNumber, looksLikeTicketCode } from "./lib/ticket-code";
import type { ReplayedScan } from "./lib/replay";
import { SEARCH_MIN, askedAgain, type DoorPurpose, type GateContext, type ScanBody, type ScanResult, type WalkupBody } from "./schemas";

export const gateKey = (eventId: number) => ["gate", eventId] as const;

export function useGateContext(key: string | null, eventId: number) {
  return useQuery({
    queryKey: [...gateKey(eventId), "context", key ?? "session"],
    queryFn: () => fetchGateContext(key, eventId),
    staleTime: 10_000,
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    // A refused request is an answer; a dropped connection or a server that
    // is restarting (a 502 while a deploy comes up) is worth three more tries.
    retry: (count, err) => (!(err instanceof ApiError) || err.isServer) && count < 3,
    retryDelay: (count) => Math.min(1000 * 2 ** count, 8000),
  });
}

/** What saving a scan on the phone came to: saved, or this ticket was already waiting here. */
export type Enqueued = { saved: true } | { saved: false; earlier: QueuedScan };

/** Saves a scan taken without signal; `at.purpose` "station" for a visit at a station. */
export type Enqueue = (s: ScanBody, at?: { purpose?: "station" }) => Promise<Enqueued>;

export type ScanOutcomeResult =
  | { kind: "server"; response: ScanResult }
  /** No signal: saved on the phone, checked by nobody yet. */
  | { kind: "queued"; scan: ScanBody }
  /** No signal, and what was read cannot be a ticket: refused here, as the server would, and not saved. */
  | { kind: "offline-refused"; reason: "not-a-ticket" | "admission-number" }
  /** No signal, and this ticket is already waiting on this phone: refused, not saved again. */
  | { kind: "offline-repeat"; earlier: QueuedScan }
  /** No signal at a swag desk: rewards can't be looked up, and nothing is handed over by a saved scan. */
  | { kind: "offline-desk" };

/**
 * The counter bumps optimistically because the volunteer needs instant
 * feedback. The outcome card never does — "welcome in" must not appear
 * before the server has committed. On a network failure nothing has checked
 * the ticket, so nobody is waved in on it: a code that cannot be a ticket,
 * or one already waiting on this phone, is refused; a ticket code is saved
 * and shown as unverified, for the volunteer to check the person.
 *
 * `purpose` is the door's (null: an entrance, exactly as before). A station
 * admits nobody, so its scans never move the counter; one taken without
 * signal is saved as a visit. A swag desk saves nothing: a handover needs
 * the server.
 */
export function useScanMutation(key: string | null, eventId: number, enqueue: Enqueue, purpose: DoorPurpose | null = null) {
  const admits = purpose === null;
  const qc = useQueryClient();
  const ctxKey = [...gateKey(eventId), "context", key ?? "session"];
  return useMutation<ScanOutcomeResult, unknown, ScanBody, { prev?: GateContext }>({
    /*
     * Always run, signal or not. React Query otherwise pauses a mutation
     * while the browser says it is offline, so the scan never reached the
     * queue below: no saved card, and every later scan was ignored behind
     * the paused one until the signal came back. The fetch failing is the
     * offline path here.
     */
    networkMode: "always",
    mutationFn: async (body) => {
      try {
        return { kind: "server", response: await scanTicket(key, eventId, body) };
      } catch (err) {
        if (err instanceof ApiError) throw err; // the server answered: not a connectivity problem
        if (purpose === "swag_desk") return { kind: "offline-desk" };
        if (!looksLikeTicketCode(body.code)) return { kind: "offline-refused", reason: looksLikeAdmissionNumber(body.code) ? "admission-number" : "not-a-ticket" };
        const saved = await enqueue(body, purpose === "station" ? { purpose: "station" } : undefined);
        if (!saved.saved) return { kind: "offline-repeat", earlier: saved.earlier };
        return { kind: "queued", scan: body };
      }
    },
    onMutate: async () => {
      if (!admits) return {};
      await qc.cancelQueries({ queryKey: ctxKey });
      const prev = qc.getQueryData<GateContext>(ctxKey);
      qc.setQueryData<GateContext>(ctxKey, (c) => (c ? { ...c, counters: { ...c.counters, checked_in: c.counters.checked_in + 1 } } : c));
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(ctxKey, ctx.prev);
    },
    onSuccess: (res, _v, ctx) => {
      if (res.kind === "server" && (res.response.outcome !== "CHECKED_IN" || res.response.replayed) && ctx?.prev) qc.setQueryData(ctxKey, ctx.prev);
      // Refused on the phone: nobody came in on it.
      if ((res.kind === "offline-refused" || res.kind === "offline-repeat") && ctx?.prev) qc.setQueryData(ctxKey, ctx.prev);
      if (res.kind === "server") void qc.invalidateQueries({ queryKey: gateKey(eventId) });
    },
  });
}

/**
 * Online-first with an honest offline path: queued scans drain through the
 * batch route on reconnect. `onDrained` hears the server's final answers in
 * each batch, every scan with what was saved for it, so the console can say
 * which of the guests scanned offline the server did not admit.
 *
 * A scan leaves the phone only on a final answer about it: admitted, or
 * refused for a reason the ticket has. One the server asks for again
 * (`askedAgain`: it failed on its side) stays, and is sent again after a
 * wait that grows each time; so does one the server did not answer for, or
 * answered in a way this console cannot read. `queued` counts every scan
 * still to send; `retrying` the ones among them the server asked for again.
 */
export function useOfflineQueue(key: string | null, eventId: number, onDrained?: (results: ReplayedScan[]) => void) {
  const qc = useQueryClient();
  // The latest callback, read when a batch lands: a new one each render must
  // not restart the replay (drain is an effect's dependency).
  const onDrainedRef = React.useRef(onDrained);
  React.useEffect(() => {
    onDrainedRef.current = onDrained;
  }, [onDrained]);
  const [online, setOnline] = React.useState(() => (typeof navigator === "object" && typeof navigator.onLine === "boolean" ? navigator.onLine : true));
  const [queued, setQueued] = React.useState(0);
  const [retrying, setRetrying] = React.useState(0);
  const draining = React.useRef(false);

  // The count lands in a callback, never in the effect body itself.
  const refreshCount = React.useCallback((): Promise<void> => {
    if (!supportsQueue()) return Promise.resolve();
    return scanQueue.all(eventId).then((all) => {
      setQueued(all.length);
      setRetrying(all.filter((s) => (s.attempts ?? 0) > 0).length);
    });
  }, [eventId]);

  const drain = React.useCallback(async () => {
    if (draining.current || !supportsQueue() || !navigator.onLine) return;
    // Claimed before the first await: the online event and the timer can
    // both start a replay, and each would otherwise read the same scans and
    // send them twice.
    draining.current = true;
    try {
      const pending = (await scanQueue.all(eventId)).filter((s) => isDue(s, Date.now()));
      if (!pending.length) return;
      for (let i = 0; i < pending.length; i += 200) {
        const slice: QueuedScan[] = pending.slice(i, i + 200);
        const res = await scanBatch(key, eventId, slice.map(({ code, door, scanned_at, client_ref }) => ({ code, door, scanned_at, client_ref })));
        // Only an answer for a scan in this batch counts; one answer per scan.
        const saved = new Map(slice.map((s) => [s.client_ref, s]));
        const answers = new Map(res.results.filter((r) => saved.has(r.client_ref)).map((r) => [r.client_ref, r]));
        const final = [...answers.values()].filter((r) => !askedAgain(r));
        const again = [...answers.values()].filter(askedAgain).map((r) => askedAgainAt(saved.get(r.client_ref)!, Date.now()));
        await scanQueue.remove(final.map((r) => r.client_ref));
        await scanQueue.update(again);
        if (final.length) onDrainedRef.current?.(final.map((r) => ({ client_ref: r.client_ref, response: r.response, scan: saved.get(r.client_ref) })));
      }
      void qc.invalidateQueries({ queryKey: gateKey(eventId) });
    } catch {
      /* still offline, or the server is down; the next tick tries again */
    } finally {
      draining.current = false;
      await refreshCount();
    }
  }, [eventId, key, qc, refreshCount]);

  React.useEffect(() => {
    void refreshCount();
    const up = () => {
      setOnline(true);
      void drain();
    };
    const down = () => setOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    const tick = setInterval(() => void drain(), 15_000);
    void drain();
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
      clearInterval(tick);
    };
  }, [drain, refreshCount]);

  const enqueue = React.useCallback<Enqueue>(
    async (scan, at = {}) => {
      // One ticket lets one person in: a second scan of it while it waits is not saved again.
      // At a station: one visit per station counts, so the same ticket there isn't saved twice.
      const earlier = await scanQueue.find(eventId, scan.code, { door: scan.door, purpose: at.purpose });
      if (earlier) return { saved: false, earlier };
      await scanQueue.add({ ...scan, eventId, queuedAt: new Date().toISOString(), ...(at.purpose ? { purpose: at.purpose } : {}) });
      await refreshCount();
      return { saved: true };
    },
    [eventId, refreshCount]
  );

  return { online, queued, retrying, enqueue, drain };
}

export function useWalkup(key: string | null, eventId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: WalkupBody) => registerWalkup(key, eventId, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: gateKey(eventId) }),
  });
}

export function useGuestSearch(key: string | null, eventId: number, q: string) {
  return useQuery({
    queryKey: [...gateKey(eventId), "search", q],
    queryFn: () => searchGuests(key, eventId, q),
    // Three characters at least: the API answers nothing shorter (a whole list, two letters at a time, is not a search).
    enabled: q.trim().length >= SEARCH_MIN,
    placeholderData: keepPreviousData,
    staleTime: 5_000,
  });
}

export function useCheckInByHand(key: string | null, eventId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ registrationId, door }: { registrationId: string; door: string | null }) => checkInByHand(key, eventId, registrationId, door),
    onSuccess: () => qc.invalidateQueries({ queryKey: gateKey(eventId) }),
  });
}

export function useLetInAgain(key: string | null, eventId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ registrationId, door }: { registrationId: string; door: string | null }) => letInAgain(key, eventId, registrationId, door),
    onSuccess: () => qc.invalidateQueries({ queryKey: gateKey(eventId) }),
  });
}

export function useUndoCheckIn(key: string | null, eventId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (registrationId: string) => undoCheckIn(key, eventId, registrationId),
    onSuccess: () => qc.invalidateQueries({ queryKey: gateKey(eventId) }),
  });
}

export function useCaptureContact(key: string | null, eventId: number) {
  return useMutation({
    mutationFn: ({ registrationId, phone }: { registrationId: string; phone: string }) => captureContact(key, eventId, registrationId, phone),
  });
}

/** Missing answers filled at the door; the search reads again so its rows say what is still missing. */
export function useGateAnswers(key: string | null, eventId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ registrationId, answers }: { registrationId: string; answers: Record<string, string | string[]> }) => saveGateAnswers(key, eventId, registrationId, answers),
    onSuccess: () => void qc.invalidateQueries({ queryKey: [...gateKey(eventId), "search"] }),
  });
}

export function useGateStoreOrders(key: string | null, eventId: number, registrationId: string | null, enabled = true) {
  return useQuery({
    queryKey: ["gate", eventId, "store", registrationId ?? ""],
    queryFn: () => fetchGateStoreOrders(key, eventId, registrationId as string),
    enabled: enabled && !!registrationId,
  });
}

export function useGateHandOver(key: string | null, eventId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (orderId: string) => gateHandOver(key, eventId, orderId),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["gate", eventId, "store"] }),
  });
}

export function useGateCatalog(key: string | null, eventId: number, enabled: boolean) {
  return useQuery({ queryKey: ["gate", eventId, "catalog"], queryFn: () => fetchGateCatalog(key, eventId), enabled, staleTime: 30_000 });
}

/** At a swag desk: the guest's quest rewards (and the stations they visited), after a search. */
export function useGateQuestGuest(key: string | null, eventId: number, registrationId: string | null) {
  return useQuery({
    queryKey: [...gateKey(eventId), "quests", registrationId ?? ""],
    queryFn: () => fetchGateQuestGuest(key, eventId, registrationId as string),
    enabled: !!registrationId,
    staleTime: 5_000,
  });
}

/** Hand a quest reward over: the server records the merch handover in the same step. */
export function useHandOverReward(key: string | null, eventId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ claimId, variantLabel, door }: { claimId: string; variantLabel: string | null; door: string | null }) =>
      handOverQuestReward(key, eventId, claimId, { variant_label: variantLabel, door }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: [...gateKey(eventId), "quests"] });
      void qc.invalidateQueries({ queryKey: ["gate", eventId, "merch"] });
    },
  });
}

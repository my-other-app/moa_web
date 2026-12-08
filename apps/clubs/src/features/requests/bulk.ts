import {
  CHUNK_SIZE,
  DECLINE_CHUNK_SIZE,
  MAX_IDS_PER_CALL,
  indiaTime,
  people,
  skippedLines,
  type ApproveResult,
  type DeclineResult,
} from "./schemas";

/**
 * Reviewing many registrations at once, without the browser holding them all.
 *
 * Ids go to the server in chunks (CHUNK_SIZE, never over the server's 500),
 * one after another, so each call is short and the progress bar moves. A
 * call that fails stops the run: what was decided stays decided, and the
 * rest are still waiting, which the summary says. Confirming stops early
 * once the server says no place is left (the rest would only be skipped).
 *
 * "Every waiting request" uses the server's `all_pending`, for confirming
 * and for declining: the oldest waiting, whoever they are, so nothing is
 * loaded first. A request the server skips stays waiting at the front of
 * the queue, so each confirming round asks for the ones it skipped plus the
 * next few; any run stops when a round brings no one new.
 *
 * Pure (the calls are passed in), so every rule is tested without a server.
 */

export interface BulkProgress {
  done: number;
  total: number;
}

export type StopReason = { reason: "event_full" } | { reason: "error"; message: string } | { reason: "stuck" };

export interface BulkOutcome {
  kind: "confirm" | "decline";
  /** How many the club asked about. */
  asked: number;
  /** Confirmed, or declined. */
  done: string[];
  /** Of those confirmed, the ones sent a link to pay (a paid ticket). */
  payLinks: number;
  /** The earliest time one of those has to pay by. */
  payBy: string | null;
  /** id → the server's reason for skipping it. */
  skipped: Map<string, string>;
  /** Never sent: the run stopped first. */
  unsent: number;
  stopped: StopReason | null;
  /** The places left after the last call (confirming); undefined when unknown. */
  placesLeft?: number | null;
  /** Declining: whether they were emailed. */
  notified?: boolean;
  /** O22 decide-then-send: the decisions were kept, nobody was told yet. */
  held?: boolean;
}

export type Progress = (p: BulkProgress) => void;

export function chunk<T>(items: readonly T[], size: number = CHUNK_SIZE): T[][] {
  if (!Number.isInteger(size) || size < 1 || size > MAX_IDS_PER_CALL) throw new Error(`A chunk is 1 to ${MAX_IDS_PER_CALL} ids.`);
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

const messageOf = (e: unknown) => (e instanceof Error && e.message ? e.message : "The server didn't answer.");

function outcome(kind: BulkOutcome["kind"], asked: number): BulkOutcome {
  return { kind, asked, done: [], payLinks: 0, payBy: null, skipped: new Map(), unsent: 0, stopped: null };
}

function absorbApproved(out: BulkOutcome, res: ApproveResult, approved: Set<string>) {
  for (const a of res.approved) {
    if (approved.has(a.id)) continue;
    approved.add(a.id);
    out.skipped.delete(a.id);
    if (a.pay_by) {
      out.payLinks++;
      if (!out.payBy || Date.parse(a.pay_by) < Date.parse(out.payBy)) out.payBy = a.pay_by;
    }
  }
  for (const id of res.held ?? []) {
    if (approved.has(id)) continue;
    approved.add(id);
    out.skipped.delete(id);
    out.held = true;
  }
  for (const s of res.skipped) if (!approved.has(s.id)) out.skipped.set(s.id, s.reason);
  out.placesLeft = res.places_left;
}

/** Confirms these ids, in the order given (queue order: oldest first), a chunk at a time. */
export async function confirmIds(ids: readonly string[], send: (ids: string[]) => Promise<ApproveResult>, onProgress?: Progress, size: number = CHUNK_SIZE): Promise<BulkOutcome> {
  const out = outcome("confirm", ids.length);
  const approved = new Set<string>();
  const parts = chunk(ids, size);
  let sent = 0;
  onProgress?.({ done: 0, total: ids.length });
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]!;
    let res: ApproveResult;
    try {
      res = await send(part);
    } catch (e) {
      out.stopped = { reason: "error", message: messageOf(e) };
      out.unsent = ids.length - sent;
      break;
    }
    absorbApproved(out, res, approved);
    sent += part.length;
    onProgress?.({ done: sent, total: ids.length });
    if (res.places_left === 0 && i < parts.length - 1) {
      out.stopped = { reason: "event_full" };
      out.unsent = ids.length - sent;
      break;
    }
  }
  out.done = [...approved];
  return out;
}

/**
 * Confirms the oldest `total` waiting with `all_pending`, never past them:
 * a round asks for the ones skipped so far plus the next chunk.
 */
export async function confirmAllWaiting(total: number, send: (limit: number) => Promise<ApproveResult>, onProgress?: Progress, size: number = CHUNK_SIZE): Promise<BulkOutcome> {
  const out = outcome("confirm", total);
  const approved = new Set<string>();
  const seen = new Set<string>();
  onProgress?.({ done: 0, total });
  // Each round either brings someone new or ends the run, so it ends; the bound is a backstop.
  for (let round = 0; round < total + 2; round++) {
    const reached = approved.size + out.skipped.size;
    const next = Math.min(size, total - reached);
    if (next <= 0) break;
    if (out.skipped.size + next > MAX_IDS_PER_CALL) {
      // The ones it can't confirm fill the server's window: nobody behind them can be reached this way.
      out.stopped = { reason: "stuck" };
      out.unsent = total - reached;
      break;
    }
    let res: ApproveResult;
    try {
      res = await send(out.skipped.size + next);
    } catch (e) {
      out.stopped = { reason: "error", message: messageOf(e) };
      out.unsent = total - reached;
      break;
    }
    const fresh = [...res.approved.map((a) => a.id), ...(res.held ?? []), ...res.skipped.map((s) => s.id)].filter((id) => !seen.has(id));
    for (const id of fresh) seen.add(id);
    absorbApproved(out, res, approved);
    onProgress?.({ done: Math.min(total, approved.size + out.skipped.size), total });
    if (res.places_left === 0) {
      const left = total - approved.size - out.skipped.size;
      if (left > 0) {
        out.stopped = { reason: "event_full" };
        out.unsent = left;
      }
      break;
    }
    // Nobody new: nobody else is waiting (someone else decided them, or they withdrew).
    if (fresh.length === 0) break;
  }
  out.done = [...approved];
  return out;
}

export interface DeclineOptions {
  notify: boolean;
  note?: string;
}

/** Declines these ids, a chunk at a time. */
export async function declineIds(ids: readonly string[], send: (ids: string[]) => Promise<DeclineResult>, options: DeclineOptions, onProgress?: Progress, size: number = DECLINE_CHUNK_SIZE): Promise<BulkOutcome> {
  const out = { ...outcome("decline", ids.length), notified: options.notify };
  const declined = new Set<string>();
  let sent = 0;
  onProgress?.({ done: 0, total: ids.length });
  for (const part of chunk(ids, size)) {
    let res: DeclineResult;
    try {
      res = await send(part);
    } catch (e) {
      out.stopped = { reason: "error", message: messageOf(e) };
      out.unsent = ids.length - sent;
      break;
    }
    for (const id of [...res.declined, ...(res.held ?? [])]) {
      declined.add(id);
      out.skipped.delete(id);
    }
    if (res.held?.length) out.held = true;
    for (const s of res.skipped) if (!declined.has(s.id)) out.skipped.set(s.id, s.reason);
    sent += part.length;
    onProgress?.({ done: sent, total: ids.length });
  }
  out.done = [...declined];
  return out;
}

/**
 * Declines the oldest `total` waiting with `all_pending`, a round at a
 * time, never past them. A round that declines nobody new ends the run
 * (nobody else is waiting, or what's left is being confirmed right now).
 */
export async function declineAllWaiting(total: number, send: (limit: number) => Promise<DeclineResult>, options: DeclineOptions, onProgress?: Progress, size: number = DECLINE_CHUNK_SIZE): Promise<BulkOutcome> {
  const out = { ...outcome("decline", total), notified: options.notify };
  const declined = new Set<string>();
  onProgress?.({ done: 0, total });
  // Each round declines someone new or ends the run; the bound is a backstop.
  for (let round = 0; round < total + 2; round++) {
    const next = Math.min(size, total - declined.size);
    if (next <= 0) break;
    let res: DeclineResult;
    try {
      res = await send(next);
    } catch (e) {
      out.stopped = { reason: "error", message: messageOf(e) };
      out.unsent = total - declined.size - out.skipped.size;
      break;
    }
    const fresh = [...res.declined, ...(res.held ?? [])].filter((id) => !declined.has(id));
    if (res.held?.length) out.held = true;
    for (const id of fresh) {
      declined.add(id);
      out.skipped.delete(id);
    }
    for (const s of res.skipped) if (!declined.has(s.id)) out.skipped.set(s.id, s.reason);
    onProgress?.({ done: Math.min(total, declined.size + out.skipped.size), total });
    if (fresh.length === 0) break;
  }
  out.done = [...declined];
  return out;
}

// ─── The summary ────────────────────────────────────────────────────────

export interface OutcomeSummary {
  tone: "admit" | "caution" | "refuse";
  /** "38 confirmed, 12 skipped". */
  title: string;
  /** The reasons and what happens next, in plain words. */
  lines: string[];
}

const num = (n: number) => n.toLocaleString("en-IN");

/** "the other person wasn't sent", "the other 40 people weren't sent". */
const theOthers = (n: number, one: string, many: string) => (n === 1 ? `the other person ${one}` : `the other ${num(n)} people ${many}`);
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * The outcome in plain words. `name`: the one person it was about (a row's
 * own decision), so the title reads "Meera Nair is declined".
 */
export function summarise(o: BulkOutcome, name?: string | null): OutcomeSummary {
  const done = o.done.length;
  const skipped = o.skipped.size;
  const verb = o.kind === "confirm" ? "confirmed" : "declined";
  const one = Boolean(name) && o.asked === 1 && done === 1;
  // O22: kept, not sent: say so, and nothing about tickets or emails yet.
  if (o.held) {
    const title = `${one ? `${name} is marked ${verb}` : `${num(done)} marked ${verb}`}${skipped > 0 ? `, ${num(skipped)} skipped` : ""} — not sent yet`;
    const lines = [`Nobody is told until you press Send outcomes${skipped > 0 ? `. Skipped: ${skippedLines(o.skipped.values()).map((l) => l.text).join("; ")}` : ""}.`];
    return { title, lines, tone: skipped > 0 || o.unsent > 0 ? "caution" : "admit" };
  }
  const head = one
    ? `${name} is ${verb}`
    : o.kind === "decline" && done > 0
      ? `${num(done)} ${verb}${o.notified ? " and emailed" : ", not emailed"}`
      : `${num(done)} ${verb}`;
  const title = skipped > 0 ? `${head}, ${num(skipped)} skipped` : head;

  const lines: string[] = [];
  if (one && o.kind === "decline") lines.push(o.notified ? "They were emailed to say so." : "They weren't emailed.");
  if (skipped > 0) lines.push(`Skipped: ${skippedLines(o.skipped.values()).map((l) => l.text).join("; ")}.`);
  if (o.kind === "confirm" && done > 0) {
    const free = done - o.payLinks;
    if (o.payLinks > 0) {
      lines.push(
        `${free > 0 ? `${people(free)} got their ticket by email. ` : ""}${o.payLinks === 1 ? "1 person has a paid ticket and was" : `${num(o.payLinks)} people have a paid ticket and were`} sent a link to pay; ${o.payLinks === 1 ? "their ticket is" : "their tickets are"} held until ${indiaTime(o.payBy)}. If ${o.payLinks === 1 ? "it isn't" : "they aren't"} paid by then, ${o.payLinks === 1 ? "the registration expires" : "those registrations expire"}.`,
      );
    } else {
      lines.push(done === 1 ? "Their ticket is on its way by email." : "Their tickets are on their way by email.");
    }
  }
  const stop = o.stopped;
  if (stop?.reason === "event_full" && o.unsent > 0) {
    lines.push(`The event filled up, so ${theOthers(o.unsent, "wasn't sent", "weren't sent")}. They're still under review.`);
  } else if (stop?.reason === "stuck" && o.unsent > 0) {
    lines.push(
      `The oldest registrations under review can't be confirmed (see why above), so ${o.unsent === 1 ? "the person behind them wasn't" : `the ${num(o.unsent)} people behind them weren't`} reached. Tick the ones you want and confirm them.`,
    );
  } else if (stop?.reason === "error") {
    lines.push(`Stopped: ${stop.message} ${o.unsent > 0 ? `${capital(theOthers(o.unsent, "wasn't sent and is", "weren't sent and are"))} still under review. Try again.` : "Try again."}`);
  }
  const tone: OutcomeSummary["tone"] = stop?.reason === "error" ? "refuse" : skipped > 0 || o.unsent > 0 || done === 0 ? "caution" : "admit";
  return { tone, title, lines };
}

/**
 * What a confirmation of `count` will do with `placesLeft` (null: no cap):
 * the warning before it is sent, or null when they all fit.
 */
export function overCapacity(count: number, placesLeft: number | null | undefined): { full: boolean; text: string } | null {
  if (placesLeft === null || placesLeft === undefined || count <= placesLeft) return null;
  if (placesLeft <= 0) return { full: true, text: "No places are left, so nobody can be confirmed. Raise the places under Settings, or wait for someone to cancel." };
  return {
    full: false,
    text: `Only ${num(placesLeft)} ${placesLeft === 1 ? "place is" : "places are"} left. Only the first ${num(placesLeft)} in order (oldest registration first) will be confirmed; ${theOthers(count - placesLeft, "stays", "stay")} under review.`,
  };
}

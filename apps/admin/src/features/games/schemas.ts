import { z } from "zod";

/**
 * The platform's view of the two event games (Hero Cards and the Scavenger
 * Hunt; feature-register/games/CONTRACT.md §3, GET /admin/games/overview).
 * Every number is read leniently: a missing field is zero, and a row that
 * cannot be read is left out, so one odd row never blanks the page.
 */

const count = z.number().catch(0);
const text = z.string().catch("");

// "Connected now" is one platform number (totals.connected_now), not one per game.
// Proposed (batch 19), GM1: optional, null on today's server (the tile or row says "—").
const maybe = z.number().nullish().catch(null).transform((v) => v ?? null);

const cardsTotals = z
  .object({ events: count, players: count, reveals: count, collects: count, decks_completed: count, prizes_claimed: maybe })
  .catch({ events: 0, players: 0, reveals: 0, collects: 0, decks_completed: 0, prizes_claimed: null });

const huntTotals = z
  .object({ events: count, players: count, claims: count, hunts_completed: count, started: maybe, avg_minutes: maybe, connected_now: maybe })
  .catch({ events: 0, players: 0, claims: 0, hunts_completed: 0, started: null, avg_minutes: null, connected_now: null });

export const gameRowSchema = z.object({
  club_id: z.union([z.number(), z.string()]).nullish().catch(null),
  club_name: text,
  event_id: z.union([z.number(), z.string()]),
  event_name: text,
  slug: z.string().nullish().catch(null).transform((v) => v ?? null),
  event_datetime: z.string().nullish().catch(null).transform((v) => v ?? null),
  cards_on: z.boolean().catch(false),
  hunt_on: z.boolean().catch(false),
  players: count,
  connected_now: count,
  reveals: count,
  collects: count,
  hunt_claims: count,
  decks_completed: count,
  hunts_completed: count,
});
export type GameRow = z.infer<typeof gameRowSchema>;

/** A plan, which games it includes, and how many clubs are on it. */
const planCount = z.object({
  plan: text,
  name: text,
  game_cards: z.boolean().catch(false),
  game_hunt: z.boolean().catch(false),
  clubs: count,
});

export const gamesOverviewSchema = z.object({
  totals: z
    .object({
      cards: cardsTotals,
      hunt: huntTotals,
      events: count,
      players: count,
      connected_now: count,
      /* Proposed (batch 19): every event in the range ("of 412 events"), clubs with a game on and with both, check-ins at game events ("61% of check-ins"). */
      events_in_range: maybe,
      clubs: maybe,
      clubs_both: maybe,
      checkins: maybe,
    })
    .catch({ cards: cardsTotals.parse({}), hunt: huntTotals.parse({}), events: 0, players: 0, connected_now: 0, events_in_range: null, clubs: null, clubs_both: null, checkins: null }),
  rows: z
    .array(z.unknown())
    .catch([])
    .transform((rows) =>
      rows.flatMap((r): GameRow[] => {
        const p = gameRowSchema.safeParse(r);
        return p.success ? [p.data] : [];
      }),
    ),
  plans: z
    .array(z.unknown())
    .catch([])
    .transform((rows) =>
      rows.flatMap((r) => {
        const p = planCount.safeParse(r);
        return p.success ? [p.data] : [];
      }),
    ),
  /** Clubs whose plan includes each game. */
  clubs_with: z.object({ game_cards: count, game_hunt: count }).catch({ game_cards: 0, game_hunt: 0 }),
  /* Batch 6 GM1 server paging: `limit` is a number only when the server paged the rows (undefined on an older server, which sends every row). */
  q: z.string().nullish().catch(null),
  limit: z.number().nullish().catch(null),
  next_cursor: z.string().nullish().catch(null),
});
export type GamesOverview = z.infer<typeof gamesOverviewSchema>;

/** What the date range sends: whole days, either end open. */
export interface GamesRange {
  from: string;
  to: string;
  /** Batch 6: words of 3+ letters (422 QUERY_TOO_SHORT otherwise), a page size (1–100) and the cursor of the page before. An older server ignores them. */
  q?: string | undefined;
  /** Proposed (batch 19): "players" = most players first (GM1). An older server keeps its date order. */
  sort?: "players" | undefined;
  limit?: number | undefined;
  after?: string | null | undefined;
}

/** Players connected anywhere right now: totals.connected_now, else the sum of the rows. */
export function connectedNow(o: GamesOverview): number {
  return o.totals.connected_now || o.rows.reduce((s, r) => s + r.connected_now, 0);
}

/** Which games an event runs, in words. */
export function gamesOf(r: Pick<GameRow, "cards_on" | "hunt_on">): string {
  if (r.cards_on && r.hunt_on) return "Hero Cards and Scavenger Hunt";
  if (r.cards_on) return "Hero Cards";
  if (r.hunt_on) return "Scavenger Hunt";
  return "None on";
}

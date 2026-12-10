import { api } from "@moa/app-kit";

import { gamesOverviewSchema, type GamesRange } from "./schemas";

export async function fetchGamesOverview(range: GamesRange) {
  return gamesOverviewSchema.parse(
    await api.get<unknown>("/api/v1/admin/games/overview", {
      query: { from: range.from || undefined, to: range.to || undefined, q: range.q || undefined, sort: range.sort, limit: range.limit || undefined, after: range.after || undefined },
    }),
  );
}

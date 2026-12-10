import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";

/**
 * Ratings are anonymous to clubs (BATCH8 item 5). GET /events/ratings/{id}
 * sends `user: null` and a name only when the guest ticked show-my-name. An
 * older server still sends `user`; the panel never shows it.
 */
const reviews = [
  { id: "r1", rating: 5, review: "Best hack night yet", created_at: "2026-10-12T10:00:00Z", user: null, name: "Meera N.", name_shown: true },
  { id: "r2", rating: 4, review: "Good snacks", created_at: "2026-10-12T11:00:00Z", user: null, name: null, name_shown: false },
  { id: "r3", rating: 3, review: null, created_at: "2026-10-12T12:00:00Z", user: { id: 3, username: "noor", full_name: "Noor Ali", profile: null } },
];

vi.mock("@moa/app-kit", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@moa/app-kit")>();
  return {
    ...actual,
    api: {
      get: vi.fn(async (path: string) => {
        if (path === "/api/v1/events/ratings/42") return { items: reviews, limit: 20, offset: 0, total: null, next: null };
        throw new Error(`unstubbed GET ${path}`);
      }),
      post: vi.fn(),
      put: vi.fn(),
      patch: vi.fn(),
      del: vi.fn(),
    },
  };
});

const { render } = await import("@/test/render");
const { EventReviewsPanel, reviewPageSchema } = await import("./index");

describe("an event's reviews", () => {
  it("drops whoever rated, even from an older server", () => {
    const page = reviewPageSchema.parse({ items: reviews });
    expect(page.items[2]).not.toHaveProperty("user");
    expect(page.items[2]!.name_shown).toBe(false);
  });

  it("shows a name only when the guest shared it, and no faces", async () => {
    const { container } = render(<EventReviewsPanel eventId={42} rating={4} totalRatings={3} finished />);
    expect(await screen.findByText("Meera N.")).toBeInTheDocument();
    expect(screen.getAllByText("A guest")).toHaveLength(2);
    expect(screen.queryByText("Noor Ali")).toBeNull();
    expect(container.querySelector("img")).toBeNull();
  });
});

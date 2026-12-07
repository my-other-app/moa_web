import { describe, expect, it } from "vitest";

import { eventsFiguresSchema } from "@/features/events/schemas";

import { waitingItems } from "./events";

const NOW = new Date("2026-12-12T10:15:00+05:30").getTime();
const figures = (attention: object) =>
  eventsFiguresSchema.parse({ upcoming: 1, registered: 0, collected: 0, outstanding: 0, attention, past: 0, drafts: 0, generated_at: new Date(NOW).toISOString() });

describe("events · what's waiting on you (F42.1)", () => {
  it("orders the day's items and links each to its /v2 page (the gate stays full-screen)", () => {
    const items = waitingItems(
      figures({
        doors_open: [{ id: 1, name: "DevJam Kochi" }],
        requests_pending: [{ id: 2, name: "Gemini Hackathon", count: 23 }],
        closing_soon: [{ id: 2, name: "Gemini Hackathon", at: "2026-12-18T18:29:00Z" }],
        unmarked: [{ id: 3, name: "Study Jam" }],
        stale_drafts: [{ id: 4, name: "Flutter Forward Kochi", at: "2027-01-09T04:30:00Z" }],
      }),
      NOW
    );
    expect(items.map((i) => i.tag)).toEqual(["Now", "Review", "Closing", "Attendance", "Draft"]);
    expect(items.map((i) => i.href)).toEqual(["/gate/1", "/v2/events/2/guests/review", "/v2/events/2/promotion/links", "/v2/events/3/guests", "/v2/events/4/setup"]);
    expect(items[1]!.title).toBe("23 registrations to review");
    // Within the coming week the weekday alone, else the date.
    expect(items[2]!.title).toBe("Sign-up for Gemini Hackathon closes Fri");
    expect(items[4]!.title).toBe("Flutter Forward Kochi is Sat 9 Jan and still a draft");
  });

  it("is empty when nothing needs the club", () => {
    expect(waitingItems(figures({}), NOW)).toEqual([]);
  });
});

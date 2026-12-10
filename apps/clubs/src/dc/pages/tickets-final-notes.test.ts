import { describe, expect, it } from "vitest";
import { finalNotes } from "./event-setup-tickets";

const row = (name: string, capacity: number | null, sold: number, came: number | null, walkIns: number | null = null) => ({ name, capacity, sold, came, walkIns });

describe("F8.5 what the numbers say", () => {
  it("writes Figma's three notes from the per-type counts", () => {
    const notes = finalNotes([row("General", 300, 266, 205, 38), row("App Track", 80, 63, 53, 0), row("Business Track", 60, 60, 30, 0)], 38);
    expect(notes).toEqual([
      { title: "Business Track filled first — half didn’t come", body: "60 taken, 30 came. Next time: a waitlist, or ask people to confirm the day before." },
      { title: "Walk-ins all came", body: "38 people registered at the door, all on General." },
      { title: "App Track had room to spare", body: "17 of 80 seats stayed empty." },
    ]);
  });

  it("without per-type turnout, a full type just filled up", () => {
    const notes = finalNotes([row("General", 100, 100, null), row("VIP", 20, 20, null)], 0);
    expect(notes.map((x) => x.title)).toEqual(["General filled up", "VIP filled up"]);
    expect(notes[0]!.body).toBe("All 100 places taken. Next time: more places, or a waitlist.");
  });

  it("names no type for walk-ins spread over several, and skips types with no cap", () => {
    const notes = finalNotes([row("A", null, 40, 30, 3), row("B", null, 10, 8, 2)], 5);
    expect(notes).toEqual([{ title: "Walk-ins all came", body: "5 people registered at the door." }]);
  });
});

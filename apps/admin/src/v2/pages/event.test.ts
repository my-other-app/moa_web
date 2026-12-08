import { describe, expect, it } from "vitest";
import { pct, whenLine } from "./event";
import { guestFixRow } from "../data/batch6";

describe("E2 event page", () => {
  it("words the when line", () => {
    expect(whenLine("2026-12-20T03:30:00Z", 9)).toBe("Sun 20 Dec 2026, 9:00–18:00");
    expect(whenLine(null, 2)).toBeNull();
  });
  it("rounds the sign-up rate", () => {
    expect(pct(4.6)).toBe("4.6%");
    expect(pct(12.4)).toBe("12%");
  });
  it("words guest fixes", () => {
    expect(guestFixRow({ kind: "unknown_college", college: "MEC Kochi", guests: 2 })).toEqual({ title: "Unknown college", line: "2 guests typed “MEC Kochi”", button: "Match college" });
    expect(guestFixRow({ kind: "duplicate", name: "Joel Mathew" }).line).toBe("Joel Mathew signed up twice");
    expect(guestFixRow({ kind: "bounced_email", name: "Sana Joseph", email: "s@x.cm" }).line).toBe("Email bounced · s@x.cm");
  });
});

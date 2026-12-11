import { describe, expect, it } from "vitest";

import type { LeadRow } from "@/features/leads";

import { BOARD_COLUMNS, cardMeta, cardStatus, leadsQuery } from "./leads";

describe("L1 leads", () => {
  it("asks the server for the board's stages, Mine as the owner, and due as overdue", () => {
    expect(leadsQuery("board", 7, "", undefined, "value", 1, 25)).toMatchObject({ view: "board", sort: undefined, pageSize: 100 });
    expect(leadsQuery("mine", 7, " mec ", "college", undefined, 2, 25)).toMatchObject({ view: "table", owner: 7, q: "mec", type: "college", page: 2, pageSize: 25 });
    expect(leadsQuery("due", null, "", undefined, "name", 1, 25)).toMatchObject({ due: "overdue", sort: "name", order: "asc" });
    expect(leadsQuery("table", null, "", undefined, "value", 1, 25)).toMatchObject({ sort: "value", order: "desc" });
  });

  it("draws Figma's five columns over the seven stages", () => {
    expect(BOARD_COLUMNS.map((c) => c.label)).toEqual(["New", "Talking", "Proposal", "Won", "Lost"]);
    expect(BOARD_COLUMNS.flatMap((c) => c.stages)).toEqual(["new", "contacted", "meeting", "proposal", "negotiation", "won", "lost"]);
  });

  it("words a card's line and corner", () => {
    const now = new Date("2026-12-07T04:00:00Z"); // Mon 7 Dec, 09:30 IST
    const base: LeadRow = { id: 1, name: "X", type: "college", stage: "new", owner: null, value_inr: 40000, next_follow_up: null, overdue: false, contacts_count: 0 };
    const reasons = new Map([["price", "Price"]]);
    const fu = (due_at: string, title = "Call") => ({ id: 1, due_at, kind: "call", title });
    expect(cardMeta({ ...base, value_period: "year" })).toBe("College · ₹40,000/yr");
    expect(cardMeta({ ...base, stage: "won", type: "club", plan_name: "Pro yearly" })).toBe("Club · Pro yearly");
    expect(cardMeta({ ...base, stage: "lost", type: "company", lost_note: "went elsewhere" })).toBe("Company · went elsewhere");
    expect(cardStatus({ ...base, next_follow_up: fu("2026-12-08T11:00:00+05:30") }, reasons, now)).toEqual({ text: "Call Tue" });
    expect(cardStatus({ ...base, next_follow_up: fu("2026-12-18T11:00:00+05:30") }, reasons, now)).toEqual({ text: "Call 18 Dec" });
    expect(cardStatus({ ...base, next_follow_up: fu("2026-12-07T17:00:00+05:30") }, reasons, now)).toEqual({ tag: "warn", text: "Due today" });
    expect(cardStatus({ ...base, next_follow_up: fu("2026-12-05T17:00:00+05:30") }, reasons, now)).toEqual({ tag: "bad", text: "Overdue" });
    expect(cardStatus({ ...base, last_inbound_at: "2026-12-07T08:00:00+05:30" }, reasons, now)).toEqual({ tag: "warn", text: "Wrote today" });
    expect(cardStatus({ ...base, stage: "won", closed_at: "2026-12-02T10:00:00+05:30" }, reasons, now)).toEqual({ text: "Won 2 Dec" });
    expect(cardStatus({ ...base, stage: "lost", lost_reason: "price" }, reasons, now)).toEqual({ text: "Price" });
    expect(cardStatus({ ...base, last_activity_kind: "email" }, reasons, now)).toEqual({ text: "Email sent" });
    expect(cardStatus(base, reasons, now)).toEqual({ text: "Waiting" });
  });
});

describe("TR1 team reports", () => {
  it("turns a period into dates", async () => {
    const { periodRange, rowName, rowFigures } = await import("./team-reports");
    const now = new Date("2026-12-08T06:00:00Z");
    expect(periodRange("this", now)).toEqual({ from: "2026-12-01", to: "2026-12-08" });
    expect(periodRange("last", now)).toEqual({ from: "2026-11-01", to: "2026-11-30" });
    expect(periodRange("three", now)).toEqual({ from: "2026-10-01", to: "2026-12-08" });
    expect(rowName({ name: "Kavya", cases: 3 })).toBe("Kavya");
    expect(rowFigures({ id: 4, cases: 3 })).toBe("3 cases");
  });
});

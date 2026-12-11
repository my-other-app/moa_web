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

  it("words the period, the medians and the bars as Figma does", async () => {
    const { periodWords, durationWords, barShare } = await import("./team-reports");
    expect(periodWords({ from: "2026-11-01", to: "2026-11-30" })).toBe("November 2026");
    expect(periodWords({ from: "2026-10-01", to: "2026-12-07" })).toBe("October – December 2026");
    expect(durationWords(2 + 10 / 60)).toBe("2 h 10 min");
    expect(durationWords(2 + 5 / 60)).toBe("2 h 05 min");
    expect(durationWords(4)).toBe("4 h");
    expect(durationWords(0.5)).toBe("30 min");
    expect(durationWords(null)).toBe("—");
    expect([52, 41, 33, 22].map((v) => barShare(v, 52))).toEqual([1, 0.8, 0.65, 0.4]);
    expect(barShare(1, 1000)).toBe(0.05);
    expect(barShare(0, 10)).toBe(0);
  });
});

describe("LD1 lead page", () => {
  it("words a follow-up's time and the timeline as Figma does", async () => {
    const { whenWords, activityTitle, activityLine } = await import("./lead");
    const now = new Date("2026-12-07T04:00:00Z");
    expect(whenWords("2026-12-08T11:00:00+05:30")).toBe("Tue 8 Dec · 11:00");
    expect(whenWords(null)).toBe("No date");
    expect(activityTitle("call", "Rahul P.")).toBe("Call · Rahul P.");
    expect(activityTitle("email", "Rahul P.")).toBe("Email sent · Rahul P.");
    expect(activityTitle("created", "Kavya P.")).toBe("Lead created · Kavya P.");
    expect(activityLine("call", "Quote with GST.", "2026-12-03T15:00:00+05:30", now)).toBe("“Quote with GST.” · 3 Dec");
    expect(activityLine("email", "Shared the plan", "2026-11-28T12:00:00+05:30", now)).toBe("Shared the plan · 28 Nov");
  });
});

describe("TS1 team settings", () => {
  it("words the desk settings and saved-reply usage as Figma does", async () => {
    const { hoursWords, keptWords, usedWords } = await import("./team-settings");
    expect(hoursWords({ days: [0, 1, 2, 3, 4, 5], start: "09:00", end: "19:00" })).toBe("Mon–Sat · 9:00–19:00");
    expect(hoursWords({ days: ["mon", "wed", "fri"], start: "10:00", end: "17:30" })).toBe("Mon, Wed, Fri · 10:00–17:30");
    expect(keptWords(365)).toBe("1 year");
    expect(keptWords(730)).toBe("2 years");
    expect(keptWords(90)).toBe("90 days");
    expect(usedWords({ used_this_month: 46 })).toBe("Used 46× this month");
    expect(usedWords({ used_this_month: 0 })).toBe("Not used this month");
    expect(usedWords({ used_this_month: null })).toBeNull();
  });
});

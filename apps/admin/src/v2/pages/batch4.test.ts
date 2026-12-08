import { describe, expect, it } from "vitest";

import { earlierReportsLabel, partAmount, toldRecently, validOwnerEmail, validOwnerQuestion } from "../data/batch4";
import { PUSH_CONFIRM_WORD, lastOpened, pushSendBody, type PushInput } from "../data/console";
import { announcementKpis, bigIgnored } from "./announcements-data";
import { moderationIgnored, standingCell } from "./clubs";
import { filterIgnored } from "./flagged";
import { paymentQuery, sourceIgnored, sourceOf } from "./payments";

const push: PushInput = { title: "Hi", body: "There", topic_ids: [] };

describe("O1 push (batch 4 B)", () => {
  it("adds the typed word only to a real send", () => {
    expect(pushSendBody(push).confirm).toBe(PUSH_CONFIRM_WORD);
    expect(pushSendBody({ ...push, dry_run: true }).confirm).toBeUndefined();
    expect(pushSendBody({ ...push, test: true }).confirm).toBeUndefined();
  });
  it("reads opened % from the newest push that has one; null on an older server", () => {
    expect(lastOpened([{ opened_pct: null }, { opened_pct: 41.5, turned_off: 3 }] as never)).toEqual({ pct: 41.5, turnedOff: 3 });
    expect(lastOpened([{ title: "x" }] as never)).toBeNull();
  });
});

describe("N5 reports (batch 4 C)", () => {
  it("says how many earlier reports, and upheld", () => {
    expect(earlierReportsLabel({ reports: 3, upheld: 1 })).toBe("3 earlier reports, 1 upheld");
    expect(earlierReportsLabel({ reports: 1, upheld: 0 })).toBe("1 earlier report");
    expect(earlierReportsLabel({ reports: 0, upheld: 0 })).toBeNull();
    expect(earlierReportsLabel(null)).toBeNull();
  });
  it("spots a server that ignored the reason or author filter", () => {
    const rows = [
      { reason: "spam", target_author: { id: 4, name: "A", avatar: null } },
      { reason: "hate", target_author: { id: 5, name: "B", avatar: null } },
    ];
    expect(filterIgnored(rows as never, "spam", null)).toBe(true);
    expect(filterIgnored(rows.slice(0, 1) as never, "spam", 4)).toBe(false);
    expect(filterIgnored(rows as never, "", 4)).toBe(true);
    expect(filterIgnored(rows as never, "", null)).toBe(false);
  });
});

describe("CLL1 standing (batch 4 D)", () => {
  it("treats rows without the asked standing as an older server", () => {
    expect(moderationIgnored("warned", [{ moderation_state: "warned" }])).toBe(false);
    expect(moderationIgnored("warned", [{ moderation_state: null }])).toBe(true);
    expect(moderationIgnored("all", [{ moderation_state: null }])).toBe(false);
  });
  it("writes a row's standing with its date", () => {
    expect(standingCell({ moderation_state: "warned", moderation_at: "2026-12-07T10:00:00Z" })).toBe("Warned 7 Dec");
    expect(standingCell({ moderation_state: "blocked", moderation_at: null })).toBe("Blocked");
    expect(standingCell({ moderation_state: "ok", moderation_at: null })).toBeNull();
    expect(standingCell({ moderation_state: null, moderation_at: null })).toBeNull();
  });
});

describe("CA1 announcements (batch 4 E)", () => {
  const row = { club_name: "A", sent_count: 100, read_count: 40 };
  it("sums opened over the page and counts distinct clubs", () => {
    const k = announcementKpis([
      { ...row, club_id: 1, opened_pct: 40, reported: 2, at_limit: true },
      { ...row, club_id: 1, opened_pct: 40, reported: 2, at_limit: true },
      { ...row, club_id: 2, sent_count: 100, read_count: 0, opened_pct: 0, reported: 0, at_limit: false },
    ]);
    expect(k).toEqual({ openedPct: 26.7, reportedClubs: 1, atLimit: 1 });
  });
  it("gives no figures from an older server", () => {
    expect(announcementKpis([{ ...row }])).toEqual({ openedPct: null, reportedClubs: null, atLimit: null });
  });
  it("spots an ignored big filter", () => {
    expect(bigIgnored([{ big: true }])).toBe(false);
    expect(bigIgnored([{ big: null }])).toBe(true);
  });
});

describe("M2 tickets vs store (batch 4 item 2)", () => {
  it("asks the server for the source and no status", () => {
    expect(paymentQuery("tickets", undefined, "", undefined, 0, 25)).toMatchObject({ source: "ticket", status: undefined });
    expect(paymentQuery("store", undefined, "", undefined, 0, 25)).toMatchObject({ source: "store", status: undefined });
    expect(paymentQuery("failed", undefined, "", undefined, 0, 25)).toMatchObject({ source: undefined, status: "failed" });
    expect(sourceOf("all")).toBeNull();
  });
  it("shows each view's part of one payment", () => {
    const p = { amount: 700, ticket_amount: 500, merch_amount: 200 };
    expect(partAmount(p, "ticket")).toBe(500);
    expect(partAmount(p, "store")).toBe(200);
    expect(partAmount(p, null)).toBe(700);
  });
  it("treats rows without parts as an older server", () => {
    expect(sourceIgnored("tickets", [{ ticket_amount: null, merch_amount: null }])).toBe(true);
    expect(sourceIgnored("tickets", [{ ticket_amount: 500, merch_amount: 0 }])).toBe(false);
    expect(sourceIgnored("all", [{ ticket_amount: null, merch_amount: null }])).toBe(false);
  });
});

describe("small batch 4 rules", () => {
  it("tell the club: once a day", () => {
    const now = new Date("2026-12-09T12:00:00Z");
    expect(toldRecently("2026-12-09T01:00:00Z", now)).toBe(true);
    expect(toldRecently("2026-12-08T01:00:00Z", now)).toBe(false);
    expect(toldRecently(null, now)).toBe(false);
  });
  it("email owner: subject ≤150 and a message", () => {
    expect(validOwnerEmail("Hello", "Body")).toBe(true);
    expect(validOwnerEmail("", "Body")).toBe(false);
    expect(validOwnerEmail("x".repeat(151), "Body")).toBe(false);
  });
  it("ask an owner: 3 to 2000 characters", () => {
    expect(validOwnerQuestion("ok?")).toBe(true);
    expect(validOwnerQuestion("  ")).toBe(false);
  });
});

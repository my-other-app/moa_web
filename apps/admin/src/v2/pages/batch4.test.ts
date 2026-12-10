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

describe("H1 Home", () => {
  it("greets by India time", async () => {
    const { greeting } = await import("./home");
    expect(greeting(new Date("2026-12-09T03:00:00Z"))).toBe("Good morning");
    expect(greeting(new Date("2026-12-09T08:00:00Z"))).toBe("Good afternoon");
    expect(greeting(new Date("2026-12-09T14:00:00Z"))).toBe("Good evening");
  });
  it("lists queues the admin can open, empty ones dropped", async () => {
    const { shownQueues, fallbackQueues } = await import("./home");
    const q = (key: string, count: number, late = 0) => ({ key, label: key, count, late, oldest_at: null, due_at: null, due_soon: null, dead_today: null });
    const all = [q("support", 2, 1), q("flagged_content", 9), q("disputes", 0), q("jobs_stuck", 4), q("unknown", 5)];
    expect(shownQueues(all, () => true).map((x) => x.key)).toEqual(["support", "flagged_content", "jobs_stuck"]);
    expect(shownQueues(all, (h) => h !== "/v2/jobs").map((x) => x.key)).toEqual(["support", "flagged_content"]);
    expect(fallbackQueues({ "my-day": 1, support: 3, mail: 0, whatsapp: 2, flagged: 0, clubs: 0, disputes: 0 }).filter((x) => x.count).map((x) => x.key)).toEqual(["support", "whatsapp_unanswered"]);
  });
  it("words H1's rows as drawn, most urgent first, mail and WhatsApp as one row", async () => {
    const { queueLines } = await import("../data/home");
    const now = new Date("2026-12-07T04:00:00Z");
    const q = (key: string, count: number, more: Record<string, unknown> = {}) => ({ key, label: "", count, late: null, oldest_at: null, due_at: null, due_soon: null, dead_today: null, ...more });
    const lines = queueLines(
      [q("duplicate_speakers", 3), q("whatsapp_unanswered", 2), q("support", 12, { late: 3 }), q("disputes", 2, { due_at: "2026-12-09T12:30:00Z" }), q("mail_unanswered", 3), q("jobs_stuck", 1, { oldest_at: "2026-12-07T03:20:00Z", job_name: "Send certificate emails" }), q("flagged_content", 5, { top_reason: { label: "harassment", count: 2 } })],
      now,
    );
    expect(lines.map((l) => [l.title, l.detail, l.tag.text])).toEqual([
      ["Disputes", "2 open · the first must be answered by Wed 9 Dec", "Due in 2 days"],
      ["Support cases", "12 open · 3 past their reply time", "3 late"],
      ["Flagged content", "5 reports · 2 for harassment", "5 new"],
      ["Mail and WhatsApp", "3 unread emails · 2 WhatsApp chats waiting", "5 unread"],
      ["Background jobs", "“Send certificate emails” stuck for 40 minutes", "1 stuck"],
      ["Duplicate speakers", "3 possible duplicates to merge", "3 pairs"],
    ]);
  });
  it("describes health parts", async () => {
    const { healthDetail } = await import("../data/home");
    expect(healthDetail("mail", { last_24h: { delivered_pct: 98.2 } })).toBe("98.2% delivered, last 24 h");
    expect(healthDetail("mail", { today: { delivered_pct: 98.6 } })).toBe("98.6% delivered today");
    expect(healthDetail("webhooks", { failing: 2 })).toBe("2 endpoints failing");
    expect(healthDetail("whatsapp", { templates: { approved: 5, total: 5 } })).toBe("Templates approved");
    expect(healthDetail("webhooks", { failing: 0 })).toBe("none failing");
    expect(healthDetail("queue", { stuck: 2, waiting: 10 })).toBe("2 stuck · 10 waiting");
    expect(healthDetail("payments", {})).toBe("Razorpay answering");
    expect(healthDetail("mail", null)).toBeNull();
  });
});

describe("NT1 / NT2 bell", () => {
  it("leads an owner's ask to its case and moves today's links under /v2", async () => {
    const { alertHref, alertAction } = await import("../data/alerts");
    expect(alertHref({ kind: "owner_asked", club: null, subscription_id: null, data: { case_id: 42 } })).toBe("/v2/support/42");
    expect(alertHref({ kind: "content_reported", club: null, subscription_id: null, data: null })).toBe("/v2/flagged");
    expect(alertHref({ kind: "job_dead", club: null, subscription_id: null, data: null })).toBe("/v2/jobs");
    expect(alertHref({ kind: "club_applied", club: { id: 7, name: "X" }, subscription_id: null, data: null })).toBe("/v2/clubs/7");
    expect(alertAction("owner_asked")).toBe("Respond");
    expect(alertAction("job_dead")).toBe("View job");
    expect(alertAction("club_applied")).toBe("Review");
    expect(alertAction("payment_received")).toBe("Open");
  });
  it("groups by India day", async () => {
    const { groupByDay } = await import("./notifications");
    const now = new Date("2026-12-09T12:00:00Z");
    const a = (id: string, at: string) => ({ id, kind: "job_dead", title: "t", created_at: at, read: false }) as never;
    const g = groupByDay([a("1", "2026-12-09T10:00:00Z"), a("2", "2026-12-08T20:00:00Z"), a("3", "2026-12-08T10:00:00Z"), a("4", "2026-12-06T10:00:00Z")], now);
    expect(g.map((x) => [x.day, x.items.length])).toEqual([["Today", 2], ["Yesterday", 1], ["Sun, 6 Dec", 1]]);
  });
});

describe("NT1 / NT2 rows", () => {
  it("draws Figma's short tags and India times", async () => {
    const { alertTag, alertTime } = await import("../shell/bell-panel");
    expect(alertTag("payment_disputed")).toEqual({ label: "Dispute", tone: "bad" });
    expect(alertTag("club_applied")).toEqual({ label: "Club applied", tone: "info" });
    expect(alertTag("subscription_past_due").tone).toBe("bad");
    const now = new Date("2026-12-07T10:00:00+05:30");
    expect(alertTime("2026-12-07T09:52:00+05:30", true, now)).toBe("9:52");
    expect(alertTime("2026-12-06T23:59:00+05:30", false, now)).toBe("23:59");
    expect(alertTime("2026-12-06T23:59:00+05:30", true, now)).toBe("Yesterday, 23:59");
  });
});

describe("K1 ⌘K", () => {
  it("turns the one search into rows in K1's order", async () => {
    const { hitsFromSearch } = await import("../shell/command-k");
    const hits = hitsFromSearch({ groups: { people: [{ id: 1, full_name: "Asha", email: "a@x.in" }], clubs: [{ id: 2, name: "GDG", slug: "gdg", is_verified: true }], payments: [{ id: "u", razorpay_payment_id: "pay_1", amount: 500, status: "captured" }] } });
    expect(hits.map((h) => [h.group, h.href])).toEqual([
      ["Clubs", "/v2/clubs/2"],
      ["People", "/v2/people/1"],
      ["Payments", "/v2/payments?q=pay_1"],
    ]);
  });
  it("adds the top club's actions and statement, in K1's group order", async () => {
    const { searchResults, clubHits, orderHits, possessive } = await import("../shell/command-k");
    const r = searchResults({ groups: { clubs: [{ id: 41, name: "Kayal Labs", is_verified: true, city: "Kochi", followers_count: 1240, plan: { name: "Pro" }, open_cases: 2, owed: 42300 }] } });
    expect(r.hits[0]!.sub).toBe("Verified · Kochi · 1,240 followers · Pro plan");
    expect(possessive("Kayal Labs")).toBe("Kayal Labs’");
    expect(possessive("GDG")).toBe("GDG’s");
    const owner = orderHits([...clubHits(r.club, "owner"), ...r.hits]);
    expect(owner.map((h) => h.label)).toEqual(["Kayal Labs", "Give a plan to Kayal Labs", "Open Kayal Labs’ support cases", "Payouts › Kayal Labs statement"]);
    expect(clubHits(r.club, "support").map((h) => h.label)).toEqual(["Open Kayal Labs’ support cases"]);
  });
  it("lists only actions after >, and only those the role may start", async () => {
    const { localHits } = await import("../shell/command-k");
    const groups = [{ id: "home", label: "Home", icon: () => null, href: "/v2", items: [] }] as never;
    const owner = localHits("> push", "owner", groups);
    expect(owner.map((h) => h.label)).toEqual(["Write a push to everyone"]);
    expect(localHits("> push", "support", groups)).toEqual([]);
    expect(localHits("home", "viewer", groups).map((h) => h.group)).toEqual(["Go to"]);
  });
});

describe("S1 Admins & roles", () => {
  it("words access from the invite and two-factor", async () => {
    const { accessWord } = await import("./admins");
    expect(accessWord({ two_factor: true, invite: null }).label).toBe("On");
    expect(accessWord({ two_factor: false, invite: { state: "accepted", promoted: false } }).label).toBe("Off");
    expect(accessWord({ two_factor: false, invite: { state: "pending", promoted: false } }).label).toBe("Invite sent");
    expect(accessWord({ two_factor: false, invite: { state: "expired", promoted: false } }).label).toBe("Invite ran out");
  });
  it("counts active admins per role, no-role apart, and guards the last owner", async () => {
    const { roleCounts, lastOwner } = await import("./admins");
    const c = roleCounts([
      { role: "owner", is_active: true },
      { role: "finance", is_active: true },
      { role: "none", is_active: true },
      { role: "support", is_active: false },
    ]);
    expect(c).toMatchObject({ owner: 1, finance: 1, none: 1, support: 0 });
    expect(lastOwner({ role: "owner" }, 1)).toBe(true);
    expect(lastOwner({ role: "owner" }, 2)).toBe(false);
    expect(lastOwner({ role: "viewer" }, 1)).toBe(false);
  });
});

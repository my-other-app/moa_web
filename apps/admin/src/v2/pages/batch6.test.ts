import { describe, expect, it } from "vitest";

import { adminOverviewSchema } from "@/features/analytics/overview-schemas";
import { backupListSchema } from "@/features/backups";
import { providerWords, reasonWords } from "@/features/suppressions";
import { savedReplyUsage } from "@/features/teamwork/schemas";
import { clubSideLines, cursorFor, deletedByLine, lastActiveWord, nightlyLine, rememberCursor, searchable, splitLeadOrgs, studentsCaption, twoFactorDue } from "../data/batch6";
import { collectedCaption } from "../data/home";
import { accessWord } from "./admins";
import { matchesWords } from "./payout-statement";
import { stopFilterIgnored, stopTag } from "./whatsapp";

const money = (n: number) => `₹${n.toLocaleString("en-IN")}`;

describe("H1 collected today (D1)", () => {
  it("splits by kind when the server sends collected_split, store and packs only when there were any", () => {
    expect(collectedCaption({ collected_split: { tickets: 500, store: 200, plans: 999, credit_packs: 250 } }, money)).toBe("Tickets ₹500 · store ₹200 · plans ₹999 · packs ₹250");
    expect(collectedCaption({ collected_split: { tickets: 500, store: 0, plans: 0, credit_packs: 0 } }, money)).toBe("Tickets ₹500 · plans ₹0");
  });
  it("falls back to the batch 3 pair, then to words", () => {
    expect(collectedCaption({ collected_tickets: 39700, collected_plans: 8500 }, money)).toBe("Tickets ₹39,700 · plans ₹8,500");
    expect(collectedCaption({ collected_split: null }, money)).toBe("tickets and plans");
  });
});

describe("S1 admins (D21)", () => {
  const now = new Date("2026-12-08T10:00:00Z");
  it("says when each was last active", () => {
    expect(lastActiveWord(undefined, now)).toBe("—");
    expect(lastActiveWord(null, now)).toBe("Not yet");
    expect(lastActiveWord("2026-12-08T09:59:30Z", now)).toBe("Now");
    expect(lastActiveWord("2026-12-08T09:48:00Z", now)).toBe("12 min ago");
    expect(lastActiveWord("2026-12-08T05:00:00Z", now)).toBe("5 h ago");
    expect(lastActiveWord("2026-12-07T09:00:00Z", now)).toBe("Yesterday");
    expect(lastActiveWord("2026-12-06T09:00:00Z", now)).toBe("2 days ago");
    expect(lastActiveWord("2026-10-01T09:00:00Z", now)).toBe("1 Oct");
  });
  it("shows the two-factor due date while it's off", () => {
    expect(twoFactorDue({ two_factor: false, two_factor_due_by: "2026-12-14T06:00:00Z" })).toEqual({ label: "Due by 14 Dec", tone: "warn" });
    expect(twoFactorDue({ two_factor: false, two_factor_blocked: true })).toEqual({ label: "Two-factor overdue", tone: "bad" });
    expect(twoFactorDue({ two_factor: true, two_factor_due_by: "2026-12-14T06:00:00Z" })).toBeNull();
    expect(accessWord({ two_factor: false, invite: null, two_factor_due_by: "2026-12-14T06:00:00Z" }).label).toBe("Due by 14 Dec");
    expect(accessWord({ two_factor: false, invite: { state: "pending", promoted: false }, two_factor_due_by: "2026-12-14T06:00:00Z" }).label).toBe("Invite sent");
    expect(accessWord({ two_factor: true, invite: null }).label).toBe("Two-factor on");
  });
});

describe("BA1 blocked addresses (D31)", () => {
  it("prefers the provider's message, then the stored detail", () => {
    expect(providerWords({ reason: "bounce", detail: "x", provider_message: "smtp; 550 5.1.1 user unknown" })).toBe("smtp; 550 5.1.1 user unknown");
    expect(providerWords({ reason: "bounce", detail: "old words" })).toBe("old words");
    expect(providerWords({ reason: "domain", detail: "mailinator.com", provider_message: null })).toBe("The whole domain mailinator.com is blocked");
    expect(providerWords({ reason: "complaint", detail: null })).toBe("—");
    expect(reasonWords("domain")).toBe("Blocked domain");
  });
});

describe("N5 the club's side (D11)", () => {
  it("says when the club was told and what it did", () => {
    expect(clubSideLines({ club_told_at: "2026-12-07T05:00:00Z", club_action: "removed", club_action_at: "2026-12-08T05:00:00Z" })).toEqual({ told: "Club told 7 Dec", action: "Club removed it 8 Dec" });
    expect(clubSideLines({})).toEqual({ told: null, action: null });
  });
});

describe("OR2 students (D16)", () => {
  it("names the college domain, or says there is none", () => {
    expect(studentsCaption({ students_with_college_email: 40, college_domain: "college.edu" })).toBe("40 with an @college.edu email");
    expect(studentsCaption({ students_with_college_email: 0, college_domain: null })).toBe("no college domain on file");
  });
});

describe("S5 deleted by (D23)", () => {
  it("names who and when, or a dash", () => {
    expect(deletedByLine({ id: 1, deleted_by: { id: 2, name: "Asha" }, deleted_at: "2026-12-07T05:00:00Z" })).toBe("Deleted by Asha · 7 Dec");
    expect(deletedByLine({ id: 1, deleted_by: null, deleted_at: "2026-12-07T05:00:00Z" })).toBe("Deleted 7 Dec");
    expect(deletedByLine({ id: 1, deleted_by: null, deleted_at: null })).toBe("—");
    expect(deletedByLine(undefined)).toBe("—");
  });
});

describe("S7 backups (D24)", () => {
  const size = (b: number) => `${b} B`;
  it("reads each nightly state", () => {
    expect(nightlyLine({ state: "ok", last_ok_at: "2026-12-07T21:30:00Z", size_bytes: 412 }, size)).toEqual({ tone: "good", tag: "OK", line: "412 B, 8 Dec 3:00 am" });
    expect(nightlyLine({ state: "failed", error: "pg_dump: disk full", last_ok_at: null }, size)).toMatchObject({ tone: "bad", line: "pg_dump: disk full" });
    expect(nightlyLine({ state: "late", last_ok_at: "2026-12-05T21:30:00Z" }, size)).toMatchObject({ tone: "warn", line: "No good run since 6 Dec 3:00 am" });
    expect(nightlyLine({ state: "never" }, size).tag).toBe("Never ran");
  });
  it("parses the listing with and without batch 6", () => {
    const old = backupListSchema.parse({ items: [{ name: "a.dump", size_bytes: 1, created_at: "2026-12-07T00:00:00Z" }], directory: "/b" });
    expect(old.nightly).toBeUndefined();
    expect(old.items[0]!.pinned).toBeUndefined();
    const next = backupListSchema.parse({ items: [{ name: "a.dump", size_bytes: 1, created_at: "2026-12-07T00:00:00Z", pinned: true }], directory: "/b", nightly: { state: "weird" } });
    expect(next.items[0]!.pinned).toBe(true);
    expect(next.nightly?.state).toBe("never");
  });
});

describe("TS1 saved replies (D33)", () => {
  it("says how often each was used", () => {
    expect(savedReplyUsage({ used_this_month: 4, used_total: 31 })).toBe("Used 4 times this month · 31 in all");
    expect(savedReplyUsage({ used_this_month: 1, used_total: 1 })).toBe("Used 1 time this month · 1 in all");
    expect(savedReplyUsage({ used_this_month: 0, used_total: 2 })).toBe("Not used this month · 2 in all");
    expect(savedReplyUsage({})).toBeNull();
  });
});

describe("LD1 already an organisation (D35)", () => {
  it("takes organisations out of linked; null without the key", () => {
    const { orgs, rest } = splitLeadOrgs({ organisations: [{ id: 3, name: "IIT", via: "domain", path: "/organizations/3" }], club_partners: [] });
    expect(orgs).toEqual([{ id: 3, name: "IIT", via: "domain" }]);
    expect(rest).toEqual({ club_partners: [] });
    expect(splitLeadOrgs({ club_partners: [] }).orgs).toBeNull();
    expect(splitLeadOrgs(null)).toEqual({ orgs: null, rest: null });
  });
});

describe("N4 Wrote STOP (D10)", () => {
  it("spots a server that ignored opted_out, and dates the STOP", () => {
    expect(stopFilterIgnored("stop", [{ opted_out: true }, { opted_out: false }])).toBe(true);
    expect(stopFilterIgnored("stop", [{ opted_out: true }])).toBe(false);
    expect(stopFilterIgnored("all", [{ opted_out: false }])).toBe(false);
    expect(stopTag("2026-12-07T05:00:00Z")).toBe("Wrote STOP 7 Dec");
    expect(stopTag(null)).toBe("Unsubscribed");
  });
});

describe("GM1 / MS1 server paging", () => {
  it("sends a search only with a word of 3+ letters", () => {
    expect(searchable("ab")).toBe(false);
    expect(searchable("ab devfest")).toBe(true);
    expect(searchable("कोच्चि")).toBe(true);
  });
  it("remembers each page's cursor per filter set", () => {
    let known: Record<string, string> = {};
    expect(cursorFor(known, "f", 1)).toBeNull();
    expect(cursorFor(known, "f", 2)).toBeUndefined();
    known = rememberCursor(known, "f", 1, "c2");
    expect(cursorFor(known, "f", 2)).toBe("c2");
    expect(cursorFor(known, "g", 2)).toBeUndefined();
    expect(rememberCursor(known, "f", 2, null)).toBe(known);
  });
  it("searches an older server's statement here", () => {
    expect(matchesWords("dev fest", "DevFest Kochi")).toBe(true);
    expect(matchesWords("kochi 2027", "DevFest Kochi")).toBe(false);
  });
});

describe("overview schema (D1)", () => {
  it("takes batch 6's Decimal strings without failing the page", () => {
    const today = adminOverviewSchema.shape.today.parse({ events_today: 1, registrations: 2, check_ins: 3, collected: 700, new_users: 4, collected_tickets: "500.00", collected_plans: "999.00", collected_split: { tickets: "500.00", store: "200.00", plans: "999.00", credit_packs: "250.00" } });
    expect(today.collected_tickets).toBe(500);
    expect(today.collected_split).toEqual({ tickets: 500, store: 200, plans: 999, credit_packs: 250 });
  });
});

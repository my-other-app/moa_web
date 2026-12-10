import { describe, expect, it } from "vitest";

import { certificateCell, domainLine } from "./club-domains";
import { eventsCell, planCell } from "./clubs";
import { gameWord } from "./games";
import { orgMeta } from "./organisations";
import { monthLabel, sep } from "../ui/list-screen";

const now = new Date("2026-12-07T09:30:00+05:30");

describe("OR1 orgMeta", () => {
  it("reads city and since, or blocked", () => {
    expect(orgMeta({ id: 1, name: "x", city: "Kochi", created_at: "2025-01-14T10:00:00+05:30", is_blocked: false, is_verified: false } as never)).toBe("Kochi · since Jan 2025");
    expect(orgMeta({ id: 1, name: "x", city: "Thrissur", blocked_at: "2026-11-02T10:00:00+05:30", is_blocked: true, is_verified: false } as never)).toBe("Thrissur · blocked 2 Nov");
    expect(orgMeta({ id: 1, name: "x", address: "Old road", is_blocked: false, is_verified: false } as never)).toBe("Old road");
  });
});

describe("CLL1 cells", () => {
  it("events show drafts only when nothing is published", () => {
    expect(eventsCell({ events_count: 0, draft_events_count: 1 })).toBe("1 draft");
    expect(eventsCell({ events_count: 4, draft_events_count: 2 })).toBe("4");
  });
  it("plan reads the cycle and past due", () => {
    expect(planCell({ plan: { name: "Pro", cycle: "monthly", status: "past_due" }, is_verified: true, requested_plan: null, requested_cycle: null })).toBe("Pro monthly · past due");
    expect(planCell({ plan: { name: "Pro", source: "free_trial" }, is_verified: false, requested_plan: "pro", requested_cycle: null })).toBe("Pro trial picked");
  });
});

describe("CD1 cells", () => {
  it("domain line per state", () => {
    expect(domainLine({ status: "failed", last_error: "DNS points to the wrong place", failing_since: "2026-12-05T10:00:00+05:30" }, now)).toBe("DNS points to the wrong place since 5 Dec");
    expect(domainLine({ status: "pending" }, now)).toBe("Waiting for the club to add a DNS record");
    expect(domainLine({ status: "active", verified_at: "2026-12-06T14:02:00+05:30" }, now)).toBe("Live since yesterday 14:02");
    expect(domainLine({ status: "active", verified_at: "2025-02-10T10:00:00+05:30" }, now)).toBe("Live since Feb 2025");
  });
  it("certificate", () => {
    expect(certificateCell({ ssl_status: "expired", ssl_expires_at: "2026-12-06T10:00:00+05:30" }, now)).toBe("Expired 6 Dec");
    expect(certificateCell({ ssl_status: "active", ssl_expires_at: "2027-03-01T10:00:00+05:30" }, now)).toBe("Valid to Mar 2027");
    expect(certificateCell({ ssl_status: null }, now)).toBe("Not issued");
  });
});

describe("GM1 + dates", () => {
  it("game word", () => {
    expect(gameWord({ cards_on: true, hunt_on: true })).toBe("Both");
    expect(gameWord({ cards_on: false, hunt_on: true })).toBe("Hunt");
  });
  it("September is Sep", () => {
    expect(sep("1 Sept 2026")).toBe("1 Sep 2026");
    expect(monthLabel("2026-09-10T10:00:00+05:30")).toBe("Sep 2026");
  });
});

describe("M3 needs-attention lines", () => {
  it("counts the declined tries and the last one", async () => {
    const { pastDueLine, timesWord } = await import("./plans");
    expect(timesWord(2)).toBe("twice");
    expect(pastDueLine({ in_grace: false, grace_ends_at: null, failed_attempts: 2, last_attempt_at: "2026-12-06T10:00:00+05:30", last_failure_reason: null })).toBe("Card declined twice · last try 6 Dec");
    expect(pastDueLine({ in_grace: true, grace_ends_at: "2026-12-12T10:00:00+05:30", failed_attempts: null, last_attempt_at: null, last_failure_reason: null })).toBe("In grace until 12 Dec");
  });
});

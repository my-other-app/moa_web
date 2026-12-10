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

describe("GW1 gateway cells", () => {
  it("masks keys, words webhook times and the line under the club", async () => {
    const { gatewayLine, maskKey, webhookWhen } = await import("./gateways");
    const now = new Date("2026-12-07T04:00:00Z");
    expect(maskKey("rzp_live_Kx81mQ2a4Qx")).toBe("rzp_live_…4Qx");
    expect(webhookWhen("2026-12-07T09:51:00+05:30", now)).toBe("Today 09:51");
    expect(webhookWhen("2026-12-06T18:20:00+05:30", now)).toBe("Yesterday 18:20");
    expect(webhookWhen("2026-12-05T11:00:00+05:30", now)).toBe("5 Dec");
    const base = { club: { id: 1, name: "K" }, status: "failed", failing_count: 12, failing_since: "2026-12-06T18:20:00+05:30" } as never;
    expect(gatewayLine(base, now)).toBe("Webhook failing 12× since yesterday");
    expect(gatewayLine({ ...(base as object), status: "disabled", ended_at: "2026-12-07T08:00:00+05:30", disabled_by: { name: "Nikhil Varma" } } as never, now)).toBe("Turned off by Nikhil Varma · 7 Dec");
  });
});

describe("S2 activity cells", () => {
  it("groups by India day and words the columns like Figma", async () => {
    const { areaOf, dayHeading, recordLabel, timeLabel } = await import("./activity");
    const now = new Date("2026-12-07T04:00:00Z");
    expect(dayHeading("2026-12-07", now)).toBe("Today");
    expect(dayHeading("2026-12-06", now)).toBe("Yesterday");
    expect(dayHeading("2026-12-04", now)).toBe("Fri 4 Dec");
    expect(timeLabel("2026-12-07T09:58:00+05:30")).toBe("9:58");
    expect(timeLabel("2026-12-07T10:41:00+05:30")).toBe("10:41");
    expect(areaOf("support_case", "support.reply")).toBe("Support");
    expect(recordLabel({ entity_label: null, entity_type: "club", entity_id: "12" })).toBe("Club #12");
  });
});

describe("S3 queues", () => {
  it("names queues from job names and adds same-named ones up", async () => {
    const { queueLabel, queueRows } = await import("./jobs");
    expect(queueLabel({ name: "email.send" })).toBe("Emails");
    expect(queueLabel({ name: "payouts.sync" })).toBe("Money sync");
    expect(queueLabel({ name: "odd_job" })).toBe("Odd job");
    const rows = queueRows([
      { name: "email.send", due: 90, scheduled: 0, running: 3, abandoned: 0, oldest_due_seconds: 60, dead: 1 },
      { name: "email.digest", due: 6, scheduled: 0, running: 1, abandoned: 0, oldest_due_seconds: 30, dead: 0 },
    ] as never);
    expect(rows).toEqual([{ label: "Emails", waiting: 96, running: 4, failed: 1, oldest: 60 }]);
  });
});

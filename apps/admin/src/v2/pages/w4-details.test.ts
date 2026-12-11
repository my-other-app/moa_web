import { describe, expect, it } from "vitest";
import { usageTotals } from "./developers";
import { expiresLabel, nightlyBanner, sizeLabel, takenLine } from "./backups";
import { givenWhen, sinceLabel } from "./badges";
import { cityOptions, firstAndMore } from "./speakers";
import { reportClub } from "./flagged";
import { rangeOf } from "./money";
import { leftPaise, parseRefund } from "./plan-refund";
import { daysLeftLabel } from "./plans";
import { reachLabel, toggleTopic } from "./push";
import { pctLabel } from "./delivery";
import { readShare } from "./announcements";

import { canExtendTrial, checkPassed, checksSummary, pausedUntil, pushReady, validPushLink, validTrialDays, waitLabel } from "../data/console";
import { askOwnerMailto, ownerContacts, ownerContactsFromOps } from "../ui/role-limit";
import { planCell } from "./clubs";
import { personName, validExportReason } from "./person";

describe("club checks", () => {
  it("reads every check, similar_name too, as passed when true (the server's all(values))", () => {
    expect(checkPassed("similar_name", true)).toBe(true);
    expect(checkPassed("similar_name", false)).toBe(false);
    expect(checkPassed("email_confirmed", true)).toBe(true);
    expect(checkPassed("email_confirmed", null)).toBeNull();
  });
  it("counts passed and failed, unknown in neither", () => {
    expect(checksSummary({ checks: { email_confirmed: true, known_organisation: false, web_address_free: null, similar_name: false } })).toEqual({ passed: 1, failed: 2 });
  });
});

describe("club standing", () => {
  const now = new Date("2026-12-08T10:00:00Z");
  it("is paused only until a time still ahead", () => {
    expect(pausedUntil({ pushes_paused_until: "2026-12-09T10:00:00Z" }, now)?.toISOString()).toBe("2026-12-09T10:00:00.000Z");
    expect(pausedUntil({ pushes_paused_until: "2026-12-07T10:00:00Z" }, now)).toBeNull();
    expect(pausedUntil({ pushes_paused_until: null }, now)).toBeNull();
    expect(pausedUntil(null, now)).toBeNull();
  });
});

describe("CLL1 plan column", () => {
  it("shows the current plan, a trial, or the plan asked for", () => {
    expect(planCell({ plan: { name: "Pro", source: "paid" }, is_verified: true, requested_plan: null, requested_cycle: null })).toBe("Pro");
    expect(planCell({ plan: { name: "Pro", source: "free_trial" }, is_verified: true, requested_plan: null, requested_cycle: null })).toBe("Pro · trial");
    expect(planCell({ plan: null, is_verified: false, requested_plan: "pro", requested_cycle: "yearly" })).toBe("Pro · yearly picked");
    expect(planCell({ plan: null, is_verified: true, requested_plan: "pro", requested_cycle: null })).toBe("—");
  });
});

describe("P1 person", () => {
  it("names a person, else their username", () => {
    expect(personName({ full_name: " Asha K ", username: "asha" })).toBe("Asha K");
    expect(personName({ full_name: null, username: "asha" })).toBe("asha");
  });
  it("takes an export reason of 3 to 300 characters", () => {
    expect(validExportReason("ab")).toBe(false);
    expect(validExportReason("DPDP 12")).toBe(true);
    expect(validExportReason("x".repeat(301))).toBe(false);
  });
});

describe("Ask an owner (O16)", () => {
  it("keeps active, accepted owners", () => {
    expect(
      ownerContacts([
        { id: 1, role: "owner", is_active: true, full_name: "Nikhil Varma", email: "n@x.in" },
        { id: 2, role: "owner", is_active: true, full_name: "Pending", email: "p@x.in", invite: { state: "sent" } },
        { id: 3, role: "support", is_active: true, full_name: "Sam", email: "s@x.in" },
      ])
    ).toEqual([{ id: 1, name: "Nikhil Varma", email: "n@x.in" }]);
    expect(ownerContactsFromOps([{ id: 4, name: null, email: "r@x.in" }])).toEqual([{ id: 4, name: "r@x.in", email: "r@x.in" }]);
  });
  it("writes a mail to the picked owner", () => {
    const href = askOwnerMailto({ id: 1, name: "Nikhil Varma", email: "n@x.in" }, "Asha’s page", "support");
    expect(href?.startsWith("mailto:n@x.in?subject=")).toBe(true);
    expect(decodeURIComponent(href!)).toContain("My role is Support");
    expect(askOwnerMailto({ id: 1, name: "N", email: null }, "x", "support")).toBeNull();
  });
});

describe("console helpers", () => {
  it("says a wait in words", () => {
    expect(waitLabel(null)).toBe("—");
    expect(waitLabel(30)).toBe("30 s");
    expect(waitLabel(600)).toBe("10 min");
    expect(waitLabel(3 * 3600 + 300)).toBe("3 h 5 min");
    expect(waitLabel(4 * 86400)).toBe("4 d");
  });
  it("checks a push before it goes", () => {
    expect(validPushLink("")).toBe(true);
    expect(validPushLink("/events/abc")).toBe(true);
    expect(validPushLink("https://myotherapp.in")).toBe(true);
    expect(validPushLink("http://x.in")).toBe(false);
    expect(pushReady({ title: "Hi", body: "There", link: "" })).toBe(true);
    expect(pushReady({ title: "x".repeat(51), body: "There" })).toBe(false);
    expect(pushReady({ title: "Hi", body: "" })).toBe(false);
  });
  it("extends only trials we run, by 1 to 90 days", () => {
    expect(canExtendTrial({ kind: "checkout" })).toBe(false);
    expect(canExtendTrial({ kind: "free" })).toBe(true);
    expect(validTrialDays("0")).toBe(false);
    expect(validTrialDays("14")).toBe(true);
    expect(validTrialDays("91")).toBe(false);
    expect(validTrialDays("7.5")).toBe(false);
  });
});

describe("E1 batch-3 views", () => {
  it("knows when a server ignored view=", async () => {
    const { viewIgnored, capacityLabel, stageBadge } = await import("./events");
    expect(viewIgnored("live", [{}, {}])).toBe(true);
    expect(viewIgnored("live", [{ stage: "live" }])).toBe(false);
    expect(viewIgnored("live", [])).toBe(false);
    expect(viewIgnored("upcoming", [{}])).toBe(false);
    expect(capacityLabel(120, 200)).toBe("120 / 200");
    expect(capacityLabel(120, null)).toBe("120");
    expect(stageBadge("ended")).toBe("Closed");
    expect(stageBadge("draft")).toBe("Draft");
    expect(stageBadge(null)).toBeNull();
  });
});

describe("E2 hidden from discovery", () => {
  it("reads the hidden list, and says null for an older server", async () => {
    const { hiddenFrom } = await import("./event");
    expect(hiddenFrom([{ id: 3, hidden_from_discovery: true }], 3)).toBe(true);
    expect(hiddenFrom([{ id: 4, hidden_from_discovery: true }], 3)).toBe(false);
    expect(hiddenFrom([], 3)).toBe(false);
    expect(hiddenFrom([{ id: 3 }], 3)).toBeNull();
    expect(hiddenFrom([{ id: 4 }], 3)).toBeNull();
  });
});

describe("SPD1", () => {
  it("counts the distinct clubs of the talks", async () => {
    const { clubsOfTalks } = await import("./speaker");
    expect(clubsOfTalks([{ club: { id: 1 } }, { club: { id: 1 } }, { club: { id: 2 } }, { club: null }])).toBe(2);
  });
  it("words the history as Figma does", async () => {
    const { historyLine, historyDay } = await import("./speaker");
    const now = new Date("2026-12-07T09:30:00+05:30");
    const s = { pronoun: "her" as const, claimed_by: { user_id: 1, name: "D", email: "diya.m@example.com" }, contacts: [{ club: { id: 22, name: "Kayal Labs" } }], talks: [], created_by_club: null, merged_from: [{ id: 7, name: "Diya M." }] };
    expect(historyDay("2026-12-06T15:10:00+05:30", now)).toBe("6 Dec");
    expect(historyDay("2026-03-02T11:20:00+05:30", now)).toBe("2 Mar 2026");
    const h = (x: object) => ({ id: 1, action: "x", created_at: null, ...x });
    expect(historyLine(h({ action: "merged_from", actor_name: "Kavya P.", before: { name: "Diya M." }, created_at: "2026-12-06T15:10:00+05:30" }), s as never, now)).toEqual({ title: "Merged with “Diya M.” by Kavya P.", line: "6 Dec · can be undone for 30 days" });
    expect(historyLine(h({ action: "claimed", created_at: "2026-03-02T11:20:00+05:30" }), s as never, now)).toEqual({ title: "Claimed her profile", line: "2 Mar 2026 · diya.m@example.com" });
    expect(historyLine(h({ action: "created", club_id: 22, created_at: "2025-06-18T18:00:00+05:30" }), s as never, now).title).toBe("First added from a talk at Kayal Labs");
    expect(historyLine(h({ action: "claimed" }), { ...s, pronoun: null } as never, now).title).toBe("Claimed their profile");
  });
});

describe("S4 settings", () => {
  it("files groups into sections and checks limits", async () => {
    const { sectionOfGroup, parseLimit } = await import("./settings");
    expect(sectionOfGroup("Delivery")).toBe("delivery");
    expect(sectionOfGroup("Whatever")).toBe("platform");
    expect(parseLimit("3", 0, 20)).toBe(3);
    expect(parseLimit("21", 0, 20)).toBeNull();
    expect(parseLimit("2.5", 0, 20)).toBeNull();
    expect(parseLimit("", 0, 20)).toBeNull();
  });

  it("puts keys where Figma draws them and words them as Figma does", async () => {
    const { sectionOf, limitValue, changeTitle } = await import("./settings");
    expect(sectionOf({ key: "push_per_day", group: "Delivery" })).toBe("platform");
    expect(sectionOf({ key: "payout_runs", group: "Platform" })).toBe("money");
    expect(sectionOf({ key: "AI_ENABLED", group: "Features" })).toBe("coming");
    expect(limitValue({ key: "free_event_size", value: 300 })).toBe("300 guests");
    expect(limitValue({ key: "free_event_size", value: 0 })).toBe("No limit");
    expect(limitValue({ key: "refund_window_days", value: 1 })).toBe("Up to 1 day after the event");
    expect(limitValue({ key: "push_per_day", value: 2 })).toBe("2");
    const byKey = new Map();
    expect(changeTitle({ key: "paid_events", action: "", from: false, to: true }, byKey)).toBe("“Allow paid events” turned on");
    expect(changeTitle({ key: "free_event_size", action: "", from: 200, to: 300 }, byKey)).toBe("Free event size 200 → 300");
  });
});

describe("S6 and N5 helpers", () => {
  it("sums the usage days", () => {
    expect(usageTotals([{ requests: 10, errors: 1 }, { requests: 5, errors: 0 }])).toEqual({ requests: 15, errors: 1 });
    expect(usageTotals([])).toEqual({ requests: 0, errors: 0 });
  });
  it("words S6's figures as Figma does", async () => {
    const { compact, errorShare, accessLine } = await import("./developers");
    expect(compact(1_800_000)).toBe("1.8 M");
    expect(compact(960)).toBe("960");
    expect(errorShare(7210, 1_800_000)).toBe("0.4%");
    expect(errorShare(0, 0)).toBe("0%");
    expect(accessLine({ allocated: true, since: "2025-06-12T10:00:00+05:30", webhook_failing: true })).toBe("Access since Jun 2025 · webhook failing");
    expect(accessLine({ allocated: true, since: null, webhook_failing: null })).toBe("Access on");
  });
  it("finds the club a report concerns", () => {
    expect(reportClub({ target_type: "club", target_id: "7", club: null, target_preview: "Chess" })).toEqual({ id: 7, name: "Chess" });
    expect(reportClub({ target_type: "thread", target_id: "uuid", club: { id: 3, name: "Run" }, target_preview: "" })).toEqual({ id: 3, name: "Run" });
    expect(reportClub({ target_type: "user", target_id: "9", club: null, target_preview: "Asha" })).toBeNull();
  });
});

describe("M1 range", () => {
  const pt = (month: string, c: number, r = 0) => ({ month, collected_paise: c, refunded_paise: r, new_paying: 1, new_trials: 0, cancelled: 0, new_complimentary: 0 });
  it("sums the last months only", () => {
    const s = [pt("2026-10", 100), pt("2026-11", 200, 50), pt("2026-12", 300)];
    expect(rangeOf(s, 1)).toMatchObject({ collected: 300, refunded: 0, newPaying: 1 });
    expect(rangeOf(s, 3)).toMatchObject({ collected: 600, refunded: 50, newPaying: 3 });
    expect(rangeOf([], 12).collected).toBe(0);
  });
});

describe("M2 plan refund", () => {
  it("reads the amount against what is left", () => {
    expect(leftPaise({ amount_paise: 50000, refunded_paise: 10000 })).toBe(40000);
    expect(parseRefund("", 40000)).toBe("all");
    expect(parseRefund("₹150.50", 40000)).toBe(15050);
    expect(parseRefund("401", 40000)).toBeNull();
    expect(parseRefund("0.5", 40000)).toBeNull();
    expect(parseRefund("1.234", 40000)).toBeNull();
  });
});

describe("M3 trials", () => {
  it("says the days left", () => {
    expect(daysLeftLabel(0)).toBe("ends today");
    expect(daysLeftLabel(1)).toBe("1 day left");
    expect(daysLeftLabel(5)).toBe("5 days left");
  });
});

describe("O1 push", () => {
  it("keeps at most four topics", () => {
    expect(toggleTopic([1, 2, 3, 4], 5)).toEqual([1, 2, 3, 4]);
    expect(toggleTopic([1, 2], 2)).toEqual([1]);
    expect(toggleTopic([], 7)).toEqual([7]);
  });
  it("reads the dry run's reach", () => {
    expect(reachLabel({ devices: 1200, people: null })).toBe("1,200 phones");
    expect(reachLabel({ devices: null, people: 1 })).toBe("1 person");
    expect(reachLabel(undefined)).toBeNull();
  });
});

describe("O2 delivery", () => {
  it("writes a percent", () => {
    expect(pctLabel(98.234)).toBe("98.2%");
    expect(pctLabel(100)).toBe("100%");
    expect(pctLabel(null)).toBe("—");
  });
});

describe("CA1 announcements", () => {
  it("gives the read share", () => {
    expect(readShare({ sent_count: 200, read_count: 50 })).toBe("25%");
    expect(readShare({ sent_count: 0, read_count: 0 })).toBe("—");
  });
});

describe("C1 application", () => {
  it("draws Figma's check lines and the after-approve lines", async () => {
    const { checkRows, afterApprove, shortName } = await import("./club");
    expect(shortName("Devika Suresh")).toBe("Devika S.");
    const rows = checkRows(
      {
        club_id: 1,
        checks: { email_confirmed: true, known_organisation: true, web_address_free: true, similar_name: false },
        all_clear: false,
        similar_clubs: [{ id: 2, name: "Campus Coders Kochi", similarity: 0.7 }],
        organisation: { id: 7, name: "TKM College of Engineering", short_name: "TKM College", city: "Kollam" },
        email_confirmed_at: "2026-12-04T10:12:00+05:30",
        application: null,
      },
      { slug: "campuscoders", name: "Campus Coders" },
    );
    expect(rows.map((r) => r.line)).toEqual(["Confirmed 4 Dec", "Matches TKM College, Kollam", "campuscoders.myotherapp.in", "“Campus Coders Kochi” already exists"]);
    expect(rows.map((r) => r.done)).toEqual([true, true, true, false]);
    const lines = afterApprove({ owner: { id: 1, full_name: "Devika Suresh" }, requested_plan: "growth", requested_cycle: "monthly", requested_plan_trial_days: 14, created_at: "2026-12-04T09:00:00+05:30" });
    expect(lines[0]![0]).toBe("Devika gets an email");
    expect(lines[1]![1]).toBe("Trial of Growth runs to 18 Dec 2026");
  });
});


describe("S7 backups", () => {
  it("writes sizes, who took it and when it goes as Figma does", () => {
    expect(sizeLabel(4402341478)).toBe("4.1 GB");
    expect(takenLine({ created_at: "2026-12-01T18:20:00+05:30", created_by: { id: 1, name: "Nikhil Varma" } })).toBe("Nikhil Varma · 1 Dec 18:20");
    expect(takenLine({ created_at: "2026-12-01T18:20:00+05:30", created_by: null })).toBe("1 Dec 18:20");
    expect(expiresLabel({ created_at: "2026-12-01T18:20:00+05:30", pinned: false, expires_at: null }, 30)).toBe("31 Dec");
    expect(expiresLabel({ created_at: "2026-10-01T09:00:00+05:30", pinned: true, expires_at: null }, 30)).toBe("Kept (pinned)");
    expect(expiresLabel({ created_at: "2026-10-01T09:00:00+05:30", pinned: false, expires_at: null }, null)).toBeNull();
  });
  it("words the nightly banner from the last run", () => {
    const now = new Date("2026-12-07T09:30:00+05:30");
    const ok = nightlyBanner({ state: "ok", last_run_at: null, last_ok_at: "2026-12-07T02:14:00+05:30", size_bytes: 4509715661, last_ok_size_bytes: null, error: null }, now);
    expect(ok?.line).toBe("Last one finished 02:14 today (4.2 GB). Snapshots here are extra copies for audits or before big changes.");
    expect(nightlyBanner({ state: "failed", last_run_at: null, last_ok_at: null, size_bytes: null, last_ok_size_bytes: null, error: "pg_dump exited 1" }, now)?.tone).toBe("bad");
    expect(nightlyBanner(null, now)).toBeNull();
  });
});

describe("BL1 badges", () => {
  it("says when a badge is given and since when", () => {
    expect(givenWhen({ description: "First 50 to sign up for any event", trigger_metric: "events_registered", threshold: 1 })).toBe("First 50 to sign up for any event");
    expect(givenWhen({ description: null, trigger_metric: "events_attended", threshold: 5 })).toBe("events attended ≥ 5");
    expect(givenWhen({ description: " ", trigger_metric: null, threshold: null })).toBe("Given by hand");
    expect(sinceLabel("2025-01-10T10:00:00+05:30")).toBe("Since Jan 2025");
    expect(sinceLabel("2025-09-10T10:00:00+05:30")).toBe("Since Sep 2025");
    expect(sinceLabel(null)).toBeNull();
  });
});

describe("SPL1 speakers", () => {
  it("names the first club and how many more", () => {
    expect(firstAndMore([])).toBe("—");
    expect(firstAndMore(["Byteforge Club"])).toBe("Byteforge Club");
    expect(firstAndMore(["Kayal Labs", "Kochi Devs"])).toBe("Kayal Labs +1");
  });
  it("lists cities from the server, else the page, keeping the picked one", () => {
    expect(cityOptions(["Kochi", "Trivandrum"], [], undefined)).toEqual(["Kochi", "Trivandrum"]);
    expect(cityOptions(null, [{ city: "Kozhikode" }, { city: "Kochi" }, { city: "Kochi" }, { city: null }], "Pune")).toEqual(["Pune", "Kochi", "Kozhikode"]);
  });
});

describe("O1 push health", () => {
  it("says when the push service was checked", async () => {
    const { checkedLabel, OPENS } = await import("./push");
    const now = new Date("2026-12-07T09:30:00+05:30");
    expect(checkedLabel("2026-12-07T09:28:00+05:30", now)).toBe("Checked 2 min ago");
    expect(checkedLabel("2026-12-07T09:29:40+05:30", now)).toBe("Checked just now");
    expect(checkedLabel("2026-12-07T06:00:00+05:30", now)).toBe("Checked 3 h ago");
    expect(checkedLabel("2026-12-03T06:00:00+05:30", now)).toBe("Checked 3 Dec");
    expect(checkedLabel(null, now)).toBeNull();
    expect(OPENS.map((o) => o.label)).toContain("What’s new page");
  });
});

describe("O2 / WT1 delivery words", () => {
  it("quotes a template's opening words and puts problems first", async () => {
    const { bodyExcerpt, problemsFirst, templateTitle, languageName } = await import("./delivery");
    expect(bodyExcerpt("Your ticket for {{event}} is tomorrow at {{time}}.")).toBe("“Your ticket for {{event}} is tomorrow…”");
    expect(bodyExcerpt("{{club}} changed the time of {{event}} to {{time}}.")).toBe("“{{club}} changed the time of {{event}}…”");
    expect(bodyExcerpt("Your certificate for {{event}} is ready")).toBe("“Your certificate for {{event}} is ready”");
    expect(bodyExcerpt("")).toBeNull();
    const t = (name: string, status: string) => ({ name, status, expected: false });
    expect(problemsFirst([t("a", "APPROVED"), t("b", "PENDING"), t("c", "PAUSED")] as never).map((x) => x.name)).toEqual(["c", "a", "b"]);
    expect(templateTitle("ticket_confirmed")).toBe("Ticket confirmed");
    expect(languageName("ml")).toBe("Malayalam");
  });
});

describe("CA1 announcements words", () => {
  it("says when, and words the reported note", async () => {
    const { whenLabel, reportedNote } = await import("./announcements");
    const now = new Date("2026-12-07T09:30:00+05:30");
    expect(whenLabel("2026-12-07T08:40:00+05:30", now)).toBe("Today 08:40");
    expect(whenLabel("2026-12-06T19:05:00+05:30", now)).toBe("Yesterday 19:05");
    expect(whenLabel("2026-12-03T18:00:00+05:30", now)).toBe("3 Dec 18:00");
    expect(reportedNote({ club_name: "Tide Robotics", reported: 2, created_at: "2026-12-07T08:40:00+05:30" }, now)).toBe("Tide Robotics’ 08:40 push was reported twice as spam. Review it in Flagged content, where you can warn the club or pause their pushes.");
    expect(reportedNote({ club_name: "Byteforge Club", reported: 1, created_at: "2026-12-07T08:40:00+05:30" }, now)).toMatch(/^Byteforge Club’s 08:40 push was reported once/);
  });
});

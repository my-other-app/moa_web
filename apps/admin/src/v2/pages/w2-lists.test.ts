import { describe, expect, it } from "vitest";

import { countEyebrow, localPage, matchesSearch, rupees } from "../ui/list-screen";
import { confirmReady } from "../ui/confirm";
import { avatarNameProblem, moveAvatar, shareOfProfiles } from "./avatars";
import { actionLabel } from "./activity";
import { inBadgeView } from "./badges";
import { moveTopic, slugFromPath, topicProblem } from "./topics";
import { paymentQuery, paymentViewOf } from "./payments";
import { clubQuery, clubSortOf, clubViewOf } from "./clubs";
import { eventDay, eventQuery, eventStage } from "./events";
import { orgQuery, orgViewOf } from "./orgs-data";
import { pickedClub, speakerQuery } from "./speakers";

describe("W2 lists", () => {
  it("maps club views and sorts to the list's params", () => {
    expect(clubQuery("waiting", "newest", " kochi ", "7", 25, 25)).toEqual({ search: "kochi", orgId: 7, isVerified: false, sort: "created", order: "desc", offset: 25, limit: 25 });
    expect(clubQuery("all", "followers", "", undefined, 0, 25)).toMatchObject({ isVerified: undefined, sort: "followers", order: "desc" });
    expect(clubViewOf("nope")).toBe("all");
    expect(clubSortOf(undefined, "waiting")).toBe("oldest");
    expect(clubSortOf(undefined, "all")).toBe("followers");
  });
  it("lets an organisation view's type win over the dropdown", () => {
    expect(orgQuery("colleges", "company", "", 0, 25)).toMatchObject({ type: "college", isBlocked: undefined });
    expect(orgQuery("blocked", "ngo", " x ", 0, 25)).toMatchObject({ q: "x", type: "ngo", isBlocked: true });
    expect(orgViewOf(undefined)).toBe("all");
  });
  it("labels counts and money", () => {
    expect(countEyebrow(186, "club", "clubs")).toBe("186 clubs");
    expect(countEyebrow(1, "club", "clubs")).toBe("1 club");
    expect(countEyebrow(null, "club", "clubs")).toBe("Clubs");
    expect(rupees(123456)).toBe("₹1,23,456");
    expect(rupees(99.5)).toBe("₹99.50");
  });
  it("reads events soonest first when coming up, and their stage from the date", () => {
    expect(eventQuery("upcoming", "date", "", "3", "paid", 0, 25)).toMatchObject({ isEnded: false, order: "asc", categoryId: 3, hasFee: true });
    expect(eventQuery("past", "date", "", undefined, "free", 0, 25)).toMatchObject({ isEnded: true, order: "desc", hasFee: false });
    const now = new Date("2026-12-12T10:00:00+05:30").getTime();
    expect(eventStage("2026-12-12T09:00:00+05:30", 3, now)).toBe("Live");
    expect(eventStage("2026-12-11T09:00:00+05:30", 3, now)).toBe("Closed");
    expect(eventStage("2026-12-13T09:00:00+05:30", 3, now)).toBe("Upcoming");
    expect(eventDay("2026-12-12T18:00:00+05:30", new Date(now))).toBe("Today");
    expect(eventDay("2026-12-19T18:00:00+05:30", new Date(now))).toBe("Sat 19 Dec");
  });
  it("maps speaker views and keeps a picked club's name in the URL", () => {
    expect(speakerQuery("unclaimed", { club: "12:Kayal Labs" }, 2, 25)).toMatchObject({ status: "active", claimed: false, clubId: 12, sort: "talks", page: 2 });
    expect(speakerQuery("hidden", {}, 1, 25)).toMatchObject({ status: "hidden", claimed: undefined });
    expect(pickedClub("12:Kayal: Labs")).toEqual({ id: 12, name: "Kayal: Labs" });
    expect(pickedClub("x")).toBeNull();
  });
  it("pages small whole tables in the browser and sorts badges into views", () => {
    const rows = [1, 2, 3, 4, 5];
    expect(localPage(rows, (n) => n % 2 === 1, 1, 1)).toEqual({ items: [3], total: 3 });
    expect(localPage(undefined, () => true, 0, 1)).toBeUndefined();
    expect(matchesSearch("dev calicut", "DevFest Kochi", null)).toBe(false);
    expect(matchesSearch("dev koch", "DevFest Kochi")).toBe(true);
    const auto = { trigger_metric: "events_attended" } as never;
    const hand = { trigger_metric: null } as never;
    expect(inBadgeView("auto", auto)).toBe(true);
    expect(inBadgeView("hand", auto)).toBe(false);
    expect(inBadgeView("hand", hand)).toBe(true);
  });
  it("maps payment views to statuses and sorts", () => {
    expect(paymentQuery("failed", undefined, " pay_1 ", "club", 0, 25)).toMatchObject({ status: "failed", search: "pay_1", gateway: "club", sort: "date", order: "desc" });
    expect(paymentQuery("gateways", "amount", "", undefined, 0, 25)).toMatchObject({ status: undefined, sort: "amount", order: "desc" });
    expect(paymentQuery("all", "oldest", "", undefined, 0, 25)).toMatchObject({ sort: "date", order: "asc" });
    expect(paymentViewOf("tickets")).toBe("tickets");
    expect(paymentViewOf("nope")).toBe("all");
  });
  it("checks avatar names and a confirm's own fields", () => {
    expect(avatarNameProblem("  ")).toMatch(/name/);
    expect(avatarNameProblem("x".repeat(21))).toMatch(/20/);
    expect(avatarNameProblem("Fox")).toBeNull();
    const blank = { reason: "", typed: "", field: "" };
    expect(confirmReady({ title: "t", confirmLabel: "c", valid: false }, blank)).toBe(false);
    expect(confirmReady({ title: "t", confirmLabel: "c" }, blank)).toBe(true);
  });
  it("checks a topic before saving", () => {
    expect(topicProblem({ name: "T", slug: "t", icon: "", color: "", description: "" })).toMatch(/2 characters/);
    expect(topicProblem({ name: "Tech", slug: "tech", icon: "💻", color: "", description: "" })).toBeNull();
  });
  it("words an audit action", () => {
    expect(actionLabel("club.approve")).toBe("Club approve");
    expect(actionLabel("platform_setting.update")).toBe("Platform setting update");
  });
});

describe("SP1 speaker duplicates", () => {
  it("names the claimed side on its keep button", async () => {
    const { keepLabel } = await import("./speaker-duplicates");
    expect(keepLabel("left", { claimed: true })).toBe("Keep left (claimed)");
    expect(keepLabel("right", { claimed: false })).toBe("Keep right");
  });
});

describe("S7 backups", () => {
  it("writes file sizes", async () => {
    const { sizeLabel } = await import("./backups");
    expect(sizeLabel(512)).toBe("512 B");
    expect(sizeLabel(48.2 * 1024 * 1024)).toBe("48.2 MB");
    expect(sizeLabel(150 * 1024 * 1024)).toBe("150 MB");
  });

  it("draws CL1's applicant line, plan picked, waiting time and checks words", async () => {
    const { applicantLine, planPicked, waitingFor, checksWords } = await import("./clubs");
    expect(applicantLine({ owner_name: "Devika Suresh", location_name: "Kollam", owner_email: "d@x.in" })).toBe("Devika S. · Kollam");
    expect(applicantLine({ owner_name: null, location_name: "Kollam", owner_email: "d@x.in" })).toBe("d@x.in · Kollam");
    expect(planPicked({ plan: { name: "Growth", source: "free_trial" }, requested_plan: null, requested_cycle: null })).toBe("Growth trial");
    expect(planPicked({ plan: null, requested_plan: "pro", requested_cycle: null })).toBe("Pro");
    const now = Date.parse("2026-12-07T04:00:00Z");
    expect(waitingFor("2026-12-07T03:00:00Z", now)).toBe("1 hour");
    expect(waitingFor("2026-12-06T23:00:00Z", now)).toBe("5 hours");
    expect(waitingFor("2026-12-04T02:00:00Z", now)).toBe("3 days");
    const base = { email_confirmed: true, known_organisation: true, web_address_free: true, similar_name: true };
    expect(checksWords({ all_clear: true, checks: base }).text).toBe("All clear");
    expect(checksWords({ all_clear: false, checks: { ...base, email_confirmed: false } }).text).toBe("Email not confirmed");
    expect(checksWords({ all_clear: false, checks: { ...base, similar_name: false } }).text).toBe("1 to look at");
  });
});

describe("T1 topics", () => {
  const t = (id: number) => ({ id, name: `T${id}`, interests: [] });
  it("moves a topic to a new place and sends the whole order", () => {
    const { next, body } = moveTopic([t(1), t(2), t(3)] as never, 2, 0);
    expect(next.map((x) => x.id)).toEqual([3, 1, 2]);
    expect(body).toEqual({ topics: [3, 1, 2] });
    expect(moveTopic([t(1), t(2)] as never, 0, 9).body.topics).toEqual([2, 1]);
  });
  it("reads the web address field as a slug", () => {
    expect(slugFromPath("/topics/ai-ml")).toBe("ai-ml");
    expect(slugFromPath("Topics/AI-ML")).toBe("ai-ml");
    expect(slugFromPath("design")).toBe("design");
  });
});

describe("AV1 avatars", () => {
  it("says the share of profiles and moves a card", () => {
    expect(shareOfProfiles(18420, 30200)).toBe("61% of profiles");
    expect(shareOfProfiles(null, 30200)).toBeNull();
    expect(shareOfProfiles(5, 0)).toBeNull();
    expect(moveAvatar([1, 2, 3, 4], 4, 0)).toEqual([4, 1, 2, 3]);
    expect(moveAvatar([1, 2, 3], 1, 9)).toEqual([2, 3, 1]);
    expect(moveAvatar([1, 2], 7, 0)).toEqual([1, 2]);
  });
});

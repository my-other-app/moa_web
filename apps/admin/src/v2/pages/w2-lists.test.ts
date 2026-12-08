import { describe, expect, it } from "vitest";

import { countEyebrow, rupees } from "../ui/list-screen";
import { clubQuery, clubSortOf, clubViewOf } from "./clubs";
import { eventDay, eventQuery, eventStage } from "./events";
import { orgQuery, orgViewOf } from "./orgs-data";

describe("W2 lists", () => {
  it("maps club views and sorts to the list's params", () => {
    expect(clubQuery("waiting", "newest", " kochi ", "7", 25, 25)).toEqual({ search: "kochi", orgId: 7, isVerified: false, sort: "created", order: "desc", offset: 25, limit: 25 });
    expect(clubQuery("all", "followers", "", undefined, 0, 25)).toMatchObject({ isVerified: undefined, sort: "followers", order: "desc" });
    expect(clubViewOf("nope")).toBe("all");
    expect(clubSortOf(undefined, "waiting")).toBe("newest");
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
});

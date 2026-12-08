import { describe, expect, it } from "vitest";

import { pagerLabel } from "../ui/table";
import { joinedLabel } from "./people";
import { countOf, peopleFilters, sortOf, viewOf } from "./people-data";

describe("PL1 People", () => {
  it("lets a view's preset win over the type dropdown", () => {
    expect(peopleFilters("admins", "club", "google", "name", " meera ")).toEqual({ search: "meera", userType: "admin", provider: "google", isActive: undefined, sort: "name", order: "asc" });
    expect(peopleFilters("suspended", "guest", undefined, "newest", "")).toMatchObject({ userType: "guest", isActive: false, sort: "joined", order: "desc" });
  });
  it("falls back on unknown URL values", () => {
    expect(viewOf("nope")).toBe("all");
    expect(sortOf(undefined)).toBe("newest");
  });
  it("labels the pager and the joined date", () => {
    expect(pagerLabel(0, 6, 31486)).toBe("1–6 of 31,486");
    expect(pagerLabel(25, 25, 10000, true)).toBe("26–50 of 10,000+");
    expect(pagerLabel(0, 0, 0)).toBe("Nothing to show");
    const now = new Date("2026-12-12T10:15:00+05:30");
    expect(joinedLabel("2026-12-12T09:14:00+05:30", now)).toBe("Today 09:14");
    expect(joinedLabel("2025-03-12T09:14:00+05:30", now)).toBe("12 Mar 2025");
  });
  it("filters the week view by the counts' own cutoff and reads every count from one call", () => {
    const since = "2026-12-01T18:30:00Z";
    expect(peopleFilters("week", undefined, undefined, "newest", "", since)).toMatchObject({ joinedSince: since });
    expect(peopleFilters("all", undefined, undefined, "newest", "", since).joinedSince).toBeUndefined();
    const c = { all: 31486, suspended: 12, clubs: 186, admins: 6, joined_this_week: 412, joined_since: since };
    expect(countOf("week", c)).toBe(412);
    expect(countOf("clubs", c)).toBe(186);
  });
});

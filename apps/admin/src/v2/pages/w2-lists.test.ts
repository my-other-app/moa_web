import { describe, expect, it } from "vitest";

import { countEyebrow, rupees } from "../ui/list-screen";
import { clubQuery, clubSortOf, clubViewOf } from "./clubs";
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
});

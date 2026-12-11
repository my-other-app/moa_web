import { describe, expect, it } from "vitest";

import { V2_NAV, locate, target, visibleGroups } from "./nav";
import { CAPS, NO_ROLE, askOwnerLine, roleCan, roleFrom, roleSeesGroup } from "./roles";

const ALL = ["payouts", "disputes", "admins", "settings", "jobs", "push", "suppressions"];
const PROBES = { teamwork: true, speakers: true, integrations: true, mail: true, whatsapp: true };

describe("roles (O1)", () => {
  it("knows Finance and Content", () => {
    expect(roleFrom("finance")).toBe("finance");
    expect(roleFrom("content")).toBe("content");
    expect(roleCan("finance", "manage_money")).toBe(true);
    expect(roleCan("finance", "moderate")).toBe(false);
    expect(roleCan("content", "manage_content")).toBe(true);
    expect(roleCan("content", "manage_money")).toBe(false);
  });

  it("gives an admin with no role nothing", () => {
    expect(roleFrom(null)).toBe(NO_ROLE);
    expect(roleFrom(undefined)).toBe(NO_ROLE);
    expect(roleCan(NO_ROLE, "view")).toBe(false);
    expect(visibleGroups({ role: NO_ROLE, features: ALL, probes: PROBES })).toEqual([]);
  });

  it("gives an unknown role the least", () => {
    expect(roleFrom("superhero")).toBe("viewer");
  });

  it("hides Sales and System from Support (X1)", () => {
    expect(roleSeesGroup("support", "sales")).toBe(false);
    expect(roleSeesGroup("support", "system")).toBe(false);
    const ids = visibleGroups({ role: "support", features: ALL, probes: PROBES }).map((g) => g.id);
    expect(ids).toEqual(["home", "needs", "platform", "money", "catalogue", "outreach"]);
  });

  it("says who to ask, naming up to two owners", () => {
    expect(askOwnerLine("support", ["Nikhil Varma", "Rahul P.", "Third"])).toBe(
      "Ask an owner — Nikhil Varma or Rahul P. Your role, Support, can suspend and answer but not do these."
    );
    expect(askOwnerLine("viewer", [])).toBe("Ask an owner. Your role, Viewer, can read but not do these.");
  });
});

describe("nav", () => {
  it("has Home plus seven groups and 30 pages (Team settings opens from Team reports, O3 / G31)", () => {
    expect(V2_NAV.map((g) => g.label)).toEqual(["Home", "Needs you", "Platform", "Money", "Catalogue", "Outreach", "Sales", "System"]);
    expect(V2_NAV.reduce((n, g) => n + g.items.length, 0)).toBe(30);
  });

  it("drops items whose tool the backend lacks, and a group left empty", () => {
    const groups = visibleGroups({ role: "owner", features: [], probes: {} });
    const sys = groups.find((g) => g.id === "system")!;
    expect(sys.items.map((i) => i.label)).toEqual(["Activity log", "Backups", "Trash"]);
    expect(groups.find((g) => g.id === "sales")).toBeUndefined();
  });

  it("opens today's page until the v2 page is built", () => {
    const people = V2_NAV[2]!.items[0]!;
    expect(target({ ...people, id: "not-built-yet" })).toBe("/users");
    expect(target(people)).toBe("/v2/people");
  });

  it("finds the open group from a v2 or a legacy path", () => {
    const groups = visibleGroups({ role: "owner", features: ALL, probes: PROBES });
    expect(locate("/v2/admins", groups)).toEqual({ group: "system", item: "admins" });
    expect(locate("/teamwork/support/12", groups)).toEqual({ group: "needs", item: "support" });
    expect(locate("/v2", groups)).toEqual({ group: "home" });
    expect(locate("/nowhere", groups)).toEqual({});
  });
});

describe("role map = the server's ROLE_CAPABILITIES (backend batch 2 + batch 3 Support)", () => {
  it("matches app/core/auth/permissions.py exactly", () => {
    const sorted = (xs: readonly string[]) => [...xs].sort();
    expect(sorted(CAPS.viewer)).toEqual(["view"]);
    expect(sorted(CAPS.support)).toEqual(sorted(["view", "moderate", "handle_disputes"]));
    // Support is kept out of Sales and System (owner, 8 Dec; batch 3 on the server).
    expect(roleCan("support", "see_internal")).toBe(false);
    expect(sorted(CAPS.finance)).toEqual(sorted(["view", "manage_money", "handle_disputes", "see_internal"]));
    expect(sorted(CAPS.content)).toEqual(sorted(["view", "moderate", "manage_content", "see_internal"]));
    expect(CAPS.owner).toHaveLength(12);
    expect(roleCan("finance", "export_data")).toBe(false);
    expect(roleCan("content", "moderate")).toBe(true);
    expect(roleCan("content", "handle_disputes")).toBe(false);
  });
});

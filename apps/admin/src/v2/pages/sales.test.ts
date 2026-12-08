import { describe, expect, it } from "vitest";

import { leadsQuery } from "./leads";

describe("L1 leads", () => {
  it("asks the server for the board's stages, Mine as the owner, and due as overdue", () => {
    expect(leadsQuery("board", 7, "", undefined, "value", 1, 25)).toMatchObject({ view: "board", sort: undefined, pageSize: 100 });
    expect(leadsQuery("mine", 7, " mec ", "college", undefined, 2, 25)).toMatchObject({ view: "table", owner: 7, q: "mec", type: "college", page: 2, pageSize: 25 });
    expect(leadsQuery("due", null, "", undefined, "name", 1, 25)).toMatchObject({ due: "overdue", sort: "name", order: "asc" });
    expect(leadsQuery("table", null, "", undefined, "value", 1, 25)).toMatchObject({ sort: "value", order: "desc" });
  });
});

describe("TR1 team reports", () => {
  it("turns a period into dates", async () => {
    const { periodRange, rowName, rowFigures } = await import("./team-reports");
    const now = new Date("2026-12-08T06:00:00Z");
    expect(periodRange("this", now)).toEqual({ from: "2026-12-01", to: "2026-12-08" });
    expect(periodRange("last", now)).toEqual({ from: "2026-11-01", to: "2026-11-30" });
    expect(periodRange("three", now)).toEqual({ from: "2026-10-01", to: "2026-12-08" });
    expect(rowName({ name: "Kavya", cases: 3 })).toBe("Kavya");
    expect(rowFigures({ id: 4, cases: 3 })).toBe("3 cases");
  });
});

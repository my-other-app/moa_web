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

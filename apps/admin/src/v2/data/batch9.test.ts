import { describe, expect, it } from "vitest";

import { guestFixPageSchema, moreByKind } from "./batch9";

describe("guest fixes (batch 9 item 7)", () => {
  it("offers See all only for kinds with more on the server than shown", () => {
    const page = guestFixPageSchema.parse({
      items: [
        { kind: "bounced_email", registration_id: "r1", name: "Sana" },
        { kind: "duplicate", registration_id: "r3", name: "Joel", guests: 2 },
      ],
      total: 9,
      counts: { bounced_email: 6, unknown_college: 0, duplicate: 1 },
      next: null,
    });
    expect(moreByKind(page)).toEqual([{ kind: "bounced_email", count: 6 }]);
  });

  it("reads an answer without counts as nothing more", () => {
    const page = guestFixPageSchema.parse({ items: [], total: 0 });
    expect(page.counts).toEqual({});
    expect(moreByKind(page)).toEqual([]);
  });
});

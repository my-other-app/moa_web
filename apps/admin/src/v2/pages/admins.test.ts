import { describe, expect, it } from "vitest";

import { sinceWord } from "./admins";

describe("S1 Since column", () => {
  it("is the month joined, or the day an open invite went out", () => {
    expect(sinceWord({ created_at: "2025-01-12T10:00:00+05:30", invite: null })).toBe("Jan 2025");
    expect(sinceWord({ created_at: "2026-12-05T11:00:00+05:30", invite: { state: "pending", created_at: "2026-12-05T11:00:00+05:30", promoted: false } })).toBe("Invited 5 Dec");
    expect(sinceWord({ created_at: null, invite: null })).toBe("—");
  });
});

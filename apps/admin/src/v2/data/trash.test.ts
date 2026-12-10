import { describe, expect, it } from "vitest";

import { daysUntil, trashLine } from "./trash";

describe("S5 trash helpers", () => {
  it("writes the line under a name", () => {
    expect(trashLine("rejected", "not a student club")).toBe("Rejected · “not a student club”");
    expect(trashLine(null, null)).toBe("Deleted");
  });
  it("counts India days to the purge", () => {
    const now = new Date("2026-12-07T09:30:00+05:30");
    expect(daysUntil("2026-12-10T11:00:00+05:30", now)).toBe(3);
    expect(daysUntil("2026-12-07T23:59:00+05:30", now)).toBe(0);
  });
});

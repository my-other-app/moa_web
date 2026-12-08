import { describe, expect, it } from "vitest";

import { daySummary, dueTag } from "./my-day";
import { replyTime } from "./my-week";

describe("N2 My day", () => {
  const now = new Date("2026-12-07T06:00:00Z");
  it("says how late or how close each follow-up is", () => {
    expect(dueTag("2026-12-04T06:00:00Z", now)).toEqual({ label: "3 days late", tone: "bad" });
    expect(dueTag("2026-12-07T06:40:00Z", now)).toEqual({ label: "40 min left", tone: "warn" });
    expect(dueTag("2026-12-07T12:00:00Z", now)).toEqual({ label: "Today", tone: "neutral" });
  });
  it("sums up the day, and says nothing due (X3)", () => {
    expect(daySummary(4, 1, now)).toBe("Monday 7 December · 4 things due today, 1 overdue");
    expect(daySummary(0, 0, now)).toBe("Monday 7 December · nothing due");
  });
  it("writes the reply median", () => {
    expect(replyTime(2 + 10 / 60)).toBe("2 h 10 min");
    expect(replyTime(0.75)).toBe("45 min");
    expect(replyTime(null)).toBe("—");
  });
});

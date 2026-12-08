import { describe, expect, it } from "vitest";
import { nextRunWords, payoutSummarySchema } from "./batch7";

const r = (n: number) => `₹${n}`;
const base = payoutSummarySchema.parse({ held: 10, available: 500, owed: 900, paid_out_this_month: 0, runs_on: true, next_payout_run_at: "2026-12-08T00:30:00+00:00" });

describe("batch 7 next payout run", () => {
  it("says loading, waits on deploy, runs off, and the day", () => {
    expect(nextRunWords(undefined, r).value).toBe("—");
    expect(nextRunWords(null, r).caption).toMatch(/waits on deploy/);
    expect(nextRunWords({ ...base, runs_on: false }, r).value).toBe("Runs off");
    expect(nextRunWords(base, r)).toEqual({ value: "Tue 8 Dec", caption: "₹500 ready" });
  });
});

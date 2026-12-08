import { describe, expect, it } from "vitest";

import { shortId } from "./payout-statement";
import { payoutQuery } from "./payouts";
import { parseRupees, todayIst } from "./record-payout";

describe("M4 payouts", () => {
  it("asks only for clubs owed money in the Owed view, most owed first", () => {
    expect(payoutQuery("owed", "  kayal ", undefined, 0, 25)).toEqual({ q: "kayal", owing: true, sort: undefined, order: undefined, offset: 0, limit: 25 });
    expect(payoutQuery("all", "", "club", 25, 25)).toMatchObject({ owing: undefined, sort: "club", order: "asc", offset: 25 });
    expect(payoutQuery("all", "", "gross", 0, 25)).toMatchObject({ sort: "gross", order: "desc" });
    expect(payoutQuery("all", "", "nonsense", 0, 25)).toMatchObject({ sort: undefined, order: undefined });
  });

  it("reads typed rupees, never a zero or a word", () => {
    expect(parseRupees("₹42,300")).toBe(42300);
    expect(parseRupees("1200.5")).toBe(1200.5);
    expect(parseRupees("0")).toBeNull();
    expect(parseRupees("12.345")).toBeNull();
    expect(parseRupees("abc")).toBeNull();
  });

  it("dates in India time", () => {
    expect(todayIst(new Date("2026-12-07T20:00:00Z"))).toBe("2026-12-08");
  });
});

describe("MS1 statement", () => {
  it("shortens long Razorpay ids", () => {
    expect(shortId("pay_8KqAbcdefghij31")).toBe("pay_8KqA…31");
    expect(shortId("pay_short")).toBe("pay_short");
    expect(shortId(null)).toBe("—");
  });
});

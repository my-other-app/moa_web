import { describe, expect, it } from "vitest";

import type { Dispute } from "@/features/disputes";
import { daysLeft, disputeQuery, dueTag } from "./disputes";
import { chargeTag, refundable } from "./revenue";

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


describe("M5 disputes", () => {
  const now = new Date("2026-12-07T06:00:00Z");
  const base = { is_open: true, overdue: false, status: "open", respond_by: "2026-12-09T06:00:00Z" } as Dispute;
  it("counts days to the answer and flags the last two", () => {
    expect(daysLeft("2026-12-09T06:00:00Z", now)).toBe(2);
    expect(dueTag(base, now)).toEqual({ label: "2 days left", tone: "bad" });
    expect(dueTag({ ...base, respond_by: "2026-12-14T06:00:00Z" }, now)).toEqual({ label: "7 days left", tone: "warn" });
    expect(dueTag({ ...base, overdue: true }, now)?.label).toBe("Past the date");
    expect(dueTag({ ...base, is_open: false, status: "won" }, now)).toEqual({ label: "Won", tone: "good" });
  });
  it("sends the view as the server's status", () => {
    expect(disputeQuery("open", " pay_1 ", undefined, 0, 20)).toEqual({ status: "open", q: "pay_1", sort: undefined, order: undefined, offset: 0, limit: 20 });
    expect(disputeQuery("closed", "", "amount", 20, 20)).toMatchObject({ status: "closed", sort: "amount", order: "desc" });
  });
});

describe("RV1 revenue", () => {
  it("tags charges and offers a refund only with money left", () => {
    expect(chargeTag("failed")).toEqual({ label: "Failed", tone: "bad" });
    expect(chargeTag("captured").label).toBe("Paid");
    expect(refundable({ status: "captured", amount_paise: 499000, refunded_paise: 0 })).toBe(true);
    expect(refundable({ status: "refunded", amount_paise: 499000, refunded_paise: 499000 })).toBe(false);
    expect(refundable({ status: "failed", amount_paise: 499000, refunded_paise: 0 })).toBe(false);
  });
});

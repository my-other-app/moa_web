import { describe, expect, it } from "vitest";

import type { Dispute } from "@/features/disputes";
import { chargedLine, daysLeft, disputeQuery, disputeTitle, dueTag, stateOf } from "./disputes";
import { chargeTag, refundable, renewalLine, yearChange } from "./revenue";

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
  it("sends the view's side as the server's status, plus the proposed state", () => {
    expect(disputeQuery("answer", " pay_1 ", undefined, 0, 20)).toEqual({ status: "open", state: "answer", q: "pay_1", sort: undefined, order: undefined, offset: 0, limit: 20 });
    expect(disputeQuery("won", "", "amount", 20, 20)).toMatchObject({ status: "closed", state: "won", sort: "amount", order: "desc" });
    expect(stateOf({ is_open: true, status: "under_review" })).toBe("waiting");
    expect(stateOf({ is_open: false, status: "closed" })).toBeNull();
  });
  it("titles and charge lines read like Figma", () => {
    const d = { amount: 1499, kind: "subscription", club: { id: 1, name: "Kayal Labs" }, event: null, plan_name: "Pro" } as Dispute;
    expect(disputeTitle(d)).toBe("₹1,499 · Kayal Labs Pro plan");
    expect(disputeTitle({ ...d, amount: 799, kind: "ticket", event: { name: "Flutter Forward Kochi" } })).toBe("₹799 · Flutter Forward Kochi");
    expect(chargedLine({ charged_at: "2026-12-05T10:00:00+05:30", card_last4: "4410", razorpay_payment_id: "pay_KL5512", kind: "subscription" })).toBe("5 Dec · card ••4410 · pay_KL5512");
  });
});

describe("RV1 revenue lines", () => {
  it("reads like Figma", () => {
    expect(yearChange(289560000, 245390000)).toBe("+18% on last year");
    expect(yearChange(100, null)).toBeNull();
    expect(renewalLine({ plan_name: "Pro", cycle: "monthly", renews_at: "2026-12-07T10:00:00+05:30", retry_at: "2026-12-09T10:00:00+05:30" })).toBe("Pro monthly · retry Wed 9 Dec");
    expect(renewalLine({ plan_name: "Pro", cycle: "yearly", renews_at: "2026-12-19T10:00:00+05:30" })).toBe("Pro yearly · 19 Dec");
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

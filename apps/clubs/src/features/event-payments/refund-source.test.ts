import { describe, expect, it } from "vitest";

import { refundItemSchema, refundSourceLine } from "./schemas";

describe("who gave the money back (BATCH10 item 3)", () => {
  it("names MyOtherApp support with the admin's reason, never the admin", () => {
    const r = refundItemSchema.parse({ id: "u1", amount: 500, reason: "Charged twice", status: "succeeded", source: "admin", by: "MyOtherApp support" });
    expect(r.source).toBe("admin");
    expect(refundSourceLine(r)).toBe("Refunded by MyOtherApp support · Charged twice");
  });

  it("reads a guest's own cancel, and keeps the club's refunds unlabelled", () => {
    expect(refundSourceLine(refundItemSchema.parse({ id: "u2", amount: 1, status: "succeeded", source: "self_cancel" }))).toBe("Guest cancelled");
    expect(refundSourceLine(refundItemSchema.parse({ id: "u3", amount: 1, status: "succeeded", source: "club", reason: "x" }))).toBeNull();
  });
});

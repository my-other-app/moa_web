import { describe, expect, it } from "vitest";

import { payoutDetailSchema } from "./index";

describe("a payout's lines (BATCH8 item 2)", () => {
  it("reads the commission per event, and none from an older server", () => {
    const d = payoutDetailSchema.parse({
      events: [
        { event: { id: 7, name: "DevFest" }, paid_before: false, sales: 3, sales_amount: 1500, fees_amount: -35.4, commission_amount: -146.46, refunds_amount: 0, chargebacks_amount: 0, net_amount: 1318.14 },
        { event: { id: 8, name: "Old" }, sales: 1, sales_amount: 100, fees_amount: -2.36, net_amount: 97.64 },
      ],
      carried_forward: { total: -50 },
    });
    expect(d.events[0]!.commission_amount).toBe(-146.46);
    expect(d.events[1]!.commission_amount).toBe(0);
    expect(d.carried_forward.total).toBe(-50);
  });
});

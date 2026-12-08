import { describe, expect, it } from "vitest";

import { payoutsPageSchema } from "./index";

describe("payouts (BATCH7 item 5)", () => {
  it("reads a platform club's balance, a negative carry and the next payout", () => {
    const p = payoutsPageSchema.parse({
      payments_to: "platform",
      balance: { held: "1200.50", available: -300, owed: 0, paid_out_this_month: 5000, held_paise: 120050 },
      next_payout: { on: "2026-12-15", amount: 0, amount_paise: 0 },
      hold_days: 7,
      items: [{ id: 3, amount: 5000, status: "sent", paid_on: "2026-12-02", reference: "UTR1" }],
      next: null,
    });
    expect(p.balance.held).toBe(1200.5);
    expect(p.balance.available).toBe(-300);
    expect(p.next_payout?.on).toBe("2026-12-15");
    expect(p.items[0]?.reference).toBe("UTR1");
  });

  it("a club on its own keys, and a thin reply, still parse", () => {
    const p = payoutsPageSchema.parse({ payments_to: "club", items: [] });
    expect(p.payments_to).toBe("club");
    expect(p.balance.owed).toBe(0);
    expect(p.next_payout).toBeNull();
  });
});

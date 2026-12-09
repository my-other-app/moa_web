import { describe, expect, it } from "vitest";

import { checksSchema } from "./console";
import { queueLines } from "./home";
import { bpsWords, breakdownLines, firstRunSchema, fromPaise, percentToBps } from "./batch8";

describe("batch 8 (waits on deploy)", () => {
  it("reads commission as a percent and back", () => {
    expect(percentToBps("2.5")).toBe(250);
    expect(percentToBps("0")).toBe(0);
    expect(percentToBps("50")).toBe(5000);
    expect(percentToBps("50.01")).toBeNull();
    expect(percentToBps("1.234")).toBeNull();
    expect(bpsWords(250)).toBe("2.5%");
    expect(bpsWords(null)).toBe("—");
  });

  it("reads the first run review and orders its breakdown", () => {
    const r = firstRunSchema.parse({ items: [{ club_id: 7, club: { id: 7, name: "Kayal Labs" }, breakdown_paise: { refund: -5000, sale: 100000, zz: 1, payout_by_hand: -20000 }, would_pay_paise: 4230000 }], next: null, totals: {} });
    expect(fromPaise(r.items[0]!.would_pay_paise)).toBe(42300);
    expect(breakdownLines(r.items[0]!.breakdown_paise).map((l) => l.key)).toEqual(["sale", "refund", "payout_by_hand", "zz"]);
  });

  it("draws the negative balances queue on H1", () => {
    const now = new Date("2026-12-07T04:00:00Z");
    const [line] = queueLines([{ key: "negative_balances", label: "", count: 2, oldest_at: "2026-10-30T00:00:00Z", amount: -4100 } as never], now);
    expect(line).toMatchObject({ title: "Clubs negative 30+ days", href: "/v2/payouts/negative" });
    expect(line!.detail).toContain("2 clubs owe us ₹4,100");
  });

  it("reads similar clubs' organisation", () => {
    const c = checksSchema.parse({ club_id: 1, checks: {}, similar_clubs: [{ id: 2, name: "X", organisation: { id: 3, name: "Rajagiri SoE" }, followers_count: 412 }] });
    expect(c.similar_clubs[0]!.organisation?.name).toBe("Rajagiri SoE");
  });
});

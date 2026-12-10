import { describe, expect, it } from "vitest";

import { goesBackTo, partOf } from "./payment-refund-drawer";
import { goesToOf, paymentQuery, sinceOf, stampLabel } from "./payments";

describe("M2 payments", () => {
  it("starts the period N days before now, or not at all", () => {
    const now = new Date("2026-12-07T04:00:00Z");
    expect(sinceOf(undefined, now)).toBe("2026-11-07");
    expect(sinceOf("7", now)).toBe("2026-11-30");
    expect(sinceOf("any", now)).toBeUndefined();
  });
  it("lets a Failed / Refunded view win over the status select", () => {
    expect(paymentQuery("failed", undefined, "", undefined, 0, 25, { status: "captured" }).status).toBe("failed");
    expect(paymentQuery("all", undefined, "", undefined, 0, 25, { status: "captured", since: "2026-11-07" })).toMatchObject({ status: "captured", since: "2026-11-07" });
  });
  it("writes the When column in India time", () => {
    expect(stampLabel("2026-12-01T03:42:00Z")).toBe("1 Dec, 09:12");
  });
  it("says who the money goes to", () => {
    const base = { kind: null, club: null, gateway: null } as never;
    expect(goesToOf({ ...(base as object), kind: "plan", club: { name: "Kayal Labs" } } as never)).toBe("MyOtherApp");
    expect(goesToOf({ ...(base as object), kind: "ticket", club: { name: "Kochi Devs Collective" } } as never)).toBe("Kochi Devs Collective");
    expect(goesToOf({ ...(base as object), gateway: "club" } as never)).toBe("Club");
  });
  it("reads a part refund and where it goes back", () => {
    expect(partOf("₹400", 799)).toBe(400);
    expect(partOf("0", 799)).toBeNull();
    expect(partOf("900", 799)).toBeNull();
    expect(goesBackTo({ refund_to: "UPI · ••21", payment_method: "upi" })).toBe("UPI · ••21");
    expect(goesBackTo({ refund_to: null, payment_method: "upi" })).toBe("UPI");
  });
});

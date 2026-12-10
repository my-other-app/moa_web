import { describe, expect, it } from "vitest";
import { ApiError } from "@moa/api";
import { caseLine, eraseRefusal, eraseSummary, maskPhone, mayErase, pastAttendedPct, personSubtitle, registrationTag } from "./person";

const now = new Date("2026-12-07T04:00:00Z"); // 09:30 IST

describe("P1 person page", () => {
  it("masks the phone's middle", () => {
    expect(maskPhone("+919845612210")).toBe("+91 98••• ••210");
    expect(maskPhone("9845612210")).toBe("98••• ••210");
    expect(maskPhone(null)).toBe("—");
  });
  it("tags a registration", () => {
    const ev = (iso: string, extra = {}) => ({ event_datetime: iso, ...extra });
    expect(registrationTag({ is_refunded: true, event: ev("2026-12-20T04:30:00Z", { status: "cancelled" }) }, now).label).toBe("Cancelled · refunded");
    expect(registrationTag({ event: ev("2026-12-12T04:30:00Z") }, now).label).toBe("Signed up");
    expect(registrationTag({ is_attended: true, event: ev("2026-11-14T04:30:00Z") }, now).label).toBe("Came");
    expect(registrationTag({ is_attended: false, event: ev("2026-10-30T12:30:00Z") }, now).label).toBe("No-show");
  });
  it("words a case line", () => {
    expect(caseLine({ status: "open", created_at: "2026-12-07T04:12:00Z", updated_at: null, assignee: { id: 1, name: "Nikhil Varma" } }, 1, now)).toBe("Today 9:42 · assigned to you");
    expect(caseLine({ status: "resolved", created_at: "2026-11-10T05:00:00Z", updated_at: "2026-11-12T09:00:00Z", assignee: { id: 5, name: "Kiran Varghese" } }, 1, now)).toBe("12 Nov · solved by Kiran V.");
  });
  it("words the subtitle", () => {
    expect(personSubtitle({ user_type: "user", created_at: "2025-03-12T04:30:00Z", provider: "google", is_active: true })).toBe("App user · joined 12 Mar 2025 · signs in with Google · active");
  });
});

describe("pastAttendedPct (batch 9 item 6)", () => {
  it("is past-attended over past, and absent before the deploy", () => {
    expect(pastAttendedPct({ events_past: 11, events_past_attended: 8 })).toBe(73);
    expect(pastAttendedPct({ events_past: 0, events_past_attended: 0 })).toBeNull();
    expect(pastAttendedPct({ events_past: null, events_past_attended: null })).toBeNull();
    expect(pastAttendedPct({ events_past: 4 })).toBeNull();
  });
});

describe("P1 Erase (DPDP)", () => {
  it("is offered for app users other than yourself", () => {
    expect(mayErase({ id: 5, user_type: "app_user", admin_role: null } as never, 1)).toBe(true);
    expect(mayErase({ id: 1, user_type: "app_user", admin_role: null } as never, 1)).toBe(false);
    expect(mayErase({ id: 5, user_type: "club", admin_role: null } as never, 1)).toBe(false);
    expect(mayErase({ id: 5, user_type: "app_user", admin_role: "support" } as never, 1)).toBe(false);
  });
  it("words the answer and the refusals", () => {
    expect(eraseSummary({ already: true })).toBe("Already anonymised: nothing was left to change.");
    expect(eraseSummary({ changed: { account: 1, registrations: 3 }, guests: [9] })).toBe("Erased: 4 rows anonymised, 1 guest record too.");
    expect(eraseRefusal(new ApiError({ message: "x", status: 409, errorCode: "CLUB_ACCOUNT" }))).toBe("This is a club’s own account. Delete the club instead.");
    expect(eraseRefusal(new ApiError({ message: "x", status: 403 }))).toBe("Only owners can erase a person.");
  });
});

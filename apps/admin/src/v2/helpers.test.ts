import { describe, expect, it } from "vitest";

import { inviteExpiry, inviteProblem } from "./auth/accept-invite";
import { digitsOf } from "./auth/code-boxes";
import { backupCodeOk } from "./auth/code-step";
import { hasMore, MAX_PAGE_SIZE, pageRequest } from "./data/paged-list";
import { newPasswordProblem } from "./security/change-password";
import { seenWhen, sessionMeta, totpStatusSchema, type SecuritySession } from "./security/queries";
import { confirmReady, type ConfirmSpec } from "./ui/confirm";
import { referenceFor } from "./ui/section";

describe("section errors (X2)", () => {
  it("takes the reference from the Sentry event id", () => {
    expect(referenceFor("7f3k2-not-hex")).toMatch(/^R-[0-9A-F]{5}$/);
    expect(referenceFor("abcdef0123")).toBe("R-ABCDE");
  });
  it("makes a local one when Sentry gave none", () => {
    expect(referenceFor(null)).toMatch(/^R-[0-9A-Z]{5}$/);
  });
});

describe("confirm dialog", () => {
  const spec: ConfirmSpec = { title: "Suspend", confirmLabel: "Suspend", reason: { label: "Why" }, typed: { label: "Type the handle", value: "gdg-kochi" } };
  it("waits for a reason and the typed handle", () => {
    expect(confirmReady(spec, { reason: "", typed: "gdg-kochi", field: "" })).toBe(false);
    expect(confirmReady(spec, { reason: "spam", typed: "gdg", field: "" })).toBe(false);
    expect(confirmReady(spec, { reason: "spam", typed: "gdg-kochi", field: "" })).toBe(true);
  });
  it("checks an extra field with its own rule", () => {
    const code: ConfirmSpec = { title: "New codes", confirmLabel: "Make", field: { label: "Code", valid: (v) => /^\d{6}$/.test(v) } };
    expect(confirmReady(code, { reason: "", typed: "", field: "12345" })).toBe(false);
    expect(confirmReady(code, { reason: "", typed: "", field: " 123456 " })).toBe(true);
  });
});

describe("paged lists", () => {
  it("caps the page size and splits sort from filters", () => {
    const r = pageRequest(3, 500, "  meera ", { sort: "-created", status: "active", empty: undefined });
    expect(r).toEqual({ search: "meera", offset: 2 * MAX_PAGE_SIZE, limit: MAX_PAGE_SIZE, sort: "-created", filters: { status: "active" } });
  });
  it("knows a next page from the total, else from a full page", () => {
    const req = pageRequest(1, 2, "", {});
    expect(hasMore({ items: [1, 2], total: 2 }, req)).toBe(false);
    expect(hasMore({ items: [1, 2], total: 5 }, req)).toBe(true);
    expect(hasMore({ items: [1, 2], total: null }, req)).toBe(true);
    expect(hasMore({ items: [1], total: null }, req)).toBe(false);
  });
});

describe("my security (SEC1)", () => {
  it("never reads a broken status as off (audit defect)", () => {
    expect(totpStatusSchema.safeParse({}).success).toBe(false);
    expect(totpStatusSchema.safeParse({ enabled: false }).success).toBe(false);
  });
  it("says when a session was last seen", () => {
    const now = new Date("2026-12-12T10:15:00+05:30");
    expect(seenWhen(new Date(now.getTime() - 30_000).toISOString(), now)).toBe("now");
    expect(seenWhen(new Date(now.getTime() - 15 * 60_000).toISOString(), now)).toBe("15 minutes ago");
    expect(seenWhen(new Date(now.getTime() - 3 * 3_600_000).toISOString(), now)).toBe("3 hours ago");
    expect(seenWhen(new Date(now.getTime() - 26 * 3_600_000).toISOString(), now)).toBe("yesterday");
    expect(seenWhen("garbage", now)).toBe("");
    const s: SecuritySession = { id: "a", device: "Chrome on macOS", place: "Kochi, IN", last_seen_at: now.toISOString(), current: true };
    expect(sessionMeta(s, now)).toBe("Kochi, IN · now · this device");
  });
  it("holds a new password to the server's rule", () => {
    expect(newPasswordProblem("short", "", "old")).toMatch(/at least 12/);
    expect(newPasswordProblem("same-as-before", "", "same-as-before")).toMatch(/haven’t used/);
    expect(newPasswordProblem("a-long-password", "a-long-passwore", "old")).toMatch(/don’t match/);
    expect(newPasswordProblem("a-long-password", "a-long-password", "old")).toBeNull();
  });
});

describe("sign-in and invite (A0.x)", () => {
  it("keeps only six digits from a paste", () => {
    expect(digitsOf("123 456 789")).toBe("123456");
    expect(digitsOf("ab12")).toBe("12");
  });
  it("lets the server judge backup codes beyond obvious mistakes", () => {
    expect(backupCodeOk("1a2b")).toBe(false);
    expect(backupCodeOk("1a2b-3c4d-5e6f-7a8b")).toBe(true);
  });
  it("words a dead invite and its expiry", () => {
    expect(inviteProblem(new Error("boom"))).toBe("boom");
    expect(inviteExpiry(null)).toBeNull();
    expect(inviteExpiry("2026-12-10T12:00:00Z")).toMatch(/10 Dec/);
  });
});

describe("admin forgot-password (backend batch 2)", () => {
  it("checks an email before sending and words a dead link", async () => {
    const { emailLooksOk } = await import("./auth/password-reset");
    const { resetProblem } = await import("./auth/reset-password");
    const { ApiError } = await import("@moa/api");
    expect(emailLooksOk(" meera@myotherapp.in ")).toBe(true);
    expect(emailLooksOk("meera@")).toBe(false);
    expect(resetProblem(new ApiError({ message: "x", status: 410, errorCode: "LINK_INVALID" }))).toMatch(/expired/);
    expect(resetProblem(new ApiError({ message: "x", status: 422, errorCode: "WEAK_PASSWORD" }))).toMatch(/12/);
  });
});

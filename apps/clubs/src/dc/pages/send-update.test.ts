import { describe, expect, it, vi } from "vitest";

const posted = vi.hoisted(() => [] as { path: string; body: unknown }[]);
vi.mock("@moa/app-kit", async (orig) => {
  const actual = await orig<typeof import("@moa/app-kit")>();
  return {
    ...actual,
    api: {
      ...actual.api,
      post: async (path: string, body: unknown) => {
        posted.push({ path, body });
        return { id: "u9", kind: "food", text: "Lunch", audience: "not_checked_in", recipients: 3, pushed: 1, sent_at: "2026-12-20T05:30:00Z" };
      },
    },
  };
});

const { todayRows } = await import("./event-messages");
const { pushUpdate } = await import("@/features/live/api");
const { updatesPageSchema } = await import("@/features/live");

const NOW = new Date("2026-12-20T11:00:00+05:30").getTime();

describe("Sent today (F4.3)", () => {
  it("lists today's updates and messages newest first, with read % and bounces when the server has them", () => {
    const rows = todayRows(
      [
        { id: "u1", kind: "room", text: "Gemma workshop moved to Hall B", audience: "checked_in", recipients: 186, pushed: 168, sent_at: "2026-12-20T05:10:00Z", read_pct: 71, bounced: null, channels: null },
        { id: "u2", kind: "general", text: "Doors are open", audience: "not_checked_in", recipients: 301, pushed: 280, sent_at: "2026-12-20T03:35:00Z", read_pct: null, bounced: null, channels: null },
        { id: "u0", kind: "general", text: "Yesterday", audience: "registered", recipients: 9, pushed: 9, sent_at: "2026-12-19T05:00:00Z", read_pct: null, bounced: null, channels: null },
      ],
      [{ id: "m0", kind: "TEMPLATE", templateId: "t", scheduled: true, subject: "Last call: doors open at 09:00", body: "", audience: "CONFIRMED", roles: [], channels: ["email"], status: "SENT", recipients: 158, sentCount: 158, failedCount: 0, skippedCount: 0, deliveredCount: 156, bouncedCount: 2, createdAt: "2026-12-20T01:30:00Z", stage: "REMINDER", triggerMode: null }],
      NOW
    );
    expect(rows.map((r) => [r.title, r.meta, r.bounced])).toEqual([
      ["Gemma workshop moved to Hall B", "Room change · in the house 186 · read 71%", 0],
      ["Doors are open", "General · not in yet 301", 0],
      ["Last call: doors open at 09:00", "Journey email · confirmed 158 · 2 bounced", 2],
    ]);
  });
});

describe("sending an update", () => {
  it("sends the old body for app push alone, and the channels only when WhatsApp or email is on", async () => {
    posted.length = 0;
    await pushUpdate(203, { kind: "schedule", text: "Late", audience: "checked_in", channels: ["push"] });
    await pushUpdate(203, { kind: "food", text: "Lunch", audience: "not_checked_in", channels: ["push", "whatsapp"] });
    expect(posted.map((p) => p.body)).toEqual([
      { kind: "schedule", text: "Late", audience: "checked_in" },
      { kind: "food", text: "Lunch", audience: "not_checked_in", channels: ["push", "whatsapp"] },
    ]);
  });

  it("reads a page from a server without the day's limit, reach or Not in yet", () => {
    const page = updatesPageSchema.parse({ audience: { registered: 389, checked_in: 212 }, items: [] });
    expect([page.pushes_left_today, page.pushes_limit, page.reach, page.audience.not_checked_in].map((v) => v ?? null)).toEqual([null, null, null, null]);
  });
});

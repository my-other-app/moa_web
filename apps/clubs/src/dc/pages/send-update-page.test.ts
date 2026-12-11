import { describe, expect, it, vi } from "vitest";

const got = vi.hoisted(() => [] as { path: string; query: unknown }[]);
vi.mock("@moa/app-kit", async (orig) => {
  const actual = await orig<typeof import("@moa/app-kit")>();
  return {
    ...actual,
    api: {
      ...actual.api,
      get: async (path: string, o: { query?: unknown } = {}) => {
        got.push({ path, query: o.query });
        return { audience: "registered", channels: ["push", "whatsapp", "email"], reach: { push: 168, whatsapp: 101, email: 37, none: 83 }, pushes_left_today: 7, pushes_limit: 10 };
      },
    },
  };
});

const { updateText, updateBody, creditsLine } = await import("./event-send-update");
const { fetchUpdateReach } = await import("@/features/live/api");

describe("F4.7 Send an update, by channel", () => {
  it("leads the one-line text with the title (the update has no title field yet)", () => {
    expect(updateText("Venue change", "We’ve moved to Hall B, 2nd floor — same time.")).toBe("Venue change: We’ve moved to Hall B, 2nd floor — same time.");
    expect(updateText("Heads up!", "Doors close at 10")).toBe("Heads up! Doors close at 10");
    expect(updateText("  ", "Only the message")).toBe("Only the message");
    expect(updateText("Only a title", "")).toBe("Only a title");
  });

  it("says the credits as Figma does, and none when only the app is used", () => {
    expect(creditsLine(101, 37)).toBe("Each person gets it once. Uses 101 WhatsApp and 37 email credits.");
    expect(creditsLine(14, 0)).toBe("Each person gets it once. Uses 14 WhatsApp credits.");
    expect(creditsLine(0, 0)).toBe("Each person gets it once. Uses no credits.");
  });

  it("asks GET /updates/reach for the audience and the channels switched on", async () => {
    const r = await fetchUpdateReach(203, "registered", ["push", "whatsapp", "email"]);
    expect(got.at(-1)).toEqual({ path: "/api/v1/events/203/live/updates/reach", query: { audience: "registered", channels: "push,whatsapp,email" } });
    expect(r.reach).toEqual({ push: 168, whatsapp: 101, email: 37, none: 83 });
  });
});

describe("updateBody (batch 25 title)", () => {
  it("sends the title as its own field, trimmed and at most 80", () => {
    expect(updateBody(" Venue  change ", "Hall B now.")).toEqual({ title: "Venue change", text: "Hall B now." });
    expect(updateBody("x".repeat(90), "m").title).toHaveLength(80);
  });
  it("sends the title as the text when the message is empty, and no title when there is none", () => {
    expect(updateBody("Doors close at 10", "")).toEqual({ title: "Doors close at 10", text: "Doors close at 10" });
    expect(updateBody("", "Only the message")).toEqual({ text: "Only the message" });
  });
});

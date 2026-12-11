import { describe, expect, it } from "vitest";

import { messageUsageSchema } from "@/features/message-usage";
import { shortName, usageLine } from "./home";

describe("D1 home copy", () => {
  it("calls a 'Series: Title' event by its title in running copy", () => {
    expect(shortName("Build with AI: Gemini Hackathon")).toBe("Gemini Hackathon");
    expect(shortName("DevFest 2026")).toBe("DevFest 2026");
    expect(shortName("Kochi: Meet")).toBe("Kochi: Meet");
  });
  const usage = (email: object, whatsapp: object) =>
    messageUsageSchema.parse({ period: "2026-12", period_label: "December 2026", channels: { email: { used: 6518, limit: 20000, state: "ok", ...email }, whatsapp: { used: 785, limit: 2000, state: "ok", ...whatsapp } } });
  it("says this month's sends and where they stand against the plan", () => {
    expect(usageLine(usage({}, {}))).toBe("Messages this month: 6,518 emails and 785 WhatsApp sent, within your plan.");
    expect(usageLine(usage({ state: "near" }, {}))).toBe("Messages this month: 6,518 emails and 785 WhatsApp sent, close to your plan’s limit.");
    expect(usageLine(usage({}, { used: 0, limit: 0, state: "not_included" }))).toBe("Messages this month: 6,518 emails sent, within your plan.");
    expect(usageLine(null)).toBe("Messages this month are counted against your plan.");
  });
});

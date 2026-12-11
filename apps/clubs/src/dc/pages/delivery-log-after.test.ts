import { describe, expect, it } from "vitest";

import { deliveryLogRowSchema } from "@/features/deliveries/schemas";
import { fixOf, whyFailed } from "./event-delivery-log";

const row = (o: Record<string, unknown>) =>
  deliveryLogRowSchema.parse({ id: "x", registration_id: "g", ticket_id: "t", name: "A", kind: "ticket", channel: "email", status: "sent", attempts: 1, ...o });

describe("F4.5 delivery log after the event", () => {
  it("says why in Figma's words", () => {
    expect(whyFailed(row({ outcome: "bounced", reason: "mailbox does not exist" }))).toBe("Bounced — the mailbox doesn’t exist");
    expect(whyFailed(row({ outcome: "bounced", reason: "Mailbox full" }))).toBe("Bounced — mailbox full");
    expect(whyFailed(row({ outcome: "complained" }))).toBe("Marked as spam once");
    expect(whyFailed(row({ channel: "whatsapp", status: "failed", reason: "Not on WhatsApp" }))).toBe("Not on WhatsApp");
  });

  it("offers the fix each failure needs", () => {
    expect(fixOf(row({ outcome: "bounced", reason: "no such user" }))).toBe("address");
    expect(fixOf(row({ channel: "whatsapp", status: "failed", reason: "Not on WhatsApp" }))).toBe("email");
    expect(fixOf(row({ outcome: "bounced", reason: "Mailbox full" }))).toBe("again");
    expect(fixOf(row({ kind: "message", outcome: "bounced", reason: "Mailbox full", what: "Reminder" }))).toBe("compose");
    expect(fixOf(row({ outcome: "complained", read_in_app: true }))).toBe("leave");
  });
});

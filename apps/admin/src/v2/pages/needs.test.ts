import { describe, expect, it } from "vitest";

import { daySummary, dueTag } from "./my-day";
import { replyTime } from "./my-week";

describe("N2 My day", () => {
  const now = new Date("2026-12-07T06:00:00Z");
  it("says how late or how close each follow-up is", () => {
    expect(dueTag("2026-12-04T06:00:00Z", now)).toEqual({ label: "3 days late", tone: "bad" });
    expect(dueTag("2026-12-07T06:40:00Z", now)).toEqual({ label: "40 min left", tone: "warn" });
    expect(dueTag("2026-12-07T12:00:00Z", now)).toEqual({ label: "Today", tone: "neutral" });
  });
  it("sums up the day, and says nothing due (X3)", () => {
    // Figma: 3 due + 1 overdue = "4 things due today, 1 overdue".
    expect(daySummary(3, 1, now)).toBe("Monday 7 December · 4 things due today, 1 overdue");
    expect(daySummary(0, 0, now)).toBe("Monday 7 December · nothing due");
  });
  it("words follow-ups and open cases as Figma does", async () => {
    const { followUpMeta, caseTag } = await import("./my-day");
    const f = { id: 1, kind: "other", title: "x", due_at: "2026-12-04T06:00:00Z", done: false, overdue: true, lead: { id: 3, name: "Byteforge" } } as never;
    expect(followUpMeta(f, true)).toBe("Lead · was due Fri 4 Dec");
    expect(followUpMeta({ ...(f as object), context: "Proposal stage" } as never, false)).toBe("Lead · Proposal stage");
    const c = { id: 1, subject: "s", status: "open", priority: "normal", overdue: false } as never;
    expect(caseTag({ ...(c as object), reply_due_at: "2026-12-07T06:40:00Z" } as never, now)).toEqual({ label: "Reply due 40 min", tone: "warn" });
    expect(caseTag({ ...(c as object), status: "waiting_on_customer" } as never, now)?.label).toBe("Waiting on them");
    expect(caseTag({ ...(c as object), due_at: "2026-12-08T06:00:00Z" } as never, now)?.label).toBe("Due tomorrow");
  });
  it("writes the reply median", () => {
    expect(replyTime(2 + 10 / 60)).toBe("2 h 10 min");
    expect(replyTime(0.75)).toBe("45 min");
    expect(replyTime(null)).toBe("—");
  });
});

describe("N1 support cases", () => {
  it("says how close each case's reply time is", async () => {
    const { replyDue, whenLabel } = await import("./support-list");
    const now = new Date("2026-12-07T04:00:00Z"); // 9:30 IST
    const c = (due: string, status = "open") => ({ first_reply_due: due, resolution_due: null, status });
    expect(replyDue(c("2026-12-07T04:40:00Z"), now)).toEqual({ label: "Reply due in 40 min", tone: "warn" });
    expect(replyDue(c("2026-12-07T03:00:00Z"), now)).toEqual({ label: "1 h late", tone: "bad" });
    expect(replyDue(c("2026-12-07T12:00:00Z"), now)).toEqual({ label: "Due today", tone: "neutral" });
    expect(replyDue(c("2026-12-08T06:00:00Z"), now)).toEqual({ label: "Due tomorrow", tone: "neutral" });
    expect(replyDue(c("2026-12-08T06:00:00Z", "waiting"), now)?.label).toBe("Waiting on them");
    expect(replyDue(c("2026-12-08T06:00:00Z", "resolved"), now)).toBeNull();
    expect(whenLabel("2026-12-07T04:12:00Z", now)).toBe("9:42");
    expect(whenLabel("2026-12-06T10:00:00Z", now)).toBe("Yesterday");
  });
});

describe("N3 mail", () => {
  it("reads a view chip and sums up the inbox", async () => {
    const { viewOf, inboxLine } = await import("./mail");
    const addresses = [
      { address: "admin@myotherapp.in", mailbox: "admin", unread: 1 },
      { address: "info@myotherapp.in", mailbox: "info", unread: 2 },
      { address: "developers@myotherapp.in", mailbox: "developers", unread: 0 },
    ];
    expect(viewOf("sent", addresses)).toEqual({ mailbox: null, folder: "sent", id: "sent" });
    expect(viewOf("info", addresses)).toEqual({ mailbox: "info", folder: "inbox", id: "info" });
    expect(viewOf("nope", addresses).id).toBe("all");
    expect(inboxLine(addresses, 3)).toBe("Shared inbox for admin@, info@ and developers@ · 3 unread");
  });
});

describe("N4 maskPhone", () => {
  it("hides the middle of an Indian number", async () => {
    const { maskPhone } = await import("./whatsapp");
    expect(maskPhone("+919812345432")).toBe("+91 98••• ••432");
    expect(maskPhone("+91 98123 45432")).toBe("+91 98••• ••432");
    expect(maskPhone(null)).toBe("");
    expect(maskPhone("12")).toBe("12");
  });

  it("words the window and a bubble's line as Figma does", async () => {
    const { windowEnds, clockWords, bubbleMeta } = await import("./whatsapp-reader");
    const now = new Date("2026-12-07T10:00:00+05:30");
    const open = { text: true, template: true, window_expires_at: "2026-12-08T09:15:00+05:30", reason: "" };
    expect(windowEnds({ can_send: open, window_expires_at: null }, now)).toBe("Window ends 9:15 tomorrow");
    expect(windowEnds({ can_send: { ...open, text: false }, window_expires_at: null }, now)).toBeNull();
    expect(clockWords("2026-12-07T18:30:00+05:30", now)).toBe("18:30 today");
    const base = { id: "m", type: "text", body: "x", status: "", error: null, media: null, sent_by: null, label: null, probably_about: null };
    expect(bubbleMeta({ ...base, direction: "in", at: "2026-12-07T09:15:00+05:30", automatic: false, template_name: null }, now)).toBe("9:15");
    expect(
      bubbleMeta({ ...base, direction: "out", at: "2026-12-06T12:04:00+05:30", automatic: true, template_name: "ticket_confirmed", label: { event_id: null, event_name: null, club_id: null, club_name: null, kind: "ticket", kind_label: "Ticket confirmed" } }, now),
    ).toBe("Sent automatically · template “Ticket confirmed” · 6 Dec");
  });
});

describe("N5 reasonDcTone", () => {
  it("maps each reason to a v2 tag colour", async () => {
    const { reasonDcTone } = await import("./flagged");
    expect(reasonDcTone("harassment")).toBe("bad");
    expect(reasonDcTone("spam")).toBe("warn");
    expect(reasonDcTone("misinformation")).toBe("info");
    expect(reasonDcTone("something-new")).toBe("neutral");
  });
});

describe("N5 reader lines", () => {
  it("titles, places and words a report as Figma does", async () => {
    const { reportTitle, reportLine, postedLine, authorLine, moderatorsLine } = await import("./flagged");
    const now = new Date("2026-12-07T10:00:00+05:30");
    const c = {
      target_type: "comment",
      target_author: { id: 77, name: "Vivek T.", avatar: null },
      club: { id: 21, name: "Kochi Devs Collective" },
      profile: null,
      target_preview: "Nobody asked",
      thread_title: "Best laptop for ML?",
      note: null,
      target_created_at: "2026-12-07T09:05:00+05:30",
      created_at: "2026-12-07T09:12:00+05:30",
    } as never;
    expect(reportTitle(c)).toBe("Comment by Vivek T.");
    expect(reportLine(c)).toBe("In Kochi Devs Collective › Threads › “Best laptop for ML?”");
    expect(postedLine(c, now)).toBe("Posted 9:05 today in Kochi Devs Collective › Threads › “Best laptop for ML?”");
    expect(reportTitle({ target_type: "profile", target_author: null, club: null, profile: { handle: "cheap-tickets-kochi" }, target_preview: "" } as never)).toBe("Profile: “cheap-tickets-kochi”");
    expect(reportLine({ target_type: "thread", club: null, thread_title: null, target_preview: "Free iPhone", note: null } as never)).toBe("“Free iPhone”");
    expect(authorLine({ target_author: { id: 1, name: "Vivek T." }, author_joined_at: "2025-03-02T10:00:00+05:30", author_earlier: { reports: 0, upheld: 0 } } as never)).toBe("Vivek T. · joined 2025 · 0 earlier reports");
    expect(authorLine({ target_author: { id: 1, name: "Vivek T." }, author_joined_at: null, author_earlier: null } as never)).toBe("Vivek T.");
    expect(moderatorsLine({ club_told_at: "2026-12-07T09:20:00+05:30", club_action: null, club_action_at: null }, now)).toBe("Not acted yet · told 9:20");
  });
});

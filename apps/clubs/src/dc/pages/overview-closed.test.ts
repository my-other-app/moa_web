import { describe, expect, it } from "vitest";

import { resultsSchema } from "@/features/live/schemas";
import { overviewRows, whatToChange } from "./event-overview";
import type { CloseoutStep } from "./event-closeout";

const results = (extra: object) => resultsSchema.parse({ responses: 24, invited: 288, nps: { score: 57, promoters: 80, passives: 9, detractors: 11, count: 24 }, averages: [], texts: ["a", "b", "c", "d"], ...extra });

describe("F1.4 what to change next time", () => {
  it("takes the three most common themes, skipping Praise and Other, each with its newest quote", () => {
    const r = results({
      quotes: [
        { response_id: "1", text: "Late start", theme: "Schedule" },
        { response_id: "2", text: "Long line", theme: "Queues" },
        { response_id: "3", text: "Great!", theme: "Praise" },
        { response_id: "4", text: "Missed the games", theme: "Coordination" },
      ],
      themes: [{ key: "words", label: "Anything else?", themes: [{ label: "Praise", count: 9 }, { label: "Schedule", count: 6 }, { label: "Coordination", count: 4 }, { label: "Queues", count: 3 }, { label: "Venue", count: 1 }] }],
    });
    expect(whatToChange(r)).toEqual([
      { theme: "Schedule", text: "Late start" },
      { theme: "Coordination", text: "Missed the games" },
      { theme: "Queues", text: "Long line" },
    ]);
  });
  it("falls back to the newest answers on a server without themes", () => {
    expect(whatToChange(results({}))).toEqual([{ theme: null, text: "a" }, { theme: null, text: "b" }, { theme: null, text: "c" }]);
  });
});

describe("F1.4 closeout rows", () => {
  const steps: CloseoutStep[] = [
    { key: "attendance", title: "Attendance is final", state: "done", detail: "" },
    { key: "certificates", title: "Issue certificates", state: "todo", detail: "", action: { label: "Issue 288", href: "/c" } },
    { key: "feedback", title: "Feedback survey", state: "done", detail: "" },
    { key: "report", title: "The report is kept", state: "done", detail: "Made …" },
    { key: "data", title: "Guest data", state: "scheduled", detail: "" },
  ];
  const ctx = {
    tz: "Asia/Kolkata", came: 288, noShows: 101, reviews: 10, hasFee: false, base: "/v2/events/1",
    s: { registered: 389, test_scans: { count: 1, at: "2026-12-19T15:32:00Z" } } as never,
    survey: results({}), c: { issued: 0, attended: 288 }, fin: { gross: 0, expenses: 0, outstanding_count: 0 },
    latest: { id: "r", filename: "r.pdf", figures: {}, generated_at: "", generated_by_name: null, delivered_to: [], note: null },
    r: { chosen: false, state: "pending", run_at: "2027-01-19T12:30:00Z", ends_at: "2026-12-20T12:30:00Z" } as never,
  };
  it("words each row as Figma does", () => {
    const rows = overviewRows(steps, ctx);
    expect(rows.map((x) => [x.title, x.detail, x.tag.word, x.action?.label])).toEqual([
      ["Attendance", "288 came · 101 no-shows · test scan at 21:02 left out", "Done", undefined],
      ["Feedback", "24 survey replies · 10 reviews · recommend +57", "Done", undefined],
      ["Certificates", "288 guests who came can get one · none issued yet", "Not started", "Issue 288"],
      ["Money", "Free event — log what you spent (venue, food, swag)", "Not started", "Log expenses"],
      ["The report", "Draft ready — add a note for sponsors and co-hosts", "In progress", "Open report"],
      ["Guest data", "Keep the guest list, or scrub it 30 days after the event", "Not started", "Choose"],
    ]);
  });
  it("keeps the closeout page's wording where the backend has no note or choice yet", () => {
    const rows = overviewRows(steps, { ...ctx, latest: { ...ctx.latest, note: undefined, delivered_to: ["a@b.c"] }, r: { state: "pending", run_at: "2027-01-19T12:30:00Z", ends_at: "2026-12-20T12:30:00Z" } as never });
    expect(rows.find((x) => x.key === "report")?.detail).toBe("Made …");
    expect(rows.find((x) => x.key === "data")?.tag.word).toBe("Scheduled");
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { ApiError } from "@moa/api";

import type { GateContext, ScanResult } from "./schemas";

const ctx: GateContext = {
  event: {
    id: 37,
    name: "Hack Night 04",
    code: "HN04",
    org_name: "Edge AI Club",
    door_open: true,
    door_mode: "auto",
    close_after_minutes: 60,
    spot_registration_checks_in: true,
    capture_contact_at_gate: false,
    require_contact_at_gate: false,
    has_fee: true,
    starts_at: "2026-10-16T13:00:00Z",
    ticket_example: "MOA-XXXXX-XXXXX",
    auto_print_badges: false,
    reprint_policy: "anyone",
  },
  permissions: { check_in: true, walkup: true, merch: false, full: true },
  counters: { registered: 40, checked_in: 12 },
  walkup_roles: ["attendee", "speaker"],
  doors: [{ id: "d1", name: "Gate A", kind: "door" }],
  expected_door_id: "d1",
  guest_fields: [],
  me: { name: "Vani Rao", kind: "user" },
  has_merch: false,
  has_store: false,
};

const attendee = { id: "r1", name: "Ananya Iyer", ticket_id: "MOA-1", role: "speaker", has_contact: true, is_paid: true };
const result = (over: Partial<ScanResult>): ScanResult => ({
  outcome: "CHECKED_IN",
  attendee,
  checked_in_at: null,
  checked_in_by: null,
  other_event: null,
  revoked_at: null,
  capture: { ask: false, required: false, reason: "DISABLED" },
  replayed: false,
  badge: { auto: false, may_print: false, printed_at: null, policy: "anyone" },
  ...over,
});

const api = vi.hoisted(() => ({
  context: vi.fn(),
  scan: vi.fn(),
  search: vi.fn(),
  byHand: vi.fn(),
  walkup: vi.fn(),
}));

vi.mock("./api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./api")>();
  return {
    ...actual,
    fetchGateContext: api.context,
    scanTicket: api.scan,
    searchGuests: api.search,
    checkInByHand: api.byHand,
    registerWalkup: api.walkup,
  };
});

// Node's own localStorage shadows jsdom's and has no backing file here; the screens read through a plain one.
const store = new Map<string, string>();
const localStorageStub = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, String(v)),
  removeItem: (k: string) => void store.delete(k),
  clear: () => store.clear(),
};
vi.stubGlobal("localStorage", localStorageStub);

const { render } = await import("@/test/render");
const { GateConsole } = await import("./components/gate-console");
const { OutcomeCard } = await import("./components/outcome-card");
const { ShelfPicker } = await import("./components/shelf-picker");
const { UNVERIFIED_CARD, outcomeCard } = await import("./lib/outcome-copy");
const { brandOnDark } = await import("./components/door-kit");

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  api.context.mockResolvedValue(ctx);
});

describe("the outcome card", () => {
  it("paints the verdict in its tone, large, with the name and what to do", () => {
    const onDismiss = vi.fn();
    render(<OutcomeCard card={outcomeCard(result({ outcome: "UNPAID" }), "Gate A")} onDismiss={onDismiss} />);
    const card = screen.getByRole("status");
    expect(card).toHaveAttribute("data-tone", "refuse");
    expect(within(card).getByText("Not paid").parentElement).toHaveClass("bg-refuse");
    expect(within(card).getByText("Ananya Iyer has not paid for this ticket.")).toBeInTheDocument();
    expect(within(card).getByText(/Take the payment at the desk/)).toBeInTheDocument();
    fireEvent.click(within(card).getByRole("button", { name: "Dismiss" }));
    expect(onDismiss).toHaveBeenCalledOnce();
  });

  it("reads an admission, a repeat (refused for a volunteer, owner 11 Dec) and an unverified offline scan in admit, refuse and caution", () => {
    const { unmount } = render(<OutcomeCard card={outcomeCard(result({}), "Gate A")} onDismiss={() => {}} />);
    expect(screen.getByRole("status")).toHaveAttribute("data-tone", "admit");
    unmount();
    const again = render(<OutcomeCard card={outcomeCard(result({ outcome: "ALREADY_CHECKED_IN", checked_in_at: new Date().toISOString(), checked_in_by: { name: "Vani", door: "Gate B" } }), "Gate A")} onDismiss={() => {}} />);
    expect(screen.getByRole("status")).toHaveAttribute("data-tone", "refuse");
    expect(screen.getByText("Already scanned by")).toBeInTheDocument();
    again.unmount();
    render(<OutcomeCard card={UNVERIFIED_CARD} onDismiss={() => {}} />);
    expect(screen.getByRole("status")).toHaveAttribute("data-tone", "caution");
    expect(screen.getByText("Unverified")).toBeInTheDocument();
  });
});

describe("the gate console", () => {
  it("keeps the event, the door and the count in view, and opens on the scanner", async () => {
    render(<GateConsole eventId={37} />);
    expect(await screen.findByRole("heading", { name: "Hack Night 04" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Door: Gate A. Change door" })).toBeInTheDocument();
    expect(screen.getByText("12")).toBeInTheDocument();
    expect(screen.getByText("/ 40")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "12 of 40 checked in" })).toBeInTheDocument();
    expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual(["Check-in", "Find", "Walk-up"]);
    expect(screen.getByRole("button", { name: /Start camera/ })).toBeInTheDocument();
    expect(screen.getByText("Full gate access")).toBeInTheDocument();
  });

  it("checks a typed code in and shows the verdict, without waiting for the camera", async () => {
    api.scan.mockResolvedValue(result({ outcome: "WRONG_EVENT", attendee: null, other_event: { name: "Demo Day" } }));
    render(<GateConsole eventId={37} />);
    const field = await screen.findByLabelText("Or type the ticket code (MOA-XXXXX-XXXXX)");
    const submit = screen.getByRole("button", { name: "Check in" });
    expect(submit).toBeDisabled();
    fireEvent.change(field, { target: { value: "moa-77" } });
    fireEvent.click(submit);
    expect(await screen.findByText("Wrong event")).toBeInTheDocument();
    expect(screen.getByText("That ticket is for another event.")).toBeInTheDocument();
    expect(api.scan).toHaveBeenCalledWith(null, 37, expect.objectContaining({ code: "moa-77", door: "Gate A" }));
  });

  it("will not admit on an admission number, but offers to check its holder in by hand", async () => {
    api.scan.mockResolvedValue(result({ outcome: "INVALID", attendee: { ...attendee, admission_no: "MOA-0042-E123" }, hint: "ADMISSION_NUMBER", capture: { ask: false, required: false, reason: "NOT_ADMITTED" } }));
    api.byHand.mockResolvedValue(result({}));
    render(<GateConsole eventId={37} />);
    fireEvent.change(await screen.findByLabelText("Or type the ticket code (MOA-XXXXX-XXXXX)"), { target: { value: "MOA-0042-E123" } });
    fireEvent.click(screen.getByRole("button", { name: "Check in" }));
    expect(await screen.findByText("Ananya Iyer, admission no. MOA-0042-E123: check in by hand?")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveAttribute("data-tone", "caution");
    expect(screen.queryByText("Welcome in")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Check Ananya Iyer in by hand" }));
    expect(await screen.findByText("Welcome in")).toBeInTheDocument();
    expect(api.byHand).toHaveBeenCalledWith(null, 37, "r1", "Gate A");
  });

  it("reads a refusal from an API without the hint as a code it does not know, with no by-hand offer", async () => {
    // Today's API: no `hint` key at all.
    api.scan.mockResolvedValue(result({ outcome: "INVALID", attendee: null }));
    render(<GateConsole eventId={37} />);
    fireEvent.change(await screen.findByLabelText("Or type the ticket code (MOA-XXXXX-XXXXX)"), { target: { value: "nope" } });
    fireEvent.click(screen.getByRole("button", { name: "Check in" }));
    expect(await screen.findByText("Not recognised")).toBeInTheDocument();
    expect(screen.getByText(/ticket code printed under the QR/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /in by hand/ })).toBeNull();
  });

  it("prints a card with the door key in a header, never in the link", async () => {
    store.set("moa.gate.37.key", "door-key-123");
    const fetchSpy = vi.fn(async () => new Response(new Blob(["%PDF-1.4"], { type: "application/pdf" }), { status: 200 }));
    vi.stubGlobal("fetch", fetchSpy);
    api.context.mockResolvedValue({ ...ctx, event: { ...ctx.event, auto_print_badges: true } });
    api.scan.mockResolvedValue(result({ badge: { auto: true, may_print: true, printed_at: null, policy: "anyone" } }));
    try {
      render(<GateConsole eventId={37} />);
      fireEvent.change(await screen.findByLabelText("Or type the ticket code (MOA-XXXXX-XXXXX)"), { target: { value: "MOA-ABCDE-23456" } });
      fireEvent.click(screen.getByRole("button", { name: "Check in" }));
      expect(await screen.findByText("Welcome in")).toBeInTheDocument();
      await waitFor(() => expect(fetchSpy).toHaveBeenCalled());
      const [url, init] = fetchSpy.mock.calls[0] as unknown as [string, RequestInit];
      expect(url).toBe("/api/gateway/api/v1/events/37/idcards/r1.pdf?source=checkin&record=true&door=Gate+A");
      expect(url).not.toContain("key=");
      expect((init.headers as Record<string, string>)["X-Gate-Key"]).toBe("door-key-123");
      expect(api.scan).toHaveBeenCalledWith("door-key-123", 37, expect.anything());
      expect((await screen.findByTitle("Print")).getAttribute("src")).toMatch(/^blob:/);
      // The card it just printed counts: a reprint is offered as one, not as their first card.
      expect(screen.getByRole("button", { name: /Print the card again/ })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /Print their card/ })).toBeNull();
    } finally {
      vi.unstubAllGlobals();
      vi.stubGlobal("localStorage", localStorageStub);
    }
  });

  it("stays open on what it last read when a later poll gets no answer", async () => {
    // Venue Wi-Fi that carries nothing: the browser still says online, and the fetch fails.
    api.context.mockResolvedValueOnce(ctx).mockRejectedValue(new TypeError("Failed to fetch"));
    api.scan.mockResolvedValue(result({}));
    render(<GateConsole eventId={37} />);
    fireEvent.change(await screen.findByLabelText("Or type the ticket code (MOA-XXXXX-XXXXX)"), { target: { value: "MOA-ABCDE-23456" } });
    // An admission reads the context again: that read fails, and keeps failing on its retries.
    fireEvent.click(screen.getByRole("button", { name: "Check in" }));
    expect(await screen.findByText("Welcome in")).toBeInTheDocument();
    await waitFor(() => expect(api.context.mock.calls.length).toBeGreaterThanOrEqual(5), { timeout: 12000 });
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.queryByText("The gate could not open")).toBeNull();
    expect(screen.getByRole("heading", { name: "Hack Night 04" })).toBeInTheDocument();
    expect(screen.getByLabelText("Or type the ticket code (MOA-XXXXX-XXXXX)")).toBeInTheDocument();
  }, 20000);

  it("still closes when a later poll is refused: the gate link was switched off", async () => {
    store.set("moa.gate.37.key", "door-key-123");
    api.context.mockResolvedValueOnce(ctx).mockRejectedValue(new ApiError({ message: "This gate link is no longer valid.", status: 403, errorCode: "GATE_LINK_INVALID" }));
    api.scan.mockResolvedValue(result({}));
    render(<GateConsole eventId={37} />);
    fireEvent.change(await screen.findByLabelText("Or type the ticket code (MOA-XXXXX-XXXXX)"), { target: { value: "MOA-ABCDE-23456" } });
    fireEvent.click(screen.getByRole("button", { name: "Check in" }));
    expect(await screen.findByText("This gate link no longer works")).toBeInTheDocument();
  });

  it("says plainly when the door is shut", async () => {
    api.context.mockResolvedValue({ ...ctx, event: { ...ctx.event, door_open: false, door_mode: "closed" } });
    render(<GateConsole eventId={37} />);
    expect(await screen.findByText("Door shut")).toBeInTheDocument();
    expect(screen.getByText(/The organiser closed the door/)).toBeInTheDocument();
  });

  it("asks a signed-out volunteer to sign in rather than showing a blank console", async () => {
    api.context.mockRejectedValue(new ApiError({ message: "Not signed in", status: 401 }));
    render(<GateConsole eventId={37} />);
    expect(await screen.findByText("Sign in to open this gate")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/login?next=%2Fgate%2F37");
  });

  it("finds a guest by name and checks them in by hand, and will not admit an unpaid one", async () => {
    api.search.mockResolvedValue([
      { ...attendee, id: "r1", name: "Ananya Iyer", is_paid: true, checked_in_at: null },
      { ...attendee, id: "r2", name: "Ananya Rao", is_paid: false, checked_in_at: null },
      { ...attendee, id: "r3", name: "Ananya Das", is_paid: true, checked_in_at: "2026-10-16T13:05:00Z" },
    ]);
    api.byHand.mockResolvedValue(result({}));
    render(<GateConsole eventId={37} />);
    fireEvent.click(await screen.findByRole("tab", { name: "Find" }));
    fireEvent.change(screen.getByLabelText("Name, email, ticket or admission no."), { target: { value: "Ananya" } });
    const rows = await screen.findAllByRole("listitem");
    expect(rows).toHaveLength(3);
    expect(within(rows[1]!).getByText("Not paid")).toBeInTheDocument();
    expect(within(rows[1]!).queryByRole("button", { name: "Check in" })).toBeNull();
    expect(within(rows[2]!).getByText(/^In ·/)).toBeInTheDocument();
    fireEvent.click(within(rows[0]!).getByRole("button", { name: "Check in" }));
    expect(await screen.findByText("Welcome in")).toBeInTheDocument();
    expect(api.byHand).toHaveBeenCalledWith(null, 37, "r1", "Gate A");
  });

  it("searches from three letters, and reads guests door staff see in part", async () => {
    api.search.mockResolvedValue([
      { id: "r1", name: "Ananya Iyer", ticket_id: "•••• 4321", role: "attendee", email: "a•••@gmail.com", phone: "•••• 4321", has_contact: true, is_paid: true, checked_in_at: null },
      { id: "r2", name: "Ananya Rao", ticket_id: null, role: "attendee", email: null, is_paid: true, checked_in_at: null },
    ]);
    api.byHand.mockResolvedValue(result({}));
    render(<GateConsole eventId={37} />);
    fireEvent.click(await screen.findByRole("tab", { name: "Find" }));
    const box = screen.getByLabelText("Name, email, ticket or admission no.");
    fireEvent.change(box, { target: { value: "An" } });
    expect(await screen.findByText(/Three letters is enough/)).toBeInTheDocument();
    await new Promise((r) => setTimeout(r, 400));
    expect(api.search).not.toHaveBeenCalled();
    fireEvent.change(box, { target: { value: "Ana" } });
    const rows = await screen.findAllByRole("listitem");
    expect(api.search).toHaveBeenCalledWith(null, 37, "Ana");
    expect(within(rows[0]!).getByText("•••• 4321 · Attendee · a•••@gmail.com")).toBeInTheDocument();
    expect(within(rows[1]!).getByText("Attendee")).toBeInTheDocument();
    fireEvent.click(within(rows[0]!).getByRole("button", { name: "Check in" }));
    expect(await screen.findByText("Welcome in")).toBeInTheDocument();
    expect(api.byHand).toHaveBeenCalledWith(null, 37, "r1", "Gate A");
  });

  it("registers a walk-up, asking for a name first", async () => {
    api.walkup.mockResolvedValue({ outcome: "REGISTERED", attendee: { ...attendee, name: "Devika Menon", role: "attendee" }, duplicate_of: null, duplicate_by: null, checked_in: true, ticket_sent: false });
    render(<GateConsole eventId={37} />);
    fireEvent.click(await screen.findByRole("tab", { name: "Walk-up" }));
    expect(screen.getByText("Take the fee at the desk first.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Register and check in/ }));
    expect(await screen.findByText("Their full name, please.")).toBeInTheDocument();
    expect(api.walkup).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Devika Menon" } });
    fireEvent.click(screen.getByRole("radio", { name: "Speaker" }));
    fireEvent.click(screen.getByRole("button", { name: /Register and check in/ }));
    expect(await screen.findByText("Walk-in")).toBeInTheDocument();
    expect(api.walkup).toHaveBeenCalledWith(null, 37, expect.objectContaining({ name: "Devika Menon", role: "speaker", door: "Gate A" }));
    await waitFor(() => expect(screen.getByLabelText("Name")).toHaveValue(""));
  });
});

describe("the walk-up form's own questions", () => {
  it("answers a several-choices question with the ticks, as a list when there are two", async () => {
    api.context.mockResolvedValue({ ...ctx, guest_fields: [{ key: "tracks", label: "Tracks", field_type: "checkbox", options: ["AI", "Web"] }, { key: "year", label: "Year", field_type: "number" }] });
    api.walkup.mockResolvedValue({ outcome: "REGISTERED", attendee: { ...attendee, name: "Devika Menon", role: "attendee" }, duplicate_of: null, duplicate_by: null, checked_in: true, ticket_sent: false });
    render(<GateConsole eventId={37} />);
    fireEvent.click(await screen.findByRole("tab", { name: "Walk-up" }));
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Devika Menon" } });
    const tracks = screen.getByRole("group", { name: "Tracks" });
    fireEvent.click(within(tracks).getByRole("checkbox", { name: "Web" }));
    fireEvent.click(within(tracks).getByRole("checkbox", { name: "AI" }));
    expect(within(tracks).getByRole("checkbox", { name: "AI" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByLabelText(/^Year/)).toHaveAttribute("type", "number");
    fireEvent.click(screen.getByRole("button", { name: /Register and check in/ }));
    await waitFor(() => expect(api.walkup).toHaveBeenCalledWith(null, 37, expect.objectContaining({ custom_fields: { tracks: ["AI", "Web"] } })));
  });
});

describe("conditional questions at the door", () => {
  it("asks only what the answers reveal, clears a branch that stops applying, and sends only what is shown", async () => {
    // As the gate context carries them: the event's stored questions, with show_if.
    api.context.mockResolvedValue({
      ...ctx,
      guest_fields: [
        { key: "status", label: "Status", field_type: "radio", options: ["Student", "Working"], required: true },
        { key: "college", label: "College name", field_type: "text", required: true, show_if: { key: "status", any_of: ["Student"] } },
        { key: "company", label: "Company", field_type: "text", required: true, show_if: { key: "status", any_of: ["Working"] } },
      ],
    });
    api.walkup.mockResolvedValue({ outcome: "REGISTERED", attendee: { ...attendee, name: "Devika Menon", role: "attendee" }, duplicate_of: null, duplicate_by: null, checked_in: true, ticket_sent: false });
    render(<GateConsole eventId={37} />);
    fireEvent.click(await screen.findByRole("tab", { name: "Walk-up" }));
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Devika Menon" } });
    expect(screen.queryByLabelText(/^College name/)).toBeNull();
    fireEvent.change(screen.getByLabelText(/^Status/), { target: { value: "Student" } });
    fireEvent.change(await screen.findByLabelText(/^College name/), { target: { value: "IIT Madras" } });
    fireEvent.change(screen.getByLabelText(/^Status/), { target: { value: "Working" } });
    expect(screen.queryByLabelText(/^College name/)).toBeNull();
    fireEvent.change(screen.getByLabelText(/^Company/), { target: { value: "Acme" } });
    fireEvent.click(screen.getByRole("button", { name: /Register and check in/ }));
    await waitFor(() => expect(api.walkup).toHaveBeenCalledWith(null, 37, expect.objectContaining({ custom_fields: { status: "Working", company: "Acme" } })));
  });
});

describe("the shelf at the desk", () => {
  it("counts up within stock and shows what to take", () => {
    const catalog = { enabled: true, items: [{ id: "kit", name: "Kit", price: 890, left: 1, variants: [] }] };
    let picks = {};
    const { rerender } = render(<ShelfPicker catalog={catalog} picks={picks} onChange={(p) => (picks = p)} />);
    fireEvent.click(screen.getByRole("button", { name: "One more Kit" }));
    rerender(<ShelfPicker catalog={catalog} picks={picks} onChange={(p) => (picks = p)} />);
    expect(screen.getByLabelText("Kit quantity")).toHaveTextContent("1");
    expect(screen.getByRole("button", { name: "One more Kit" })).toBeDisabled();
    expect(screen.getByText("Take for merchandise")).toBeInTheDocument();
  });
});

describe("an event's colour on a dark door screen", () => {
  const vars = (c: string | null) => brandOnDark(c) as Record<string, string> | undefined;

  it("keeps Meridian's brand unless the colour is a #rrggbb", () => {
    expect(vars(null)).toBeUndefined();
    expect(vars("teal")).toBeUndefined();
    expect(vars("#abc")).toBeUndefined();
  });

  it("uses the colour as it is when it reads on the dark canvas, with dark text on its fills", () => {
    expect(vars("#1DB9A0")).toEqual({
      "--brand": "#1db9a0",
      "--brand-soft": "color-mix(in srgb, #1db9a0 16%, transparent)",
      "--brand-line": "color-mix(in srgb, #1db9a0 40%, transparent)",
      "--brand-foreground": "var(--canvas)",
    });
    expect(vars("#ffd400")?.["--brand-foreground"]).toBe("var(--canvas)");
  });

  it("lifts a colour too deep to read on the dark canvas, and puts light text on it", () => {
    const navy = vars("#0a1f44")!;
    expect(navy["--brand"]).not.toBe("#0a1f44");
    expect(navy["--brand"]).toMatch(/^#[0-9a-f]{6}$/);
    expect(navy["--brand-foreground"]).toBe("var(--ink)");
  });
});

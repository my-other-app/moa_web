import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";

import type { GateContext, ScanResult } from "./schemas";

/**
 * Door re-entry (owner, 11 Dec): a guest already in is let in again only by
 * an organiser, and the request says so — POST check-in/{id} {door, again: true}.
 */
const ctx = (full: boolean): GateContext => ({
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
  permissions: { check_in: true, walkup: true, merch: false, full },
  counters: { registered: 40, checked_in: 12 },
  walkup_roles: ["attendee"],
  doors: [{ id: "d1", name: "Gate A", kind: "door" }],
  expected_door_id: "d1",
  guest_fields: [],
  me: { name: "Vani Rao", kind: "user" },
  has_merch: false,
  has_store: false,
});

const attendee = { id: "r3", name: "Ananya Das", ticket_id: "MOA-3", role: "attendee", has_contact: true, is_paid: true };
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

const api = vi.hoisted(() => ({ context: vi.fn(), search: vi.fn(), again: vi.fn() }));

vi.mock("./api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./api")>();
  return { ...actual, fetchGateContext: api.context, searchGuests: api.search, letInAgain: api.again };
});

const store = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, String(v)),
  removeItem: (k: string) => void store.delete(k),
  clear: () => store.clear(),
});

const { render } = await import("@/test/render");
const { GateConsole } = await import("./components/gate-console");
const { letInAgain, setGateTestMode } = await vi.importActual<typeof import("./api")>("./api");

beforeEach(() => {
  vi.clearAllMocks();
  store.clear();
  api.search.mockResolvedValue([{ ...attendee, checked_in_at: "2026-10-16T13:05:00Z" }]);
});

async function findRow() {
  render(<GateConsole eventId={37} />);
  fireEvent.click(await screen.findByRole("tab", { name: "Find" }));
  fireEvent.change(screen.getByLabelText("Name, email, ticket or admission no."), { target: { value: "Ananya" } });
  const [row] = await screen.findAllByRole("listitem");
  return row!;
}

describe("letting a guest in again", () => {
  it("shows an organiser the button, and sends who and at which door", async () => {
    api.context.mockResolvedValue(ctx(true));
    api.again.mockResolvedValue(result({ again: true, reentries: 1 }));
    const row = await findRow();
    fireEvent.click(within(row).getByRole("button", { name: "Let in again" }));
    expect(await screen.findByText(/let in again\./)).toBeInTheDocument();
    expect(api.again).toHaveBeenCalledWith(null, 37, "r3", "Gate A");
  });

  it("hides it from a volunteer without full access", async () => {
    api.context.mockResolvedValue(ctx(false));
    const row = await findRow();
    expect(within(row).getByText(/^In ·/)).toBeInTheDocument();
    expect(within(row).queryByRole("button", { name: "Let in again" })).toBeNull();
  });
});

describe("the re-entry request", () => {
  const sent: { url: string; method: string; body: unknown }[] = [];

  beforeEach(() => {
    sent.length = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        sent.push({ url: String(input), method: init?.method ?? "GET", body: init?.body ? JSON.parse(String(init.body)) : null });
        return new Response(JSON.stringify(result({ again: true, reentries: 2 })), { status: 200, headers: { "content-type": "application/json" } });
      })
    );
  });
  afterEach(() => setGateTestMode(false));

  it("posts {door, again: true} to the guest's check-in", async () => {
    const res = await letInAgain(null, 37, "r3", "Gate A");
    expect(sent).toHaveLength(1);
    expect(sent[0]!.method).toBe("POST");
    expect(sent[0]!.url).toMatch(/\/api\/v1\/events\/37\/gate\/check-in\/r3$/);
    expect(sent[0]!.body).toEqual({ door: "Gate A", again: true });
    expect(res.again).toBe(true);
    expect(res.reentries).toBe(2);
  });

  it("says test_mode in a test, so nobody is let in", async () => {
    setGateTestMode(true);
    await letInAgain(null, 37, "r3", null);
    expect(sent[0]!.body).toEqual({ door: null, again: true, test_mode: true });
  });
});

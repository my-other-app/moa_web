import type { PreviewFigures } from "./figures";
/**
 * Sample data for the dev-only preview route, matching the figures the
 * Figma frames use (GDG Cloud Trivandrum, "Build with AI: Gemini Hackathon"),
 * so a screen can be compared with its frame side by side.
 */

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();

const gemini = {
  id: 101,
  name: "Build with AI: Gemini Hackathon",
  event_datetime: daysAgo(2),
  location_name: "Technopark Phase 3",
  has_fee: false,
  reg_fee: null,
  page_views: 3926,
  registrations: 389,
  attended: 288,
  view_to_signup: 9.9,
  turnout: 74,
  requests_pending: 0,
  requests_total: 1385,
};

export const homeOverview = {
  generated_at: new Date().toISOString(),
  period_days: 30,
  kpis: {
    registrations: { value: 389, previous: null, delta: null },
    page_views: { value: 3926, previous: null, delta: null },
    revenue: { value: 0, previous: null, delta: null },
    attendance_rate: { value: 74, previous: null, delta: null },
  },
  revenue_series: { current: [], previous: [] },
  busiest_day: [
    { label: "Monday", value: 36 },
    { label: "Tuesday", value: 6 },
    { label: "Wednesday", value: 14 },
    { label: "Thursday", value: 4 },
    { label: "Friday", value: 4 },
    { label: "Saturday", value: 3 },
    { label: "Sunday", value: 4 },
  ],
  repeat_rate: null,
  followers: {
    total: 139,
    series: [3, 2, 2, 3, 2, 4, 3, 3, 5, 4, 6, 36].map((value, i) => ({ week: String(i), value })),
  },
  next_event: null,
  upcoming: [],
  needs_attention: [],
  needs_attention_total: 0,
  reach: [gemini],
};

export const clubPulse = { stats: {}, attention: [], live: [], generated_at: new Date().toISOString() };

export const myClub = { id: 1, name: "GDG Cloud Trivandrum", slug: "gdg-cloud-tvm", socials: { instagram: "https://instagram.com/gdgcloudtvm", linkedin: "https://linkedin.com/company/gdg-cloud-tvm", youtube: null, website: null }, get partners() { return clubPartners; } };

export const previewUser = {
  id: 1,
  email: "club@example.com",
  full_name: "Rahul P", // Figma's sidebar footer "Rahul P" (rail avatar "RP")
  username: "gdgcloudtvm",
  user_type: "club",
};

/* ── Events (E1 / E2) ───────────────────────────────────────────────── */

// Sun 20 Dec, 09:00 IST (Figma D1 "Sun 20 Dec · Closed"; 16 days before the after-the-event clock of 5 Jan).
const geminiDate = "2026-12-20T03:30:00.000Z";

export const geminiRow = {
  id: 101,
  name: "Build with AI: Gemini Hackathon",
  slug: "gemini-hackathon",
  poster: null,
  event_datetime: geminiDate,
  duration: 8,
  location_name: "Digital University Kerala",
  has_fee: false,
  reg_fee: null,
  has_prize: false,
  prize_amount: null,
  is_online: false,
  reg_startdate: null,
  reg_enddate: null,
  category: { id: 3, name: "Workshop" },
  page_views: 3926,
  registration_count: 389,
  attended_count: 288,
  status: "closed",
  checked_in: 288,
  max_participants: null,
  collected: 0,
  outstanding: 0,
  door_open: false,
  registration_open: false,
  ends_at: geminiDate,
  requires_approval: true,
  requests_pending: 0,
  requests_total: 1385,
  club: { id: 1, name: "GDG Cloud Trivandrum", slug: "gdg-cloud-trivandrum", logo: null },
  cohosts: [{ club_id: 2, name: "GDG Thiruvananthapuram", slug: "gdg-tvm", logo: null }],
  viewer_role: "host",
};

export const eventsFigures = {
  upcoming: 0,
  next_event: null,
  registered: 0,
  capacity: null,
  collected: 0,
  outstanding: 0,
  attention: { closing_soon: [], doors_open: [], unmarked: [], stale_drafts: [], requests_pending: [] },
  past: 1,
  drafts: 0,
  cohosted_upcoming: 0,
  generated_at: new Date().toISOString(),
};

export const pendingInvites = {
  pending: 1,
  items: [
    {
      id: 77,
      status: "invited",
      note: null,
      invited_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + 7 * 86_400_000).toISOString(),
      responded_at: null,
      ended_at: null,
      invited_by: "Anjali",
      host: { club_id: 9, name: "Women Techmakers Kochi", slug: "wtm-kochi", logo: null },
      event: {
        id: 300,
        name: "IWD Kochi 2027",
        slug: null,
        poster: null,
        event_datetime: "2027-03-06T04:30:00.000Z",
        ends_at: null,
        location_name: "Infopark Kochi",
        is_online: false,
        status: "published",
        cohosts: [],
      },
    },
  ],
};

/* ── Event overview (F1.1–F1.5) ─────────────────────────────────────── */

const H = 3_600_000;
const at = (ms: number) => new Date(Date.now() + ms).toISOString();

/** F12.2's form: a choice question two others hang on. */
const formQuestions = [
  { key: "t_shirt_size", label: "T-shirt size", field_type: "radio", required: true, options: ["S", "M", "L", "XL", "XXL"] },
  { key: "you_are", label: "You are…", field_type: "radio", required: true, options: ["Student", "Working", "Other"] },
  { key: "college_and_year", label: "College and year", field_type: "text", required: false, required_when_shown: true, show_if: { key: "you_are", any_of: ["Student"] } },
  { key: "company", label: "Company", field_type: "text", required: false, required_when_shown: false, show_if: { key: "you_are", any_of: ["Working"] } },
  { key: "why_come", label: "Why do you want to come?", field_type: "textarea", required: true },
];
export const formAnswered = { people: { registrations: 268, requests: 0 }, people_missing: 0, questions: [{ key: "t_shirt_size", label: "T-shirt size", required: true, answered: 268 }, { key: "you_are", label: "You are…", required: true, answered: 142 }, { key: "college_and_year", label: "College and year", required: false, answered: 121 }, { key: "company", label: "Company", required: false, answered: 98 }, { key: "why_come", label: "Why do you want to come?", required: true, answered: 268 }], stray: [], open_asks: 0 };

/** The F17.1 speakers, as the event detail carries them. */
export const agendaSpeakers = [
  { id: 31, name: "Dr. Lakshmi N.", designation: "Keynote", bio: "Leads developer relations for Gemini in India.", speaker_profile_id: 4, talk_title: "Keynote — what’s new in Gemini" },
  { id: 32, name: "Rohan P.", designation: "Workshop", bio: "Android GDE; spoke here twice before.", speaker_profile_id: 7, talk_title: "Gemma on Android" },
  { id: 33, name: "Sara J.", designation: "Workshop", bio: null, speaker_profile_id: null, talk_title: "AI agents for teams" },
  { id: 34, name: "Imran K.", designation: "Demos and prizes", bio: "Organiser, GDG Cloud Trivandrum.", speaker_profile_id: 9, talk_title: null },
];
function detailOf(id: number, status: string, over: Record<string, unknown> = {}) {
  return {
    additional_details: formQuestions,
    id,
    name: "Build with AI: Gemini Hackathon",
    slug: "gemini-hackathon",
    poster: null,
    event_datetime: at(6 * 24 * H),
    duration: 9,
    reg_startdate: at(-20 * 24 * H),
    reg_enddate: at(5 * 24 * H + 9 * H),
    location_name: "Technopark Phase 3",
    is_online: false,
    page_views: 1204,
    rating: null,
    total_rating: 0,
    club: { id: 1, name: "GDG Cloud Trivandrum", slug: "gdg-cloud-trivandrum", logo: null },
    cohosts: [],
    viewer_role: "host",
    status,
    status_clock: true,
    retention_mode: "keep",
    max_participants: 120,
    has_fee: false,
    reg_fee: null,
    requires_approval: true,
    interests: [],
    speakers: agendaSpeakers,
    sponsors: [],
    allow_self_cancel: true,
    high_demand_label: false,
    ...over,
  };
}

function figures(over: Record<string, unknown> = {}) {
  return {
    total_admitted: 0,
    arrivals: [],
    by_door: [],
    by_type: [],
    deliveries: [],
    via: [],
    cards: { printed: 0, failed: 0, holders: 0 },
    timing: { first_admit_at: null, last_admit_at: null, peak_starts_at: null, peak_admits: 0, half_house_at: null, half_house_minutes: null },
    contacts: { phone: 0, email: 0, bounced: 0 },
    ...over,
  };
}

function summaryOf(id: number, status: string, over: Record<string, unknown> = {}) {
  return {
    event_id: id,
    status,
    status_clock: true,
    door_open: false,
    starts_at: at(6 * 24 * H),
    ends_at: at(6 * 24 * H + 9 * H),
    timezone: "Asia/Kolkata",
    capacity: 120,
    registered: 141,
    checked_in: 0,
    recent: [],
    by_source: [
      { source: "instagram", label: "Instagram", registered: 64, checked_in: 0 },
      { source: "direct", label: "Direct · app feed", registered: 59, checked_in: 0 },
      { source: "whatsapp", label: "WhatsApp share", registered: 38, checked_in: 0 },
      { source: "posters", label: "Guest posters", registered: 21, checked_in: 0 },
    ],
    merch: [],
    tickets: { issued: 141, missing: 0, pending: 0, older_design: 0, revoked: 0, design_version: 1 },
    retention: { mode: "keep", state: null, run_at: null },
    analytics: figures(),
    from_report: false,
    generated_at: new Date().toISOString(),
    app: { with_app: 0 },
    requests_pending: 41,
    requests: {
      enabled: true, total: 182, pending: 41, approved: 141, declined: 0, withdrawn: 0, lapsed: 0, closed: 0,
      approved_paid: 0, approved_awaiting_payment: 0, awaiting_payment_amount: 0, earliest_hold_expires_at: null,
      checked_in: 0, oldest_pending_at: at(-3 * 24 * H), avg_decision_hours: 20, added_directly: 0,
    },
    places: { capacity: 120, taken: 141, held: 0, left: 0 },
    ...over,
  };
}

// O24: the bars are Figma F1.2's heights (px of a 110 plot); its captions are in FIGMA_FIGURES.
const perDay = [17, 26, 39, 22, 52, 79, 48, 35, 61, 96, 70, 57, 83, 110].map((count, i) => ({ date: new Date(Date.now() - (13 - i) * 24 * H).toISOString().slice(0, 10), count }));
export const overviewAnalytics = { total_registrations: 182, total_revenue: 0, attendance_rate: 0, conversion_rate: 0, attendance_over_time: [], top_institutions: [], requests_total: 182, requests_per_view: 0.15, requests_by_day: perDay };

const quarter = 15 * 60_000;
const LIVE_START = "2026-12-20T09:00:00+05:30";
// F5.2 (owner, 11 Dec): at the frame clock the newest quarter is still filling, so the bars start a minute into a quarter.
const arrivalsStart = Date.now() - 7 * quarter + 60_000;
const arrivals = [3, 12, 28, 45, 52, 61, 11].map((admits, i, all) => ({ starts_at: new Date(arrivalsStart + i * quarter).toISOString(), admits, cumulative: all.slice(0, i + 1).reduce((a, b) => a + b, 0) }));

const dayStart = Date.now() - 16 * 24 * H - 30 * 60_000;
const dayArrivals = [3, 9, 32, 99, 77, 36, 19, 9, 6, 4, 3, 2, 2, 3, 2, 2, 1, 2, 1, 1].map((admits, i, all) => ({ starts_at: new Date(dayStart + i * quarter).toISOString(), admits, cumulative: all.slice(0, i + 1).reduce((a, b) => a + b, 0) }));

export const OVERVIEWS: Record<string, { id: number; detail: object; summary: object; cancel?: object }> = {
  // F1.1: details done (a cover set: Figma still draws the placeholder tile), 2 free types, 3 questions, the short address (O25).
  "event-draft": { id: 201, detail: detailOf(201, "draft", { page_views: 0, poster: {}, additional_details: formQuestions.slice(0, 3), short_url: "https://myotherapp.in/e/gemini-hackathon" }), summary: summaryOf(201, "draft", { registered: 0, requests_pending: 0, requests: null, by_source: [], tickets: { issued: 0, missing: 0, pending: 0, older_design: 0, revoked: 0, design_version: 1 } }) },
  // F2.2: published, nobody registered yet.
  "event-fresh": { id: 207, detail: detailOf(207, "published", { max_participants: null, page_views: 0, published_at: "2026-12-14T08:30:00+05:30" }), summary: summaryOf(207, "published", { registered: 0, requests_pending: 0, requests: null, by_source: [], tickets: { issued: 0, missing: 0, pending: 0, older_design: 0, revoked: 0, design_version: 1 } }) },
  "event-published": { id: 202, detail: detailOf(202, "published", { max_participants: null }), summary: summaryOf(202, "published", { volunteers: { needed: 4, confirmed: 2 }, reminder: { scheduled_at: at(5 * 24 * H + 9 * H) } }) },
  // F1.6: made by an integration with a test key; the API's volunteers/reminder fields (O5) filled in.
  "event-test": {
    id: 206,
    detail: detailOf(206, "published", { max_participants: null, is_test: true, test_source: "College ERP" }),
    summary: summaryOf(206, "published", { volunteers: { needed: 4, confirmed: 2 }, reminder: { scheduled_at: at(5 * 24 * H + 9 * H) } }),
  },
  "event-paid": {
    id: 205,
    // Figma F8.2/F26.1: Sat 9 Jan, 10:00–16:00 (F8.2's "40 days to go" from 14 Dec is a Figma slip; F26.1 says "2 days to go" on 7 Jan).
    detail: detailOf(205, "published", { name: "Flutter Forward Kochi", slug: "flutter-forward-kochi", location_name: "Infopark Kochi", event_datetime: "2027-01-09T10:00:00+05:30", has_fee: true, reg_fee: 199, max_participants: null }),
    summary: summaryOf(205, "published", { registered: 214, starts_at: "2027-01-09T10:00:00+05:30", ends_at: "2027-01-09T16:00:00+05:30" }),
  },
  "event-live": {
    id: 203,
    // Figma's day: 09:00–18:00 on 20 Dec (the same as "2 h ago / in 7 h" on the 11:00 frame clock; F5.2 runs at 10:16).
    detail: detailOf(203, "live", { event_datetime: LIVE_START, max_participants: null, reg_enddate: "2026-12-20T08:00:00+05:30" }),
    summary: summaryOf(203, "live", {
      door_open: true,
      // F2.3 "door mode on 3 phones" (backend ask door_phones).
      door_phones: 3,
      starts_at: LIVE_START,
      ends_at: "2026-12-20T18:00:00+05:30",
      registered: 389,
      checked_in: 212,
      recent: [{ id: "1", name: "Aditya S.", door: "Registration", by: "Kiran V.", via: "scan", checked_in_at: at(-60_000) }],
      analytics: figures({
        total_admitted: 212,
        arrivals,
        by_door: [
          { door_id: "d1", name: "Registration", kind: "entry", admits: 204, share_pct: 96, last_admit_at: at(-60_000), peak_admits: 58, scanners: [{ id: 31, name: "Kiran V.", admits: 156 }, { id: 32, name: "Neha S.", admits: 41 }, { id: 1, name: "Rahul P.", admits: 7 }] },
          { door_id: "d2", name: "Help desk", kind: "desk", admits: 8, share_pct: 4, last_admit_at: at(-9 * 60_000), peak_admits: 3, lost_tickets: 4 },
        ],
        timing: { door_opened_at: "2026-12-20T08:30:00+05:30", first_admit_at: new Date(arrivalsStart).toISOString(), last_admit_at: at(-60_000), peak_starts_at: arrivals[5]!.starts_at, peak_admits: 61, half_house_at: null, half_house_minutes: null },
        via: [{ via: "gate", label: "Scanned at a door", admits: 186 }, { via: "kiosk", label: "Self check-in kiosk", admits: 18 }, { via: "walkup", label: "Walk-up at the door", admits: 4 }, { via: "desk", label: "By hand at the desk", admits: 4 }],
        cards: { printed: 164, failed: 2, holders: 166 },
      }),
    }),
  },
  "event-closed": {
    id: 101,
    detail: detailOf(101, "closed", { max_participants: null, event_datetime: at(-16 * 24 * H), page_views: 3926, rating: 4.6, total_rating: 10, cohosts: [{ club_id: 2, name: "GDG Thiruvananthapuram", slug: null, logo: null }] }),
    summary: summaryOf(101, "closed", {
      starts_at: at(-16 * 24 * H),
      ends_at: at(-16 * 24 * H + 9 * H),
      // Figma F8.5/F10.5: "ended 18:20" (the last door shut 20 minutes after the end).
      ended_at: at(-16 * 24 * H + 9 * H + 20 * 60_000),
      registered: 389,
      checked_in: 288,
      // F5.4 (BATCH14): two scans in test mode the night before, left out of the figures.
      test_scans: { count: 2, first_at: new Date(dayStart - 11 * H - 30 * 60_000).toISOString(), at: new Date(dayStart - 11 * H - 28 * 60_000).toISOString() },
      analytics: figures({
        total_admitted: 288,
        arrivals: dayArrivals,
        // F5.4: the door opened 08:30 and the first guest came in a minute later.
        timing: { door_opened_at: dayArrivals[0]!.starts_at, first_admit_at: new Date(dayStart + 60_000).toISOString(), last_admit_at: new Date(new Date(dayArrivals.at(-1)!.starts_at).getTime() + 9 * 60_000).toISOString(), peak_starts_at: dayArrivals[3]!.starts_at, peak_admits: 99, half_house_at: null, half_house_minutes: null },
        via: [{ via: "gate", label: "Scanned at a door", admits: 280 }, { via: "desk", label: "By hand at the desk", admits: 8 }],
        cards: { printed: 288, failed: 0, holders: 288 },
      }),
      requests_pending: 0,
      requests: { enabled: true, total: 1385, pending: 0, approved: 389, declined: 996, withdrawn: 0, lapsed: 0, closed: 0, approved_paid: 0, approved_awaiting_payment: 0, awaiting_payment_amount: 0, earliest_hold_expires_at: null, checked_in: 288, oldest_pending_at: null, avg_decision_hours: 20, added_directly: 0 },
    }),
  },
  "event-cancelled": {
    id: 204,
    detail: detailOf(204, "cancelled", { name: "Flutter Study Jam — Kochi", location_name: "Kerala Startup Mission", has_fee: true, reg_fee: 199, event_datetime: at(-2 * 24 * H) }),
    summary: summaryOf(204, "cancelled", { registered: 120, requests_pending: 0, requests: null, starts_at: at(-2 * 24 * H), ends_at: at(-2 * 24 * H + 9 * H) }),
    cancel: {
      status: "cancelled", cancelled: true, reason: "venue unavailable", cancelled_at: at(-13 * 24 * H), cancelled_by: "Rahul P.", can_cancel: false, blocked_reason: null,
      registrations: 120, paid_online: 64, refund_total: 12736, paid_at_door: 0, paid_at_door_total: 0,
      refunds: { total: 64, succeeded: 58, pending: 4, failed: 2, refunded_amount: 11542 }, failures: [],
      notice: { email_message_id: "m1", email_sent: 120, email_bounced: 2, push_sent: 96, whatsapp_sent: 0, whatsapp_skipped: 0 },
    },
  },
};


/* ── Tickets & pricing (F8) ───────────────────────────────────────────── */

const tt = (id: number, name: string, description: string | null, price: number, capacity: number | null, sold: number, over: Record<string, unknown> = {}) => ({
  id, name, description, price, capacity, sold, available: capacity === null ? null : Math.max(0, capacity - sold), waiting: 0, offered: 0,
  sales_start: null, sales_end: null, is_hidden: false, per_person_limit: null, sort_order: id, is_default: id % 10 === 1, has_registrations: sold > 0, link: null, ...over,
});
const sale = (t: ReturnType<typeof tt>) => ({ id: t.id, name: t.name, price: t.price, capacity: t.capacity, is_hidden: t.is_hidden, sold: t.sold, paid: t.price ? t.sold : 0, revenue: t.price * t.sold, pending: 0, discount_total: 0, available: t.available, waiting: t.waiting, offered: 0, held: null });

const freeTypes = [
  tt(11, "General", "Talks, lunch and the hackathon floor", 0, 300, 221),
  tt(12, "App Track", "Gemma on Android workshop · Room A", 0, 80, 52, { is_hidden: true, link: "https://myotherapp.in/events/gemini-hack?ticket_key=k12", short_link: "https://myo.app/e/gemini-hack/t/app-track" }),
  tt(13, "Business Track", "AI agents for teams · Room B", 0, 60, 60, { is_hidden: true, link: "https://myotherapp.in/events/gemini-hack?ticket_key=k13" }),
];
const dayTypes = freeTypes.map((t) => ({ ...t, sold: t.id === 11 ? 266 : t.id === 12 ? 63 : 60, available: t.id === 11 ? 34 : t.id === 12 ? 17 : 0, sell_at_door: t.id === 11 }));
const paidTypes = [
  tt(21, "Early bird", null, 199, 50, 50, { sales_end: "2026-12-14T00:00:00+05:30" }),
  tt(22, "Student", "College ID at the door", 299, 120, 84, { sales_end: "2027-01-04T23:59:00+05:30" }),
  tt(23, "Professional", "Includes lunch and swag", 799, 80, 80, { waiting: 14 }),
];
const types = (list: ReturnType<typeof tt>[], cap: number | null = null) => ({ types: list, follows_event: list.length === 1, event_capacity: cap, event_available: null, max_types: null });
const sales = (list: ReturnType<typeof tt>[]) => ({ types: list.map(sale), totals: {}, codes: [], event_capacity: null, event_available: null, waitlist_enabled: true });

const code = (id: number, c: string, kind: "percent" | "amount", value: number, uses: number, max: number | null, over: Record<string, unknown> = {}) => ({
  id, code: c, kind, value, event_id: 205, event_name: "Flutter Forward Kochi", ticket_type_ids: null, starts_at: null, ends_at: null, max_uses: max, per_person_limit: null, is_active: true, uses, discount_total: 0, status: "active", created_at: null, ...over,
});

const WAITING = [
  ["Divya R.", "divya.r@example.com", 200, "offered"],
  ["Kevin J.", "kevin.j@example.com", 187, "waiting"],
  ["Nisha P.", "nisha.p@example.com", 181, "waiting"],
  ["Tom Varghese", "tom.v@example.com", 150, "waiting"],
  ["Rizwan A.", "rizwan.a@example.com", 104, "waiting"],
].map(([full_name, email, h, status], i) => ({
  id: `w${i + 1}`, ticket_type_id: 22, ticket_type_name: "Professional", full_name, email, phone: null, user_id: null, whatsapp_opt_in: false, status, position: i + 1,
  offered_at: status === "offered" ? new Date(Date.now() - 3 * 3_600_000).toISOString() : null,
  offer_expires_at: status === "offered" ? new Date(Date.now() + 9 * 3_600_000 + 60_000).toISOString() : null,
  offers_made: status === "offered" ? 1 : 0, registration_id: null, created_at: new Date(Date.now() - Number(h) * 3_600_000).toISOString(), closed_at: null,
  offer_url: status === "offered" ? "https://myotherapp.in/claim/abc123" : null,
}));

export const TICKETS: Record<number, { types: object; sales: object; codes: object[] | null; waitlist: object }> = {
  201: { types: types(freeTypes.slice(0, 2)), sales: sales(freeTypes.slice(0, 2)), codes: [], waitlist: { settings: { enabled: false, offer_hours: 24, allowed: true }, counts: {}, entries: [], total: 0 } },
  202: { types: types(freeTypes), sales: sales(freeTypes), codes: [], waitlist: { settings: { enabled: false, offer_hours: 24, allowed: true }, counts: {}, entries: [], total: 0 } },
  // Figma F8.4: 266 / 63 / 60 taken on the day; door sales on for General only.
  203: { types: types(dayTypes), sales: sales(dayTypes), codes: [], waitlist: { settings: { enabled: false, offer_hours: 24, allowed: true }, counts: {}, entries: [], total: 0 } },
  // Figma F8.5: 266 / 63 / 60 taken, 205 / 53 / 30 came, 38 walk-ins on General (backend asks: per-type checked_in, walk_ins).
  101: { types: types(dayTypes), sales: { ...sales(dayTypes), types: dayTypes.map((t) => ({ ...sale(t), checked_in: t.id === 11 ? 205 : t.id === 12 ? 53 : 30, walk_ins: t.id === 11 ? 38 : 0 })) }, codes: [], waitlist: { settings: { enabled: false, offer_hours: 24, allowed: true }, counts: {}, entries: [], total: 0 } },
  205: {
    types: types(paidTypes),
    sales: sales(paidTypes),
    codes: [code(1, "FLUTTER20", "percent", 20, 31, 50), code(2, "CLUBMEMBER", "amount", 100, 12, null, { event_id: null, event_name: null }), code(3, "EARLY10", "percent", 10, 40, 40, { status: "used_up" })],
    waitlist: { settings: { enabled: true, offer_hours: 12, allowed: true }, counts: { waiting: 14, offered: 1, claimed: 1 }, entries: WAITING, total: 16 },
  },
};

export const gatewayNotConnected = { available: true, connected: false, status: null, mode: null, key_id: null, webhook_url: null, webhook_secret: null, webhook_events: [], verified_at: null, last_webhook_at: null, last_error: null, can_manage: false };

/* ── Agenda (F17) ─────────────────────────────────────────────────────── */

const M = 60_000;
type Slot = [from: string, to: string, title: string, room: string, speaker?: number];
const DAY: Slot[] = [
  ["09:00", "09:30", "Doors, coffee and badges", "Foyer"],
  ["09:30", "10:15", "Keynote — what’s new in Gemini", "Main hall", 31],
  ["10:30", "11:30", "Workshop — Gemma on Android", "Room A", 32],
  ["10:30", "11:30", "Workshop — AI agents for teams", "Room B", 33],
  ["12:00", "13:00", "Lunch", "Terrace"],
  ["13:00", "17:00", "Hacking", "Main hall"],
  ["17:00", "18:00", "Demos and prizes", "Main hall", 34],
];
function sessions(eventId: number, startOf: (hhmm: string) => string) {
  return DAY.map(([from, to, title, room, sp], i) => {
    const s = agendaSpeakers.find((x) => x.id === sp);
    return {
      id: `a${eventId}-${i}`,
      event_id: eventId,
      starts_at: startOf(from),
      ends_at: startOf(to),
      title,
      description: null,
      speaker: null,
      speaker_photo_key: null,
      speaker_photo_url: null,
      location: room,
      sort_order: i,
      parallel: from === "10:30",
      event_speaker_ids: s ? [s.id] : [],
      speakers: s ? [{ event_speaker_id: s.id, name: s.name, photo_thumbnail: null }] : [],
    };
  });
}
/** "09:00" on the IST day of `iso`. */
const istOn = (iso: string) => (hhmm: string) => {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
  return new Date(`${day}T${hhmm}:00+05:30`).toISOString();
};
/** The same day, slid so the hacking block is the one running now. */
const runningNow = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return new Date(Date.now() + ((h! * 60 + m!) - (14 * 60 + 20)) * M).toISOString();
};
export const AGENDAS: Record<number, { items: object[]; timezone: string; has_programme: boolean }> = {
  201: { items: [], timezone: "Asia/Kolkata", has_programme: false },
  202: { items: sessions(202, istOn(at(6 * 24 * H))), timezone: "Asia/Kolkata", has_programme: true },
  205: { items: sessions(205, istOn(at(40 * 24 * H))).slice(0, 3), timezone: "Asia/Kolkata", has_programme: false },
  203: { items: sessions(203, runningNow), timezone: "Asia/Kolkata", has_programme: true },
};

/* ── Sponsors (F32) ───────────────────────────────────────────────────── */

const mark = (text: string, bg: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="24" fill="${bg}"/><text x="60" y="74" font-family="Arial" font-weight="700" font-size="40" fill="#fff" text-anchor="middle">${text}</text></svg>`)}`;
const logo = (text: string, bg: string) => ({ original: mark(text, bg), thumbnail: mark(text, bg) });
export const PARTNERS: Record<number, object[]> = {
  201: [],
  202: [
    { id: 1, kind: "sponsor", name: "Nimbus Cloud", label: "Title sponsor", link: "https://nimbuscloud.in", position: 0, logo: logo("N", "#2563eb"), club_partner_id: 11 },
    { id: 2, kind: "sponsor", name: "Kayal Labs", label: "Gold", link: "https://kayallabs.com", position: 1, logo: logo("K", "#0f766e"), club_partner_id: null },
    { id: 3, kind: "sponsor", name: "Byteforge", label: "Gold", link: null, position: 2, logo: null, club_partner_id: null },
    { id: 4, kind: "partner", name: "PixelPress Media", label: "Photos and video", link: "https://pixelpress.media", position: 0, logo: logo("P", "#9333ea"), club_partner_id: 12 },
    { id: 5, kind: "partner", name: "Kochi Devs Collective", label: "Mentors for hacking", link: null, position: 1, logo: logo("KD", "#ea580c"), club_partner_id: null },
  ],
};
export const clubPartners = [
  { id: 11, name: "Nimbus Cloud", role: "Title sponsor", since: 2023, sort_order: 0, logo: logo("N", "#2563eb") },
  { id: 12, name: "PixelPress Media", role: "Photos and video", since: 2024, sort_order: 1, logo: logo("P", "#9333ea") },
  { id: 13, name: "Kochi Devs Collective", role: "Community partner", since: 2022, sort_order: 2, logo: logo("KD", "#ea580c") },
];
export const sponsorMoney = { income_by_category: [{ category: "sponsorship", amount: 60000, count: 2 }] };

/* ── Team & roles (F13) ───────────────────────────────────────────────── */

export const accessList = {
  owner_email: "Arjun N.",
  can_manage: true,
  roles: [
    { key: "admin", label: "Admin", description: "Everything except who can sign in." },
    { key: "editor", label: "Editor", description: "Events, guests and messages; no money or settings." },
    { key: "door", label: "Door", description: "Check-ins on the day. Sees names and tickets; contacts stay hidden." },
  ],
  members: [
    { id: 1, email: "meera@example.com", full_name: "Meera T.", role: "admin", role_label: "Admin", status: "active", invite_expired: false, invited_at: null, accepted_at: null, last_seen_at: new Date().toISOString(), whatsapp: false, mail: true },
    { id: 2, email: "joel@example.com", full_name: "Joel M.", role: "editor", role_label: "Editor", status: "active", invite_expired: false, invited_at: null, accepted_at: null, last_seen_at: new Date(Date.now() - 2 * 86_400_000).toISOString(), whatsapp: false, mail: false },
    { id: 3, email: "divya@example.com", full_name: "Divya K.", role: "editor", role_label: "Editor", status: "invited", invite_expired: false, invited_at: null, accepted_at: null, last_seen_at: null, whatsapp: false, mail: false },
  ],
};
const club = (club_id: number, name: string, slug: string) => ({ club_id, name, slug, logo: null });
export const cohostListing = {
  event_id: 202,
  host: club(1, "GDG Cloud Trivandrum", "gdg-cloud-trivandrum"),
  viewer_role: "host",
  can_manage: true,
  limit: 5,
  slots_left: 3,
  items: [
    { id: 71, event_id: 202, club: club(2, "GDG On Campus TKM", "gdgoc-tkm"), status: "accepted", note: null, invited_at: null, expires_at: null, responded_at: null, ended_at: null, invited_by: null },
    { id: 72, event_id: 202, club: club(3, "IEEE SB CET", "ieee-cet"), status: "invited", note: null, invited_at: new Date().toISOString(), expires_at: new Date(Date.now() + 3 * 86_400_000).toISOString(), responded_at: null, ended_at: null, invited_by: null },
  ],
};
export const volunteers = ["Kiran V.", "Neha S.", "Rahul P.", "Ann M.", "Vivek R.", "Sana F."].map((n, i) => ({ id: 400 + i, full_name: n, email_id: `${n.split(" ")[0]!.toLowerCase()}@example.com`, phone: null }));

/* ── Designs & look (F16) ─────────────────────────────────────────────── */

const design = (id: string, name: string) => ({ id, name, kind: id.split("/")[0], page: { widthPx: 1080, heightPx: 1350 }, hasPhoto: false, tokens: [], options: [] });
const layoutBase = { brand: { orgName: "GDG Cloud Trivandrum", primary: "#0f766e", secondary: "#111827" }, starters: {}, hasLayout: false };
export const LAYOUTS: Record<string, object> = {
  ticket: { ...layoutBase, version: 1, isOwn: false, fromStarter: false, active: "preset", preset: { id: "ticket/03-daylight-boarding-pass" }, catalogue: [design("ticket/03-daylight-boarding-pass", "Daylight Boarding Pass")] },
  badge: { ...layoutBase, version: 0, isOwn: false, fromStarter: true, active: "custom", preset: null, catalogue: [] },
  certificate: { ...layoutBase, version: 2, isOwn: true, fromStarter: false, active: "preset", preset: { id: "certificate/03-bold-geometric" }, catalogue: [design("certificate/03-bold-geometric", "Bold Geometric")] },
  agenda: { ...layoutBase, version: 1, isOwn: false, fromStarter: false, active: "custom", preset: null, hasLayout: true, catalogue: [] },
};

/* ── Links (F7) ───────────────────────────────────────────────────────── */

const linkRow = (id: string, name: string, src: string, medium: string, code: string, clicks: number, conv: number) => ({
  id, name, code, url: `https://myotherapp.in/l/${code}`, destination: "https://myotherapp.in/events/build-with-ai", utm_source: src, utm_medium: medium, utm_campaign: "build-with-ai", utm_content: null,
  clicks, uniques: Math.round(clicks * 0.8), conversions: conv, rate: clicks ? Math.round((conv / clicks) * 100) : 0, second: 0, created_at: "2026-12-01T05:00:00Z", kind: "custom",
  target: { kind: "event", id: 202, name: "Build with AI", starts_at: null }, conversion_noun: "registrations", second_noun: "check-ins", clicks_ever: clicks, last_click_at: new Date().toISOString(),
});
const linkRows = [
  linkRow("l1", "WhatsApp community", "whatsapp", "messaging", "gh-wa", 486, 81),
  linkRow("l2", "Instagram bio", "instagram", "social", "gh-ig", 312, 46),
  linkRow("l3", "LinkedIn — speaker post", "linkedin", "social", "gh-li", 204, 38),
  linkRow("l4", "College ambassadors — TKM", "other", "referral", "gh-tkm", 118, 29),
  linkRow("l5", "Newsletter — December", "email", "email", "gh-news", 96, 14),
  linkRow("l6", "Meetup.com listing", "website", "referral", "gh-meetup", 68, 4),
];
const linksOverviewOf = (rows: object[]) => ({
  scope: "event", period_days: 30, grain: "day", links: rows,
  series: [], by_source: [],
  totals: { links: rows.length, clicks: rows.length ? 1284 : 0, uniques: 1000, conversions: rows.length ? 212 : 0, rate: rows.length ? 17 : 0, follows: 0, registrations: 212, second: 0, share_of_all: rows.length ? 79 : 0, best_source: null,
    best_link: rows.length ? { id: "l1", name: "WhatsApp community", source: "whatsapp", conversions: 81, rate: 17 } : null, last_click_at: null },
  deltas: { clicks: null, conversions: null, rate_pts: null },
  untracked: { follows: { tracked: 0, total: 0 }, registrations: { tracked: 212, total: 268 }, conversions: 56, total: 268 },
  attention: { never_opened: [] }, all_time: { links: rows.length, clicks: 1284 }, generated_at: new Date().toISOString(),
});
export const LINKS: Record<number, object> = { 202: linksOverviewOf(linkRows), 201: linksOverviewOf([]) };
export const linkDetail = {
  id: "l1", name: "WhatsApp community", code: "gh-wa", url: "https://myotherapp.in/l/gh-wa", destination: "", clicks: 486, uniques: 400, first_click_at: null, last_click_at: null,
  series: [2, 4, 6, 8, 30, 22, 14, 12, 21, 18, 30, 64, 24, 26].map((c, i) => ({ date: new Date(Date.UTC(2026, 11, 1 + i)).toISOString(), clicks: c })),
  devices: [{ device: "Android", clicks: 345 }, { device: "iPhone", clicks: 107 }, { device: "Computer", clicks: 34 }],
  referrers: [], hours: [], created_at: "2026-12-01T05:00:00Z", generated_at: new Date().toISOString(),
};

// ─── Promotion › Posts & share kit ───────────────────────────────────────

const posterSvg = (w: number, h: number) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="#111827"/><circle cx="${w * 0.18}" cy="${h * 0.16}" r="${Math.min(w, h) * 0.07}" fill="#f4f88a"/><text x="${w * 0.08}" y="${h * 0.42}" fill="#fff" font-family="Arial" font-weight="700" font-size="${w * 0.075}">Build with AI</text><text x="${w * 0.08}" y="${h * 0.42 + w * 0.09}" fill="#fff" font-family="Arial" font-weight="700" font-size="${w * 0.075}">Gemini Hackathon</text><text x="${w * 0.08}" y="${h * 0.88}" fill="#f4f88a" font-family="monospace" font-size="${w * 0.035}">SUN 20 DEC · TECHNOPARK</text></svg>`,
  )}`;

const kitRows = [
  { platform: "instagram", link: "https://myotherapp.in/l/gh-ig", image_url: posterSvg(1080, 1350), text: "Build with AI is back. One day with Gemini and Gemma — build something real by 5 pm. Free, seats are limited. Link in bio." },
  { platform: "facebook", link: "https://myotherapp.in/l/gh-fb", image_url: posterSvg(1200, 630), text: "Build with AI: Gemini Hackathon — Sun 20 Dec, Technopark Phase 3. Talks in the morning, hacking all afternoon. Register: myotherapp.in/l/gh-fb" },
  { platform: "linkedin", link: "https://myotherapp.in/l/gh-li", image_url: posterSvg(1200, 627), text: "Our community is hosting a day of building with Gemini and Gemma: talks in the morning, hacking all afternoon, demos at 5. Students and professionals welcome." },
  { platform: "x", link: "https://myotherapp.in/l/gh-x", image_url: posterSvg(1600, 900), text: "Build with AI: Gemini Hackathon · Sun 20 Dec · Technopark. Free, seats limited → myotherapp.in/l/gh-x" },
  { platform: "whatsapp", link: "https://myotherapp.in/l/gh-wa", image_url: posterSvg(1080, 1080), text: "*Build with AI: Gemini Hackathon*\n📅 Sun 20 Dec, 09:00\n📍 Technopark Phase 3\n🎟️ Free\n\nRegister: myotherapp.in/l/gh-wa" },
];
export const SHARE_KITS: Record<number, object> = { 202: { platforms: kitRows }, 203: { platforms: kitRows }, 204: { platforms: kitRows } };

export const socialPlatformsOn = [
  { platform: "instagram", available: true },
  { platform: "linkedin", available: true },
];
export const socialAccounts = [
  { id: "a1", platform: "instagram", name: "GDG Trivandrum", handle: "gdgtvm", status: "connected" },
  { id: "a2", platform: "linkedin", name: "GDG Trivandrum", handle: null, status: "connected" },
];
export const socialPosts = {
  attribution: { instagram: 18, linkedin: 7 },
  posts: [
    {
      id: "p1",
      name: "Last call",
      trigger: { mode: "on_publish" },
      status: "needs_approval",
      created_by: { id: 9, name: "Joel M." },
      approved_by: null,
      targets: [{ id: "t1", platform: "instagram", account_id: "a1", text: "Last call! 40 seats left for Build with AI this Sunday. Bring a laptop, leave with a project.", status: "scheduled" }],
    },
    { id: "p2", name: "Announcement", trigger: { mode: "on_publish" }, status: "done", created_by: { id: 1, name: "Riya P." }, approved_by: null, targets: [] },
    { id: "p3", name: "Reminder", trigger: { mode: "on_publish" }, status: "scheduled", created_by: { id: 1, name: "Riya P." }, approved_by: null, targets: [] },
  ],
};

// ─── Promotion › Guest posters ───────────────────────────────────────────

export const posterSettings = {
  enabled: true,
  formats: ["square", "portrait", "story"],
  moments: {
    before: { enabled: true, phrase: "I'm going to", caption: "{{moment_phrase}} {{event_name}}! Join me: {{share_url}}" },
    during: { enabled: true, phrase: "I'm here at", caption: "{{moment_phrase}} {{event_name}}! Join me: {{share_url}}" },
    after: { enabled: true, phrase: "I was there", caption: "{{moment_phrase}} {{event_name}}! {{share_url}}" },
  },
  available_formats: [],
  poster_url_token: "{{poster_url}}",
  updated_at: null,
};
const top = (name: string, registrations: number, clicks: number, role: string | null = null) => ({ name, role, clicks, registrations, requests: 0 });
export const posterStats = (closed: boolean) => ({
  enabled: true,
  guests_eligible: 330,
  posters_made: closed ? 173 : 112,
  with_photo: closed ? 150 : 96,
  renders: 400,
  downloads: 60,
  shares: 140,
  copies: 30,
  link_clicks: closed ? 3460 : 2340,
  link_uniques: closed ? 2210 : 1480,
  registrations: 64,
  requests: 0,
  checked_in: 0,
  by_moment: closed ? { before: 112, during: 0, after: 61 } : { before: 112 },
  by_format: { square: 70, portrait: 30, story: 12 },
  top: [top("Anjali Menon", 14, 220), top("Arun Nair", 9, 160, "speaker"), top("Meera Iyer", 6, 98), top("Joel Mathew", 4, 71)],
  tracking_link_id: null,
});
/** The poster board for "portrait", as GET …/designs/poster/layout answers it: dark, like the Figma card. */
export const posterBoard = {
  variant: "default",
  format: "portrait",
  from: "saved",
  revision: 1,
  layout: {
    version: 2,
    page: { widthMm: 90, heightMm: 112.5 },
    canvas: { width: 1080, height: 1350, background: { type: "solid", color: "#111827" } },
    vars: { accent: "#F4F88A" },
    layers: [
      { kind: "text", id: "phrase", name: "Phrase", x: 86, y: 96, width: 900, height: 60, text: "{{moment_phrase}}", font: { family: "Inter", weight: 600, style: "normal" }, size: 40, color: "#F4F88A", letterSpacing: 0.12, transform: "upper" },
      { kind: "text", id: "event", name: "Event", x: 86, y: 170, width: 900, height: 140, maxLines: 2, text: "{{event_name}}", font: { family: "Inter", weight: 700, style: "normal" }, size: 58, color: "#FFFFFF" },
      { kind: "image", id: "photo", name: "Guest photo", source: "guest_photo", x: 86, y: 320, width: 230, height: 230, fit: "cover", radius: 115, placeholder: "initials" },
      { kind: "text", id: "name", name: "Name", x: 356, y: 380, width: 640, height: 60, text: "{{name}}", font: { family: "Inter", weight: 600, style: "normal" }, size: 46, color: "#FFFFFF" },
      { kind: "text", id: "role", name: "Line", x: 356, y: 450, width: 640, height: 50, text: "Flutter dev · Kochi", font: { family: "Inter", weight: 400, style: "normal" }, size: 34, color: "#C9CED6" },
      { kind: "text", id: "when", name: "When", x: 86, y: 1130, width: 700, height: 50, text: "Sun 20 Dec · Technopark", font: { family: "Inter", weight: 400, style: "normal" }, size: 34, color: "#FFFFFF" },
      { kind: "text", id: "link", name: "Link", x: 86, y: 1190, width: 700, height: 50, text: "myotherapp.in/l/gh-tvm", font: { family: "JetBrains Mono", weight: 400, style: "normal" }, size: 30, color: "#C9CED6" },
      { kind: "qr", id: "qr", name: "QR code", x: 800, y: 1070, width: 190, height: 190, quietZone: 2 },
    ],
  },
  starters: [],
  fonts: [{ family: "Inter", weights: [400, 500, 600, 700], styles: ["normal"] }],
  tokens: [],
  images: { org_logo: null, event_icon: null, guest_photo: null, uploads: {} },
  values: { name: "Anjali Menon", initials: "AM", moment_phrase: "I'm going to", event_name: "Build with AI: Gemini Hackathon" },
  context: { qr: "https://myotherapp.in/l/gh-tvm", colors: { primary: "#111827", secondary: "#F4F88A" } },
};

// ─── Guests › Guest list ─────────────────────────────────────────────────

const ago = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();
const sent = (outcome: "delivered" | "read" | "bounced" | null) => [{ channel: "email", status: outcome === "bounced" ? "failed" : "sent", outcome, attempts: 1, sent_at: ago(30) }];
const guest = (i: number, full_name: string, email: string, institution: string | null, role: "attendee" | "speaker" | "staff", type: string, code: string, outcome: "delivered" | "read" | "bounced" | null, hours: number | string, attended = false) => ({
  id: `g${i}`,
  ticket_id: code,
  event_id: 0,
  full_name,
  email,
  phone: "+91 98470 •••••",
  institution,
  role,
  ticket_type_name: type,
  is_paid: true,
  is_attended: attended,
  created_at: typeof hours === "string" ? hours : ago(hours),
  ticket_deliveries: outcome === null ? [] : sent(outcome),
  email_bounced_at: outcome === "bounced" ? ago(20) : null,
  missing_answers: [],
});
// Figma F2.1's dates: Today 09:12 / 08:40, Yesterday ×2, 1 Dec ×2, 30 Nov, 29 Nov.
export const GUESTS = [
  guest(1, "Anjali Menon", "anjali.m@example.com", "College of Engineering Trivandrum", "attendee", "General", "MOA-Q7DVD-888N9", "delivered", "2026-12-14T09:12:00+05:30", true),
  guest(2, "Arun Nair", "rahul.n@example.com", null, "attendee", "App Track", "MOA-3FUA8-6QURN", "read", "2026-12-14T08:40:00+05:30"),
  guest(3, "Fathima Rasheed", "fathima.r@example.com", "MES College of Engineering", "attendee", "General", "MOA-VD3PZ-2UREV", "delivered", "2026-12-13T07:00:00+05:30"),
  guest(4, "Arjun Pillai", "arjun.p@example.com", null, "speaker", "Business Track", "MOA-J7NAF-62RC2", "read", "2026-12-13T05:00:00+05:30", true),
  guest(5, "Sneha Thomas", "sneha.t@example.com", "TKM College of Engineering", "attendee", "General", "MOA-5PYVA-MVRSE", "delivered", "2026-12-01T16:00:00+05:30"),
  guest(6, "Varun Prasad", "varun.p@example.com", "Sree Chitra Thirunal College", "staff", "General", "MOA-R3Q8H-WCTCN", "read", "2026-12-01T12:00:00+05:30", true),
  guest(7, "Meera Krishnan", "meera.k@example.com", null, "attendee", "App Track", "MOA-UGU8T-QYB5B", "bounced", "2026-11-30T11:00:00+05:30"),
  guest(8, "Joel Mathew", "joel.m@example.com", "LBS Institute of Technology", "attendee", "General", "MOA-P9H5P-26N8R", "delivered", "2026-11-29T15:00:00+05:30"),
];
/** F2.3 on the day: the guests' delivery words and arrival times as that frame draws them. */
const dayIn = (hh: number, mm: number) => `2026-12-20T${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:00+05:30`;
export const GUESTS_DAY: Record<string, Partial<(typeof GUESTS)[number]> & { attended_on?: string }> = {
  g1: { attended_on: dayIn(10, 9) },
  g2: { ticket_deliveries: sent("delivered") },
  g3: { ticket_deliveries: sent("read") },
  g4: { attended_on: dayIn(8, 47) },
  g6: { ticket_deliveries: sent("delivered"), attended_on: dayIn(8, 31) },
};
export const deliverySummary = (n: number, missing = 3) => ({ kind: "ticket", registrations: n, revoked: 0, providers: [], channels: [{ channel: "email", sent: n - missing, failed: missing ? 1 : 0, skipped: 0, pending: 0, unsent: missing ? missing - 1 : 0 }] });
export const guestProfile = {
  kind: "registration",
  registration_id: "g1",
  person: { full_name: "Anjali Menon", email: "anjali.m@example.com", phone: "+91 98470 ••151", institution: "College of Engineering Trivandrum", role: "attendee" },
  status: { stage: "confirmed", checked_in: true, card_printed: true, certificate: "none", on_app: true },
  answers: [
    { key: "tshirt", label: "T-shirt size", value: "M" },
    { key: "status", label: "Student or working?", value: "Student · B.Tech CSE, 3rd year" },
    { key: "why", label: "Why this hackathon?", value: "To learn about Gemini and meet people building on Google Cloud." },
  ],
  ticket: { code: "MOA-Q7DVD-888N9", type_name: "General" },
  // Figma F2.6's clock: the event is Sun 20 Dec.
  check_in: { at: "2026-12-20T10:09:00+05:30", door: "Registration", method: "QR scan", by: "Kiran V." },
  timeline: [
    { at: "2026-12-20T18:00:00+05:30", kind: "feedback", title: "Asked for feedback", detail: "push · not answered yet" },
    { at: "2026-12-20T13:55:00+05:30", kind: "swag", title: "Collected Food", detail: "Swag desk" },
    { at: "2026-12-20T10:09:30+05:30", kind: "print", title: "ID card printed", detail: "Registration · print station 2" },
    { at: "2026-12-20T10:09:00+05:30", kind: "check_in", title: "Checked in", detail: "Registration · QR scan", by: "Kiran V.", tone: "success" },
    { at: "2026-12-16T16:50:00+05:30", kind: "delivery", title: "Ticket delivered", detail: "email + app · read 16:58" },
    { at: "2026-12-16T16:49:00+05:30", kind: "confirm", title: "Confirmed", by: "Rahul P." },
    { at: "2026-12-13T22:14:00+05:30", kind: "register", title: "Registered", detail: "via the Instagram link" },
  ],
  actions: { can_message: true, can_check_in: false },
};

/** Registrations under review (F3): oldest first, as the queue reads. */
const REQ_PEOPLE: [string, string, number, string, string, string][] = [
  ["Aditya Menon", "aditya.m@example.com", 98, "Student", "Model Engineering College, 3rd year", "I've been building Flutter apps for a year and want to meet the people behind the Google libraries I use every day."],
  ["Fathima Nazar", "fathima.n@example.com", 80, "Student", "CUSAT, 2nd year", "First DevFest. I want to learn how teams ship ML features on phones."],
  ["Rahul Krishnan", "rahul.k@example.com", 52, "Working professional", "Infosys", "Curious about Gemini on Android."],
  ["Sneha Pillai", "sneha.p@example.com", 30, "Student", "Rajagiri, final year", "Looking for an internship and to hear the cloud talks."],
  ["Arjun Das", "arjun.d@example.com", 20, "Working professional", "Freelance", "I run a small dev community in Thrissur and want to bring ideas back."],
  ["Meera Joseph", "meera.j@example.com", 9, "Student", "TKM, 1st year", "To learn."],
  ["Kiran Babu", "kiran.b@example.com", 4, "Working professional", "UST", "Web performance talks."],
];
export const requestRow = (i: number, status: string, eventId = 202) => {
  const [full_name, email, h, you_are, college, why] = REQ_PEOPLE[i % REQ_PEOPLE.length]!;
  return {
    id: `r${eventId}-${status}-${i}`,
    status,
    full_name,
    email,
    phone: "+91 98470 1" + String(2000 + i),
    ticket_type: { id: 1, name: i % 3 === 2 ? "Professional" : "Student" },
    answers: { you_are: { label: "You are…", value: you_are }, college_and_year: { label: "College and year", value: college }, t_shirt_size: { label: "T-shirt size", value: ["S", "M", "L"][i % 3] }, why_come: { label: "Why do you want to come?", value: why } },
    submitted_at: ago(h),
    decided_at: status === "pending" ? null : ago(Math.max(1, h - 2)),
    decided_by: status === "pending" ? null : "Anjali (you)",
    decline_note: status === "declined" ? "We're full for students this year." : null,
    registration_id: status === "approved" ? `g${i + 1}` : null,
    missing_answers: [],
  };
};
/** Figma F3.1's waiting people, word for word (name, hours waited at Mon 14 Dec 09:00, ticket, short answers, the quote). */
const FIGMA_WAITING: [string, number, string, string[], string][] = [
  ["Nikhil K.", 80, "App Track", ["Student", "B.Tech CSE 3rd yr"], "I want to build an agent that triages GitHub issues."],
  ["Shruthi A.", 76, "General", ["Working", "2 yrs", "Flutter dev"], "Ship a Gemini feature in our app before Jan."],
  ["Abdul R.", 60, "General", ["Student", "MCA 1st yr"], "First hackathon — want a team."],
  ["Devika V.", 50, "App Track", ["Student", "B.Tech ECE 4th yr"], "Multimodal demo for our final-year project."],
  ["Tom J.", 30, "General", ["Working", "5 yrs", "backend"], "Mentor if you need one, hack if not."],
  ["Hiba S.", 6, "General", ["Student", "B.Sc CS 2nd yr"], "Learn prompting properly."],
];
export const figmaWaitingRow = (i: number, eventId = 202) => {
  const [full_name, h, ticket, short, why] = FIGMA_WAITING[i % FIGMA_WAITING.length]!;
  const keys = ["you_are", "college_and_year", "role"];
  const answers: Record<string, { label: string; value: string }> = Object.fromEntries(short.map((v, k) => [keys[k]!, { label: keys[k]!, value: v }]));
  answers.why_come = { label: "Why do you want to come?", value: why };
  return {
    ...requestRow(i, "pending", eventId),
    full_name,
    email: `${full_name.split(" ")[0]!.toLowerCase()}@example.com`,
    ticket_type: { id: ticket === "App Track" ? 2 : 1, name: ticket },
    answers,
    submitted_at: new Date(Date.parse("2026-12-14T09:00:00+05:30") - h * 3_600_000).toISOString(),
  };
};
export const requestPage = (status: string, n: number, counts: Record<string, number>, eventId = 202, placesLeft: number | null = 18) => ({
  items: Array.from({ length: n }, (_, i) =>
    eventId === 202 && status === "pending" ? figmaWaitingRow(i, eventId) : eventId === 203 && status === "pending" ? { ...figmaWaitingRow(i, eventId), submitted_at: at(-[149, 145, 125][i % 3]! * H) } : requestRow(i, status === "all" ? (i < 3 ? "pending" : i < 5 ? "approved" : "declined") : status, eventId)
  ),
  next: null,
  counts: { ...counts, total: Object.values(counts).reduce((a, b) => a + b, 0) },
  places_left: placesLeft,
  // O22: the Gemini Hackathon decides first and sends later (F3.1's note, F3.3).
  hold_outcomes: eventId === 202,
});

/** F3.2: one by one, decisions held; Nikhil and Shruthi ticked, Abdul up next with the frame's five answers. */
export const figmaOneByOnePage = (counts: Record<string, number>) => {
  const page = requestPage("pending", 6, counts, 202, null);
  const abdul = {
    student_or_working: { label: "Student or working?", value: "Student · MCA 1st year, CUSAT" },
    llm_api: { label: "Have you used Gemini or another LLM API?", value: "Only the chat app, not the API yet" },
    build: { label: "What do you want to build?", value: "A study-planner agent for my hostel; first hackathon, looking for a team" },
    github: { label: "GitHub or portfolio", value: "github.com/abdul-r (4 repos)" },
    tshirt: { label: "T-shirt size", value: "L" },
  };
  return { ...page, items: page.items.map((r, i) => (i < 2 ? { ...r, decision: "approve" } : i === 2 ? { ...r, answers: abdul, source: "Instagram" } : r)), counts: { ...page.counts, unsent: 11 } };
};

/** F3.3: the six of F3.1 decided and kept, not told yet; 23 such in all, 18 still waiting. */
export const figmaDecidedPage = (counts: Record<string, number>) => {
  const page = requestPage("pending", 6, counts, 202, null);
  const decisions = ["approve", "approve", "approve", "decline", "approve", "decline"] as const;
  return { ...page, items: page.items.map((r, i) => ({ ...r, decision: decisions[i] })), counts: { ...page.counts, unsent: 23, unsent_by_outcome: { confirmed: 18, declined: 5, declined_quietly: 0 } } };
};

/** Payments on the paid event (205): guests g1–g4 paid; g4 had a part back. */
export const payments205 = {
  items: [
    ["g1", "Professional", 799, 0, "upi", 98],
    ["g2", "Student", 299, 0, "card", 80],
    ["g3", "Early bird", 199, 0, "upi", 300],
    ["g4", "Professional", 799, 799, "upi", 260],
  ].map(([rid, , amount, refunded, method, h], i) => ({
    id: `pay${i + 1}`, registration_id: rid, ticket_id: `FFK-01${42 + i}`, guest_name: GUESTS.find((g) => g.id === rid)?.full_name ?? null, guest_email: GUESTS.find((g) => g.id === rid)?.email ?? null,
    amount, refunded, refundable: Number(amount) - Number(refunded), method, status: refunded ? "refunded" : "captured", paid_at: ago(Number(h)), gateway: "platform",
    refunds: refunded ? [{ id: "rf1", amount: refunded, reason: "They asked — can’t make it", status: "succeeded", source: "club", error: null, created_at: ago(30), by: "Anjali" }] : [],
  })),
  totals: { payments: 4, captured: 2096, refunded: 799 },
};

/** Messages (F4): the event's journey, what it sent, the update feed. */
const tpl = (id: string, stage: string, subject: string, enabled: boolean, who = "ALL", trigger: { mode: string; minutes?: number } = { mode: "MANUAL" }) => ({
  id, clubId: 1, eventId: 202, stage, version: 1, sourceId: null, createdAt: ago(400), updatedAt: ago(40), name: subject, subject,
  design: {}, attachments: { ticketPdf: stage === "INVITE", certificatePdf: false }, audience: { who, roles: [] }, trigger, channels: ["email"], enabled,
});
const jm = (stage: string, status: "SENDING" | "SENT", recipients: number, sent: number, failed: number, h: number) =>
  ({ ...msg(`j-${stage}`, stage, "TEMPLATE", "ALL", recipients, sent, failed, h, `t-${stage.slice(0, 3).toLowerCase()}`), status });
export const journeyTemplates = (startIso: string, phase: "before" | "live" | "after" = "before") => {
  const base = journeyBase(startIso);
  if (phase === "before") return base;
  const last: Record<string, ReturnType<typeof jm> | null> =
    phase === "live"
      ? { INVITE: jm("INVITE", "SENT", 389, 386, 3, 30), PRE_EVENT: jm("PRE_EVENT", "SENT", 389, 387, 2, 15), REMINDER: jm("REMINDER", "SENDING", 177, 112, 0, 0.1), POST_EVENT: null }
      : { INVITE: jm("INVITE", "SENT", 312, 310, 2, 300), PRE_EVENT: jm("PRE_EVENT", "SENT", 312, 311, 1, 280), REMINDER: jm("REMINDER", "SENT", 96, 96, 0, 266), POST_EVENT: null };
  // F4.4: after the event the club has a "Recording and slides" draft to the people who came.
  const custom = phase === "after" ? [...base.custom, tpl("t-rec", "CUSTOM", "Links to YouTube and the slide deck", false, "CHECKED_IN")] : base.custom;
  // F5.2/F1.3 "reminder at 11:00": on the day the last call to those not in yet goes two hours after the start.
  const due = (j: (typeof base.journey)[number]) => (phase === "live" && j.stage === "REMINDER" ? new Date(new Date(startIso).getTime() + 2 * 3_600_000).toISOString() : j.dueAt);
  return { ...base, custom, journey: base.journey.map((j) => ({ ...j, dueAt: due(j), lastMessage: last[j.stage] ?? null })) };
};
const journeyBase = (startIso: string) => ({
  journey: [
    { stage: "INVITE", label: "Invite", description: "", template: tpl("t-inv", "INVITE", "Your ticket for Build with AI", true), dueAt: null, lastMessage: null },
    { stage: "PRE_EVENT", label: "Pre-event", description: "", template: tpl("t-pre", "PRE_EVENT", "Reminder: see you Sunday", true), dueAt: new Date(new Date(startIso).getTime() - 15 * 3_600_000).toISOString(), lastMessage: null },
    { stage: "REMINDER", label: "Reminder", description: "", template: tpl("t-rem", "REMINDER", "Last call: doors open at 09:00", true, "NOT_CHECKED_IN"), dueAt: new Date(new Date(startIso).getTime() - 2 * 3_600_000).toISOString(), lastMessage: null },
    { stage: "POST_EVENT", label: "Post-event", description: "", template: tpl("t-post", "POST_EVENT", "Thank you + feedback survey", true, "CHECKED_IN"), dueAt: new Date(new Date(startIso).getTime() + 10 * 3_600_000).toISOString(), lastMessage: null },
  ],
  // F4.1: "Your certificate", a custom email 16 h after the end (Mon 10:00), off.
  custom: [tpl("t-cert", "CUSTOM", "Your certificate", false, "CHECKED_IN", { mode: "AFTER_END", minutes: 960 }), tpl("t-poster", "CUSTOM", "Make your “I’m attending” poster", true, "CONFIRMED")],
});
const msg = (id: string, subject: string, kind: string, audience: string, recipients: number, sentCount: number, failed: number, h: number, templateId: string | null = null, extra: object = {}) => ({
  id, kind, templateId, scheduled: kind === "TEMPLATE", subject, body: "", audience, roles: [], channels: ["email"], status: "SENT", recipients, sentCount, failedCount: failed, skippedCount: 0, createdAt: ago(h), createdByName: kind === "BROADCAST" ? "Meera" : null, ...extra,
});
/** A wall-clock time in India (2026). */
const IST = (month: number, day: number, hh = 12, mm = 0) => new Date(Date.UTC(2026, month - 1, day, hh, mm) - 330 * 60_000).toISOString();
export const sentMessages = {
  items: [
    // F4.1/F4.2: Figma's five rows and numbers ("Written here" with no name; Today 10:02 on the preview clock).
    msg("m1", "Workshop seats are limited: choose your track", "BROADCAST", "ALL", 182, 182, 0, 1, null, { createdByName: null, deliveredCount: 178, createdAt: IST(12, 14, 10, 2) }),
    msg("m2", "Your ticket for Build with AI", "TEMPLATE", "CONFIRMED", 141, 141, 0, 30, "t-inv", { deliveredCount: 140, stage: "INVITE" }),
    msg("m3", "Thanks for registering", "TEMPLATE", "ALL", 182, 182, 0, 40, null, { deliveredCount: 177, stage: "REQUEST_RECEIVED" }),
    msg("m4", "Action needed: add your GitHub", "BROADCAST", "PICKED", 12, 12, 0, 150, null, { createdByName: null, deliveredCount: 12, createdAt: IST(11, 30) }),
    msg("m5", "Make your “I’m attending” poster", "TEMPLATE", "CONFIRMED", 118, 118, 0, 180, "t-poster", { deliveredCount: 116, stage: "CUSTOM", triggerMode: "MANUAL", createdAt: IST(11, 29) }),
  ],
  total: 9, page: 1, pageSize: 20,
  summary: { messages: 9, sends: 1120, guests: 333, deliveredPct: 98, readPct: 61, failed: 3 },
  // F4.1 "This month" (BATCH17 `thisMonth`, Figma's numbers).
  thisMonth: { messages: 9, sends: 1120, guests: 333, deliveredPct: 98, readPct: 61, failed: 3, month: "2026-12", startsAt: "2026-11-30T18:30:00Z", endsAt: "2026-12-31T18:30:00Z" },
};
/** F4.4 (BATCH17 GET /messages/after): Figma's thank-you on 21 Dec 16:57 to 289, one draft, 24 replies, +57, 2 unsubscribed. */
export const afterEvent = {
  thankYou: { messageId: "m-ty", sentAt: IST(12, 21, 16, 57), recipients: 289 },
  checkedIn: 289,
  drafts: [{ templateId: "t-rec", name: "Recording and slides", subject: "Links to YouTube and the slide deck", enabled: false, triggerMode: "MANUAL", dueAt: null, updatedAt: IST(12, 21, 18, 0) }],
  draftsTotal: 1,
  replies: 24,
  recommend: { score: 57, wouldRecommendPct: 67, passivesPct: 23, detractorsPct: 10, answers: 24 },
  unsubscribed: 2,
  unsubscribedSince: IST(12, 21, 16, 57),
  unsubscribedBy: { whatsapp: 2, emailComplaints: 0 },
};
/** Automatic emails (F10): the review emails and their send-again state. */
export const reviewEmails = (eventId: number) =>
  (["REQUEST_RECEIVED", "REQUEST_APPROVED", "REQUEST_APPROVED_PAY", "REQUEST_DECLINED", "REQUEST_LAPSED", "REQUEST_UNANSWERED"] as const).map((stage, i) => ({
    stage,
    label: null,
    source: i === 1 ? "event" : "club",
    template: { ...tpl(`r-${i}`, stage, ["Thanks for registering", "You're in: your ticket", "You're confirmed: pay to keep your seat", "About your registration", "Your registration expired", "Registration closed"][i]!, true), eventId: i === 1 ? eventId : null },
    clubTemplateId: null,
    resendable: stage !== "REQUEST_LAPSED" && stage !== "REQUEST_UNANSWERED",
    eligible: [12, 141, 6, 9, 0, 0][i]!,
    lastResend: i === 1 ? { id: "rs1", stage, createdAt: ago(26), createdBy: { id: 1, name: "Meera" }, recipients: 18, sent: 18, failed: 0, skipped: 0 } : null,
  }));
export const emailContext = { sampleValues: {}, brandPrimary: "#E8F56B", logoUrl: null, eventIconUrl: null, tokens: ["first_name", "event_name", "ticket_link", "event_date"].map((key) => ({ key, group: "Guest", label: key.replace(/_/g, " "), sample: key, note: null, stages: null })) };
export const liveUpdates = {
  // F4.3: 212 in the house, 177 not in yet; 7 of 10 pushes left today (backend asks: not_checked_in, pushes_*, reach, read_pct).
  audience: { registered: 389, checked_in: 212, not_checked_in: 177 },
  pushes_left_today: 7,
  pushes_limit: 10,
  reach: { checked_in: { push: 198, whatsapp: 14, email: 0 }, not_checked_in: { push: 120, whatsapp: 40, email: 17 }, registered: { push: 318, whatsapp: 54, email: 17 } },
  items: [
    { id: "u1", kind: "room", text: "Gemma workshop moved to Hall B", audience: "checked_in", recipients: 186, pushed: 168, sent_at: IST(12, 20, 10, 40), read_pct: 71 },
    { id: "u2", kind: "general", text: "Doors are open — bring your ticket QR", audience: "not_checked_in", recipients: 301, pushed: 280, sent_at: IST(12, 20, 9, 5), read_pct: 64 },
  ],
};
/** GET /updates/reach answers: [audience, channels, reach]. F4.7: 168 by app, 101 by WhatsApp, 37 by email. */
export const updateReach: [string, string, { push: number; whatsapp: number; email: number; none?: number }][] = [
  ["checked_in", "push,whatsapp", { push: 198, whatsapp: 14, email: 0 }],
  ["registered", "push,whatsapp,email", { push: 168, whatsapp: 101, email: 37 }],
];
/** F4.3 "Sent today": the journey's last call went out at 07:00 on the day, 2 bounced. */
export const sentMessagesDay = {
  ...sentMessages,
  items: [msg("m0", "Last call: doors open at 09:00", "TEMPLATE", "CONFIRMED", 158, 158, 0, 4, "t-rem", { deliveredCount: 156, bouncedCount: 2, stage: "REMINDER", createdAt: IST(12, 20, 7, 0) }), ...sentMessages.items],
};

/** Delivery log (F29): a few problems and good sends. */
const drow = (id: string, name: string, address: string, kind: string, channel: string, status: string, outcome: string | null, h: number, reason: string | null = null, what: string | null = null) => ({
  id, registration_id: `g${id.slice(1)}`, ticket_id: `MOA-${id}`, name, address, kind, what, channel, status, outcome, reason, attempts: 1, sent_at: ago(h), outcome_at: outcome ? ago(h - 0.1) : null, via: null, fallback_code: null, fallback_reason: null,
});
export const deliveryRows = {
  problems: [
    drow("d1", "Joel Mathew", "joel.m@gmial.com", "ticket", "email", "sent", "bounced", 30, "Recipient address rejected: domain gmial.com does not exist"),
    drow("d2", "Sneha Thomas", "sneha.t@example.com", "message", "email", "sent", "bounced", 20, "Mailbox full", "Reminder: see you Sunday"),
    drow("d3", "Fathima K.", "+91 ••••• •••88", "ticket", "whatsapp", "failed", null, 26, "Not on WhatsApp"),
    drow("d4", "Hiba N.", "hiba.n@exmaple.com", "certificate", "email", "sent", "bounced", 50, "Domain not found"),
  ],
  good: [
    drow("d5", "Meera Iyer", "meera.i@example.com", "message", "email", "sent", "read", 0.2, null, "Doors close at 12:00 — still coming?"),
    drow("d6", "Varun P.", "+91 ••••• •••12", "message", "whatsapp", "sent", "delivered", 0.21, null, "Doors close at 12:00 — still coming?"),
    drow("d7", "Hiba N.", "hiba.n@example.com", "ticket", "email", "sent", null, 0.22),
  ],
};
/** F4.5 (owner 11 Dec: the log after the event): Meera's address bounced, Joel isn't on WhatsApp, Sneha's mailbox is full, Arun marked it as spam but read it in the app. */
export const deliveryRowsAfter = [
  drow("f1", "Meera Krishnan", "meera.krishnan@example.com", "ticket", "email", "sent", "bounced", 30, "Recipient address rejected: mailbox does not exist"),
  drow("f2", "Joel Mathew", "+91 ••••• •••41", "ticket", "whatsapp", "failed", null, 28, "Not on WhatsApp"),
  drow("f3", "Sneha Thomas", "sneha.t@example.com", "message", "email", "sent", "bounced", 20, "Mailbox full", "Reminder"),
  { ...drow("f4", "Arun Nair", "arun.nair@example.com", "ticket", "email", "sent", "complained", 26, "Marked as spam"), read_in_app: true },
];
/** Sent 2,880 = 865 tickets + 2,015 messages; 411 delivered of 418 reported; 2,462 waiting; 3 bounced, 1 spam, 3 not delivered. */
export const F45_TALLIES = {
  ticket: { sent: 865, delivered: 300, awaiting: 560, bounced: 2, complained: 1, failed: 0, skipped: 0, pending: 0 },
  certificate: { sent: 0, delivered: 0, awaiting: 0, bounced: 0, complained: 0, failed: 0, skipped: 0, pending: 0 },
  message: { sent: 2015, delivered: 111, awaiting: 1902, bounced: 1, complained: 0, failed: 0, skipped: 0, pending: 0 },
};
export const tally = (sent: number, delivered: number, awaiting: number, bounced: number, failed: number, pending = 0) => ({ sent, delivered, awaiting, bounced, complained: 0, failed, skipped: 0, pending });

/** Event day › Door (F5): the door team, the admissions, the day's figures. */
const vol = (id: number, name: string, door: string | null, approved: boolean, duties: [boolean, boolean, boolean], checkIns: number) => ({
  id, email: `${name.split(" ")[0]!.toLowerCase()}@example.com`, name, user_id: approved ? 900 + id : null, is_approved: approved, scope: "event",
  can_check_in: duties[0], can_walkup: duties[1], can_merch: duties[2], door_id: door, check_ins: checkIns, avatar: null,
  invited_at: approved ? null : new Date(Date.now() - 2 * 86_400_000 - 3_600_000).toISOString(),
});
const door = (id: string, name: string, kind: string, vols: { id: number; name: string }[], link: boolean, checkIns: number, purpose?: string) => ({
  id, event_id: 202, name, kind, sort_order: 0, active: true, volunteers: vols, check_ins: checkIns, created_at: ago(200),
  link: link ? { prefix: "k3Xa", can_walkup: kind === "door", expires_at: at(7 * 24 * H), expired: false } : null,
  ...(purpose ? { purpose } : {}),
});
export const doorTeam = (live: boolean) => ({
  owner: { name: "Rahul P.", email: null },
  volunteers: [
    vol(1, "Kiran Varma", "d1", true, [true, true, false], live ? 156 : 0),
    vol(2, "Neha Sharma", "d1", true, [true, false, false], live ? 41 : 0),
    vol(3, "Arun Kumar", "d2", false, [true, true, true], 0),
    vol(4, "Riya Paul", "d4", false, [false, false, true], 0),
  ],
  doors: [
    door("d1", "Registration", "door", [{ id: 1, name: "Kiran Varma" }, { id: 2, name: "Neha Sharma" }], true, live ? 204 : 0),
    door("d2", "Help desk", "desk", [], false, live ? 8 : 0),
    door("d3", "Stalls", "door", [], true, 0, "station"),
    door("d4", "Swag desk", "door", [], true, 0, "swag_desk"),
  ],
  settings: { door_mode: "auto", close_after_minutes: 30, spot_registration_checks_in: true, capture_contact_at_gate: false, require_contact_at_gate: false },
});
const admit = (i: number, name: string, doorName: string, via: string, by: string | null, minsAgo: number | string) => ({
  id: `c${i}`, registration_id: `r${i}`, name, ticket_id: "•••• 88N9", role: "attendee", door: { id: doorName === "Help desk" ? "d2" : "d1", name: doorName, kind: doorName === "Help desk" ? "desk" : "door" },
  via, checked_in_at: typeof minsAgo === "string" ? minsAgo : at(-minsAgo * 60_000), recorded_at: typeof minsAgo === "string" ? minsAgo : at(-minsAgo * 60_000), by: { kind: by ? "VOLUNTEER" : "KIOSK", id: by ? 1 : null, name: by },
});
export const checkInLog = (closed: boolean) => ({
  items: closed
    ? []
    : [
        // F5.2: Figma's 10:15 … 10:13 on 20 Dec; Sneha was let in again.
        admit(1, "Anjali Menon", "Registration", "gate", "Kiran Varma", "2026-12-20T10:15:00+05:30"),
        admit(2, "Arun Nair", "Registration", "gate", "Neha Sharma", "2026-12-20T10:15:00+05:30"),
        admit(3, "Joel Mathew", "Help desk", "walkup", "Rahul Pillai", "2026-12-20T10:14:00+05:30"),
        admit(4, "Arjun Pillai", "Registration", "gate", "Kiran Varma", "2026-12-20T10:14:00+05:30"),
        { ...admit(5, "Sneha Thomas", "Registration", "gate", "Kiran Varma", "2026-12-20T10:13:00+05:30"), again: true },
      ],
  // The frame draws the whole log (5 rows, no "latest N of M" line).
  total: closed ? 288 : 5,
  page: 1,
  page_size: closed ? 1 : 20,
  facets: {
    total: closed ? 288 : 212,
    doors: [],
    methods: closed ? [{ via: "gate", count: 280 }, { via: "desk", count: 8 }] : [{ via: "gate", count: 204 }, { via: "walkup", count: 4 }, { via: "desk", count: 4 }],
    staff: closed ? [{ id: 901, name: "Kiran Varma", count: 256 }, { id: 903, name: "Rahul Pillai", count: 18 }, { id: 902, name: "Neha Sharma", count: 7 }] : [{ id: 901, name: "Kiran Varma", count: 156 }, { id: 902, name: "Neha Sharma", count: 41 }, { id: 903, name: "Rahul Pillai", count: 7 }],
    first_at: null,
    last_at: null,
  },
});

/** Event day › Devices (F18): kiosks and print stations. */
const device = (id: string, name: string, role: "kiosk" | "printer", door: string, online: boolean, seenMin: number | null) => ({
  id, event_id: 202, name, door_id: null, door_label: door, token_prefix: "kx9", expires_at: at(10 * H), last_seen_at: seenMin === null ? null : at(-seenMin * 60_000),
  revoked_at: null, online, active: true, created_at: ago(30), role,
});
export const DEVICES = {
  plan: [device("k1", "Registration desk 1", "printer", "Registration", false, 600), device("k2", "Registration desk 2", "printer", "Registration", false, null), device("k3", "Foyer kiosk", "kiosk", "Registration", false, 620)],
  live: [device("k1", "Registration desk 1", "printer", "Registration", true, 0), device("k2", "Registration desk 2", "printer", "Registration", false, 34), device("k3", "Foyer kiosk", "kiosk", "Registration", true, 0)],
  after: [device("k3", "Foyer kiosk", "kiosk", "Registration", false, 900), device("k1", "Registration desk 1", "printer", "Registration", false, 900)],
};

/** Event day › ID cards (F11). */
export const cardSummary = (live: boolean) => ({
  registered: 268, printed: live ? 188 : 24, design_version: 3, jobs: live ? 170 : 2,
  by_role: [{ role: "speaker", registered: 12, printed: 12 }, { role: "volunteer", registered: 12, printed: 12 }, { role: "attendee", registered: 244, printed: live ? 164 : 0 }],
  settings: { reprint_policy: "organiser", auto_print_badges: true, preprinted_carries: ["logo", "role_band"] },
  preprinted_layers: [{ key: "logo", label: "Club logo", note: "" }, { key: "role_band", label: "Role band", note: "" }, { key: "background", label: "Background", note: "" }],
  reprint_policies: [{ key: "anyone", label: "Anyone at the door", note: "Any volunteer can print a second card." }, { key: "organiser", label: "Organisers only", note: "Only organisers can print a second card; volunteers are told to ask one." }, { key: "never", label: "Never", note: "One card each, no second card." }],
});
const printer = (id: string, name: string, online: boolean, seenMin: number | null) => ({ id, name, door_label: "Registration", door: { id: "d1", name: "Registration" }, online, last_seen_at: seenMin === null ? null : at(-seenMin * 60_000), expires_at: at(8 * H) });
export const PRINTERS = { plan: [printer("k1", "Registration desk 1", false, 600), printer("k2", "Registration desk 2", false, null)], live: [printer("k1", "Registration desk 1", true, 0), printer("k2", "Registration desk 2", false, 34)] };
const preq = (i: number, name: string, status: string, source: string, min: number, station = "k1") => ({
  id: `p${i}`, registration_id: `r${i}`, name, ticket_code: null, source, status, attempts: 1, printer: null, error: status === "failed" ? "Out of cards" : null,
  created_at: at(-min * 60_000), printed_at: status === "printed" ? at(-min * 60_000 + 20_000) : null, position: status === "queued" ? i : null, door: { id: "d1", name: "Registration" },
  station: { id: station, name: station === "k1" ? "Registration desk 1" : "Registration desk 2" },
});
export const printQueue = { items: [preq(1, "Divya K.", "queued", "door", 1), preq(2, "Joel M.", "printing", "door", 1), preq(3, "Kiran V.", "printed", "dashboard", 2), preq(4, "Meera T.", "printed", "door", 3), preq(5, "Neha S.", "failed", "dashboard", 4, "k2"), preq(6, "Fathima R.", "printed", "kiosk", 5)], printers_online: 1 };
const job = (i: number, guest: string | null, source: string, cards: number, hAgo: number, overrode = false, error: string | null = null) => ({ id: `j${i}`, source, door: source === "batch" ? null : "Registration", cards, guest, design_version: 3, overrode, error, created_at: ago(hAgo) });
export const printJobs = [
  job(1, "Kiran V.", "manual", 1, 16 * 24 - 4, true), job(2, "Rahul P.", "manual", 1, 16 * 24 - 3.5, true), job(3, "Kiran V.", "manual", 1, 16 * 24 - 2, true),
  job(4, "Meera T.", "checkin", 1, 16 * 24 - 2), job(5, "Fathima R.", "kiosk", 1, 16 * 24 - 2), job(6, "Kiran V.", "checkin", 1, 16 * 24 - 2.1), job(7, "Divya K.", "checkin", 1, 16 * 24 - 2.2, false, "Out of cards"),
  job(8, null, "batch", 24, 19 * 24),
];

/* ── Live room (F6) ───────────────────────────────────────────────────── */

const quizQ = (i: number, prompt: string, kind: string) => ({ id: `qq${i}`, prompt, options: [{ key: "a", label: "A" }, { key: "b", label: "B" }], correct_key: "a", seconds: 20, sort_order: i, kind });
/** The round, the rounds list, Q&A, polls, survey and the host's board, by phase. */
export function liveRoom(phase: "plan" | "live" | "after") {
  const live = phase === "live";
  const after = phase === "after";
  const questions = [quizQ(1, "Which company first released the Gemini model family?", "single"), quizQ(2, "Pick every open-weights model on this list", "multi"), quizQ(3, "Flutter compiles to native ARM code", "true_false"), quizQ(4, "Put these Android versions in release order", "order"), quizQ(5, "Name the Firebase product for feature flags", "type")];
  const quiz = { id: "r1", title: "Opening quiz", status: after ? "ended" : "draft", join_code: "4821", current_index: 0, players: after ? 312 : 0, questions, sort_order: 0 };
  const rounds = [
    { id: "r1", title: "Opening quiz", status: after ? "ended" : "draft", sort_order: 0, questions: 5, players: after ? 312 : 0 },
    ...(after ? [] : [{ id: "r2", title: "Closing lightning round", status: "draft", sort_order: 1, questions: 6, players: 0 }]),
  ];
  const at = new Date(Date.now() - 600_000).toISOString();
  const q = (id: string, text: string, status: string, votes: number, author: string | null = null) => ({ id, text, author_name: author, status, pinned: false, votes, created_at: at });
  const qa = {
    approve_first: true,
    to_review: live ? [q("a1", "Will the slides be shared after the keynote?", "pending", 14, "Anjali S."), q("a2", "How do we get access to the Gemini API credits?", "pending", 9), q("a3", "Is there a recording for people who couldn't come?", "pending", 3, "Varun M.")] : [],
    board: live || after ? [q("b1", "What's the roadmap for on-device models?", "approved", 41), q("b2", "Can we use Firebase Studio for production apps?", "approved", 22), q("b3", "Best way to evaluate prompts at scale?", "approved", 11)] : [],
    answered: after ? [q("c1", "When is the next DevFest?", "answered", 30), q("c2", "Where are the workshop repos?", "answered", 18), q("c3", "Is lunch vegetarian?", "answered", 7)] : live ? [q("c1", "When is the next DevFest?", "answered", 30)] : [],
    rejected: after ? 4 : 0,
  };
  const choices = (rows: [string, number][]) => {
    const total = rows.reduce((t, [, c]) => t + c, 0);
    return rows.map(([label, count]) => ({ label, count, pct: total ? (count / total) * 100 : 0 }));
  };
  const polls = [
    { id: "p1", kind: "choice", prompt: "Which track are you most excited about?", options: ["AI & ML", "Mobile", "Cloud", "Web"], status: after ? "closed" : live ? "live" : "draft", sort_order: 0, results: { responses: after ? 486 : live ? 214 : 0, choices: choices(after ? [["AI & ML", 238], ["Mobile", 121], ["Cloud", 83], ["Web", 44]] : live ? [["AI & ML", 101], ["Mobile", 58], ["Cloud", 33], ["Web", 22]] : [["AI & ML", 0], ["Mobile", 0], ["Cloud", 0], ["Web", 0]]) } },
    { id: "p2", kind: "words", prompt: "One word for today", options: [], status: after ? "closed" : "draft", sort_order: 1, results: { responses: after ? 291 : 0, words: after ? [{ word: "inspiring", count: 44 }, { word: "fun", count: 31 }, { word: "crowded", count: 12 }] : [] } },
    { id: "p3", kind: "rating", prompt: "How was the keynote?", options: [], status: "draft", sort_order: 2, results: { responses: 0 } },
  ];
  const feedback = { auto_send: true, delay_minutes: 60, questions: [{ key: "overall", kind: "rating", label: "Overall" }, { key: "nps", kind: "nps", label: "Recommend" }], sent_count: after ? 612 : 0, results: { responses: 0, invited: 0, nps: null, averages: [], texts: [] }, checked_in: after ? 651 : 0 };
  const names = ["Arjun N.", "Sneha P.", "Rohit K.", "Aisha M.", "Nikhil R.", "Gayathri S.", "Farhan A.", "Lekha J."];
  const host = { status: after ? "ended" : "draft", title: "Opening quiz", players: after ? 312 : 0, current_index: 0, total: 5, leaderboard: after ? names.map((name, i) => ({ rank: i + 1, name, score: 4850 - i * 380 - (i % 3) * 45 })) : [] };
  const winners = after ? names.map((name, i) => ({ rank: i + 1, name, score: 4850 - i * 380 - (i % 3) * 45, correct: i < 2 ? 5 : i < 5 ? 4 : 3, registration: i < 3 ? { id: `w${i}`, position: i + 1 } : null })) : [];
  return { quiz, rounds, qa, polls, feedback, host, winners };
}

/* ── Activities (F19) ─────────────────────────────────────────────────── */

/** The hackathon, quest and games on an event, by phase. */
export function activities(eventId: number, phase: "plan" | "live" | "after") {
  const at = (h: number, m = 0) => {
    const d = new Date();
    d.setHours(h, m, 0, 0);
    return d.toISOString();
  };
  const close = phase === "live" ? new Date(Date.now() + 72 * 60_000).toISOString() : at(17);
  const tracks = [
    { id: 1, name: "Agents", description: null, sponsor: null, prize: "₹25,000", sort_order: 0, teams: 18 },
    { id: 2, name: "Gemma on device", description: null, sponsor: null, prize: "₹15,000", sort_order: 1, teams: 12 },
    { id: 3, name: "AI for good", description: null, sponsor: null, prize: "₹10,000", sort_order: 2, teams: 11 },
  ];
  const req = [
    { key: "project_name", label: "Name", required: true },
    { key: "repo", label: "Repo", required: true },
    { key: "video", label: "Video", required: true },
    { key: "slides", label: "Slides", required: false },
    { key: "pitch", label: "Pitch", required: false },
  ];
  const T = (id: number, name: string, track: number, people: number, status: "nothing" | "in_progress" | "complete", fields: Record<string, string>, done: string | null, score: number | null, scored: number) => ({
    id, name, track_id: track, track: tracks[track - 1]!.name, stage: "entered" as const,
    members: Array.from({ length: people }, (_, i) => ({ registration_id: `${id}-${i}`, name: `Member ${i + 1}` })),
    open_spots: 4 - people,
    submission: { fields, status, missing: status === "in_progress" ? req.filter((r) => r.required && !fields[r.key]).map((r) => r.label) : [], completed_at: done, updated_at: done },
    score, judges_scored: scored, created_at: at(9),
  });
  const after = phase === "after";
  const full = (p: string, pitch: string) => ({ project_name: p, repo: `https://github.com/example/${p.toLowerCase()}`, video: "https://youtu.be/x", slides: "https://slides", pitch });
  const teams = [
    T(1, "Byte Bandits", 1, 4, after ? "complete" : "in_progress", after ? full("ReceiptAgent", "files expenses from a photo") : { repo: "https://github.com/x" }, after ? at(16, 52) : null, after ? 81.5 : 81.3, 3),
    T(2, "Null Pointers", 3, 3, "nothing", {}, null, null, 0),
    T(3, "Prompt Pirates", 2, 2, "complete", full("PocketTutor", "a Gemma tutor that works offline"), at(16, 41), 86.5, 4),
    T(4, "Team Kappa", 1, 4, after ? "complete" : "in_progress", after ? full("StandupBot", "runs your team stand-up") : { repo: "https://github.com/y", video: "" }, after ? at(16, 38) : null, after ? 82 : 81.3, 3),
    T(5, "Lambda Lions", 3, 3, "complete", full("FloodWatch", "flood alerts in Malayalam"), at(16, 20), 84, 4),
    T(6, "Graph Goblins", 1, 3, "complete", full("GraphRAG", "answers from your notes"), at(16, 5), 78, 2),
  ];
  const board = [
    [3, 1, 86.5, 4], [5, 2, 84, 4], [4, 3, 81.3, 3], [1, 3, 81.3, 3], [6, 5, 78, 2],
  ].map(([id, rank, score, scored]) => { const t = teams.find((x) => x.id === id)!; return { rank, team_id: id, name: t.name, track: t.track, stage: "entered", score: phase === "plan" ? null : score, judges_scored: phase === "plan" ? 0 : scored, judges_total: 4 }; });
  const competition = {
    event_id: eventId,
    settings: { enabled: true, team_min: 2, team_max: 4, teams_locked: phase !== "plan", submissions_close_at: close, submissions_closed_at: after ? at(17) : null, submissions_open: phase === "live", requirements: req, rubric: [{ key: "impact", label: "Impact", weight: 30 }, { key: "gemini", label: "Use of Gemini", weight: 30 }, { key: "execution", label: "Execution", weight: 25 }, { key: "demo", label: "Demo", weight: 15 }], leaderboard_public: false, shortlist_size: 10, final_size: 5, slot_minutes: 15, score_method: "mean" },
    figures: { teams: phase === "plan" ? 41 : 41, people: 132, seekers: phase === "plan" ? 23 : 4, submitted: phase === "plan" ? 0 : 28, judges: 4, scored_pairs: phase === "plan" ? 0 : 80 },
    tracks,
    teams: phase === "plan" ? teams.map((t) => ({ ...t, submission: { fields: {}, status: "nothing", missing: [], completed_at: null, updated_at: null }, score: null, judges_scored: 0 })) : teams,
    seekers: [],
    judges: [
      { id: 1, name: "Dr. Lakshmi N.", email: null, sort_order: 0, scored: phase === "plan" ? 0 : 28 },
      { id: 2, name: "Imran K.", email: null, sort_order: 1, scored: phase === "plan" ? 0 : 26 },
      { id: 3, name: "Priya R.", email: null, sort_order: 2, scored: phase === "plan" ? 0 : 21 },
      { id: 4, name: "Sara J.", email: null, sort_order: 3, scored: phase === "plan" ? 0 : 5 },
    ],
    scores: [],
    board,
    rounds: { entered: [], shortlisted: [], finalists: [] },
    mentors: [{ id: 1, name: "Anand", topic: "Gemini API", sort_order: 0, slots: Array.from({ length: 8 }, (_, i) => ({ id: i + 1, starts_at: at(13, i * 15), minutes: 15, team_id: i < 5 ? i + 1 : null, team: null })) }],
    generated_at: new Date().toISOString(),
  };
  const quest = {
    enabled: true, title: "Booth quest", intro: "", mode: "checkmarks", starts_at: null, ends_at: null, leaderboard: false,
    tasks: Array.from({ length: 5 }, (_, i) => ({ id: `t${i}`, kind: "scan_station", title: `Booth ${i + 1}`, points: 1, sort_order: i, done_count: 0 })),
    milestones: [{ id: "m1", title: "All five", threshold: 5, sort_order: 0, rewards: [{ id: "rw1", merch_item_id: "s1", name: "Swag pack", stock: { total: 100, reserved: 0, collected: 0, free: 100 }, claims: {} }] }],
    stations: Array.from({ length: 7 }, (_, i) => ({ id: `d${i}`, name: `Partner booth ${i + 1}`, purpose: "quest", active: true, link: phase === "plan" && i >= 5 ? null : { prefix: "abc", can_walkup: false, expires_at: null, expired: false }, visits: 0 })),
    swag_items: [],
  };
  const questDash = { enabled: true, participants: 146, checked_in: 212, tasks: [], milestones: [{ id: "m1", title: "All five", threshold: 5, unlocked: after ? 62 : 62 }], rewards: [{ id: "rw1", name: "Swag pack", reserved: 4, needs_size: 0, waitlisted: 0, sold_out: 0, collected: 58, stock: { total: 100, reserved: 4, collected: 58, free: 38 } }], stations: [], recent: [] };
  const games = { cards_on: false, hunt_on: false };
  return { competition, quest, questDash, games };
}

/* ── Swag & merch (F14) ───────────────────────────────────────────────── */

/** Door swag (merch items) and the club's store items at an event, by phase. */
export function swag(eventId: number, phase: "plan" | "live" | "after") {
  const k = phase === "plan" ? 0 : phase === "live" ? 1 : 1.7;
  const sizes: [string, number, number][] = [["S", 32, 18], ["M", 91, 82], ["L", 83, 29], ["XL", 46, 14], ["XXL", 16, 5]];
  const tee = {
    id: "m1", event_id: eventId, name: "Hackathon T-shirt", photo_key: null, photo_url: null, stock: null,
    collected: 0, total: 268, eligibility_field: null, eligibility_value: null, variant_field: "tshirt_size",
    variants: sizes.map(([label, stock, used], i) => ({ id: `v${i}`, label, stock, collected: Math.min(stock, Math.round(used * k)), reserved: 0 })),
    sponsor: null, handout_rule: "door", manual_handed_out: 0, handed_out: Math.round(148 * k), reserved: 0,
  };
  const stickers = { id: "m2", event_id: eventId, name: "Sticker pack", photo_key: null, photo_url: null, stock: 300, collected: 0, total: 300, eligibility_field: null, eligibility_value: null, variant_field: null, variants: [], sponsor: null, handout_rule: "door", manual_handed_out: 0, handed_out: Math.round(164 * k), reserved: 0 };
  const item = (id: string, name: string, price: number, sold: number, left: number, free: string[], available: string[] | null, variants: { label: string; stock: number; sold: number }[] = [], earned = 0) => ({
    id, event_id: eventId, name, description: null, photo_key: null, photo_url: null, price, stock: variants.length ? null : sold + left,
    sold, held: 0, total: sold + left, left, earned, available_roles: available, free_roles: free, on_sale: true, sort_order: 0,
    variants: variants.map((v, i) => ({ id: `${id}v${i}`, label: v.label, stock: v.stock, sold: v.sold, held: 0, left: v.stock - v.sold })),
  });
  const hoodie = item("s1", "Club hoodie", 699, 42, 58, [], null, [{ label: "M", stock: 40, sold: 18 }, { label: "L", stock: 40, sold: 16 }, { label: "XL", stock: 20, sold: 8 }], 29358);
  const kit = item("s2", "Speaker kit", 0, phase === "plan" ? 0 : phase === "live" ? 5 : 6, phase === "plan" ? 20 : phase === "live" ? 15 : 14, ["speaker"], ["speaker"]);
  const summary = {
    enabled: true, items_total: 2, items_on_sale: 2, sold_out: 0, units_sold: 48, orders_paid: 42, revenue: 29358, ticket_revenue: 0,
    to_hand_over: phase === "plan" ? 42 : phase === "live" ? 11 : 4, oversold: 0,
    sizes: phase === "plan" ? [{ label: "M", sold: 18 }, { label: "L", sold: 16 }, { label: "XL", sold: 8 }] : [], sizes_item: phase === "plan" ? "Club hoodie" : null, latest_orders: [],
  };
  return { merch: [tee, stickers], store: [hoodie, kit], summary };
}

/* ── Closeout (F9, F21, F20) ──────────────────────────────────────────── */

/** Closeout reads for an event: "live" (before close), "after" (checklist half done) or "done" (all done). */
export function closeout(eventId: number, phase: "plan" | "live" | "after" | "done") {
  const day = 86_400_000;
  const ends = phase === "plan" ? new Date(Date.now() + 6 * day) : phase === "live" ? new Date(Date.now() + 25 * 60_000) : new Date(Date.now() - 3 * day);
  const starts = new Date(ends.getTime() - 9 * 3_600_000);
  const done = phase === "done";
  const settings = {
    status: phase === "plan" ? "published" : phase === "live" ? "live" : "closed", status_clock: true, retention_mode: "delete", retention_hours: 720,
    report_recipients: [], keep_contacts: phase !== "after", starts_at: starts.toISOString(), ends_at: ends.toISOString(),
    statuses: [{ key: "live", label: "Live", note: "" }, { key: "closed", label: "Closed", note: "" }],
  };
  const figures = {
    event_name: "Build with AI: Gemini Hackathon", org_name: "GDG Trivandrum", venue: "Technopark Phase 3", starts_at: starts.toISOString(), ends_at: ends.toISOString(),
    registered: 389, checked_in: 288, turnout_pct: 74, no_shows: 101,
    by_role: [{ role: "attendee", label: "General", registered: 290, checked_in: 205 }, { role: "student", label: "Student", registered: 64, checked_in: 53 }, { role: "speaker", label: "Speakers & team", registered: 35, checked_in: 30 }],
    by_via: [], walk_ins: 38, with_phone: 250, merch: [{ name: "Hackathon T-shirt", collected: 254, total: 288 }],
    messages: [], certificates_issued: done ? 288 : 0, cards_printed: 280, rating_avg: 4.6, rating_count: 121, requests: null,
  };
  const reports = done || phase === "after" ? (done ? [{ id: "r1", filename: "report.pdf", figures: {}, generated_at: new Date(Date.now() - day).toISOString(), generated_by_name: "Rahul P.", delivered_to: ["a@example.com", "b@example.com"] }] : []) : [];
  const retention = {
    event_id: eventId, mode: "delete", state: done ? "deleted" : "pending", run_at: new Date(ends.getTime() + 30 * day).toISOString(), attempts: done ? 1 : 0, last_error: null, refusal: null, refused_at: null, completed_at: done ? ends.toISOString() : null,
    deleted: done ? { walkups: 38, phones: 250, answers: 1167, deliveries: 1530, message_deliveries: 2015, self_check_in_sessions: 0, contacts_archived: 389 } : null, recipients: [], preview: { walkups: 38, phones: 250, answers: 1167, deliveries: 1530, message_deliveries: 2015, self_check_in_sessions: 0, contacts_archived: 212 }, keeps_contacts: phase !== "after", contacts_kept: done ? 389 : 0, ended: phase !== "live", ends_at: ends.toISOString(),
  };
  const finance = {
    scope: "event", period: { start: starts.toISOString(), end: ends.toISOString() },
    figures: done
      ? { events: null, regs: 389, paying: 256, gross: 98986, tickets: 69628, merch: 29358, other_income: 0, other_income_count: 0, refunds: 1598, refund_count: 2, online: 95386, online_count: 244, cash: 3600, cash_count: 12, expenses: 50000, expense_count: 3, net: 47388, margin: 48, outstanding: 0, outstanding_count: 0, expected_from_holds: null, avg_ticket: 272, cost_per_head: 174 }
      : { events: null, regs: 389, paying: 42, gross: 29358, tickets: 0, merch: 29358, other_income: 0, other_income_count: 0, refunds: 0, refund_count: 0, online: 29358, online_count: 42, cash: 0, cash_count: 0, expenses: 0, expense_count: 0, net: 29358, margin: null, outstanding: phase === "after" ? 1198 : 0, outstanding_count: phase === "after" ? 2 : 0, expected_from_holds: null, avg_ticket: null, cost_per_head: null },
    deltas: { gross: null, tickets: null, refunds: null, expenses: null, net: null }, by_month: [], by_type: [], by_event: [], income_by_category: [{ category: "merch", amount: 29358, count: 42 }], expenses: done ? [["venue", "Technopark hall, one day", 30000, "Booked through the park office"], ["food", "Lunch and snacks", 15000, null], ["prizes", "Trophies and medals", 5000, null]].map(([category, title, amount, note], i) => ({ id: `x${i}`, event_id: eventId, event_name: null, kind: "expense", title, category, amount, incurred_on: ends.toISOString().slice(0, 10), note, created_at: ends.toISOString() })) : [], by_category: done ? [{ category: "venue", amount: 30000, count: 1 }, { category: "food", amount: 15000, count: 1 }, { category: "prizes", amount: 5000, count: 1 }] : [], categories: ["venue", "food", "prizes", "other"], generated_at: new Date().toISOString(),
  };
  const certs = { issued: done ? 287 : 0, revoked: done ? 1 : 0, attended: phase === "plan" ? 0 : 288, registrations: 389, outdated: 0, other_design: 0, design_version: 2, channels: [{ channel: "email", sent: done ? 287 : 0, failed: done ? 6 : 0, skipped: 0, pending: 0, unsent: 0 }, { channel: "whatsapp", sent: done ? 250 : 0, failed: done ? 3 : 0, skipped: 0, pending: 0, unsent: 0 }] };
  const issuePreview = { eligible: 288, already_issued: done ? 288 : 0, to_issue: done ? 0 : 288, outdated: 0 };
  const dl = (channel: string, outcome: string | null, status = "sent", reason: string | null = null) => ({ channel, status, outcome, reason, attempts: 1, sent_at: ends.toISOString() });
  const people: [string, string, string, ReturnType<typeof dl>[], ("issued" | "revoked")?][] = [
    ["Meera T.", "attendee", "General", [dl("email", "delivered"), dl("whatsapp", "read")]],
    ["Arjun N.", "attendee", "General", [dl("email", "delivered"), dl("whatsapp", "delivered")]],
    ["Fathima R.", "student", "App Track", [dl("email", "bounced")]],
    ["Kiran V.", "attendee", "General", [dl("email", "delivered"), dl("whatsapp", "read")]],
    ["Neha S.", "speaker", "Business Track", [dl("email", "delivered"), dl("whatsapp", null, "failed", "WhatsApp says this number cannot receive messages")]],
    ["Rahul P.", "attendee", "General", [], "revoked"],
    ["Divya K.", "student", "App Track", [dl("email", "delivered"), dl("whatsapp", "delivered")]],
  ];
  const certList = { items: people.map(([name, role, ticket_type, deliveries, status = "issued"], i) => ({ registration_id: `c${i}`, ticket_id: `t${i}`, number: `GH-${String(i + 1).padStart(4, "0")}`, name, email: null, role, ticket_type, status, issued_at: ends.toISOString(), revoked_at: status === "revoked" ? ends.toISOString() : null, design_version: 2, deliveries })), total: 288, page: 1, page_size: 25 };
  const channels = { ticket: "both", reminder: "both", certificate: "both", whatsapp_available: true, whatsapp_note: null };
  const results = { event_id: eventId, has_competition: true, tracks: [], winners: done || phase === "after" ? [1, 2, 3].map((p) => ({ registration_id: `w${p}`, ticket_id: null, full_name: ["Meera T.", "Arjun N.", "Fathima R."][p - 1], email: null, position: p, team_id: p, team_name: ["Prompt Pirates", "Lambda Lions", "Team Kappa"][p - 1], track_id: null, track_name: null })) : [] };
  const quotes: [number, string, string][] = [[5, "Best-run hackathon in Trivandrum this year — judging felt fair and fast.", "Anjali S."], [5, "The booth quest got me talking to people I’d never have met.", "Varun M."], [3, "Room B needs more power sockets.", "Kiran V."]];
  const reviews = { pages: [{ items: quotes.map(([rating, review, full_name], i) => ({ id: `rv${i}`, rating, review, created_at: new Date().toISOString(), user: null, name: full_name, name_shown: true })), limit: 20, offset: 0, total: 121 }], pageParams: [0] };
  const feedbackSent = { auto_send: true, delay_minutes: 60, questions: [{ key: "overall", kind: "rating", label: "Overall" }, { key: "talks", kind: "rating", label: "The talks" }, { key: "venue", kind: "rating", label: "Venue & food" }, { key: "nps", kind: "nps", label: "Would you recommend it?" }, { key: "words", kind: "text", label: "Anything else?" }], sent_at: new Date(ends.getTime() + 3_600_000).toISOString(), sent_count: 288, results: { responses: 121, invited: 288, nps: { score: 57, promoters: 80, passives: 30, detractors: 11, count: 121 }, averages: [{ key: "overall", label: "Overall", average: 4.5, count: 96 }, { key: "talks", label: "The talks", average: 4.6, count: 94 }, { key: "venue", label: "Venue & food", average: 3.8, count: 90 }], texts: ["The Flutter workshop alone was worth it — please run it again.", "Lunch queue took 40 minutes. Two counters next time?", "Loved meeting the speakers at the hallway track."], choices: FIGMA_CHOICES, quotes: figmaQuotes() }, previous: { event_id: 99, event_name: "DevFest 2025", responses: 104, invited: 260, nps: { score: 41, promoters: 60, passives: 30, detractors: 14, count: 104 }, averages: [], texts: [] }, checked_in: 288 };
  return { settings, figures, reports, retention, finance, certs, issuePreview, certList, channels, results, reviews, feedbackSent };
}

/* ── Club › People (F33) ──────────────────────────────────────────────── */

const ppl = (name: string, org: string | null, followed: string, attended: number, source: string | null, id: number) => ({
  user: { id, full_name: name, username: name.split(" ")[0]!.toLowerCase(), avatar: null },
  org,
  interests: [],
  followed_at: followed,
  source,
  registrations: attended + 1,
  attended,
  last_registered_at: null,
  upcoming: 0,
  segments: [],
});
export const followersList = {
  items: [
    ppl("Sana Joseph", "CET Trivandrum", "2026-12-04T10:00:00Z", 0, "instagram", 501),
    ppl("Joel Mathew", null, "2026-12-01T10:00:00Z", 1, "whatsapp", 502),
    ppl("Anjali Menon", "UST", "2025-10-12T10:00:00Z", 4, "poster", 503),
    ppl("Arun Nair", "Technopark", "2025-03-03T10:00:00Z", 3, "event", 504),
    ppl("Meera Iyer", null, "2025-01-19T10:00:00Z", 6, "website", 505),
  ],
  total: 1240,
  limit: 25,
  offset: 0,
  counts: {},
};
export const followersInsights = {
  total: 1240, new: 86, new_delta: 12, came: 757, regulars: 418, registered_ahead: 120, quiet: 210, next_event: null,
  growth: [], by_org: [], interests: [],
  sources: [{ name: "poster", count: 384 }, { name: "event", count: 300 }, { name: "instagram", count: 210 }],
  segments: {}, generated_at: "2026-12-07T10:00:00Z",
};
const spk = (id: number, name: string, headline: string, talks: number, last: string, date: string, contact: boolean) => ({
  profile_id: id, slug: null, name, headline, photo: null, bio: null, links: {}, city: null, status: null, claimed: true,
  talks_count: talks, last_talk: { event_id: 101, event_name: last, date },
  contact: contact ? { email: "speaker@example.com", phone: null, notes: null, consent_at: "2026-11-01T10:00:00Z", consent_by: "Rahul P" } : null,
});
export const clubSpeakers = {
  items: [
    spk(31, "Dr. Lakshmi N.", "AI researcher", 3, "Gemini Hackathon", "2026-11-21", true),
    spk(32, "Rohan P.", "Android developer", 2, "Gemini Hackathon", "2026-11-21", true),
    spk(33, "Sara Jacob", "ML engineer, Tidewater Analytics", 1, "Gemini Hackathon", "2026-11-21", true),
    spk(34, "Anjali M.", "Cloud architect", 2, "Serverless Saturday", "2026-09-14", false),
  ],
  total: 38,
};
export const speakerDetail = {
  ...spk(34, "Anjali M.", "Cloud architect", 2, "Serverless Saturday", "2026-09-14", false),
  own: true,
  talks: [
    { event_id: 90, event_name: "Serverless Saturday", date: "2026-09-14", talk_title: "Cloud Run for side projects", status: null, sessions: [] },
    { event_id: 80, event_name: "DevJam", date: "2026-03-02", talk_title: "Kubernetes without tears", status: null, sessions: [] },
  ],
};
const kept = (id: string, name: string, attended: boolean) => ({ id, name, email: `${name.split(" ")[0]!.toLowerCase()}@example.com`, phone: null, role: "attendee", attended, event_id: 101, event_name: "Build with AI: Gemini Hackathon", event_ended_at: "2026-11-21T14:30:00Z", archived_at: "2026-12-21T14:30:00Z" });
export const contactsPage = {
  items: [kept("c1", "Meera Iyer", true), kept("c2", "Joel Mathew", true), kept("c3", "Fathima K.", false)],
  total: 389,
  page: 1,
  page_size: 25,
  groups: [{ event_id: 101, event_name: "Build with AI: Gemini Hackathon", event_ended_at: "2026-11-21T14:30:00Z", archived_at: "2026-12-21T14:30:00Z", contacts: 389 }],
};

/* ── Events: season strip and what's waiting on you (F42.1) ─────────── */

/** IST wall-clock time `days` from today: the frame's dates move with the frozen clock. */
function istAt(days: number, hh: number, mm: number): string {
  const today = new Date(Date.now()).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const base = new Date(`${today}T${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:00+05:30`).getTime();
  return new Date(base + days * 86_400_000).toISOString();
}

const seasonRow = (o: object) => ({ ...geminiRow, has_prize: false, requires_approval: false, requests_pending: null, requests_total: null, cohosts: [], viewer_role: "host", attended_count: 0, checked_in: 0, collected: 0, outstanding: 0, door_open: false, registration_open: true, ...o });

export const seasonRows = () => [
  seasonRow({ id: 211, name: "DevJam Kochi", event_datetime: istAt(0, 10, 0), ends_at: istAt(0, 17, 0), status: "live", door_open: true, location_name: "Infopark Kochi", category: { id: 4, name: "Meetup" }, page_views: 1104, registration_count: 96, checked_in: 41, club: { id: 7, name: "Tinkerhub CET", slug: "tinkerhub-cet", logo: null }, viewer_role: "cohost" }),
  seasonRow({ id: 202, name: "Build with AI: Gemini Hackathon", event_datetime: istAt(13, 9, 30), ends_at: istAt(13, 18, 0), status: "published", location_name: "DevSpace, Technopark", has_fee: true, reg_fee: 299, category: { id: 3, name: "Hackathon" }, page_views: 4212, registration_count: 268, max_participants: 333, collected: 80132 }),
  seasonRow({ id: 205, name: "Flutter Forward Kochi", event_datetime: istAt(34, 10, 0), ends_at: istAt(34, 17, 0), status: "draft", location_name: null, category: { id: 1, name: "Workshop" }, page_views: 0, registration_count: 0, registration_open: false }),
  seasonRow({ id: 212, name: "Cloud Next Extended", event_datetime: istAt(69, 9, 0), ends_at: istAt(69, 17, 0), status: "published", location_name: "CET Trivandrum", has_fee: true, reg_fee: 149, category: { id: 5, name: "Conference" }, page_views: 812, registration_count: 248, collected: 36952, cohosts: [{ club_id: 8, name: "IEEE CET", slug: "ieee-cet", logo: null }] }),
];

export const seasonFigures = () => ({
  upcoming: 4,
  next_event: { id: 202, name: "Build with AI: Gemini Hackathon", starts_at: istAt(13, 9, 30) },
  registered: 612,
  capacity: 940,
  collected: 234000,
  outstanding: 12000,
  attention: {
    doors_open: [{ id: 211, name: "DevJam Kochi", at: istAt(0, 10, 0), checked_in: 41, registered: 96, door: "Gate 2" }],
    requests_pending: [{ id: 202, name: "Build with AI: Gemini Hackathon", count: 23 }],
    closing_soon: [{ id: 202, name: "Gemini Hackathon", at: istAt(5, 23, 59), registered: 268, places: 333 }],
    unmarked: [],
    stale_drafts: [{ id: 205, name: "Flutter Forward Kochi", at: istAt(34, 10, 0), missing: ["price", "venue"] }],
  },
  past: 9,
  drafts: 1,
  cohosted_upcoming: 1,
  generated_at: new Date(Date.now()).toISOString(),
});

/** O18 (F9.5): Figma's multi-choice results, as counts of 100 who answered each. */
const FIGMA_CHOICES = [
  { key: "best", label: "Best parts", multiple: true, max: 2, answered: 100, options: [{ option: "Hands-on workshops", count: 62 }, { option: "Speakers", count: 48 }, { option: "Food", count: 31 }, { option: "Meeting people", count: 29 }] },
  { key: "fix", label: "What to fix", multiple: true, max: 2, answered: 100, options: [{ option: "Wi-Fi", count: 41 }, { option: "Room A was full", count: 27 }, { option: "Queue at the door", count: 18 }, { option: "Too long", count: 7 }] },
];

/** O18 (F9.5): Figma's three quotes first, 58 in all, 4 chosen for the club page; names only where shared (BATCH8 item 5). */
function figmaQuotes() {
  const top = [
    ["The Gemma workshop was the best hour of the day — I shipped something by lunch.", "M.T.", { id: "s1", title: "App Track" }],
    ["Please fix the Wi-Fi next time, we lost half the hack time.", "A.N.", null],
    ["Loved meeting people from other colleges.", "F.R.", null],
  ] as const;
  return Array.from({ length: 58 }, (_, i) => {
    const t = top[i];
    return { response_id: `q${i}`, key: "words", text: t ? t[0] : `Comment ${i + 1}`, name: t ? t[1] : null, name_shown: Boolean(t), session: t ? t[2] : null, submitted_at: null, show_on_club_page: i < 4 };
  });
}

/** O24: Figma's caption numbers per preview, independent of the chart data above. */
const F3_MENU = { "Guest list": 182, "Review queue": 41 };
export const FIGMA_FIGURES: Record<string, PreviewFigures> = {
  // O27/O29: F3.1–F3.4 draw the sidebar at Guest list 182 · Review queue 41 whatever the page says.
  review: { menu: F3_MENU },
  "review-one": { menu: F3_MENU, oneOf: [12, 41] },
  "review-decided": { menu: F3_MENU },
  "review-closed": { menu: F3_MENU },
  "feedback-results": { answeredPct: 46, surveyClosed: "23 Dec" },
  "event-draft": { stepsDone: 4 },
  "event-published": { week: 23, today: 25, pace: 210 },
  "event-test": { week: 23, today: 25, pace: 210 },
};

/* ── F1.4: the closed overview's own closeout state ───────────────────── */

/** F1.4: one test scan the night before (21:02), left out of the figures. */
export const F14_SUMMARY = { test_scans: { count: 1, first_at: new Date(dayStart - 11 * H - 28 * 60_000).toISOString(), at: new Date(dayStart - 11 * H - 28 * 60_000).toISOString() } };

/**
 * F1.4 (Figma 215:4208): a free event with nothing logged, the report made but not sent and no
 * note yet (backend ask `note`), guest data not chosen (backend ask `chosen`), and 24 survey
 * replies whose written answers group as Schedule, Coordination, Queues (batch 13 themes).
 */
export function f14Closeout(co: ReturnType<typeof closeout>) {
  const ends = co.settings.ends_at;
  const free = { ...co.finance.figures, regs: 389, paying: 0, gross: 0, tickets: 0, merch: 0, online: 0, online_count: 0, outstanding: 0, outstanding_count: 0, expenses: 0, expense_count: 0, net: 0 };
  const said: [string, string][] = [
    ["Schedule", "Plan the schedule so it doesn’t get delayed — to start as well as to end."],
    ["Coordination", "Games in the main hall weren’t announced in the second hall — we missed them."],
    ["Queues", "Queue management can be improved."],
  ];
  const r = co.feedbackSent.results;
  return {
    finance: { ...co.finance, figures: free, income_by_category: [] },
    reports: [{ id: "r1", filename: "report.pdf", figures: {}, generated_at: ends, generated_by_name: "Rahul P.", delivered_to: [], note: null }],
    retention: { ...co.retention, chosen: false },
    feedbackSent: {
      ...co.feedbackSent,
      results: {
        ...r,
        responses: 24,
        nps: { ...r.nps, count: 24 },
        quotes: said.map(([theme, text], i) => ({ response_id: `t${i}`, key: "words", text, name: null, name_shown: false, session: null, submitted_at: null, show_on_club_page: false, theme })),
        themes: [{ key: "words", label: "Anything else?", themes: [{ label: "Praise", count: 9 }, { label: "Schedule", count: 6 }, { label: "Coordination", count: 4 }, { label: "Queues", count: 3 }, { label: "Other", count: 2 }] }],
      },
    },
  };
}

/** F9.2 (Figma 237:24935, 17:35 on the day): 288 in, the door on 4 devices. */
export const F92_SUMMARY = { checked_in: 288, door_phones: 4 };

/** D1 footer (GET /clubs/me/message-usage): this month's 6,518 emails and 785 WhatsApp, within the plan. */
export const homeMessageUsage = {
  period: "2026-12", period_label: "December 2026", plan_key: "club", plan_name: "Club", billing: "prepaid",
  channels: {
    email: { used: 6518, limit: 20000, extra: 0, blocked: 0, rate_paise: 0, extra_paise: 0, percent: 33, state: "ok", kinds: {}, warned: [] },
    whatsapp: { used: 785, limit: 2000, extra: 0, blocked: 0, rate_paise: 0, extra_paise: 0, percent: 39, state: "ok", kinds: {}, warned: [] },
  },
  estimated_extra_paise: 0,
};

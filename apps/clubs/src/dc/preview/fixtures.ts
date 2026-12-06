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

export const myClub = { id: 1, name: "GDG Cloud Trivandrum" };

export const previewUser = {
  id: 1,
  email: "club@example.com",
  full_name: "GDG Cloud Trivandrum",
  username: "gdgcloudtvm",
  user_type: "club",
};

/* ── Events (E1 / E2) ───────────────────────────────────────────────── */

const geminiDate = (() => {
  const d = new Date(Date.now() - 16 * 86_400_000);
  d.setUTCHours(3, 30, 0, 0); // 9:00 am IST
  return d.toISOString();
})();

export const geminiRow = {
  id: 101,
  name: "Build with AI: Gemini Hackathon",
  slug: "build-with-ai-gemini-hackathon",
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

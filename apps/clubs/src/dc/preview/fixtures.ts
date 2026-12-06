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

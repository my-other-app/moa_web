/**
 * Every /dc-preview key (dev only). Kept out of the "use client" preview so the
 * server page can read the list: a client module's exports reach a server
 * component only as references.
 *
 * Page keys draw the real v2 page inside the shell at its own path; their
 * data comes from the browser's API calls, which the pixel capture
 * (e2e/tools/capture.mjs) answers from e2e/fixtures/<key>.json.
 */
export const DEMO_SCREENS = ["sec1", "sec1-error", "a0-1", "a0-2", "a0-2-backup", "a0-3", "a0-4", "a0-5", "x1", "shell"] as const;

export const PAGE_SCREENS = {
  home: "/v2",
  notifications: "/v2/notifications",
  support: "/v2/support",
  "support-case": "/v2/support/1",
  "my-day": "/v2/my-day",
  mail: "/v2/mail",
  whatsapp: "/v2/whatsapp",
  flagged: "/v2/flagged",
  clubs: "/v2/clubs",
  club: "/v2/clubs/1",
  person: "/v2/people/48213",
  /** X1: the person page as a Support admin (Neha S.). */
  "person-support": "/v2/people/48213",
  people: "/v2/people",
  events: "/v2/events",
  event: "/v2/events/1",
  organisations: "/v2/organisations",
  organisation: "/v2/organisations/1",
  games: "/v2/games",
  money: "/v2/money",
  payments: "/v2/payments",
  plans: "/v2/plans",
  payouts: "/v2/payouts",
  "payout-statement": "/v2/payouts/1",
  disputes: "/v2/disputes",
  revenue: "/v2/revenue",
  admins: "/v2/admins",
  activity: "/v2/activity",
  jobs: "/v2/jobs",
  settings: "/v2/settings",
  trash: "/v2/trash",
  developers: "/v2/developers",
  backups: "/v2/backups",
  topics: "/v2/topics",
  badges: "/v2/badges",
  badge: "/v2/badges/1",
  speakers: "/v2/speakers",
  speaker: "/v2/speakers/1",
  "speaker-duplicates": "/v2/speakers/duplicates",
  avatars: "/v2/avatars",
  push: "/v2/push",
  delivery: "/v2/delivery",
  announcements: "/v2/announcements",
  leads: "/v2/leads",
  lead: "/v2/leads/1",
  "team-reports": "/v2/team-reports",
  "team-settings": "/v2/team-settings",
} as const;

export type PageScreen = keyof typeof PAGE_SCREENS;
export const PREVIEW_SCREENS: readonly string[] = [...DEMO_SCREENS, ...Object.keys(PAGE_SCREENS)];

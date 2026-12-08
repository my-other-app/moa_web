/**
 * Figma frame → /dc-preview state → capture size. One row per frame; the
 * dark twin shares the preview. Admin can keep its own table in this shape.
 * File HWxdE3fIrxxKkVdZvjIqLF, page "Club Dashboard — Redesign" (165:11891).
 */
export interface DcFrame {
  /** Short name used for the baseline file. */
  name: string;
  preview: string;
  width: number;
  height: number;
  light: string;
  dark?: string;
}

export const PILOT: DcFrame[] = [
  { name: "home", preview: "home", width: 1440, height: 1161, light: "165:11892", dark: "184:4078" },
  { name: "event-published", preview: "event-published", width: 1440, height: 1002, light: "218:6445", dark: "252:39252" },
  { name: "guests", preview: "guests", width: 1440, height: 1078, light: "220:7836", dark: "221:10209" },
  { name: "tickets-paid", preview: "tickets-paid", width: 1440, height: 969, light: "234:23139", dark: "253:41181" },
  { name: "phone-event-live", preview: "event-live", width: 372, height: 800, light: "287:62512" },
];

/**
 * Screens brought to done one at a time (docs/clubs-redesign/SCREENS.md):
 * each row's baseline is written only once it matches its Figma frame.
 */
export const SCREENS: DcFrame[] = [
  { name: "F42.1-events-season", preview: "events-season", width: 1440, height: 1499, light: "620:100259", dark: "620:100958" },
];

/** Event › Overview, one page drawn per stage (F1.1–F1.6); e2e/overview.spec.ts. */
export const OVERVIEW: DcFrame[] = [
  { name: "F1.1-overview-draft", preview: "event-draft", width: 1440, height: 963, light: "218:5794", dark: "252:39163" },
  { name: "F1.2-overview-published", preview: "event-published", width: 1440, height: 1002, light: "218:6445", dark: "252:39252" },
  { name: "F1.3-overview-live", preview: "event-live", width: 1440, height: 963, light: "219:6029", dark: "252:39464" },
  { name: "F1.4-overview-closed", preview: "event-closed", width: 1440, height: 1175, light: "215:4208", dark: "252:39533" },
  { name: "F1.5-overview-cancelled", preview: "event-cancelled", width: 1440, height: 963, light: "219:6667", dark: "252:39652" },
  { name: "F1.6-overview-test", preview: "event-test", width: 1440, height: 1086, light: "252:37749", dark: "252:39354" },
];

/** Event › Guest list (F2.1–F2.6); e2e/guests.spec.ts. Query strings set the list's own URL state. */
export const GUESTS: DcFrame[] = [
  { name: "F2.1-guests-coming-in", preview: "guests", width: 1440, height: 1078, light: "220:7836", dark: "221:10209" },
  { name: "F2.2-guests-none", preview: "guests-empty", width: 1440, height: 963, light: "220:9838", dark: "221:10652" },
  { name: "F2.3-guests-live", preview: "guests-live", width: 1440, height: 1078, light: "220:8515", dark: "221:10404" },
  { name: "F2.4-guests-no-match", preview: "guests-nomatch?q=ravi+kumar", width: 1440, height: 963, light: "220:9188", dark: "221:10599" },
  { name: "F2.5-guests-bulk", preview: "guests-bulk?f=out", width: 1440, height: 1130, light: "213:3850", dark: "221:10680" },
  { name: "F2.6-guests-panel", preview: "guests-panel", width: 1440, height: 1086, light: "216:4488", dark: "221:10885" },
];

/** Setup › Tickets & pricing (F8.1–F8.6); e2e/tickets.spec.ts. */
export const TICKETS: DcFrame[] = [
  { name: "F8.1-tickets-free", preview: "tickets-free", width: 1440, height: 963, light: "234:22445", dark: "253:41079" },
  { name: "F8.2-tickets-paid", preview: "tickets-paid", width: 1440, height: 969, light: "234:23139", dark: "253:41181" },
  { name: "F8.3-tickets-edit", preview: "tickets-edit", width: 1440, height: 1029, light: "236:23004", dark: "253:41306" },
  { name: "F8.4-tickets-day", preview: "tickets-live", width: 1440, height: 963, light: "236:23679", dark: "253:41543" },
  { name: "F8.5-tickets-final", preview: "tickets-closed", width: 1440, height: 963, light: "236:24348", dark: "253:41647" },
  { name: "F8.6-tickets-money", preview: "tickets-money", width: 1440, height: 1153, light: "253:39270", dark: "253:41405" },
];

export const DOOR: DcFrame[] = [
  { name: "F5.1-door-setup", preview: "door", width: 1440, height: 985, light: "227:15418", dark: "228:16784" },
  { name: "F5.2-door-live", preview: "door-live", width: 1440, height: 1034, light: "227:16143", dark: "228:16907" },
  { name: "F5.4-door-report", preview: "door-report", width: 1440, height: 963, light: "228:16130", dark: "228:17082" },
];

/**
 * The instant every preview is drawn at: the fixtures' "now"-relative dates
 * (2 days ago, today 09:12) come out the same on every run. A Saturday
 * morning in India, while an event's doors are open.
 */
export const FROZEN_NOW = new Date("2026-12-12T10:15:00+05:30");

export const CLOSEOUT: DcFrame[] = [
  { name: "F9.1-certificates-setup", preview: "certificates", width: 1440, height: 963, light: "237:24316", dark: "253:41755" },
  { name: "F9.2-closeout-wrap-up", preview: "closeout-live", width: 1440, height: 963, light: "237:24935", dark: "253:41818" },
  { name: "F9.3-certificates-issue", preview: "certificates-issue", width: 1440, height: 963, light: "237:25581", dark: "253:41903" },
  { name: "F9.4-certificates-issued", preview: "certificates-issued", width: 1440, height: 1087, light: "238:25841", dark: "253:42039" },
  { name: "F9.5-feedback-results", preview: "feedback-results", width: 1440, height: 963, light: "238:26573", dark: "253:42165" },
  { name: "F9.6-money", preview: "money", width: 1440, height: 963, light: "238:27237", dark: "253:42282" },
  { name: "F9.7-guest-data", preview: "guest-data", width: 1440, height: 963, light: "253:40019", dark: "253:42404" },
];

export const MESSAGES: DcFrame[] = [
  { name: "F4.1-messages", preview: "messages", width: 1440, height: 1032, light: "224:12817", dark: "252:39723" },
  { name: "F4.2-messages-compose", preview: "messages-compose", width: 1440, height: 1032, light: "224:13500", dark: "252:39847" },
  { name: "F4.3-messages-update", preview: "messages-live", width: 1440, height: 967, light: "225:13322", dark: "252:40140" },
  { name: "F4.4-messages-after", preview: "messages-after", width: 1440, height: 963, light: "225:13978", dark: "252:40303" },
  { name: "F4.5-delivery-log", preview: "log", width: 1440, height: 963, light: "225:14626", dark: "252:40370" },
];

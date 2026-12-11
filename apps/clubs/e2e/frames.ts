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
  /** The instant the frame is drawn at when it differs from FROZEN_NOW (the Figma frame's own "now"). */
  now?: Date;
  /** Window height when the frame draws the club sidebar the whole frame tall (F42.1); else 963 and the page scrolls. */
  window?: number;
  /** A field the frame draws focused (F2.4's search while typing at the desk). */
  focus?: string;
}

/**
 * The Figma frames' own clocks: the Gemini Hackathon is Sun 20 Dec 2026, 09:00-18:00.
 * Before: Mon 14 Dec 09:00 ("6 days to go"). Day: 20 Dec 11:00. After: Tue 5 Jan 09:00.
 */
export const FIGMA_BEFORE = new Date("2026-12-14T09:00:00+05:30");
export const FIGMA_DAY = new Date("2026-12-20T11:00:00+05:30");
export const FIGMA_AFTER = new Date("2027-01-05T09:00:00+05:30");

export const PILOT: DcFrame[] = [
  { name: "home", preview: "home", width: 1440, height: 1161, window: 1024, light: "165:11892", dark: "184:4078", now: new Date("2026-12-22T19:00:00+05:30") },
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
  // D1 (session 12): Sun 20 Dec's hackathon "closed 2 days ago", "Good evening": Tue 22 Dec, 19:00; the sidebar the 1024 window tall.
  { name: "D1-home", preview: "home", width: 1440, height: 1161, window: 1024, light: "165:11892", dark: "184:4078", now: new Date("2026-12-22T19:00:00+05:30") },
  // F42.1 is drawn on Sun 7 Dec in a 2025 calendar ("Sat 20 Dec", "Sat 10 Jan"): the frame's clock is that day; the rows sit 0/13/34/69 days on.
  { name: "F42.1-events-season", preview: "events-season", width: 1440, height: 1499, window: 1499, light: "620:100259", dark: "620:100958", now: new Date("2025-12-07T10:15:00+05:30") },
];

/** Event › Overview, one page drawn per stage (F1.1–F1.6); e2e/overview.spec.ts. */
export const OVERVIEW: DcFrame[] = [
  { name: "F1.1-overview-draft", preview: "event-draft", width: 1440, height: 963, light: "218:5794", dark: "252:39163", now: FIGMA_BEFORE },
  { name: "F1.2-overview-published", preview: "event-published", width: 1440, height: 1002, light: "218:6445", dark: "252:39252", now: FIGMA_BEFORE },
  { name: "F1.3-overview-live", preview: "event-live", width: 1440, height: 963, light: "219:6029", dark: "252:39464", now: FIGMA_DAY },
  { name: "F1.4-overview-closed", preview: "event-closed", width: 1440, height: 1175, light: "215:4208", dark: "252:39533", now: FIGMA_AFTER },
  { name: "F1.5-overview-cancelled", preview: "event-cancelled", width: 1440, height: 963, light: "219:6667", dark: "252:39652", now: FIGMA_BEFORE },
  { name: "F1.6-overview-test", preview: "event-test", width: 1440, height: 1086, light: "252:37749", dark: "252:39354", now: FIGMA_BEFORE },
];

/** Event › Guest list (F2.1–F2.6); e2e/guests.spec.ts. Query strings set the list's own URL state. */
export const GUESTS: DcFrame[] = [
  { name: "F2.1-guests-coming-in", preview: "guests", width: 1440, height: 1078, light: "220:7836", dark: "221:10209", now: FIGMA_BEFORE },
  { name: "F2.2-guests-none", preview: "guests-empty", width: 1440, height: 963, light: "220:9838", dark: "221:10652", now: FIGMA_BEFORE },
  { name: "F2.3-guests-live", preview: "guests-live", width: 1440, height: 1078, light: "220:8515", dark: "221:10404", now: FIGMA_DAY },
  { name: "F2.4-guests-no-match", preview: "guests-nomatch?q=joel+mathew", focus: "input[placeholder^='Name, email']", width: 1440, height: 963, light: "220:9188", dark: "221:10599", now: FIGMA_BEFORE },
  { name: "F2.5-guests-bulk", preview: "guests-bulk?f=out", width: 1440, height: 1130, light: "213:3850", dark: "221:10680", now: FIGMA_AFTER },
  { name: "F2.6-guests-panel", preview: "guests-panel", width: 1440, height: 1086, light: "216:4488", dark: "221:10885", now: FIGMA_BEFORE },
];

/** Setup › Tickets & pricing (F8.1–F8.6); e2e/tickets.spec.ts. */
export const TICKETS: DcFrame[] = [
  { name: "F8.1-tickets-free", preview: "tickets-free", width: 1440, height: 963, light: "234:22445", dark: "253:41079", now: FIGMA_BEFORE },
  { name: "F8.2-tickets-paid", preview: "tickets-paid", width: 1440, height: 969, light: "234:23139", dark: "253:41181", now: FIGMA_BEFORE },
  { name: "F8.3-tickets-edit", preview: "tickets-edit", width: 1440, height: 1029, light: "236:23004", dark: "253:41306", now: FIGMA_BEFORE },
  { name: "F8.4-tickets-day", preview: "tickets-live", width: 1440, height: 963, light: "236:23679", dark: "253:41543", now: FIGMA_DAY },
  { name: "F8.5-tickets-final", preview: "tickets-closed", width: 1440, height: 963, light: "236:24348", dark: "253:41647", now: FIGMA_AFTER },
  { name: "F8.6-tickets-money", preview: "tickets-money", width: 1440, height: 1153, light: "253:39270", dark: "253:41405", now: FIGMA_BEFORE },
];

export const DOOR: DcFrame[] = [
  { name: "F5.1-door-setup", preview: "door", width: 1440, height: 985, light: "227:15418", dark: "228:16784", now: FIGMA_BEFORE },
  { name: "F5.2-door-live", preview: "door-live", width: 1440, height: 1034, light: "227:16143", dark: "228:16907", now: new Date("2026-12-20T10:16:00+05:30") /* owner, 11 Dec: Figma's latest admission */ },
  { name: "F5.4-door-report", preview: "door-report", width: 1440, height: 963, light: "228:16130", dark: "228:17082", now: FIGMA_AFTER },
];

/**
 * The instant every preview is drawn at: the fixtures' "now"-relative dates
 * (2 days ago, today 09:12) come out the same on every run. A Saturday
 * morning in India, while an event's doors are open.
 */
export const FROZEN_NOW = new Date("2026-12-12T10:15:00+05:30");


export const CLOSEOUT: DcFrame[] = [
  { name: "F9.1-certificates-setup", preview: "certificates", width: 1440, height: 963, light: "237:24316", dark: "253:41755", now: FIGMA_BEFORE },
  { name: "F9.2-closeout-wrap-up", preview: "closeout-live", width: 1440, height: 963, light: "237:24935", dark: "253:41818", now: new Date("2026-12-20T17:35:00+05:30") },
  { name: "F9.3-certificates-issue", preview: "certificates-issue", width: 1440, height: 963, light: "237:25581", dark: "253:41903", now: FIGMA_AFTER },
  { name: "F9.4-certificates-issued", preview: "certificates-issued", width: 1440, height: 1087, light: "238:25841", dark: "253:42039", now: FIGMA_AFTER },
  { name: "F9.5-feedback-results", preview: "feedback-results", width: 1440, height: 963, light: "238:26573", dark: "253:42165", now: FIGMA_AFTER },
  { name: "F9.6-money", preview: "money", width: 1440, height: 963, light: "238:27237", dark: "253:42282", now: FIGMA_AFTER },
  { name: "F9.7-guest-data", preview: "guest-data", width: 1440, height: 963, light: "253:40019", dark: "253:42404", now: FIGMA_AFTER },
];

export const MESSAGES: DcFrame[] = [
  { name: "F4.1-messages", preview: "messages", width: 1440, height: 1032, light: "224:12817", dark: "252:39723", now: FIGMA_BEFORE },
  { name: "F4.2-messages-compose", preview: "messages-compose", width: 1440, height: 1032, light: "224:13500", dark: "252:39847", now: FIGMA_BEFORE },
  { name: "F4.3-messages-update", preview: "messages-live", width: 1440, height: 967, light: "225:13322", dark: "252:40140", now: FIGMA_DAY },
  { name: "F4.4-messages-after", preview: "messages-after", width: 1440, height: 963, light: "225:13978", dark: "252:40303", now: FIGMA_AFTER },
  { name: "F4.5-delivery-log", preview: "log-after", width: 1440, height: 963, light: "225:14626", dark: "252:40370", now: FIGMA_AFTER },
  { name: "F4.7-send-an-update-by-channel", preview: "send-update", width: 1440, height: 963, light: "252:38537", dark: "252:40222", now: FIGMA_DAY },
];

/** Guests › Review queue (F3.1, F3.2, F3.4, F3.5; F3.3 has no preview yet). */
export const REVIEW: DcFrame[] = [
  { name: "F3.1-review-waiting", preview: "review", width: 1440, height: 963, light: "222:10184", dark: "223:14042", now: FIGMA_BEFORE },
  { name: "F3.3-review-decided", preview: "review-decided", width: 1440, height: 963, light: "223:10723", dark: "223:14258", now: FIGMA_BEFORE },
  { name: "F3.2-review-one", preview: "review-one", width: 1440, height: 963, light: "222:10949", dark: "223:14175", now: FIGMA_BEFORE },
  { name: "F3.4-review-closed", preview: "review-closed", width: 1440, height: 963, light: "223:11203", dark: "223:14388", now: FIGMA_DAY },
  { name: "F3.5-review-done", preview: "review-done", width: 1440, height: 963, light: "223:11600", dark: "223:14471", now: FIGMA_AFTER },
];

/** Frames with a Figma reference and a preview, measured but not yet tuned (session 7 refs); the clock is a first guess per frame. */
export const MEASURE: DcFrame[] = [
  { name: "E1-upcoming", preview: "events", width: 1440, height: 1024, light: "166:12646", dark: "184:4360", now: FIGMA_BEFORE },
  { name: "F21.4-closed", preview: "closeout-done", width: 1440, height: 1044, light: "282:57023", dark: "282:58091", now: FIGMA_AFTER },
  { name: "F22.1-how-to-start", preview: "new-event", width: 1440, height: 960, light: "283:57268", dark: "283:59150", now: FIGMA_BEFORE },
  { name: "F23.4-something-broke-on-our-side", preview: "state-error", width: 1440, height: 963, light: "285:61310", dark: "285:63296", now: FIGMA_BEFORE },
  { name: "F23.5-no-access", preview: "state-no-access", width: 1440, height: 963, light: "285:61866", dark: "285:63323", now: FIGMA_BEFORE },
  { name: "F25.1-event-on-the-day", preview: "event-live", width: 1440, height: 1000, light: "287:62445", dark: "287:63024", now: FIGMA_DAY },
  { name: "F26.1-waitlist", preview: "waitlist", width: 1440, height: 963, light: "288:63080", dark: "288:65482", now: new Date("2027-01-07T10:00:00+05:30") /* Figma: "2 days to go" to Sat 9 Jan */ },
  { name: "F26.2-refund-or-move-a-guest", preview: "refund", width: 1440, height: 963, light: "288:63748", dark: "288:65578", now: FIGMA_BEFORE },
  { name: "F26.3-refund-on-its-way", preview: "refunded", width: 1440, height: 963, light: "288:64365", dark: "288:65678", now: FIGMA_BEFORE },
  { name: "F27.1-pick-what-this-event-uses", preview: "features", width: 1440, height: 1215, light: "291:53025", dark: "291:54904", now: FIGMA_BEFORE },
  { name: "F27.2-paid-tickets-need-payments-fir", preview: "features-paid", width: 1440, height: 1215, light: "291:53647", dark: "291:55010", now: FIGMA_BEFORE },
  { name: "F28.1-guests-spread-the-word", preview: "posters", width: 1440, height: 996, light: "292:54300", dark: "292:55469", now: FIGMA_BEFORE },
  { name: "F28.2-i-was-there", preview: "posters-closed", width: 1440, height: 963, light: "292:54912", dark: "292:55583", now: FIGMA_AFTER },
  { name: "F29.1-problems-first", preview: "log", width: 1440, height: 963, light: "292:55651", dark: "292:57211", now: FIGMA_BEFORE },
  { name: "F29.2-fix-and-resend", preview: "log-fix", width: 1440, height: 963, light: "292:56258", dark: "292:57296", now: FIGMA_BEFORE },
  { name: "F29.3-sending-right-now", preview: "log-sending", width: 1440, height: 963, light: "292:56649", dark: "292:57413", now: FIGMA_DAY },
  { name: "F30.1-grouped-by-event", preview: "bell", width: 1440, height: 975, light: "293:56331", dark: "293:56978", now: FIGMA_BEFORE },
  { name: "F32.1-none-yet", preview: "sponsors-empty", width: 1440, height: 963, light: "302:61757", dark: "302:65341", now: FIGMA_BEFORE },
  { name: "F32.2-by-tier", preview: "sponsors", width: 1440, height: 999, light: "302:62354", dark: "302:65404", now: FIGMA_BEFORE },
  { name: "F32.3-add-a-sponsor", preview: "sponsors-add", width: 1440, height: 999, light: "302:63056", dark: "302:65557", now: FIGMA_BEFORE },
  { name: "F33.1-followers", preview: "people", width: 1440, height: 1024, light: "294:58269", dark: "303:66235", now: FIGMA_BEFORE },
  { name: "F33.2-speakers", preview: "people-speakers", width: 1440, height: 1024, light: "303:64734", dark: "303:66323", now: FIGMA_BEFORE },
  { name: "F33.3-speaker-profile", preview: "people-speaker", width: 1440, height: 1024, light: "303:65118", dark: "303:66433", now: FIGMA_BEFORE },
  { name: "F33.4-partners", preview: "people-partners", width: 1440, height: 1024, light: "303:65516", dark: "303:66572", now: FIGMA_BEFORE },
  { name: "F33.5-past-guests", preview: "people-past", width: 1440, height: 1024, light: "303:65896", dark: "303:66681", now: FIGMA_AFTER },
  { name: "F34.1-whatsapp-and-email-together", preview: "inbox", width: 1440, height: 1024, light: "294:58650", dark: "304:66698", now: FIGMA_BEFORE },
  { name: "F34.2-connect-whatsapp", preview: "inbox-none", width: 1440, height: 1024, light: "304:66155", dark: "304:66762", now: FIGMA_BEFORE },
  { name: "F34.3-all-caught-up", preview: "inbox-empty", width: 1440, height: 1024, light: "304:66408", dark: "304:66787", now: FIGMA_BEFORE },
  { name: "F35.1-posts", preview: "club-posts", width: 1440, height: 1024, light: "294:58986", dark: "304:68070", now: FIGMA_BEFORE },
  { name: "F35.2-new-post", preview: "posts-new", width: 1440, height: 1024, light: "304:66842", dark: "304:68126", now: FIGMA_BEFORE },
  { name: "F35.3-edit-an-email-template", preview: "posts-emails", width: 1440, height: 1024, light: "304:67171", dark: "304:68216", now: FIGMA_BEFORE },
  { name: "F35.4-merch", preview: "posts-merch", width: 1440, height: 1024, light: "304:67431", dark: "304:68263", now: FIGMA_BEFORE },
  { name: "F36.1-overview", preview: "grow-overview", width: 1440, height: 1024, light: "295:58771", dark: "305:70279", now: FIGMA_BEFORE },
  { name: "F36.2-links", preview: "grow-links", width: 1440, height: 1024, light: "305:68241", dark: "305:70399", now: FIGMA_BEFORE },
  { name: "F36.3-discount-codes", preview: "grow-codes", width: 1440, height: 1024, light: "305:68611", dark: "305:70481", now: FIGMA_BEFORE },
  { name: "F36.5-website", preview: "grow-website", width: 1440, height: 1024, light: "305:69215", dark: "305:70614", now: FIGMA_BEFORE },
  { name: "F36.6-social", preview: "grow-social", width: 1440, height: 1024, light: "305:69575", dark: "305:70697", now: FIGMA_BEFORE },
  { name: "F36.7-templates", preview: "grow-templates", width: 1440, height: 1024, light: "305:69938", dark: "305:70761", now: FIGMA_BEFORE },
  { name: "F37.1-club-profile", preview: "settings-profile", width: 1440, height: 1041, light: "295:59170", dark: "307:72309", now: FIGMA_BEFORE },
  { name: "F37.2-people-roles", preview: "settings-people", width: 1440, height: 1024, light: "306:70199", dark: "307:72383", now: FIGMA_BEFORE },
  { name: "F37.3-your-account", preview: "settings-account", width: 1440, height: 1024, light: "306:70570", dark: "307:72513", now: FIGMA_BEFORE },
  { name: "F37.4-plan-messages", preview: "settings-plan", width: 1440, height: 1024, light: "306:70869", dark: "307:72592", now: FIGMA_BEFORE },
  { name: "F37.5-payments", preview: "settings-payments", width: 1440, height: 1024, light: "307:71171", dark: "307:72681", now: FIGMA_BEFORE },
  { name: "F37.6-integrations", preview: "settings-integrations", width: 1440, height: 1024, light: "307:71444", dark: "307:72757", now: FIGMA_BEFORE },
  { name: "F37.7-ai-assistants", preview: "settings-ai", width: 1440, height: 1024, light: "307:71735", dark: "307:72831", now: FIGMA_BEFORE },
  { name: "F37.8-help", preview: "settings-help", width: 1440, height: 1024, light: "307:72016", dark: "307:72911", now: FIGMA_BEFORE },
  { name: "F38.1-email", preview: "auth-login", width: 1440, height: 1024, light: "310:72380", dark: "310:72858", now: FIGMA_BEFORE },
  { name: "F38.6-check-your-email", preview: "auth-forgot", width: 1440, height: 1024, light: "310:72667", dark: "310:73055", now: FIGMA_BEFORE },
  { name: "F39.1-create-your-account", preview: "auth-signup", width: 1440, height: 1024, light: "311:72564", now: FIGMA_BEFORE },
  { name: "F6.1-prepare", preview: "live-prepare", width: 1440, height: 963, light: "229:17201", dark: "230:19355", now: FIGMA_DAY },
  { name: "F6.4-results", preview: "live-results", width: 1440, height: 1004, light: "230:18658", dark: "230:19861", now: FIGMA_DAY },
  { name: "F7.3-link-detail", preview: "links-detail", width: 1440, height: 1003, light: "231:20770", now: FIGMA_BEFORE },
  { name: "F7.4-new-link", preview: "links-new", width: 1440, height: 963, light: "232:20207", now: FIGMA_BEFORE },
  { name: "V1-closed", preview: "event-closed", width: 1440, height: 3678, light: "167:13013", dark: "184:6371", now: FIGMA_AFTER },
];

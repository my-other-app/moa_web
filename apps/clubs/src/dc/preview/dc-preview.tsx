"use client";

import * as React from "react";
import { useQueryClient } from "@tanstack/react-query";
import { qk } from "@moa/api";
import type { SessionUser } from "@moa/auth";

import { DcEventOverview } from "../pages/event-overview";
import { DcEventSetupDetails } from "../pages/event-setup-details";
import { DcEventSetupTickets } from "../pages/event-setup-tickets";
import { DcEventSetupForm } from "../pages/event-setup-form";
import { DcEventSetupAgenda } from "../pages/event-setup-agenda";
import { DcEventSetupSponsors } from "../pages/event-setup-sponsors";
import { DcEventSetupTeam } from "../pages/event-setup-team";
import { DcEventSetupDesigns } from "../pages/event-setup-designs";
import { DcEventSetupFeatures } from "../pages/event-setup-features";
import { DcEventPromotionLinks } from "../pages/event-promotion-links";
import { DcEventPromotionPosts } from "../pages/event-promotion-posts";
import { DcEventPromotionPosters } from "../pages/event-promotion-posters";
import { DcEventGuests } from "../pages/event-guests";
import { DcEventReview } from "../pages/event-review";
import { registrationSchema } from "@/features/registrations";
import { HELP_KEY } from "@/features/help";
import { DcPeople } from "../pages/people";
import { DcInbox } from "../pages/inbox";
import { DcPosts } from "../pages/posts";
import { DcGrow, type GrowTab } from "../pages/grow";
import { DcSettings } from "../pages/settings";
import { DcEventEmailEdit } from "../pages/event-email-edit";
import { DcAuthFrame, DcAuthHeading } from "../auth/dc-auth-frame";
import { LoginForm } from "@moa/app-kit";
import { ForgotPassword } from "@/features/password-reset";
import { SignupFlow } from "@/features/signup";
import { planEndsSeeds, settingsSeeds } from "./settings-fixtures";
import { CATALOGUE_KEY } from "@/features/catalogue";
import { accountSchema, conversationListSchema } from "@/features/whatsapp";
import { mailboxSchema } from "@/features/mailbox";
import { deliverySummarySchema } from "@/features/deliveries";
import { guestProfileSchema } from "@/features/people";
import { givenBackSchema } from "@/features/ticket-cancel";
import { posterSettingsSchema, posterStatsSchema } from "@/features/posters";
import { posterBoardSchema } from "@/features/designer";
import { accountsSchema, eventPostsSchema, platformsSchema, settingsSchema, shareKitAllSchema } from "@/features/social";
import { linkDetailSchema, linksOverviewSchema } from "@/features/links";
import { cohostsKey } from "@/features/cohosts";
import { cohostListingSchema } from "@moa/app-kit";
import { eventPartnerSchema, eventPartnersKey } from "@/features/event-partners";
import { agendaSchema } from "@/features/agenda";
import { answersKey, answersSummarySchema } from "@/features/answers";
import { GATEWAY_KEY } from "@/features/payments";
import { OWNER_CAN, accessListSchema } from "@/features/access/schemas";
import { discountCodeSchema, salesSchema, ticketTypesSchema } from "@/features/ticketing";
import { waitlistSchema } from "@/features/ticketing/schemas";
import { offersKey } from "@/features/catalogue";
import { TICKETING_KEY } from "@/features/ticketing";
import { DcEvents } from "../pages/events";
import { DcHome } from "../pages/home";
import { DcPreviewPath, DcShell } from "../shell/dc-shell";
import { clubEventPageSchema } from "@/features/events/schemas";
import { INVITATIONS_KEY } from "@/features/cohosts/queries";
import { eventSummarySchema } from "@/features/console";
import { cancelKey, cancelStateSchema } from "@/features/event-cancel";
import { eventAnalyticsSchema } from "@/features/registrations";

import { PreviewFiguresContext } from "./figures";
import { AGENDAS, FIGMA_FIGURES, figmaDecidedPage, figmaOneByOnePage, GUESTS, GUESTS_DAY, deliveryRows, tally, emailContext, journeyTemplates, reviewEmails, doorTeam, checkInLog, DEVICES, cardSummary, PRINTERS, printQueue, printJobs, liveUpdates, updateReach, deliveryRowsAfter, F45_TALLIES, f14Closeout, F14_SUMMARY, F92_SUMMARY, liveRoom, activities, swag, closeout, sentMessages, sentMessagesDay, afterEvent, payments205, requestPage, deliverySummary, guestProfile, LINKS, SHARE_KITS, posterBoard, posterSettings, posterStats, socialAccounts, socialPlatformsOn, socialPosts, linkDetail, LAYOUTS, PARTNERS, accessList, cohostListing, volunteers, sponsorMoney, OVERVIEWS, TICKETS, formAnswered, gatewayNotConnected, overviewAnalytics, clubPulse, eventsFigures, geminiRow, homeOverview, homeMessageUsage, seasonRows, seasonFigures, myClub, pendingInvites, previewUser, followersList, followersInsights, clubSpeakers, speakerDetail, contactsPage } from "./fixtures";
import { requestPageSchema } from "@/features/requests";
import { eventPaymentsSchema } from "@/features/event-payments";
import { afterEventSchema, emailContextSchema, messagePageSchema, reviewEmailsSchema, templatesSchema } from "@/features/emails";
import { pushAudienceSchema } from "@/features/announcements";
import { updateReachSchema, updatesPageSchema, quizSchema, roundSummarySchema, hostStateSchema, qaBoardSchema, pollSchema, feedbackSchema, winnerSchema } from "@/features/live";
import { DcEventMessages } from "../pages/event-messages";
import { DcEventSendUpdate } from "../pages/event-send-update";
import { DcEventAutomaticEmails } from "../pages/event-automatic-emails";
import { DcEventDoor } from "../pages/event-door";
import { DcEventDevices } from "../pages/event-devices";
import { DcEventIdCards } from "../pages/event-idcards";
import { DcEventLive } from "../pages/event-live";
import { DcEventActivities } from "../pages/event-activities";
import { DcEventSwag } from "../pages/event-swag";
import { DcEventFeedback } from "../pages/event-feedback";
import { DcEventCertificates } from "../pages/event-certificates";
import { DcEventResults } from "../pages/event-results";
import { DcEventMoney } from "../pages/event-money";
import { DcEventGuestData } from "../pages/event-guest-data";
import { DcEventNew } from "../pages/event-new";
import { DcErrorState, DcNoAccess } from "@moa/dc";
import { certificatePageSchema, issuePreviewSchema, samplePreviewSchema } from "@/features/certificates/schemas";
import { deliveryChannelsStateSchema } from "@/features/deliveries/schemas";
import { DcEventCloseout } from "../pages/event-closeout";
import { MESSAGE_USAGE_KEY, messageUsageSchema } from "@/features/message-usage";
import { closeoutSettingsSchema, figuresSchema, reportSchema, retentionStatusSchema } from "@/features/closeout";
import { financeSummarySchema } from "@/features/finance";
import { certificateSummarySchema } from "@/features/deliveries";
import { resultsSchema } from "@/features/results";
import { merchItemSchema } from "@/features/merch";
import { storeItemSchema, summarySchema as storeSummarySchema } from "@/features/store";
import { competitionSchema } from "@/features/competition";
import { questAdminSchema, questDashboardSchema } from "@/features/quests";
import { gameSettingsSchema } from "@/features/games";
import { cardSummarySchema, printJobSchema } from "@/features/idcards";
import { printQueueSchema, printerSchema } from "@/features/printing";
import { kioskDeviceSchema } from "@/features/kiosk";
import { checkInLogSchema, teamSchema as doorTeamSchema } from "@/features/doors";
import { DcEventDeliveryLog } from "../pages/event-delivery-log";
import { deliveryLogSchema } from "@/features/deliveries";

/** The /v2 path each preview screen stands for (drives the active nav item). */
const PATHS: Record<string, string> = {
  home: "/v2",
  events: "/v2/events",
  "events-season": "/v2/events",
  people: "/v2/people",
  inbox: "/v2/inbox",
  "settings-profile": "/v2/settings",
  "settings-people": "/v2/settings/people",
  "settings-account": "/v2/settings/account",
  "settings-plan": "/v2/settings/plan",
  "settings-payments": "/v2/settings/payments",
  "settings-integrations": "/v2/settings/integrations",
  "settings-ai": "/v2/settings/ai",
  "settings-help": "/v2/settings/help",
  "grow-overview": "/v2/grow",
  "grow-links": "/v2/grow/links",
  "grow-codes": "/v2/grow/codes",
  "grow-website": "/v2/grow/website",
  "grow-social": "/v2/grow/social",
  "grow-templates": "/v2/grow/templates",
  "club-posts": "/v2/posts",
  "posts-new": "/v2/posts",
  "posts-emails": "/v2/posts/emails",
  "posts-merch": "/v2/posts/merch",
  "inbox-empty": "/v2/inbox",
  "inbox-none": "/v2/inbox",
  "people-speakers": "/v2/people/speakers",
  "people-speaker": "/v2/people/speakers",
  "people-partners": "/v2/people/partners",
  "people-past": "/v2/people/past",
  ...Object.fromEntries(Object.entries(OVERVIEWS).map(([k, v]) => [k, `/v2/events/${v.id}`])),
  "setup-draft": "/v2/events/201/setup",
  "setup-published": "/v2/events/202/setup",
  "setup-live": "/v2/events/203/setup",
  "setup-closed": "/v2/events/101/setup",
  "form-draft": "/v2/events/201/setup/form",
  "form-live": "/v2/events/202/setup/form",
  "tickets-free": "/v2/events/202/setup/tickets",
  "tickets-edit": "/v2/events/202/setup/tickets",
  "tickets-paid": "/v2/events/205/setup/tickets",
  "tickets-money": "/v2/events/205/setup/tickets",
  "tickets-live": "/v2/events/203/setup/tickets",
  "tickets-closed": "/v2/events/101/setup/tickets",
  "agenda-empty": "/v2/events/201/setup/agenda",
  agenda: "/v2/events/202/setup/agenda",
  "agenda-add": "/v2/events/202/setup/agenda",
  "agenda-few": "/v2/events/205/setup/agenda",
  "agenda-live": "/v2/events/203/setup/agenda",
  "sponsors-empty": "/v2/events/201/setup/sponsors",
  sponsors: "/v2/events/202/setup/sponsors",
  "sponsors-add": "/v2/events/202/setup/sponsors",
  team: "/v2/events/202/setup/team",
  "team-empty": "/v2/events/201/setup/team",
  "team-add": "/v2/events/202/setup/team",
  "team-cohost": "/v2/events/202/setup/team",
  designs: "/v2/events/202/setup/designs",
  features: "/v2/events/202/setup/features",
  "features-paid": "/v2/events/205/setup/features",
  links: "/v2/events/202/promotion/links",
  "links-empty": "/v2/events/201/promotion/links",
  "links-detail": "/v2/events/202/promotion/links",
  "links-new": "/v2/events/202/promotion/links",
  posts: "/v2/events/202/promotion",
  "posts-draft": "/v2/events/201/promotion",
  "posts-approval": "/v2/events/202/promotion",
  "posts-live": "/v2/events/203/promotion",
  posters: "/v2/events/202/promotion/posters",
  "posters-closed": "/v2/events/101/promotion/posters",
  "posters-off": "/v2/events/205/promotion/posters",
  guests: "/v2/events/202/guests",
  "guests-empty": "/v2/events/207/guests",
  "guests-live": "/v2/events/203/guests",
  "guests-nomatch": "/v2/events/203/guests",
  "guests-bulk": "/v2/events/101/guests",
  "guests-panel": "/v2/events/101/guests",
  review: "/v2/events/202/guests/review",
  "review-decided": "/v2/events/202/guests/review",
  "review-one": "/v2/events/202/guests/review",
  "review-closed": "/v2/events/203/guests/review",
  "review-done": "/v2/events/101/guests/review",
  waitlist: "/v2/events/205/guests",
  refund: "/v2/events/205/guests",
  refunded: "/v2/events/205/guests",
  messages: "/v2/events/202/messages",
  "messages-compose": "/v2/events/202/messages",
  "messages-live": "/v2/events/203/messages",
  "send-update": "/v2/events/203/messages/update",
  "messages-after": "/v2/events/101/messages",
  "messages-empty": "/v2/events/201/messages",
  door: "/v2/events/202/day",
  cards: "/v2/events/202/day/cards",
  "cards-live": "/v2/events/203/day/cards",
  "cards-again": "/v2/events/203/day/cards",
  "cards-after": "/v2/events/101/day/cards",
  "live-prepare": "/v2/events/202/day/live",
  "live-run": "/v2/events/203/day/live",
  "live-empty": "/v2/events/205/day/live",
  "live-results": "/v2/events/101/day/live",
  activities: "/v2/events/202/day/activities",
  "activities-live": "/v2/events/203/day/activities",
  "activities-judging": "/v2/events/203/day/activities",
  "activities-after": "/v2/events/101/day/activities",
  swag: "/v2/events/202/day/swag",
  "swag-live": "/v2/events/203/day/swag",
  "swag-after": "/v2/events/101/day/swag",
  "closeout-live": "/v2/events/203/closeout",
  closeout: "/v2/events/101/closeout",
  "closeout-report": "/v2/events/101/closeout",
  "closeout-done": "/v2/events/205/closeout",
  feedback: "/v2/events/202/closeout/feedback",
  "feedback-results": "/v2/events/101/closeout/feedback",
  certificates: "/v2/events/202/closeout/certificates",
  "certificates-issue": "/v2/events/101/closeout/certificates",
  "certificates-issued": "/v2/events/101/closeout/certificates",
  results: "/v2/events/202/closeout/results",
  "results-placed": "/v2/events/101/closeout/results",
  "results-shown": "/v2/events/205/closeout/results",
  money: "/v2/events/205/closeout/money",
  "money-merch": "/v2/events/101/closeout/money",
  "guest-data": "/v2/events/101/closeout/guest-data",
  "new-event": "/v2/events/new",
  "guest-data-plan": "/v2/events/202/closeout/guest-data",
  "guest-data-cleared": "/v2/events/205/closeout/guest-data",
  devices: "/v2/events/202/day/devices",
  "devices-live": "/v2/events/203/day/devices",
  "devices-after": "/v2/events/101/day/devices",
  "door-live": "/v2/events/203/day",
  "door-report": "/v2/events/101/day",
  automatic: "/v2/events/202/messages/automatic",
  "automatic-paid": "/v2/events/205/messages/automatic",
  "automatic-live": "/v2/events/203/messages/automatic",
  "automatic-after": "/v2/events/101/messages/automatic",
  "automatic-resend": "/v2/events/202/messages/automatic",
  "email-edit": "/v2/events/202/messages/automatic/review/request_received",
  log: "/v2/events/202/messages/log",
  "log-after": "/v2/events/101/messages/log",
  "log-fix": "/v2/events/202/messages/log",
  "log-sending": "/v2/events/203/messages/log",
};

/** Screens whose Figma frame shows the O21 "Ended" header, and the event each draws. */
const ENDED: Record<string, number> = { "tickets-closed": 101, "certificates-issue": 101, "certificates-issued": 101, "feedback-results": 101, money: 205, "guest-data": 101 };

const SCREENS: Record<string, () => React.ReactNode> = {
  home: () => <DcHome />,
  events: () => <DcEvents />,
  "events-season": () => <DcEvents />,
  people: () => <DcPeople tab="followers" />,
  inbox: () => <DcInbox />,
  "grow-overview": () => <DcGrow tab={"overview" as GrowTab} />,
  "grow-links": () => <DcGrow tab={"links" as GrowTab} />,
  "grow-codes": () => <DcGrow tab={"codes" as GrowTab} />,
  "grow-website": () => <DcGrow tab={"website" as GrowTab} />,
  "grow-social": () => <DcGrow tab={"social" as GrowTab} />,
  "grow-templates": () => <DcGrow tab={"templates" as GrowTab} />,
  "club-posts": () => <DcPosts tab="posts" />,
  "posts-new": () => <DcPosts tab="posts" />,
  "posts-emails": () => <DcPosts tab="emails" />,
  "posts-merch": () => <DcPosts tab="merch" />,
  "inbox-empty": () => <DcInbox />,
  "inbox-none": () => <DcInbox />,
  "people-speakers": () => <DcPeople tab="speakers" />,
  "people-speaker": () => <DcPeople tab="speakers" />,
  "people-partners": () => <DcPeople tab="partners" />,
  "settings-profile": () => <DcSettings tab="profile" />,
  "settings-people": () => <DcSettings tab="people" />,
  "settings-account": () => <DcSettings tab="account" />,
  "settings-plan": () => <DcSettings tab="plan" />,
  "settings-payments": () => <DcSettings tab="payments" />,
  "settings-integrations": () => <DcSettings tab="integrations" />,
  "settings-ai": () => <DcSettings tab="ai" />,
  "settings-help": () => <DcSettings tab="help" />,
  "people-past": () => <DcPeople tab="past" />,
  ...Object.fromEntries(Object.entries(OVERVIEWS).map(([k, v]) => [k, () => <DcEventOverview eventId={v.id} />])),
  "setup-draft": () => <DcEventSetupDetails eventId={201} />,
  "setup-published": () => <DcEventSetupDetails eventId={202} />,
  "setup-live": () => <DcEventSetupDetails eventId={203} />,
  "setup-closed": () => <DcEventSetupDetails eventId={101} />,
  "form-draft": () => <DcEventSetupForm eventId={201} />,
  "form-live": () => <DcEventSetupForm eventId={202} />,
  "tickets-free": () => <DcEventSetupTickets eventId={202} />,
  "tickets-edit": () => <DcEventSetupTickets eventId={202} edit={1} />,
  "tickets-paid": () => <DcEventSetupTickets eventId={205} />,
  "tickets-money": () => <DcEventSetupTickets eventId={205} />,
  "tickets-live": () => <DcEventSetupTickets eventId={203} />,
  "tickets-closed": () => <DcEventSetupTickets eventId={101} />,
  "agenda-empty": () => <DcEventSetupAgenda eventId={201} />,
  agenda: () => <DcEventSetupAgenda eventId={202} />,
  "agenda-add": () => <DcEventSetupAgenda eventId={202} open="session" />,
  "agenda-few": () => <DcEventSetupAgenda eventId={205} />,
  "agenda-live": () => <DcEventSetupAgenda eventId={203} />,
  "sponsors-empty": () => <DcEventSetupSponsors eventId={201} />,
  sponsors: () => <DcEventSetupSponsors eventId={202} />,
  "sponsors-add": () => <DcEventSetupSponsors eventId={202} open="new" />,
  team: () => <DcEventSetupTeam eventId={202} />,
  "team-empty": () => <DcEventSetupTeam eventId={201} />,
  "team-add": () => <DcEventSetupTeam eventId={202} open="volunteers" />,
  "team-cohost": () => <DcEventSetupTeam eventId={202} open="cohost" />,
  designs: () => <DcEventSetupDesigns eventId={202} />,
  features: () => <DcEventSetupFeatures eventId={202} />,
  "features-paid": () => <DcEventSetupFeatures eventId={205} />,
  links: () => <DcEventPromotionLinks eventId={202} />,
  "links-empty": () => <DcEventPromotionLinks eventId={201} />,
  "links-detail": () => <DcEventPromotionLinks eventId={202} open="l1" />,
  "links-new": () => <DcEventPromotionLinks eventId={202} open="new" />,
  posts: () => <DcEventPromotionPosts eventId={202} />,
  "posts-draft": () => <DcEventPromotionPosts eventId={201} />,
  "posts-approval": () => <DcEventPromotionPosts eventId={202} />,
  "posts-live": () => <DcEventPromotionPosts eventId={203} />,
  posters: () => <DcEventPromotionPosters eventId={202} />,
  "posters-closed": () => <DcEventPromotionPosters eventId={101} />,
  "posters-off": () => <DcEventPromotionPosters eventId={205} />,
  guests: () => <DcEventGuests eventId={202} />,
  "guests-empty": () => <DcEventGuests eventId={207} />,
  "guests-live": () => <DcEventGuests eventId={203} />,
  "guests-nomatch": () => <DcEventGuests eventId={203} />,
  "guests-bulk": () => <DcEventGuests eventId={101} picked={["g1", "g2", "g3"]} />,
  "guests-panel": () => <DcEventGuests eventId={101} open="g1" />,
  review: () => <DcEventReview eventId={202} preselect={2} />,
  "review-decided": () => <DcEventReview eventId={202} tab="decided" />,
  "review-one": () => <DcEventReview eventId={202} mode="one" />,
  "review-closed": () => <DcEventReview eventId={203} />,
  "review-done": () => <DcEventReview eventId={101} />,
  waitlist: () => <DcEventGuests eventId={205} />,
  refund: () => <DcEventGuests eventId={205} refund="g1" />,
  refunded: () => <DcEventGuests eventId={205} />,
  messages: () => <DcEventMessages eventId={202} />,
  "messages-compose": () => (
    <DcEventMessages
      eventId={202}
      // Figma F4.2's message, half written: to Confirmed, by email and app.
      compose={{ who: "CONFIRMED", push: true, subject: "Workshop tracks: pick yours by Friday", body: "Hi {{first_name}},\n\nSeats in the two workshop tracks are filling up. Choose yours from your ticket page by Friday 6 pm — after that we assign the rest.\n\nSee you on Sunday!" }}
    />
  ),
  "messages-live": () => <DcEventMessages eventId={203} update="Lunch moves to 13:15 — the keynote is running 15 minutes late." />,
  // Figma F4.7: the full page, half written, to everyone with a ticket on all three channels.
  "send-update": () => <DcEventSendUpdate eventId={203} draft={{ title: "Venue change", message: "We’ve moved to Hall B, 2nd floor — same time.", audience: "registered" }} />,
  "messages-after": () => <DcEventMessages eventId={101} />,
  "messages-empty": () => <DcEventMessages eventId={201} />,
  door: () => <DcEventDoor eventId={202} />,
  cards: () => <DcEventIdCards eventId={202} />,
  "cards-live": () => <DcEventIdCards eventId={203} />,
  "cards-again": () => <DcEventIdCards eventId={203} reprint={{ id: "r3", name: "Kiran V." }} />,
  "cards-after": () => <DcEventIdCards eventId={101} />,
  "live-prepare": () => <DcEventLive eventId={202} />,
  "live-run": () => <DcEventLive eventId={203} />,
  "live-empty": () => <DcEventLive eventId={205} view="run" />,
  "live-results": () => <DcEventLive eventId={101} />,
  activities: () => <DcEventActivities eventId={202} />,
  "activities-live": () => <DcEventActivities eventId={203} />,
  "activities-judging": () => <DcEventActivities eventId={203} view="judging" />,
  "activities-after": () => <DcEventActivities eventId={101} />,
  swag: () => <DcEventSwag eventId={202} />,
  "swag-live": () => <DcEventSwag eventId={203} />,
  "swag-after": () => <DcEventSwag eventId={101} />,
  "closeout-live": () => <DcEventCloseout eventId={203} />,
  closeout: () => <DcEventCloseout eventId={101} />,
  "closeout-report": () => <DcEventCloseout eventId={101} view="report" />,
  "closeout-done": () => <DcEventCloseout eventId={205} />,
  feedback: () => <DcEventFeedback eventId={202} />,
  "feedback-results": () => <DcEventFeedback eventId={101} />,
  certificates: () => <DcEventCertificates eventId={202} />,
  "certificates-issue": () => <DcEventCertificates eventId={101} />,
  "certificates-issued": () => <DcEventCertificates eventId={101} />,
  results: () => <DcEventResults eventId={202} />,
  "results-placed": () => <DcEventResults eventId={101} />,
  "results-shown": () => <DcEventResults eventId={205} />,
  money: () => <DcEventMoney eventId={205} />,
  "money-merch": () => <DcEventMoney eventId={101} />,
  "guest-data": () => <DcEventGuestData eventId={101} />,
  bell: () => <DcHome />,
  "state-error": () => <DcErrorState code={503} onRetry={() => undefined} />,
  "state-no-access": () => <DcNoAccess what="Money" who="owners" owner="an owner" />,
  "new-event": () => (
    <React.Suspense>
      <DcEventNew />
    </React.Suspense>
  ),
  "guest-data-plan": () => <DcEventGuestData eventId={202} />,
  "guest-data-cleared": () => <DcEventGuestData eventId={205} />,
  devices: () => <DcEventDevices eventId={202} />,
  "devices-live": () => <DcEventDevices eventId={203} />,
  "devices-after": () => <DcEventDevices eventId={101} />,
  "door-live": () => <DcEventDoor eventId={203} />,
  "door-report": () => <DcEventDoor eventId={101} />,
  automatic: () => <DcEventAutomaticEmails eventId={202} />,
  "automatic-paid": () => <DcEventAutomaticEmails eventId={205} />,
  "automatic-live": () => <DcEventAutomaticEmails eventId={203} />,
  "automatic-after": () => <DcEventAutomaticEmails eventId={101} />,
  "automatic-resend": () => <DcEventAutomaticEmails eventId={202} resend="REQUEST_APPROVED" />,
  "email-edit": () => <DcEventEmailEdit eventId={202} stage="request_received" />,
  // F29.1/F29.2 (before the day, owner 11 Dec): the upcoming event's log.
  log: () => <DcEventDeliveryLog eventId={202} />,
  // Figma F4.5: the closed event's log, problems first, Meera's address open to fix.
  "log-after": () => <DcEventDeliveryLog eventId={101} fix="f1" />,
  "log-fix": () => <DcEventDeliveryLog eventId={202} fix="d1" />,
  "log-sending": () => <DcEventDeliveryLog eventId={203} />,
};

const DOOR: Record<string, () => React.ReactNode> = {
  "auth-login": () => (
    <DcAuthFrame>
      <DcAuthHeading title="Sign in to your club" body="Use the club’s login or your own team login, or Google." />
      <LoginForm usernamePlaceholder="your_club" forgotPasswordHref="/forgot-password" />
      <p className="dc-small mt-6 text-center text-dc-text">
        New to MyOtherApp? <a href="/signup" className="dc-small-medium text-dc-ink">Start a club</a>
      </p>
    </DcAuthFrame>
  ),
  "auth-forgot": () => (
    <DcAuthFrame>
      <DcAuthHeading title="Reset your password" />
      <ForgotPassword />
    </DcAuthFrame>
  ),
  "auth-signup": () => (
    <DcAuthFrame wide headline="Bring your club to MyOtherApp" points={["Apply in a few minutes", "We review it, usually within a day", "Then 14 days of Pro free, no card needed"]}>
      <SignupFlow initialPlan="free" initialCycle="monthly" />
    </DcAuthFrame>
  ),
};

const ago = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

export function DcPreview({ screen }: { screen: string }) {
  const qc = useQueryClient();
  // Seeded once, before the first render reads the cache.
  React.useState(() => {
    const forever = { updatedAt: Date.now() + 3_600_000 };
    qc.setDefaultOptions({ queries: { staleTime: Infinity, retry: false, refetchInterval: false } });
    qc.setQueryData(["club-overview", 30], homeOverview, forever);
    // D1's footer: this month's sends against the plan (only the home draws it from this read).
    if (screen === "home") qc.setQueryData([...MESSAGE_USAGE_KEY, "month"], messageUsageSchema.parse(homeMessageUsage), forever);
    qc.setQueryData([...qk.clubs.self(), "dashboard"], clubPulse, forever);
    qc.setQueryData(qk.clubs.self(), myClub, forever);
    qc.setQueryData(["club-access", "list"], accessListSchema.parse(accessList), forever);
    // Batch 6/7 sections with no Figma frame yet (teams, payouts) stay off in previews, as on a server without them.
    qc.setQueryData(["club-access", "teams"], { pages: [null], pageParams: [null] }, forever);
    qc.setQueryData(["club-payouts"], { pages: [null], pageParams: [null] }, forever);
    // O26 (BATCH6 E6): the club's own login on a server with teams: "Owner · Core team" under the name.
    // F8.6 is drawn for a committee admin ("Ask the owner"); every other frame for the club's own login.
    qc.setQueryData(["club-access", "me"], screen === "tickets-money" ? { role: "admin", role_label: "Admin", role_description: "", can: OWNER_CAN, club_id: 1, club_name: myClub.name, member: null, team_name: "Core team", role_line: "Admin · Core team" } : { role: "owner", role_label: "Owner", role_description: "", can: OWNER_CAN, club_id: 1, club_name: myClub.name, member: null, team_name: "Core team", role_line: "Owner · Core team" }, forever);
    // F8.6: the club's Pro trial runs out on 30 Dec with no plan picked, before the event on 9 Jan.
    if (screen === "tickets-money") for (const [key, data] of planEndsSeeds()) qc.setQueryData(key, data, forever);
    // F8.2 draws a club with its own Razorpay; F8.6 (tickets-money) and every other frame, one without.
    qc.setQueryData(GATEWAY_KEY, screen === "tickets-paid" ? { ...gatewayNotConnected, connected: true, status: "active", mode: "live", key_id: "rzp_live_preview" } : gatewayNotConnected, forever);
    // Every Figma frame draws the bell with its unread dot, so every preview has unread alerts.
    {
      const at = (m: number) => new Date(Date.now() - m * 60_000).toISOString();
      qc.setQueryData(["club-alerts"], {
        unread: 3,
        items: [
          { id: 1, kind: "requests_pending", title: "2 sign-ups to review", body: "Students waiting since 08:50", link: "/v2/events/203/guests/review", data: { event_name: "Gemini Hackathon · today" }, created_at: at(12), read: false },
          { id: 2, kind: "device_offline", title: "Gate 2 phone went offline", body: "4 check-ins waiting to send", link: null, data: { event_name: "Gemini Hackathon · today" }, created_at: at(8), read: false },
          { id: 3, kind: "cohost_invite", title: "Women Techmakers Kochi invited you to co-host", body: "IWD Kochi 2027 · Sat 6 Mar", link: null, data: {}, created_at: at(60 * 26), read: false },
          { id: 4, kind: "plan_usage", title: "80% of this month’s messages used", body: "Plan & messages · resets 1 Jan", link: null, data: {}, created_at: at(60 * 24 * 3), read: true },
        ],
      }, forever);
    }
    qc.setQueryData(["event-categories"], [{ id: 1, name: "Workshop" }, { id: 2, name: "Talk" }, { id: 3, name: "Hackathon" }, { id: 4, name: "Meetup" }], forever);
    // Events: nothing upcoming (E1), one past event (E2), one invitation.
    const list = (scope: string, items: unknown[], extra: object = {}) =>
      qc.setQueryData(qk.events.list({ search: undefined, scope, sort: undefined, role: undefined, offset: 0, limit: 20, ...extra }), clubEventPageSchema.parse({ items, total: items.length, offset: 0, limit: 20 }), forever);
    list("upcoming", []);
    list("past", [geminiRow]);
    list("all", [geminiRow]);
    list("now", []);
    list("draft", []);
    qc.setQueryData(qk.events.list({ scope: "past", sort: "latest", offset: 0, limit: 1 }), clubEventPageSchema.parse({ items: [geminiRow], total: 1, offset: 0, limit: 1 }), forever);
    qc.setQueryData(qk.events.list({ scope: "past", sort: "latest", offset: 0, limit: 6 }), clubEventPageSchema.parse({ items: [geminiRow], total: 1, offset: 0, limit: 6 }), forever);
    // Club › People (F33).
    qc.setQueryData(["followers", "insights"], followersInsights, forever);
    qc.setQueryData(["followers", "list", { segment: "all", sort: "newest", offset: 0, limit: 25 }], followersList, forever);
    qc.setQueryData(["clubs", "speakers", "list", "", 1, 25], clubSpeakers, forever);
    qc.setQueryData(["clubs", "speakers", "one", 34], speakerDetail, forever);
    qc.setQueryData(["contacts", {}, 1, 25], contactsPage, forever);
    qc.setQueryData(["contacts", {}, 1, 8], contactsPage, forever);
    // Club › Inbox (F34).
    {
      const ago = (m: number) => new Date(Date.now() - m * 60_000).toISOString();
      const on = screen !== "inbox-none";
      qc.setQueryData(["whatsapp", "account"], accountSchema.parse({ available: true, connected: on, status: on ? "connected" : null, display_phone_number: "+91 ••••• ••450", verified_name: "GDG Cloud Trivandrum" }), forever);
      qc.setQueryData(["mailbox", "status"], mailboxSchema.parse({ available: true, set_up: on, address: "gdgcloudtvm@myotherapp.in", state: "open", can_mail: on, can_manage: true, credits_left: 1688 }), forever);
      // The sidebar's "Inbox 3" (Figma D1, F42.1): 2 WhatsApp + 1 mail waiting unread.
      qc.setQueryData(["whatsapp", "summary"], { unread_total: on ? 2 : 0, unread_conversations: on ? 2 : 0, waiting: on ? 2 : 0, mine: 0 }, forever);
      qc.setQueryData(["mailbox", "summary"], { unread_total: on ? 1 : 0, unread_threads: on ? 1 : 0, spam_unread: 0, archive_unread: 0 }, forever);
      const conv = (id: number, name: string, text: string, m: number) => ({ id, phone: "+91 98470 00000", profile_name: name, contact: { name, events: [] }, status: "open", unread_count: 1, awaiting_reply: true, last_message: { direction: "in", type: "text", preview: text, status: "", at: ago(m) }, last_inbound_at: ago(m), window_open: true });
      const busy = screen === "inbox";
      const page = (items: unknown[]) => ({ pages: [conversationListSchema.parse({ items, total: items.length, unread_total: items.length })], pageParams: [0] });
      qc.setQueryData(["whatsapp", "conversations", "unanswered", "", null], page(busy ? [conv(1, "Fathima K.", "Can I bring my laptop charger to the hall?", 20), conv(2, "Kevin J.", "Is there a waitlist for Flutter Forward?", 110)] : []), forever);
      qc.setQueryData(["whatsapp", "conversations", "mine", "", null], page(busy ? [conv(1, "Fathima K.", "Can I bring my laptop charger to the hall?", 20)] : []), forever);
      const thread = (id: number, from: string, subject: string, m: number) => ({ id, folder: "inbox", subject, participants: [from], message_count: 1, unread_count: 1, last_message_at: ago(m), last_inbound_at: ago(m), last_outbound_at: null, last_from: from, snippet: subject, has_attachments: false, mailbox: null });
      qc.setQueryData(["mailbox", "threads", "inbox", "", false, null], { pages: [{ items: busy ? [thread(7, "Gokul S.", "Refund for Flutter Forward — train cancelled", 60 * 26), thread(8, "Priya R.", "Judging rubric — final version attached", 60 * 50)] : [], total: busy ? 2 : 0, counts: {} }], pageParams: [0] }, forever);
      qc.setQueryData(["whatsapp", "saved-replies"], { items: [{ id: 1, title: "Parking and entry", body: "Gate 2, show your QR at the door." }, { id: 2, title: "Refunds", body: "Up to 48 h before, minus fees." }, { id: 3, title: "Certificate not received", body: "We’ll resend it — check the address on your ticket." }] }, forever);
    }
    // Club › Posts & templates (F35).
    {
      const post = (id: string, body: string, days: number, extra: object = {}) => ({ id, body, image: null, kind: "post", poll: null, pinned: false, notify_followers: true, likes: 40 - days, comments: 6, views: 1240 - days * 40, liked: false, created_at: new Date(Date.now() - days * 864e5).toISOString(), awaiting_reply: false, engagement: 0, ...extra });
      const items = [
        post("p1", "Hackathon winners 🏆\nPocketTutor, FloodWatch and StandupBot take the prizes — thank you to every team that built through the night.", 3, { pinned: true }),
        post("p2", "Flutter Forward Kochi — tickets open\nEarly bird ends Fri 18 Dec. Students ₹299.", 6),
        post("p3", "Which talk should we bring back in January?", 9, { kind: "poll", poll: { options: [], votes: 212, voted_option_id: null } }),
      ];
      qc.setQueryData(["threads", "page", { scope: "all", sort: "newest", offset: 0, limit: 12 }], { items, total: 12, limit: 12, offset: 0, counts: {} }, forever);
      const tpl = (id: string, label: string, stage: string, subject: string, events: number, customised = 0) => ({ id, label, name: label, stage, subject, enabled: true, usage: { events, customised, off: 0, sends: 1904, recipients: 1800, bounced: 0 } });
      qc.setQueryData([...qk.clubs.self(), "emails", "overview"], { templates: [tpl("t1", "Ticket confirmation", "INVITE", "Your ticket — {event name}", 6, 1), tpl("t2", "Reminder — day before", "PRE_EVENT", "See you tomorrow at {venue}", 6), tpl("t3", "Thank you + certificate", "POST_EVENT", "Thank you for coming", 5), tpl("t4", "Doors are open", "REMINDER", "We’re letting people in", 4)] }, forever);
      const item = (id: string, name: string, price: number, stock: number | null, left: number, free: string[], variants: string[], held = 0) => ({ id, name, description: null, photo_url: null, photo_key: null, price, stock, variants: variants.map((label) => ({ label, stock: null, sold: 0, left: Math.round(left / variants.length) })), available_roles: null, free_roles: free, on_sale: price > 0, sort_order: 0, sold: 0, held, left, earned: 0, events: [] });
      qc.setQueryData(CATALOGUE_KEY, [item("m1", "Club T-shirt", 499, 160, 120, ["speaker", "volunteer"], ["S", "M", "L", "XL", "XXL"], 40), item("m2", "Sticker sheet", 0, 1200, 1100, ["attendee"], []), item("m3", "Club hoodie", 899, 60, 9, [], ["S", "M", "L", "XL"]), item("m4", "Speaker kit", 0, 20, 14, ["speaker"], [])], forever);
    }
    // Club › Grow (F36).
    {
      const lk = LINKS[202] as { links: object[] };
      qc.setQueryData(["links", "club", "overview", 30], linksOverviewSchema.parse({ ...LINKS[202], scope: "club", links: lk.links }), forever);
      const code = (id: number, c: string, kind: string, value: number, event: string | null, uses: number, max: number | null, per: number | null, ends: string | null, off: number) => ({ id, code: c, kind, value, event_id: event ? 202 : null, event_name: event, ticket_type_ids: null, starts_at: null, ends_at: ends, max_uses: max, per_person_limit: per, is_active: true, uses, discount_total: off, status: "active", created_at: null });
      qc.setQueryData(["ticketing", "codes", "club"], discountCodeSchema.array().parse([code(1, "STUDENT50", "percent", 50, "Flutter Forward Kochi", 61, 100, null, "2027-01-08T18:00:00Z", 5490), code(2, "EARLYGDG", "amount", 100, "Flutter Forward Kochi", 18, null, 1, "2026-12-18T18:00:00Z", 1800), code(3, "SPEAKERFRIEND", "percent", 100, null, 4, 20, 1, null, 130)]), forever);
      qc.setQueryData(["club-site"], { template: "meridian", headline: null, subline: null, default_headline: "GDG Cloud Trivandrum", default_subline: "Cloud, AI and community meetups in Thiruvananthapuram", published_at: "2026-11-13T10:00:00Z", stale: false, url: "https://gdgcloudtvm.myotherapp.in", slug: "gdgcloudtvm", templates: [{ key: "meridian", name: "Meridian" }], tracking: { link_id: "w1", code: "site", short_url: "https://myotherapp.in/l/site" } }, forever);
      qc.setQueryData(["club-site", "analytics", 30], { published: true, days: 30, link: null, visits: 9340, visitors: 6120, signups: 212, came: 160, follows: 86 }, forever);
    }
    if (screen.startsWith("settings-")) for (const [key, data] of settingsSeeds()) qc.setQueryData(key, data, forever);
    // Help panel (F30.4).
    qc.setQueryData([...HELP_KEY, "answers"], [
      { id: 1, topic: "dashboard", question: "Who can see the guest data I keep?", answer: "Kept contacts sit in Club › People › Contacts. Only teammates who can see guests’ contacts see them." },
      { id: 2, topic: "dashboard", question: "Can I undo clearing a guest list?", answer: "No. Cleared details are gone for good; names, emails and check-ins stay." },
      { id: 3, topic: "tickets", question: "Why did a guest not get their ticket?", answer: "Open them in Guests and press Resend ticket." },
    ], forever);
    qc.setQueryData([...HELP_KEY, "topics"], [{ key: "dashboard", label: "Club dashboard" }, { key: "tickets", label: "Tickets and registration" }], forever);
    // Breadcrumb event switcher (F30.2).
    const jump = [
      { ...geminiRow, id: 203, name: "Gemini Hackathon", status: "live" },
      { ...geminiRow, id: 202, name: "Build with AI · Kochi", status: "published" },
      { ...geminiRow, id: 201, name: "Flutter Study Jam", status: "draft", event_datetime: null },
      { ...geminiRow, id: 101 },
    ];
    qc.setQueryData(qk.events.list({ scope: "all", sort: "latest", offset: 0, limit: 8 }), clubEventPageSchema.parse({ items: jump, total: jump.length, offset: 0, limit: 8 }), forever);
    qc.setQueryData([...qk.events.all, "figures"], eventsFigures, forever);
    if (screen === "events-season") {
      // F42.1: a busy season — four upcoming, four things waiting, one invitation.
      const rows = seasonRows();
      qc.setQueryData(qk.events.list({ search: undefined, scope: "upcoming", sort: undefined, role: undefined, offset: 0, limit: 20 }), clubEventPageSchema.parse({ items: rows, total: rows.length, offset: 0, limit: 20 }), forever);
      qc.setQueryData([...qk.events.all, "figures"], seasonFigures(), forever);
    }
    qc.setQueryData([...INVITATIONS_KEY, "pending"], pendingInvites, forever);
    // Social posting: off on this server, except the approval screen (F15.2).
    const social = screen === "posts-approval";
    qc.setQueryData(["social", "platforms"], social ? platformsSchema.parse(socialPlatformsOn) : null, forever);
    if (social) {
      qc.setQueryData(["social", "accounts"], accountsSchema.parse(socialAccounts), forever);
      qc.setQueryData(["social", "settings"], settingsSchema.parse({ approval_required: true }), forever);
      qc.setQueryData(["social", "event", 202, "posts"], eventPostsSchema.parse(socialPosts), forever);
    }
    // Event overview, one event per stage.
    for (const o of Object.values(OVERVIEWS)) {
      qc.setQueryData(qk.events.detail(o.id), o.detail, forever);
      qc.setQueryData([...qk.events.detail(o.id), "summary"], eventSummarySchema.parse(screen === "event-closed" && o.id === 101 ? { ...o.summary, ...F14_SUMMARY } : screen === "closeout-live" && o.id === 203 ? { ...o.summary, ...F92_SUMMARY } : o.summary), forever);
      qc.setQueryData([...qk.events.detail(o.id), "analytics"], eventAnalyticsSchema.parse(overviewAnalytics), forever);
      qc.setQueryData(offersKey(o.id), { item_ids: [] }, forever);
      qc.setQueryData([...TICKETING_KEY, "types", o.id], null, forever);
      qc.setQueryData([...answersKey(o.id), "summary"], o.id === 201 ? null : answersSummarySchema.parse(formAnswered), forever);
      const t = TICKETS[o.id];
      if (t) {
        qc.setQueryData([...TICKETING_KEY, "types", o.id], ticketTypesSchema.parse(t.types), forever);
        qc.setQueryData([...TICKETING_KEY, "sales", o.id], salesSchema.parse(t.sales), forever);
        qc.setQueryData([...TICKETING_KEY, "codes", o.id], t.codes ? t.codes.map((c) => discountCodeSchema.parse(c)) : null, forever);
        qc.setQueryData([...TICKETING_KEY, "waitlist", o.id, "all", "", ""], waitlistSchema.parse(t.waitlist), forever);
      }
      qc.setQueryData(cohostsKey(o.id), cohostListingSchema.parse(o.id === 202 ? cohostListing : { ...cohostListing, event_id: o.id, slots_left: 5, items: [] }), forever);
      qc.setQueryData(qk.events.volunteers(o.id), o.id === 202 ? volunteers : [], forever);
      for (const [kind, l] of Object.entries(LAYOUTS)) qc.setQueryData([...qk.eventDesigns.detail(o.id, kind, "event_default"), "layout"], l, forever);
      // Registrations under review: 202 open with 7 waiting, 203 live with 3 still waiting, 101 all decided.
      const rc: Record<number, Record<string, number>> = { 202: { pending: 41, approved: 141, declined: 12 }, 203: { pending: 3, approved: 158, declined: 14 }, 101: { pending: 0, approved: 389, declined: 996, withdrawn: 12, closed: 0 } };
      const c = rc[o.id] ?? { pending: 0 };
      const places = null; // F3.1: "no cap on places"
      const rq = (status: string, n: number) => qc.setQueryData(["registration-requests", o.id, "list", status, "", "", "", ""], { pages: [requestPageSchema.parse(requestPage(status, n, c, o.id, places))], pageParams: [null] }, forever);
      qc.setQueryData(["registration-requests", o.id, "counts"], requestPageSchema.parse(requestPage("pending", 0, c, o.id, places)), forever);
      rq("pending", Math.min(o.id === 202 ? 6 : 7, c.pending ?? 0));
      rq("approved", (c.approved ?? 0) ? 6 : 0);
      rq("declined", (c.declined ?? 0) ? 4 : 0);
      rq("withdrawn", (c.withdrawn ?? 0) ? 2 : 0);
      rq("all", 7);
      const lk = LINKS[o.id];
      if (lk) qc.setQueryData(["links", "event", o.id, "overview", 30], linksOverviewSchema.parse(lk), forever);
      if (o.id === 202) qc.setQueryData(["links", "event", 202, "detail", "l1", 30], linkDetailSchema.parse(linkDetail), forever);
      const kit = SHARE_KITS[o.id];
      if (kit) qc.setQueryData(["social", "event", o.id, "share-kit", "all"], shareKitAllSchema.parse(kit), forever);
      const off = o.id === 205;
      qc.setQueryData([...qk.events.detail(o.id), "posters", "settings"], posterSettingsSchema.parse(off ? { ...posterSettings, enabled: false } : posterSettings), forever);
      qc.setQueryData([...qk.events.detail(o.id), "posters", "stats"], posterStatsSchema.parse(off ? { ...posterStats(false), posters_made: 0, top: [], link_clicks: 0, link_uniques: 0, registrations: 0, by_moment: {} } : posterStats(o.id === 101)), forever);
      for (const f of ["square", "portrait", "story"]) qc.setQueryData([...qk.eventDesigns.forEvent(o.id), "poster", "default", f, "v2"], posterBoardSchema.parse({ ...posterBoard, format: f }), forever);
      // The guest list: the page's rows, and one-row reads for the chips' counts.
      const totals: Record<number, { all: number; inside: number; nd: number }> = { 205: { all: 214, inside: 0, nd: 0 }, 201: { all: 0, inside: 0, nd: 0 }, 202: { all: 182, inside: 0, nd: 3 }, 203: { all: 389, inside: 212, nd: 1 }, 101: { all: 389, inside: 288, nd: 1 } };
      const t0 = totals[o.id] ?? { all: 0, inside: 0, nd: 0 };
      // F2.3 (the day, 203): its own delivery words and arrival times (Figma: Delivered, Delivered, Read, Read, …; In · 10:09 / 08:47 / 08:31).
      // F2.5 (101 after the day) draws the same delivery words as F2.3; F2.1 (202) has its own.
      const day203 = (g: (typeof GUESTS)[number]) => (o.id === 203 ? { ...g, ...(GUESTS_DAY[g.id] ?? {}) } : o.id === 101 ? { ...g, ticket_deliveries: GUESTS_DAY[g.id]?.ticket_deliveries ?? g.ticket_deliveries } : g);
      const rowsFor = (pick: (g: (typeof GUESTS)[number]) => boolean, attended?: boolean) => GUESTS.filter(pick).map((g) => registrationSchema.parse({ ...day203(g), event_id: o.id, is_attended: attended ?? (o.id === 202 ? false : g.is_attended) }));
      const page = (items: unknown[], total: number, limit: number) => ({ items, total, offset: 0, limit, next: null, previous: null });
      const reg = (q: object, data: object) => qc.setQueryData([...qk.events.registrations(o.id), { eventId: o.id, offset: 0, ...q }], data, forever);
      const all = t0.all ? rowsFor(() => true) : [];
      reg({ limit: 50 }, page(all, t0.all, 50));
      reg({ limit: 50, isAttended: false }, page(rowsFor(() => true, false), t0.all - t0.inside, 50));
      reg({ limit: 50, isAttended: true }, page(rowsFor(() => true, true), t0.inside, 50));
      reg({ limit: 50, search: "joel mathew" }, page([], 0, 50));
      reg({ limit: 1 }, page(all.slice(0, 1), t0.all, 1));
      reg({ limit: 1, isAttended: true }, page(all.slice(0, 1), t0.inside, 1));
      reg({ limit: 1, delivery: "not_delivered" }, page(all.slice(0, 1), t0.nd, 1));
      reg({ limit: 1, role: "speaker" }, page(all.slice(0, 1), t0.all ? 6 : 0, 1));
      qc.setQueryData([...qk.events.registrations(o.id), "missing-count"], 0, forever);
      // BATCH6 E4: walk-ups at the door (F2.4's chip: 4 on the day event).
      qc.setQueryData([...qk.events.registrations(o.id), "counts"], { walk_ups: o.id === 203 ? 4 : o.id === 101 ? 6 : 0 }, forever);
      // F2.5/F2.6: Figma's "33 gave their ticket back".
      qc.setQueryData([...qk.events.registrations(o.id), "given-back"], o.id === 101 ? Array.from({ length: 33 }, (_, k) => k + 1).map((i) => givenBackSchema.parse({ registration_id: `b${i}`, full_name: ["Nikhil R", "Devika S", "Hari K"][i - 1] ?? `Guest ${i}`, email: `guest${i}@example.com`, reason: i === 1 ? "Exam moved to that day" : "", cancelled_at: ago(300 + i), cancelled_by: "attendee" })) : [], forever);
      qc.setQueryData([...qk.events.detail(o.id), "deliveries", "summary", "ticket"], deliverySummarySchema.parse(deliverySummary(t0.all, o.id === 203 || o.id === 101 ? 0 : 3)), forever);
      qc.setQueryData([...qk.events.registrations(o.id), "profile", "g1"], guestProfileSchema.parse(guestProfile), forever);
      qc.setQueryData(["event-payments", o.id], o.id === 205 ? eventPaymentsSchema.parse(payments205) : eventPaymentsSchema.parse({ items: [], totals: { payments: 0, captured: 0, refunded: 0 } }), forever);
      // Messages (F4).
      const ek = [...qk.events.detail(o.id), "emails"];
      qc.setQueryData([...ek, "list"], templatesSchema.parse(journeyTemplates(String((o.detail as { event_datetime?: string }).event_datetime ?? new Date().toISOString()), o.id === 203 ? "live" : o.id === 101 ? "after" : "before")), forever);
      qc.setQueryData([...qk.events.detail(o.id), "messages", "list", 1, 20], messagePageSchema.parse(o.id === 201 ? { items: [], total: 0, page: 1, pageSize: 20 } : o.id === 203 ? sentMessagesDay : sentMessages), forever);
      qc.setQueryData([...ek, "context"], emailContextSchema.parse(emailContext), forever);
      if (o.id === 101) qc.setQueryData([...qk.events.detail(o.id), "messages", "after"], afterEventSchema.parse(afterEvent), forever);
      qc.setQueryData([...ek, "review"], reviewEmailsSchema.parse(reviewEmails(o.id)), forever);
      for (const [st, c] of [["REQUEST_RECEIVED", 12], ["REQUEST_APPROVED", 141], ["REQUEST_APPROVED_PAY", 6], ["REQUEST_DECLINED", 9]] as const) qc.setQueryData([...ek, "review", "count", st], { eligible: c, withoutEmail: 0 }, forever);
      for (const [who, c] of [["ALL", 182], ["CHECKED_IN", 212], ["NOT_CHECKED_IN", 177], ["CONFIRMED", 141], ["WAITING_FOR_REVIEW", 41]] as const) qc.setQueryData([...ek, "audience", { who, roles: [] }], { recipients: c, withoutEmail: 0 }, forever);
      qc.setQueryData([...qk.notifications.all, "audience", o.id], pushAudienceSchema.parse({ event: { id: o.id, name: "Build with AI", starts_at: null }, registered: 182, checked_in: 0, reachable: 141, by_audience: { all: { people: 182, reachable: 141 }, attendees: { people: 0, reachable: 0 }, non_attendees: { people: 182, reachable: 141 } } }), forever);
      qc.setQueryData(["live", o.id, "updates"], updatesPageSchema.parse(liveUpdates), forever);
      // GET /updates/reach (batch 13): F4.3 in the house by app + WhatsApp; F4.7 everyone on all three.
      for (const [aud, ch, r] of updateReach) qc.setQueryData(["live", o.id, "updates", "reach", aud, ch], updateReachSchema.parse({ audience: aud, channels: ch.split(","), reach: r, pushes_left_today: 7, pushes_limit: 10 }), forever);
      // Door (F5): the team, and the admissions as the live list and the report ask for them.
      qc.setQueryData([...qk.events.detail(o.id), "team"], doorTeamSchema.parse(doorTeam(o.id === 203 || o.id === 101)), forever);
      qc.setQueryData([...qk.events.detail(o.id), "check-ins", { eventId: o.id, order: "newest", page: 1, pageSize: 20 }], checkInLogSchema.parse(checkInLog(false)), forever);
      qc.setQueryData([...qk.events.detail(o.id), "check-ins", { eventId: o.id, order: "newest", page: 1, pageSize: 1 }], checkInLogSchema.parse(checkInLog(true)), forever);
      // Devices (F18).
      qc.setQueryData([...qk.events.detail(o.id), "kiosks"], (o.id === 203 ? DEVICES.live : o.id === 101 ? DEVICES.after : DEVICES.plan).map((x) => kioskDeviceSchema.parse(x)), forever);
      // ID cards (F11).
      const idk = [...qk.events.detail(o.id), "idcards"];
      qc.setQueryData([...idk, "summary"], cardSummarySchema.parse(cardSummary(o.id === 203 || o.id === 101)), forever);
      qc.setQueryData([...idk, "print-stations", "printers"], (o.id === 203 ? PRINTERS.live : PRINTERS.plan).map((x) => printerSchema.parse(x)), forever);
      qc.setQueryData([...idk, "print-stations", "queue", "all"], printQueueSchema.parse(printQueue), forever);
      qc.setQueryData([...idk, "jobs"], printJobs.map((x) => printJobSchema.parse(x)), forever);
      // Live room (F6).
      const room = liveRoom(o.id === 203 ? "live" : o.id === 101 ? "after" : "plan");
      qc.setQueryData(["live", o.id, "quiz"], quizSchema.parse(room.quiz), forever);
      qc.setQueryData(["live", o.id, "quiz", "rounds"], room.rounds.map((x) => roundSummarySchema.parse(x)), forever);
      qc.setQueryData(["live", o.id, "quiz", "host", "current"], hostStateSchema.parse(room.host), forever);
      qc.setQueryData(["live", o.id, "questions"], qaBoardSchema.parse(room.qa), forever);
      qc.setQueryData(["live", o.id, "questions", "waiting"], o.id === 203 ? 6 : null, forever); // F1.3 "Q&A to review 6"
      qc.setQueryData(["live", o.id, "polls"], room.polls.map((x) => pollSchema.parse(x)), forever);
      qc.setQueryData(["live", o.id, "feedback"], feedbackSchema.parse(room.feedback), forever);
      qc.setQueryData(["live", o.id, "quiz", "winners", "r1", 10], room.winners.map((x) => winnerSchema.parse(x)), forever);
      // Activities (F19).
      const act = activities(o.id, o.id === 203 ? "live" : o.id === 101 ? "after" : "plan");
      qc.setQueryData(["competition", o.id], competitionSchema.parse(act.competition), forever);
      qc.setQueryData([...qk.events.detail(o.id), "quests", "admin"], questAdminSchema.parse(act.quest), forever);
      qc.setQueryData([...qk.events.detail(o.id), "quests", "dashboard"], questDashboardSchema.parse(act.questDash), forever);
      qc.setQueryData([...qk.events.detail(o.id), "games", "settings"], gameSettingsSchema.parse(act.games), forever);
      // Swag & merch (F14).
      const sw = swag(o.id, o.id === 203 ? "live" : o.id === 101 ? "after" : "plan");
      qc.setQueryData([...qk.events.detail(o.id), "merch", "items"], sw.merch.map((x) => merchItemSchema.parse(x)), forever);
      qc.setQueryData(["store", o.id, "items"], sw.store.map((x) => storeItemSchema.parse(x)), forever);
      qc.setQueryData(["store", o.id, "summary"], storeSummarySchema.parse(sw.summary), forever);
      // Closeout (F9, F21, F20).
      // F9.4 draws the Gemini Hackathon with its certificates issued.
      const co = closeout(o.id, o.id === 203 ? "live" : o.id === 205 || (screen === "certificates-issued" && o.id === 101) ? "done" : o.id === 101 ? "after" : "plan");
      // F1.4 (the closed overview) draws its own closeout state: a free event, the report made but not sent, guest data not chosen yet, 24 replies with themes.
      if (screen === "event-closed" && o.id === 101) Object.assign(co, f14Closeout(co));
      // F9.2 (25 minutes before the end): Figma's swag reads "a T-shirt".
      // F9.4: issued the evening the Gemini Hackathon ended (Sun 20 Dec).
      if (screen === "certificates-issued" && o.id === 101) co.certList.items = co.certList.items.map((c) => ({ ...c, issued_at: "2026-12-20T18:40:00+05:30" }));
      if (screen === "closeout-live" && o.id === 203) co.figures.merch = co.figures.merch.map((m) => ({ ...m, name: "T-shirt" }));
      const ck = [...qk.events.detail(o.id), "closeout"];
      qc.setQueryData([...ck, "settings"], closeoutSettingsSchema.parse(co.settings), forever);
      qc.setQueryData([...ck, "figures"], figuresSchema.parse(co.figures), forever);
      qc.setQueryData([...ck, "reports"], co.reports.map((x) => reportSchema.parse(x)), forever);
      qc.setQueryData([...ck, "retention"], retentionStatusSchema.parse(co.retention), forever);
      if (o.id === 101 || o.id === 205 || o.id === 203) qc.setQueryData(["finance", "event", o.id, "", ""], { ...financeSummarySchema.parse(co.finance), income_by_category: co.finance.income_by_category }, forever);
      // F9.1 draws the setup before any design exists ("Not made yet").
      qc.setQueryData([...qk.events.detail(o.id), "certificates", "summary"], certificateSummarySchema.parse(screen === "certificates" ? { ...co.certs, design_version: 0 } : co.certs), forever);
      // BATCH9/10 certificate-after-feedback has no Figma frame: off in previews, as on a server without it.
      qc.setQueryData([...qk.events.detail(o.id), "certificates", "settings"], null, forever);
      qc.setQueryData(["ticket-transfers", o.id], null, forever); // BATCH14 transfers: no Figma frame yet
      qc.setQueryData([...qk.events.detail(o.id), "certificates", "issue-preview", { audience: "checked_in", roles: [] }], issuePreviewSchema.parse(co.issuePreview), forever);
      // F9.3 (batch 12 sample-preview): the design for a sample guest — Figma's own drawing stands in for the render.
      qc.setQueryData([...qk.events.detail(o.id), "certificates", "sample-preview"], samplePreviewSchema.parse({ image_url: "/dc-preview/certificate-sample.png", made_at: "2026-12-17T11:00:00+05:30", design_version: 2, serial: "GH-0001", sample_name: "Meera T.", guests: 288, guests_basis: "checked_in", estimate: { minutes: 2, per_minute: 150, text: "Takes about 2 minutes" } }), forever);
      qc.setQueryData([...qk.events.detail(o.id), "certificates", "list", { eventId: o.id, page: 1, pageSize: 25 }], certificatePageSchema.parse(co.certList), forever);
      qc.setQueryData([...qk.events.detail(o.id), "deliveries", "channels"], deliveryChannelsStateSchema.parse(co.channels), forever);
      // Results (F20): tracks and places from the hackathon; 101 placed, 205 placed and shown.
      const compR = o.id === 205 ? activities(205, "after").competition : act.competition;
      if (o.id === 205) qc.setQueryData(["competition", o.id], competitionSchema.parse({ ...compR, settings: { ...compR.settings, leaderboard_public: true }, figures: { ...compR.figures, scored_pairs: compR.figures.submitted * compR.figures.judges } }), forever);
      const placedR = o.id === 101 || o.id === 205;
      const tracksR = compR.tracks.map((tr) => {
        const ts = compR.teams.filter((t) => t.track_id === tr.id && t.score != null).sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
        return { id: tr.id, name: tr.name, teams: compR.teams.filter((t) => t.track_id === tr.id).map((t) => ({ id: t.id, name: t.name, position: placedR && ts.indexOf(t) >= 0 && ts.indexOf(t) < 2 ? ts.indexOf(t) + 1 : null, members: t.members.map((m) => ({ registration_id: m.registration_id, full_name: m.name })) })) };
      });
      qc.setQueryData(["results", o.id], resultsSchema.parse({ ...co.results, tracks: tracksR }), forever);
      qc.setQueryData(["club", "event", o.id, "reviews"], co.reviews, forever);
      if (o.id === 205 || o.id === 101) qc.setQueryData(["live", o.id, "feedback"], feedbackSchema.parse(co.feedbackSent), forever);
      // Delivery log (F29): tallies per kind and the first page of each view.
      const sendingNow = o.id === 203;
      // F2.4/F2.5/F2.6: the day event (203) and the closed one (101) have every ticket out: 388 delivered, 1 bounced (Figma's numbers).
      const tallies: Record<string, ReturnType<typeof tally>> = { ticket: o.id === 203 || o.id === 101 ? tally(389, 388, 0, 1, 0) : tally(865, 411, 447, 2, 1), certificate: tally(0, 0, 0, 0, 0), message: tally(2015, 0, 2015, 1, 0, sendingNow ? 35 : 0) };
      // F4.5 (after the event): 865 tickets + 2,015 messages, 411 of 418 reported delivered, 3 bounced + 4 more that didn't arrive.
      const after = screen === "log-after" && o.id === 101;
      if (after) Object.assign(tallies, F45_TALLIES);
      const dl = (q: object, items: unknown[], t: ReturnType<typeof tally>, total = items.length) => qc.setQueryData([...qk.events.detail(o.id), "deliveries", "log", { eventId: o.id, ...q }], deliveryLogSchema.parse({ items, total, page: 1, page_size: (q as { pageSize: number }).pageSize, tally: t }), forever);
      for (const k of ["ticket", "certificate", "message"]) dl({ kind: k, page: 1, pageSize: 1 }, [], tallies[k]!);
      const sum = tally(2880, 411, 2462, 3, 1, sendingNow ? 35 : 0);
      dl({ kind: undefined, problem: true, search: undefined, page: 1, pageSize: 50 }, after ? deliveryRowsAfter : deliveryRows.problems, sum);
      dl({ kind: undefined, problem: false, search: undefined, page: 1, pageSize: 50 }, [...deliveryRows.good, ...deliveryRows.problems], sum, 2880);
      const ps = PARTNERS[o.id];
      if (ps) qc.setQueryData(eventPartnersKey(o.id), ps.map((x) => eventPartnerSchema.parse(x)), forever);
      if (o.id !== 101 && o.id !== 205 && o.id !== 203) qc.setQueryData(["finance", "event", o.id, "", ""], o.id === 202 ? sponsorMoney : { income_by_category: [] }, forever);
      const ag = AGENDAS[o.id];
      if (ag) qc.setQueryData([...qk.events.detail(o.id), "agenda"], agendaSchema.parse(ag), forever);
      if (o.cancel) qc.setQueryData(cancelKey(o.id), cancelStateSchema.parse(o.cancel), forever);
    }
    // F3.3 (O22): 23 decisions kept on the Gemini Hackathon's queue, not sent yet.
    if (screen === "review-one") {
      qc.setQueryData(["registration-requests", 202, "list", "pending", "", "", "", ""], { pages: [requestPageSchema.parse(figmaOneByOnePage({ pending: 41, approved: 141, declined: 12 }))], pageParams: [null] }, forever);
    }
    if (screen === "review-decided") {
      const c = { pending: 41, approved: 141, declined: 12 };
      const page = { pages: [requestPageSchema.parse(figmaDecidedPage(c))], pageParams: [null] };
      qc.setQueryData(["registration-requests", 202, "list", "pending", "", "", "", ""], page, forever);
      qc.setQueryData(["registration-requests", 202, "list", "pending", "", "", "", "any"], page, forever);
    }
    // O21: the closeout frames (F8.5, F9.3–F9.7) are drawn "Ended" (closeout not done), not Closed.
    const endedId = ENDED[screen];
    if (endedId) {
      const o = Object.values(OVERVIEWS).find((x) => x.id === endedId)!;
      qc.setQueryData([...qk.events.detail(endedId), "summary"], eventSummarySchema.parse({ ...o.summary, status: "published", stage: "ended", door_open: false }), forever);
    }
    return true;
  });
  // ?probe=1: list what sticks out past the window's right edge (layout debugging).
  React.useEffect(() => {
    if (!new URLSearchParams(window.location.search).has("probe")) return;
    const t = setTimeout(() => {
      const out: string[] = [];
      document.querySelectorAll<HTMLElement>("body *").forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.right > window.innerWidth + 1 && r.width > 0) out.push(`${el.tagName}.${String(el.className).slice(0, 90)} w=${Math.round(r.width)} r=${Math.round(r.right)}`);
      });
      document.body.setAttribute("data-probe", `vw=${window.innerWidth} || ` + (out.slice(0, 12).join(" || ") || "none"));
    }, 1500);
    return () => clearTimeout(t);
  }, []);
  // The door (F38/F39): no shell around it.
  const door = DOOR[screen];
  if (door) return <React.Suspense>{door()}</React.Suspense>;
  const Screen = SCREENS[screen];
  if (!Screen) return <p style={{ padding: 24 }}>Unknown screen. Try: {Object.keys(SCREENS).join(", ")}</p>;
  return (
    <DcPreviewPath.Provider value={PATHS[screen] ?? "/v2"}>
      <PreviewFiguresContext.Provider value={FIGMA_FIGURES[screen] ?? NO_FIGURES}>
        <DcShell user={previewUser as unknown as SessionUser}>{Screen()}</DcShell>
      </PreviewFiguresContext.Provider>
    </DcPreviewPath.Provider>
  );
}

const NO_FIGURES = {};

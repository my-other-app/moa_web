"use client";

/** The real v2 pages for /dc-preview page keys (dev only); ids are "1" (fixtures answer for 1). */

import * as React from "react";

import { Activity } from "../pages/activity";
import { Jobs } from "../pages/jobs";
import { Admins } from "../pages/admins";
import { Announcements } from "../pages/announcements";
import { Avatars } from "../pages/avatars";
import { Backups } from "../pages/backups";
import { BadgePage } from "../pages/badge";
import { Badges } from "../pages/badges";
import { Club } from "../pages/club";
import { Clubs } from "../pages/clubs";
import { Delivery } from "../pages/delivery";
import { Developers } from "../pages/developers";
import { Disputes } from "../pages/disputes";
import { Event } from "../pages/event";
import { Events } from "../pages/events";
import { Flagged } from "../pages/flagged";
import { Games } from "../pages/games";
import { Home } from "../pages/home";
import { Lead } from "../pages/lead";
import { Leads } from "../pages/leads";
import { Mail } from "../pages/mail";
import { Money } from "../pages/money";
import { MyDay } from "../pages/my-day";
import { Notifications } from "../pages/notifications";
import { Organisation } from "../pages/organisation";
import { Organisations } from "../pages/organisations";
import { Payments } from "../pages/payments";
import { PayoutStatement } from "../pages/payout-statement";
import { Payouts } from "../pages/payouts";
import { People } from "../pages/people";
import { Person } from "../pages/person";
import { Plans } from "../pages/plans";
import { Push } from "../pages/push";
import { Revenue } from "../pages/revenue";
import { Settings } from "../pages/settings";
import { Speaker } from "../pages/speaker";
import { SpeakerDuplicates } from "../pages/speaker-duplicates";
import { Speakers } from "../pages/speakers";
import { SupportCases } from "../pages/support";
import { TeamReports } from "../pages/team-reports";
import { TeamSettings } from "../pages/team-settings";
import { Topics } from "../pages/topics";
import { Trash } from "../pages/trash";
import { WhatsApp } from "../pages/whatsapp";
import type { PageScreen } from "./screens";

export const PAGE_ELEMENTS: Record<PageScreen, () => React.ReactNode> = {
  home: () => <Home />,
  notifications: () => <Notifications />,
  support: () => <SupportCases />,
  "support-case": () => <SupportCases caseId={1} />,
  "my-day": () => <MyDay />,
  mail: () => <Mail />,
  whatsapp: () => <WhatsApp />,
  flagged: () => <Flagged />,
  clubs: () => <Clubs />,
  club: () => <Club clubId={1} />,
  person: () => <Person userId={48213} />,
  "person-support": () => <Person userId={48213} />,
  people: () => <People />,
  events: () => <Events />,
  event: () => <Event eventId={1} />,
  organisations: () => <Organisations />,
  organisation: () => <Organisation orgId={1} />,
  games: () => <Games />,
  money: () => <Money />,
  payments: () => <Payments />,
  plans: () => <Plans />,
  payouts: () => <Payouts />,
  "payout-statement": () => <PayoutStatement clubId={1} />,
  disputes: () => <Disputes />,
  revenue: () => <Revenue />,
  admins: () => <Admins />,
  activity: () => <Activity />,
  jobs: () => <Jobs />,
  settings: () => <Settings />,
  trash: () => <Trash />,
  developers: () => <Developers />,
  backups: () => <Backups />,
  topics: () => <Topics />,
  badges: () => <Badges />,
  badge: () => <BadgePage badgeId={1} />,
  speakers: () => <Speakers />,
  speaker: () => <Speaker speakerId={1} />,
  "speaker-duplicates": () => <SpeakerDuplicates />,
  avatars: () => <Avatars />,
  push: () => <Push />,
  delivery: () => <Delivery />,
  announcements: () => <Announcements />,
  leads: () => <Leads />,
  lead: () => <Lead leadId={1} />,
  "team-reports": () => <TeamReports />,
  "team-settings": () => <TeamSettings />,
};

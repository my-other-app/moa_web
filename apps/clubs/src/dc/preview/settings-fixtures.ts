/**
 * Preview data for Club › Settings (F37): the club's profile, its security
 * overview, plan and message counts, Razorpay, integrations, assistants and
 * help requests — every one parsed through the product's own schema.
 */

import { qk } from "@moa/api";

import { catalogSchema, entitlementsSchema } from "@/features/billing";
import { ENTITLEMENTS_KEY } from "@/features/billing/queries";
import { clubSelfSchema } from "@/features/club";
import { HELP_KEY } from "@/features/help";
import { requestRowsSchema } from "@/features/help/schemas";
import { endpointsSchema, keysSchema, statusSchema } from "@/features/integrations/schemas";
import { connectedAppsSchema } from "@/features/mcp";
import { messageUsageSchema } from "@/features/message-usage";
import { GATEWAY_KEY, gatewaySchema } from "@/features/payments";
import { securityOverviewSchema } from "@/features/security";

import { myClub } from "./fixtures";

const ago = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();
const ahead = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString();
const channel = (used: number, limit: number | null) => ({ used, limit, extra: 0, blocked: 0, rate_paise: 0, extra_paise: 0, percent: limit ? (used / limit) * 100 : null, state: limit && used / limit >= 0.8 ? "near" : "ok", kinds: {}, warned: [], plan_used: used, plan_remaining: limit ? limit - used : null, credits_used: 0, credits_remaining: 0 });
const limits = (o: Record<string, number | null>) => o;

/** F8.6: a Pro trial ending 30 Dec with no plan picked, and the Free plan's limits. */
export function planEndsSeeds(): [readonly unknown[], unknown][] {
  return [
    [
      ENTITLEMENTS_KEY,
      entitlementsSchema.parse({
        plan_key: "pro",
        plan_name: "Pro",
        status: "trial",
        limits: limits({ events_per_month: null, registrations_per_month: null, registrations_per_event: null, committee_seats: null, emails_per_month: 2000, whatsapp_per_month: 6000 }),
        features: {},
        usage: {},
        enforced: true,
        trial: { kind: "free_trial", plan_key: "pro", plan_name: "Pro", ends_at: "2026-12-30T23:59:00+05:30", days_left: 16 },
      }),
    ],
    [
      ["billing", "plans"],
      catalogSchema.parse({
        currency: "INR",
        plans: [{ id: 1, key: "free", name: "Free", limits: limits({ events_per_month: 2, registrations_per_month: 300, registrations_per_event: 300, committee_seats: 2, emails_per_month: 500, whatsapp_per_month: 0 }), features: [] }],
      }),
    ],
  ];
}

export function settingsSeeds(): [readonly unknown[], unknown][] {
  return [
    [
      qk.clubs.self(),
      clubSelfSchema.parse({
        ...myClub,
        logo: null,
        cover: null,
        about: "Developers in Trivandrum who build on Google Cloud. Monthly meetups, study jams and one big hackathon a year.",
        location_name: "Thiruvananthapuram, Kerala",
        contact_email: "team@example.com",
        brand_primary: "#17a58f",
        partners: [],
        team: [],
        interests: [],
        org: null,
      }),
    ],
    [
      ["security"],
      securityOverviewSchema.parse({
        account: "club@example.com",
        counts: { active_sessions: 3, sessions_30d: 18, sessions_delta: 2, places_30d: 2, places_delta: 0, failed_30d: 0, failed_delta: 0, last_blocked_place: null },
        sessions: [
          { id: "s1", device: "MacBook · Chrome", kind: "computer", place: "Trivandrum", ip_address: null, created_at: ago(400), last_seen_at: ago(0), current: true, who: null },
          { id: "s2", device: "iPhone · MyOtherApp", kind: "phone", place: "Trivandrum", ip_address: null, created_at: ago(200), last_seen_at: ago(26), current: false, who: "Meera T." },
          { id: "s3", device: "iPad · door mode", kind: "tablet", place: "Technopark", ip_address: null, created_at: ago(300), last_seen_at: ago(120), current: false, who: null },
        ],
        by_place: [],
        history: [],
        two_factor: { enabled: false, recovery_codes_remaining: 0 },
        notify_new_device: true,
        lockout: { max_failed: 5, window_minutes: 15 },
        generated_at: ago(0),
      }),
    ],
    [
      ENTITLEMENTS_KEY,
      entitlementsSchema.parse({
        plan_key: "pro",
        plan_name: "Pro",
        status: "trial",
        limits: limits({ events_per_month: null, registrations_per_month: null, registrations_per_event: null, committee_seats: null, emails_per_month: 2000, whatsapp_per_month: 6000 }),
        features: {},
        usage: { events_per_month: 4, registrations_per_month: 389, committee_seats: 5 },
        enforced: true,
        trial: { kind: "free_trial", plan_key: "pro", plan_name: "Pro", ends_at: ahead(24), days_left: 24 },
      }),
    ],
    [
      ["billing", "plans"],
      catalogSchema.parse({
        currency: "INR",
        plans: [{ id: 1, key: "free", name: "Free", limits: limits({ events_per_month: 2, registrations_per_month: 300, registrations_per_event: 300, committee_seats: 2, emails_per_month: 500, whatsapp_per_month: 0 }), features: [] }],
      }),
    ],
    [
      ["message-usage", "month"],
      messageUsageSchema.parse({ period: "2026-12", period_label: "December so far", billing: "prepaid", channels: { email: channel(312, 2000), whatsapp: channel(4816, 6000) } }),
    ],
    [
      GATEWAY_KEY,
      gatewaySchema.parse({ available: true, connected: true, status: "active", mode: "live", key_id: "rzp_live_••••••••3kQ", webhook_url: "https://api.myotherapp.in/api/v1/payments/webhook/club/1", webhook_secret: "whsec_example4421", webhook_events: ["payment.captured", "refund.processed"], verified_at: ago(120), last_webhook_at: ago(1), last_error: null, can_manage: true }),
    ],
    [["integrations", "status"], statusSchema.parse({ allocated: true, rate_tier: "standard", rate_limit: null, max_keys: 5, keys_active: 2, apps_connected: 0 })],
    [
      ["integrations", "keys"],
      keysSchema.parse({
        keys: [
          { id: "k1", name: "College ERP", prefix: "moa_live_Ab3d", mode: "live", scopes: ["events:read", "registrations:write"], expires_at: ahead(450), ip_allowlist: ["erp.example.edu"] },
          { id: "k2", name: "Website test", prefix: "moa_test_9f2c", mode: "test", scopes: ["events:read"], expires_at: ahead(6) },
        ],
      }),
    ],
    [
      ["integrations", "webhooks"],
      endpointsSchema.parse({ data: [{ id: "w1", url: "https://erp.example.edu/hooks/myo", events: ["registration.created", "attendance.checked_in"], livemode: true, enabled: true, share_attendee_details: false, include_own_changes: false }] }),
    ],
    [
      ["mcp", "apps"],
      connectedAppsSchema.parse({
        can_manage_all: true,
        apps: [
          {
            id: "a1",
            app: { name: "Claude", client_id: null, uri: "https://claude.ai", logo_uri: null, registration: null },
            connected_by: { type: "owner" },
            scopes: [
              { key: "events:read", label: "Read events" },
              { key: "drafts", label: "Draft messages" },
            ],
            connected_at: ago(120),
            last_used_at: ago(3),
            pending_actions: 1,
          },
        ],
      }),
    ],
    [
      [...HELP_KEY, "requests"],
      requestRowsSchema.parse([
        { id: 11, number: 11, subject: "Payout for Flutter Forward is late", topic: "payments", status: "waiting", updated_at: ago(30), unread: true },
        { id: 9, number: 9, subject: "Certificate font looks wrong", topic: "dashboard", status: "resolved", updated_at: ago(200), unread: false },
      ]),
    ],
  ];
}

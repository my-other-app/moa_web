/** Sample data for /dc-preview (dev only). Shapes follow the real schemas. */

import type { SessionUser } from "@moa/auth";

import { OPS_FEATURES } from "@/features/ops/schemas";

export const previewUser: SessionUser = {
  id: 1,
  username: "nikhil",
  email: "nikhil@myotherapp.in",
  full_name: "Nikhil Varma",
  user_type: "admin",
  admin_role: "owner",
};

/** X1 signs in as Support (Figma's Neha S.). */
export const supportUser: SessionUser = { ...previewUser, id: 5, username: "neha", email: "neha@myotherapp.in", full_name: "Neha S.", admin_role: "support" };

/** Owners every role sees on /admin/ops/me (batch 4 A): X1's "Ask an owner — Nikhil Varma or Rahul P.". */
export const opsOwners = [
  { id: 1, name: "Nikhil Varma" },
  { id: 2, name: "Rahul P." },
];

export function opsMe(role: string) {
  return {
    ...(role === "owner" ? {} : { owners: opsOwners }),
    // Every feature on, as the Figma frames draw the owner's full menu.
    features: [...OPS_FEATURES],
    role,
    two_factor: { required: true, enabled: true, grace_ends_at: null, grace_days: null, blocked: false },
    maintenance_banner: null,
  };
}

export const admins = {
  items: [
    { id: 1, full_name: "Aisha Rahman", email: "aisha@myotherapp.in", role: "owner", two_factor: true, is_active: true, is_you: false, created_at: null, invite: null },
    { id: 2, full_name: "Rahul P.", email: "rahul@myotherapp.in", role: "owner", two_factor: true, is_active: true, is_you: false, created_at: null, invite: null },
  ],
  owners: 2,
  without_two_factor: 0,
  can_manage: false,
};

export const totp = { enabled: true, recovery_codes_remaining: 6 };

const now = Date.now();
const ago = (min: number) => new Date(now - min * 60_000).toISOString();

export const sessions = [
  { id: "s1", device: "Chrome on macOS", kind: "web", place: "Kochi, IN", ip_address: null, created_at: ago(60 * 24 * 3), last_seen_at: ago(0), current: true },
  { id: "s2", device: "Safari on iPhone", kind: "web", place: "Kochi, IN", ip_address: null, created_at: ago(60 * 24 * 9), last_seen_at: ago(60 * 3), current: false },
  { id: "s3", device: "Firefox on Windows", kind: "web", place: "Bengaluru, IN", ip_address: null, created_at: ago(60 * 24 * 20), last_seen_at: ago(60 * 24 * 2), current: false },
];

export const invite = {
  email: "neha.s@example.com",
  full_name: "Neha S.",
  invited_by_name: "Nikhil Varma",
  role: "support",
  expires_at: new Date(now + 3 * 24 * 3_600_000).toISOString(),
  has_password: false,
};

export const setup = {
  provisioning_uri: "otpauth://totp/Myotherapp%20Admin:aisha%40myotherapp.in?secret=JBSWY3DPEHPK3PXP&issuer=Myotherapp%20Admin",
  secret: "JBSWY3DPEHPK3PXP",
};

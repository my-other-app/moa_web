/** Sample data for /dc-preview (dev only). Shapes follow the real schemas. */

import type { SessionUser } from "@moa/auth";

export const previewUser: SessionUser = {
  id: 1,
  username: "nikhil",
  email: "nikhil@myotherapp.in",
  full_name: "Nikhil Varma",
  user_type: "admin",
  admin_role: "owner",
};

export function opsMe(role: string) {
  return {
    // Every feature on, as the Figma frames draw the owner's full menu.
    features: ["admins", "disputes", "jobs", "payouts", "push", "settings", "suppressions"],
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
  email: "meera@myotherapp.in",
  full_name: "Meera N.",
  role: "support",
  expires_at: new Date(now + 3 * 24 * 3_600_000).toISOString(),
  has_password: false,
};

export const setup = {
  provisioning_uri: "otpauth://totp/Myotherapp%20Admin:aisha%40myotherapp.in?secret=JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP&issuer=Myotherapp%20Admin",
  secret: "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP",
};

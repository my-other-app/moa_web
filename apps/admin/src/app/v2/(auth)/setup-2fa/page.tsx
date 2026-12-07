import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionWithRole } from "@moa/auth/server";

import { readOpsMeOnServer } from "@/features/ops/server";
import { SetupTwoFactor } from "@/v2/auth/setup-two-factor";

export const metadata: Metadata = { title: "Set up two-factor", robots: { index: false, follow: false } };

/** A0.3: signed in as an admin, outside the shell; one with two-factor on already goes to My security. */
export default async function V2SetupTwoFactorPage() {
  const { user, allowed } = await getSessionWithRole(["admin"]);
  if (!user) redirect("/v2/login?next=%2Fv2%2Fsetup-2fa");
  if (!allowed) redirect("/v2/login?error=forbidden");
  const ops = await readOpsMeOnServer();
  if (ops?.two_factor?.enabled) redirect("/v2/security");
  return <SetupTwoFactor />;
}

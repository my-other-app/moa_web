import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionWithRole } from "@moa/auth/server";

import { readOpsMeOnServer } from "@/features/ops/server";
import { AdminShell } from "@/v2/shell/admin-shell";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/**
 * The redesigned admin, gated exactly as the current one is (O15: built
 * beside it, switched on one day): an admin's session, and two-factor once
 * the grace is over.
 */
export default async function V2ShellLayout({ children }: { children: React.ReactNode }) {
  const { user, allowed } = await getSessionWithRole(["admin"]);
  if (!user) redirect("/v2/login");
  if (!allowed) redirect("/v2/login?error=forbidden");
  const ops = await readOpsMeOnServer();
  if (ops?.two_factor?.blocked) redirect("/v2/setup-2fa");
  return <AdminShell user={user}>{children}</AdminShell>;
}

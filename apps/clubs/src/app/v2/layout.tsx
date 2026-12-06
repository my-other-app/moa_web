import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CLUB_NOT_VERIFIED } from "@moa/auth";
import { getSessionWithRole } from "@moa/auth/server";

import { AwaitingApproval } from "@/components/awaiting-approval";
import { DcShell } from "@/dc/shell/dc-shell";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** The redesigned dashboard, gated exactly as the current one is: a club's session or nothing. */
export default async function V2Layout({ children }: { children: React.ReactNode }) {
  const { user, allowed, refusal } = await getSessionWithRole(["club"]);
  if (!user && refusal === CLUB_NOT_VERIFIED) return <AwaitingApproval />;
  if (!user) redirect("/login");
  if (!allowed) redirect("/login?error=forbidden");
  return <DcShell user={user}>{children}</DcShell>;
}

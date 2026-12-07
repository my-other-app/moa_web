import type { Metadata } from "next";

import { AcceptInviteV2 } from "@/v2/auth/accept-invite";

export const metadata: Metadata = { title: "Accept invite", robots: { index: false, follow: false } };

type Query = { token?: string | string[] };

/** A0.4: the invite link, no session (proxy.ts leaves /v2/accept-invite open). */
export default async function V2AcceptInvitePage({ searchParams }: { searchParams?: Promise<Query> } = {}) {
  const query = (await searchParams) ?? {};
  const token = Array.isArray(query.token) ? query.token[0] : query.token;
  return <AcceptInviteV2 token={token?.trim() || null} />;
}

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getSessionQuietly } from "@moa/auth/server";
import { safeNext } from "@moa/app-kit";

import { SignIn } from "@/v2/auth/sign-in";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };

type Query = { next?: string | string[] };

/** A0.1/A0.2. An admin already signed in goes on to where ?next= said (this site only). */
export default async function V2LoginPage({ searchParams }: { searchParams?: Promise<Query> } = {}) {
  const query = (await searchParams) ?? {};
  const session = await getSessionQuietly();
  const next = Array.isArray(query.next) ? query.next[0] : query.next;
  if (session?.user_type === "admin") redirect(safeNext(next, "/v2"));
  return (
    <Suspense>
      <SignIn />
    </Suspense>
  );
}

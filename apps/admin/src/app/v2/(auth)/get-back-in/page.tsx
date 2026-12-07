import type { Metadata } from "next";
import { Suspense } from "react";

import { GetBackIn } from "@/v2/auth/get-back-in";

export const metadata: Metadata = { title: "Get back in", robots: { index: false, follow: false } };

/** A0.5: no session (proxy.ts leaves /v2/get-back-in open). */
export default function V2GetBackInPage() {
  return (
    <Suspense>
      <GetBackIn />
    </Suspense>
  );
}

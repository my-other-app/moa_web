import type { Metadata } from "next";
import { Suspense } from "react";

import { FirstRunReview } from "@/v2/pages/first-run";

export const metadata: Metadata = { title: "First payout run" };

export default function V2Page() {
  return (
    <Suspense>
      <FirstRunReview />
    </Suspense>
  );
}

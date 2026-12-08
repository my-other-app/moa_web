import type { Metadata } from "next";
import { Suspense } from "react";

import { Flagged } from "@/v2/pages/flagged";

export const metadata: Metadata = { title: "Flagged content" };

export default function V2Page() {
  return (
    <Suspense>
      <Flagged />
    </Suspense>
  );
}

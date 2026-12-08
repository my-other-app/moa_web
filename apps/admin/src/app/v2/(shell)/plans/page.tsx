import type { Metadata } from "next";
import { Suspense } from "react";

import { Plans } from "@/v2/pages/plans";

export const metadata: Metadata = { title: "Plans & subscribers" };

export default function V2Page() {
  return (
    <Suspense>
      <Plans />
    </Suspense>
  );
}

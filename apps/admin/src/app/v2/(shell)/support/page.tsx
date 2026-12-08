import type { Metadata } from "next";
import { Suspense } from "react";

import { SupportCases } from "@/v2/pages/support";

export const metadata: Metadata = { title: "Support cases" };

export default function V2Page() {
  return (
    <Suspense>
      <SupportCases />
    </Suspense>
  );
}

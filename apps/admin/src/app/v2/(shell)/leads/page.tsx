import type { Metadata } from "next";
import { Suspense } from "react";

import { Leads } from "@/v2/pages/leads";

export const metadata: Metadata = { title: "Leads" };

export default function V2Page() {
  return (
    <Suspense>
      <Leads />
    </Suspense>
  );
}

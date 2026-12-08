import type { Metadata } from "next";
import { Suspense } from "react";

import { Jobs } from "@/v2/pages/jobs";

export const metadata: Metadata = { title: "Jobs" };

export default function V2Page() {
  return (
    <Suspense>
      <Jobs />
    </Suspense>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";

import { Activity } from "@/v2/pages/activity";

export const metadata: Metadata = { title: "Activity log" };

export default function V2Page() {
  return (
    <Suspense>
      <Activity />
    </Suspense>
  );
}

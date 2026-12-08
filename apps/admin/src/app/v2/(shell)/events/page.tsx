import type { Metadata } from "next";
import { Suspense } from "react";

import { Events } from "@/v2/pages/events";

export const metadata: Metadata = { title: "Events" };

export default function V2Page() {
  return (
    <Suspense>
      <Events />
    </Suspense>
  );
}

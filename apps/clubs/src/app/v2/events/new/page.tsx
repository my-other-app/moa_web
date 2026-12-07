import type { Metadata } from "next";
import { Suspense } from "react";

import { DcEventNew } from "@/dc/pages/event-new";

export const metadata: Metadata = { title: "New event" };

export default function Page() {
  return (
    <Suspense>
      <DcEventNew />
    </Suspense>
  );
}

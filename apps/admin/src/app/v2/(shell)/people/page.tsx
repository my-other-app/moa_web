import type { Metadata } from "next";
import { Suspense } from "react";

import { People } from "@/v2/pages/people";

export const metadata: Metadata = { title: "People" };

export default function V2PeoplePage() {
  return (
    <Suspense>
      <People />
    </Suspense>
  );
}

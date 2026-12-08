import type { Metadata } from "next";
import { Suspense } from "react";

import { Disputes } from "@/v2/pages/disputes";

export const metadata: Metadata = { title: "Disputes" };

export default function V2Page() {
  return (
    <Suspense>
      <Disputes />
    </Suspense>
  );
}

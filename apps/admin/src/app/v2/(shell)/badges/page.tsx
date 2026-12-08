import type { Metadata } from "next";
import { Suspense } from "react";

import { Badges } from "@/v2/pages/badges";

export const metadata: Metadata = { title: "Badges" };

export default function V2Page() {
  return (
    <Suspense>
      <Badges />
    </Suspense>
  );
}

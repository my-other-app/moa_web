import type { Metadata } from "next";
import { Suspense } from "react";

import { Clubs } from "@/v2/pages/clubs";

export const metadata: Metadata = { title: "Clubs" };

export default function V2Page() {
  return (
    <Suspense>
      <Clubs />
    </Suspense>
  );
}

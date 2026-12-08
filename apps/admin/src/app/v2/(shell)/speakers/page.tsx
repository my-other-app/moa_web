import type { Metadata } from "next";
import { Suspense } from "react";

import { Speakers } from "@/v2/pages/speakers";

export const metadata: Metadata = { title: "Speakers" };

export default function V2Page() {
  return (
    <Suspense>
      <Speakers />
    </Suspense>
  );
}

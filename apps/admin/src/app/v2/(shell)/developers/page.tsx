import type { Metadata } from "next";
import { Suspense } from "react";

import { Developers } from "@/v2/pages/developers";

export const metadata: Metadata = { title: "Developers" };

export default function V2Page() {
  return (
    <Suspense>
      <Developers />
    </Suspense>
  );
}

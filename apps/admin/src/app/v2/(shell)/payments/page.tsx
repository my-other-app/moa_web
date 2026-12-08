import type { Metadata } from "next";
import { Suspense } from "react";

import { Payments } from "@/v2/pages/payments";

export const metadata: Metadata = { title: "Payments" };

export default function V2Page() {
  return (
    <Suspense>
      <Payments />
    </Suspense>
  );
}

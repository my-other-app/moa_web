import type { Metadata } from "next";
import { Suspense } from "react";

import { Payouts } from "@/v2/pages/payouts";

export const metadata: Metadata = { title: "Payouts" };

export default function V2Page() {
  return (
    <Suspense>
      <Payouts />
    </Suspense>
  );
}

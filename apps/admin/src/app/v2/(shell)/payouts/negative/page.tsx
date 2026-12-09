import type { Metadata } from "next";
import { Suspense } from "react";

import { NegativeBalances } from "@/v2/pages/negative-balances";

export const metadata: Metadata = { title: "Clubs below zero" };

export default function V2Page() {
  return (
    <Suspense>
      <NegativeBalances />
    </Suspense>
  );
}

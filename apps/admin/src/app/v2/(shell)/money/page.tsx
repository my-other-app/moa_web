import type { Metadata } from "next";
import { Suspense } from "react";

import { Money } from "@/v2/pages/money";

export const metadata: Metadata = { title: "Money" };

export default function V2Page() {
  return (
    <Suspense>
      <Money />
    </Suspense>
  );
}

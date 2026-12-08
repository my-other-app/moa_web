import type { Metadata } from "next";
import { Suspense } from "react";

import { Delivery } from "@/v2/pages/delivery";

export const metadata: Metadata = { title: "Delivery health" };

export default function V2Page() {
  return (
    <Suspense>
      <Delivery />
    </Suspense>
  );
}

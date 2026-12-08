import type { Metadata } from "next";
import { Suspense } from "react";

import { Revenue } from "@/v2/pages/revenue";

export const metadata: Metadata = { title: "Revenue" };

export default function V2Page() {
  return (
    <Suspense>
      <Revenue />
    </Suspense>
  );
}

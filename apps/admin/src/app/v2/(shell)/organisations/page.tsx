import type { Metadata } from "next";
import { Suspense } from "react";

import { Organisations } from "@/v2/pages/organisations";

export const metadata: Metadata = { title: "Organisations" };

export default function V2Page() {
  return (
    <Suspense>
      <Organisations />
    </Suspense>
  );
}

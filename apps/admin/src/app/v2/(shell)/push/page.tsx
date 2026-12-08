import type { Metadata } from "next";
import { Suspense } from "react";

import { Push } from "@/v2/pages/push";

export const metadata: Metadata = { title: "Push to everyone" };

export default function V2Page() {
  return (
    <Suspense>
      <Push />
    </Suspense>
  );
}

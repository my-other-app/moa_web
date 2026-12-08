import type { Metadata } from "next";
import { Suspense } from "react";

import { Topics } from "@/v2/pages/topics";

export const metadata: Metadata = { title: "Topics" };

export default function V2Page() {
  return (
    <Suspense>
      <Topics />
    </Suspense>
  );
}

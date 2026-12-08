import type { Metadata } from "next";
import { Suspense } from "react";

import { MyDay } from "@/v2/pages/my-day";

export const metadata: Metadata = { title: "My day" };

export default function V2Page() {
  return (
    <Suspense>
      <MyDay />
    </Suspense>
  );
}

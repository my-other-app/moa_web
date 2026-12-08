import type { Metadata } from "next";
import { Suspense } from "react";

import { Settings } from "@/v2/pages/settings";

export const metadata: Metadata = { title: "Settings" };

export default function V2Page() {
  return (
    <Suspense>
      <Settings />
    </Suspense>
  );
}

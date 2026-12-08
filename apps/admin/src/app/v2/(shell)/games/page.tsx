import type { Metadata } from "next";
import { Suspense } from "react";

import { Games } from "@/v2/pages/games";

export const metadata: Metadata = { title: "Games" };

export default function V2Page() {
  return (
    <Suspense>
      <Games />
    </Suspense>
  );
}

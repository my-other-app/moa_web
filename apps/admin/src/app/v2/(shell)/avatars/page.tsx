import type { Metadata } from "next";
import { Suspense } from "react";

import { Avatars } from "@/v2/pages/avatars";

export const metadata: Metadata = { title: "Avatars" };

export default function V2Page() {
  return (
    <Suspense>
      <Avatars />
    </Suspense>
  );
}

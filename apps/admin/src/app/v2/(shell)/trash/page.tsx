import type { Metadata } from "next";
import { Suspense } from "react";

import { Trash } from "@/v2/pages/trash";

export const metadata: Metadata = { title: "Trash" };

export default function V2Page() {
  return (
    <Suspense>
      <Trash />
    </Suspense>
  );
}

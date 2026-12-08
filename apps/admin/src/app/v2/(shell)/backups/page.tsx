import type { Metadata } from "next";
import { Suspense } from "react";

import { Backups } from "@/v2/pages/backups";

export const metadata: Metadata = { title: "Backups" };

export default function V2Page() {
  return (
    <Suspense>
      <Backups />
    </Suspense>
  );
}

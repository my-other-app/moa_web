import type { Metadata } from "next";
import { Suspense } from "react";

import { Mail } from "@/v2/pages/mail";

export const metadata: Metadata = { title: "Mail" };

export default function V2Page() {
  return (
    <Suspense>
      <Mail />
    </Suspense>
  );
}

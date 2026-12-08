import type { Metadata } from "next";
import { Suspense } from "react";

import { WhatsApp } from "@/v2/pages/whatsapp";

export const metadata: Metadata = { title: "WhatsApp" };

export default function V2Page() {
  return (
    <Suspense>
      <WhatsApp />
    </Suspense>
  );
}

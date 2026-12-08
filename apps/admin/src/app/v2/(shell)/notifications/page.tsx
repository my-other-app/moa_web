import type { Metadata } from "next";
import { Suspense } from "react";

import { Notifications } from "@/v2/pages/notifications";

export const metadata: Metadata = { title: "Notifications" };

export default function V2Page() {
  return (
    <Suspense>
      <Notifications />
    </Suspense>
  );
}

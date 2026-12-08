import type { Metadata } from "next";
import { Suspense } from "react";

import { Admins } from "@/v2/pages/admins";

export const metadata: Metadata = { title: "Admins & roles" };

export default function V2Page() {
  return (
    <Suspense>
      <Admins />
    </Suspense>
  );
}

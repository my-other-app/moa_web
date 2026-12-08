import type { Metadata } from "next";
import { Suspense } from "react";

import { Announcements } from "@/v2/pages/announcements";

export const metadata: Metadata = { title: "Club announcements" };

export default function V2Page() {
  return (
    <Suspense>
      <Announcements />
    </Suspense>
  );
}

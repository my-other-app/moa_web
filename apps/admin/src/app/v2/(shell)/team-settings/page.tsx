import type { Metadata } from "next";
import { Suspense } from "react";

import { TeamSettings } from "@/v2/pages/team-settings";

export const metadata: Metadata = { title: "Team settings" };

export default function V2Page() {
  return (
    <Suspense>
      <TeamSettings />
    </Suspense>
  );
}

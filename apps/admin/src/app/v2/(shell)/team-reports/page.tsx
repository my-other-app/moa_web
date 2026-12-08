import type { Metadata } from "next";
import { Suspense } from "react";

import { TeamReports } from "@/v2/pages/team-reports";

export const metadata: Metadata = { title: "Team reports" };

export default function V2Page() {
  return (
    <Suspense>
      <TeamReports />
    </Suspense>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";

import { SpeakerDuplicates } from "@/v2/pages/speaker-duplicates";

export const metadata: Metadata = { title: "Speaker duplicates" };

export default function V2Page() {
  return (
    <Suspense>
      <SpeakerDuplicates />
    </Suspense>
  );
}

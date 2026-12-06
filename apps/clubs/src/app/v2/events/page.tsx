import { Suspense } from "react";

import { DcEvents } from "@/dc/pages/events";

export const metadata = { title: "Events" };

export default function Page() {
  return (
    <Suspense>
      <DcEvents />
    </Suspense>
  );
}

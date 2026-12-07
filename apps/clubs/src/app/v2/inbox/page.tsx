import { Suspense } from "react";

import { DcInbox } from "@/dc/pages/inbox";

export const metadata = { title: "Inbox" };

export default function Page() {
  return (
    <Suspense>
      <DcInbox />
    </Suspense>
  );
}

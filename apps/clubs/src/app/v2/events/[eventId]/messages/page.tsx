import type { Metadata } from "next";

import { DcEventMessages } from "@/dc/pages/event-messages";

export const metadata: Metadata = { title: "Messages" };

/** ?compose opens the composer (the delivery log's "Try again" for a message, F4.5; a full message on the day, F4.3). */
export default async function Page({ params, searchParams }: { params: Promise<{ eventId: string }>; searchParams: Promise<{ compose?: string }> }) {
  const { eventId } = await params;
  const { compose } = await searchParams;
  return <DcEventMessages eventId={Number(eventId)} compose={compose !== undefined} />;
}

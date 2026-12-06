import type { Metadata } from "next";

import { DcEventLive } from "@/dc/pages/event-live";

export const metadata: Metadata = { title: "Live room" };

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <DcEventLive eventId={Number(eventId)} />;
}

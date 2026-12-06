import type { Metadata } from "next";

import { DcEventOverview } from "@/dc/pages/event-overview";

export const metadata: Metadata = { title: "Event" };

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <DcEventOverview eventId={Number(eventId)} />;
}

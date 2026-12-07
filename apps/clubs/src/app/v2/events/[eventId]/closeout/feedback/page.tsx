import type { Metadata } from "next";

import { DcEventFeedback } from "@/dc/pages/event-feedback";

export const metadata: Metadata = { title: "Feedback" };

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <DcEventFeedback eventId={Number(eventId)} />;
}

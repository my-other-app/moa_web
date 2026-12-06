import type { Metadata } from "next";

import { DcEventReview } from "@/dc/pages/event-review";

export const metadata: Metadata = { title: "Review queue" };

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <DcEventReview eventId={Number(eventId)} />;
}

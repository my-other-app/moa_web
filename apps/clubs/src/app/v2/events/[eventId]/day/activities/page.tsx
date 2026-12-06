import type { Metadata } from "next";

import { DcEventActivities } from "@/dc/pages/event-activities";

export const metadata: Metadata = { title: "Activities" };

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <DcEventActivities eventId={Number(eventId)} />;
}

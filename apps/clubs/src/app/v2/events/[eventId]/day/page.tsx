import type { Metadata } from "next";

import { DcEventDoor } from "@/dc/pages/event-door";

export const metadata: Metadata = { title: "Door" };

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <DcEventDoor eventId={Number(eventId)} />;
}

import type { Metadata } from "next";

import { DcEventMessages } from "@/dc/pages/event-messages";

export const metadata: Metadata = { title: "Messages" };

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <DcEventMessages eventId={Number(eventId)} />;
}

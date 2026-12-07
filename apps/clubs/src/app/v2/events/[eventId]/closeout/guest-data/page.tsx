import type { Metadata } from "next";

import { DcEventGuestData } from "@/dc/pages/event-guest-data";

export const metadata: Metadata = { title: "Guest data" };

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <DcEventGuestData eventId={Number(eventId)} />;
}

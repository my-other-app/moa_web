import type { Metadata } from "next";

import { DcEventGuests } from "@/dc/pages/event-guests";

export const metadata: Metadata = { title: "Guest list" };

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <DcEventGuests eventId={Number(eventId)} />;
}

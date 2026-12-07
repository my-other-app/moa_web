import type { Metadata } from "next";

import { DcEventGuests } from "@/dc/pages/event-guests";

export const metadata: Metadata = { title: "Guest list" };

export default async function Page({ params, searchParams }: { params: Promise<{ eventId: string }>; searchParams: Promise<{ open?: string }> }) {
  const { eventId } = await params;
  const { open } = await searchParams;
  return <DcEventGuests eventId={Number(eventId)} open={open} />;
}

import type { Metadata } from "next";

import { DcEventIdCards } from "@/dc/pages/event-idcards";

export const metadata: Metadata = { title: "ID cards" };

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <DcEventIdCards eventId={Number(eventId)} />;
}

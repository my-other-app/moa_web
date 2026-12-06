import type { Metadata } from "next";

import { DcEventPromotionPosters } from "@/dc/pages/event-promotion-posters";

export const metadata: Metadata = { title: "Guest posters" };

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <DcEventPromotionPosters eventId={Number(eventId)} />;
}

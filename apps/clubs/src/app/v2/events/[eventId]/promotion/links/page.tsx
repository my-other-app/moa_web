import type { Metadata } from "next";

import { DcEventPromotionLinks } from "@/dc/pages/event-promotion-links";

export const metadata: Metadata = { title: "Links" };

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <DcEventPromotionLinks eventId={Number(eventId)} />;
}

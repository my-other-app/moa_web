import type { Metadata } from "next";

import { DcEventDeliveryLog } from "@/dc/pages/event-delivery-log";

export const metadata: Metadata = { title: "Delivery log" };

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <DcEventDeliveryLog eventId={Number(eventId)} />;
}

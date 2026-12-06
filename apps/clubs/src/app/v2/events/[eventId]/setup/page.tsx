import type { Metadata } from "next";

import { DcEventSetupDetails } from "@/dc/pages/event-setup-details";

export const metadata: Metadata = { title: "Event details" };

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <DcEventSetupDetails eventId={Number(eventId)} />;
}

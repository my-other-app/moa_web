import type { Metadata } from "next";

import { DcEventDevices } from "@/dc/pages/event-devices";

export const metadata: Metadata = { title: "Devices" };

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <DcEventDevices eventId={Number(eventId)} />;
}

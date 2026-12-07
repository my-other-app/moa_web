import type { Metadata } from "next";

import { DcEventCertificates } from "@/dc/pages/event-certificates";

export const metadata: Metadata = { title: "Certificates" };

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <DcEventCertificates eventId={Number(eventId)} />;
}

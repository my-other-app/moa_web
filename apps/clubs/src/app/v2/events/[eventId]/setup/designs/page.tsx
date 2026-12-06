import type { Metadata } from "next";

import { DcEventSetupDesigns } from "@/dc/pages/event-setup-designs";

export const metadata: Metadata = { title: "Designs & look" };

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <DcEventSetupDesigns eventId={Number(eventId)} />;
}

import type { Metadata } from "next";

import { DcEventCloseout } from "@/dc/pages/event-closeout";

export const metadata: Metadata = { title: "Checklist & report" };

export default async function Page({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  return <DcEventCloseout eventId={Number(eventId)} />;
}
